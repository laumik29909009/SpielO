// =============================================================
//  Konten: Spielstand (Profil), Ayris-Spielgeld, SpielO-Laden und Adventskalender – alles, was Geld und Besitz betrifft.
//  Ein Konto = ein Spielstand, gespeichert unter dem Hash des Spielstand-Codes (Supabase, sonst Datei im Temp-Ordner).
//  Regeln:
//  - Änderungen laufen über amKonto(): laden, dann OHNE Pause ändern und zurücklegen (kein zweiter Schreiber kann dazwischen).
//  - Der Arbeitsspeicher ist die Wahrheit; in die Datenbank wird höchstens alle 2 s pro Konto geschrieben (3 Versuche, Fehler im Log).
//  - Besitz (inventar/advent) und Ayris ändert nur der Server, nie ein hochgeladener Spielstand.
// =============================================================
const crypto = require("crypto");
const fs = require("fs");

module.exports = function konten({ DB, FT, PROFIL_RESET, datei }) {
  const STAENDE = {}; // hash → { daten, t, offen } ; offen = noch nicht in der Datenbank
  try { Object.assign(STAENDE, JSON.parse(fs.readFileSync(datei, "utf8")) || {}); } catch { /* neue Datei */ }
  const MAX_IM_SPEICHER = 2000, VERZOEGERUNG_MS = 2000;
  const timer = new Map();
  let dateiTimer = null;

  const hash = (code) => crypto.createHash("sha256").update("spielo:" + code).digest("hex");
  const googleHash = (sub) => crypto.createHash("sha256").update("spielo-google:" + sub).digest("hex");
  const gueltigerCode = (c) => typeof c === "string" && /^[A-Z2-9]{12}$/.test(c);
  // config.json "profilReset": Spielstände von vor dem Zurücksetzen gelten als nicht vorhanden
  const aktuell = (daten) => !PROFIL_RESET || daten?.reset === PROFIL_RESET;
  const besitzVon = (d) => new Set(d?.inventar || []);

  // ---------- Speicher ----------
  function auswerfen() {
    const keys = Object.keys(STAENDE);
    if (keys.length <= MAX_IM_SPEICHER) return;
    for (const k of keys.filter((k) => !STAENDE[k].offen).sort((a, b) => STAENDE[a].t - STAENDE[b].t).slice(0, keys.length - MAX_IM_SPEICHER)) delete STAENDE[k];
  }
  function dateiSchreiben() { // nur ohne Datenbank: ganze Liste in die Datei (gebündelt)
    if (DB.aktiv) return;
    clearTimeout(dateiTimer);
    dateiTimer = setTimeout(() => fs.writeFile(datei, JSON.stringify(STAENDE), (e) => e && console.error("Spielstand-Datei:", e.message)), 3000);
  }
  async function dbSchreiben(h) {
    const s = STAENDE[h];
    if (!s?.offen || !DB.aktiv) return;
    for (let versuch = 1; versuch <= 3; versuch++) {
      const stand = s.t;
      if (await DB.spielstandSpeichern(h, s.daten)) { if (s.t === stand) s.offen = false; else planen(h); return; }
      await new Promise((ok) => setTimeout(ok, 500 * versuch));
    }
    console.error(`Konto ${h.slice(0, 8)}…: Datenbank hat 3× nicht gespeichert – neuer Versuch in 15 s`);
    timer.set(h, setTimeout(() => { timer.delete(h); dbSchreiben(h); }, 15000));
  }
  function planen(h) {
    if (!DB.aktiv) return dateiSchreiben();
    if (timer.has(h)) return;
    timer.set(h, setTimeout(() => { timer.delete(h); dbSchreiben(h).catch((e) => console.error("Konto speichern:", e.message)); }, VERZOEGERUNG_MS));
  }
  function setzen(h, daten) {
    STAENDE[h] = { daten, t: Date.now(), offen: true };
    auswerfen();
    planen(h);
  }
  // Sofort und sicher speichern (z. B. Google-Verknüpfung): wirft, wenn die Datenbank nicht antwortet
  async function speichernSofort(h, daten) {
    STAENDE[h] = { daten, t: Date.now(), offen: true };
    dateiSchreiben();
    if (DB.aktiv && !(await DB.spielstandSpeichern(h, daten))) throw new Error("Datenbank hat nicht gespeichert");
    STAENDE[h].offen = false;
  }
  // Beim Herunterfahren alles Offene noch wegschreiben
  async function alleSchreiben() {
    for (const t of timer.values()) clearTimeout(t);
    timer.clear();
    if (!DB.aktiv) { try { fs.writeFileSync(datei, JSON.stringify(STAENDE)); } catch (e) { console.error("Spielstand-Datei:", e.message); } return; }
    await Promise.all(Object.keys(STAENDE).filter((h) => STAENDE[h].offen).map((h) => dbSchreiben(h)));
  }
  async function loeschen(h) {
    delete STAENDE[h];
    clearTimeout(timer.get(h)); timer.delete(h);
    dateiSchreiben();
    if (DB.aktiv) await DB.spielstandLoeschen(h);
  }
  // Datenbank: false = nicht gefunden, null = Fehler (dann nie ein neues Konto darüber anlegen!)
  async function laden(h) {
    if (STAENDE[h]) return STAENDE[h].daten;
    if (!DB.aktiv) return null;
    const z = await DB.spielstandLaden(h);
    if (z === null) throw new Error("Datenbank nicht erreichbar");
    if (STAENDE[h]) return STAENDE[h].daten; // inzwischen von anderer Seite geladen
    if (!z) return null;
    STAENDE[h] = { daten: z.daten, t: Date.now(), offen: false };
    auswerfen();
    return z.daten;
  }
  const eintraege = () => Object.entries(STAENDE);
  const ladenCode = async (code) => { const d = await laden(hash(code)); return d && aktuell(d) ? d : null; };
  const existiert = async (h) => { const d = await laden(h); return !!(d && aktuell(d) && !d.konto); };

  // ---------- Konto ändern ----------
  const neuerStand = () => ({ v: 2, reset: PROFIL_RESET, name: "", profil: { seit: Date.now(), spiele: {}, gesamt: { gespielt: 0, siege: 0, podest: 0 }, xp: 0, erfolge: {}, letzte: [] } });
  const AYRIS_START = 1000, AYRIS_MAX = 100000000, PARTIE_MAX_TAG = 150;
  const AUFGABE_LOHN = { spiele5: 200, siege2: 250, verschieden3: 200, quiz: 250, freunde: 250, podest3: 200, casino: 150 };
  const ayrisLeer = () => ({ konto: AYRIS_START, bonusTag: null, serie: 0, gesetzt: 0, zurueck: 0, runden: 0, groesster: 0, rekord: AYRIS_START, tische: {}, verdient: { tag: null, betrag: 0 }, aufgaben: {} });
  const ordnen = (a) => { a.konto = Math.max(0, Math.min(AYRIS_MAX, Math.floor(a.konto))); a.rekord = Math.max(a.rekord || 0, a.konto); };

  // fn bekommt eine Kopie des Spielstands und muss SYNCHRON sein (kein await): so kann nichts dazwischenfunken
  async function amKonto(h, fn) {
    await laden(h); // legt nur sicher, dass das Konto im Speicher liegt …
    const alt = STAENDE[h]?.daten; // … und gelesen wird erst jetzt, ohne Pause bis zum Zurücklegen (sonst überschreiben sich gleichzeitige Anfragen)
    const d = alt && aktuell(alt) && !alt.konto ? structuredClone(alt) : neuerStand();
    d.ayris = { ...ayrisLeer(), ...(d.ayris || {}) };
    const r = fn(d);
    if (r && typeof r.then === "function") throw new Error("amKonto: fn muss synchron sein");
    ordnen(d.ayris);
    setzen(h, d);
    return r;
  }
  async function ayrisLesen(h) {
    const d = await laden(h);
    return { ...ayrisLeer(), ...(d && aktuell(d) && !d.konto ? d.ayris : {}) };
  }
  function statistik(a, stat) {
    if (!stat) return;
    a.gesetzt += stat.gesetzt || 0; a.zurueck += stat.zurueck || 0; a.runden += stat.runden || 0; a.groesster = Math.max(a.groesster || 0, stat.groesster || 0);
    if (stat.tisch) { const t = (a.tische[stat.tisch] ||= { runden: 0, netto: 0 }); t.runden += stat.runden || 0; t.netto += (stat.zurueck || 0) - (stat.gesetzt || 0); }
  }
  // Casino: das Konto ist im Speicher, Buchungen gehen sofort (ohne Pause) – so stimmt der Raum immer mit dem Konto überein
  const kontoSync = (h) => { const s = STAENDE[h]; return s && aktuell(s.daten) && s.daten.ayris ? s.daten.ayris.konto : null; };
  function buchenSync(h, delta, stat) {
    const s = STAENDE[h];
    if (!s || !aktuell(s.daten) || !s.daten.ayris) return null; // nicht geladen
    const a = s.daten.ayris;
    a.konto += delta; statistik(a, stat); ordnen(a);
    s.t = Date.now(); s.offen = true; planen(h);
    return a.konto;
  }
  // Buchung auf ein Konto, das nicht im Speicher liegt (Rückfall des Casinos)
  const buchen = (h, delta, stat) => amKonto(h, (d) => { d.ayris.konto += delta; statistik(d.ayris, stat); });
  // Verdienst aus normalen Partien (höchstens PARTIE_MAX_TAG pro Tag)
  const verdienen = (h, betrag) => amKonto(h, (d) => {
    const a = d.ayris, tag = FT.berlinTag();
    if (a.verdient?.tag !== tag) a.verdient = { tag, betrag: 0 };
    const plus = Math.max(0, Math.min(betrag, PARTIE_MAX_TAG - a.verdient.betrag));
    a.verdient.betrag += plus; a.konto += plus;
    return { plus, ayris: { ...a } };
  });
  const bonusHolen = (h) => amKonto(h, (d) => {
    const a = d.ayris, tag = FT.berlinTag();
    if (a.bonusTag === tag) return 0;
    const betrag = 200 + 50 * Math.min(6, a.serie);
    a.serie = Math.min(99, a.serie + 1); a.bonusTag = tag; a.konto += betrag;
    return betrag;
  });
  // Wochen-Aufgaben: die Woche rechnet der Server (nie das Gerät); jede Aufgabe einmal pro Woche, höchstens 3 pro Woche
  // shortcut: ob die Aufgabe erfüllt ist, meldet noch das Gerät (die Statistik liegt dort) – der Lohn ist damit auf 3 Aufgaben (≤ 750 Д) pro Woche gedeckelt; später Statistik auf den Server
  const aufgabeHolen = (h, aufgabe) => amKonto(h, (d) => {
    if (!AUFGABE_LOHN[aufgabe]) return 0;
    const a = d.ayris, woche = FT.wocheVon(FT.berlinTag());
    for (const w of Object.keys(a.aufgaben)) if (w !== woche) delete a.aufgaben[w];
    const l = (a.aufgaben[woche] ||= []);
    if (l.includes(aufgabe) || l.length >= 3) return 0;
    l.push(aufgabe); a.konto += AUFGABE_LOHN[aufgabe];
    return AUFGABE_LOHN[aufgabe];
  });

  // ---------- Spielstand vom Gerät (Profil) ----------
  // Besitz, Kalender und Ayris kommen nie vom Gerät, sonst könnte sich jeder alles „schenken“
  async function hochladen(code, daten) {
    const h = hash(code);
    await laden(h);
    const alt = STAENDE[h]?.daten, vorhanden = alt && aktuell(alt) && !alt.konto ? alt : null;
    if (vorhanden && (vorhanden.profil?.xp || 0) > (daten.profil?.xp || 0)) return { ok: false, veraltet: true };
    daten.inventar = vorhanden?.inventar || []; daten.advent = vorhanden?.advent || {}; daten.laden = vorhanden?.laden; daten.stimme = vorhanden?.stimme; daten.ayris = vorhanden?.ayris || ayrisLeer();
    if (daten.figur) daten.figur = FT.pruefen(daten.figur, besitzVon(vorhanden)); else delete daten.figur;
    setzen(h, daten);
    return { ok: true, inventar: daten.inventar, advent: daten.advent };
  }

  // ---------- Adventskalender ----------
  function adventOeffnen(code, tag, datumTest) {
    const heute = FT.adventHeute(datumTest);
    const eintrag = FT.ADVENT.find((a) => a.tag === tag);
    if (!eintrag) return { ok: false, grund: "Dieses Türchen gibt es nicht." };
    if (tag > heute) return { ok: false, grund: heute ? "Dieses Türchen ist noch zu – geduldig sein! 🎄" : "Der Adventskalender ist gerade nicht offen." };
    return amKonto(hash(code), (d) => {
      d.advent ||= {}; d.inventar ||= [];
      const neu = !d.advent[tag];
      if (neu) { d.advent[tag] = Date.now(); const k = eintrag.kat + ":" + eintrag.id; if (!d.inventar.includes(k)) d.inventar.push(k); }
      return { ok: true, tag, neu, eintrag: { kat: eintrag.kat, id: eintrag.id, name: eintrag.name, selten: eintrag.selten || "selten" }, advent: d.advent, inventar: d.inventar, heute };
    });
  }

  // ---------- SpielO-Laden: Preis (inkl. Tagesangebot) und Abbuchung rechnet nur der Server ----------
  const ladenKaufen = (code, kat, id) => amKonto(hash(code), (d) => {
    d.inventar ||= [];
    const besitz = new Set(d.inventar), preis = FT.preisHeute(kat, id, besitz), eintrag = FT.LADEN.find((x) => x.kat === kat && x.id === id);
    if (preis == null) return { ok: false, grund: "Diesen Gegenstand gibt es nicht." };
    if (besitz.has(kat + ":" + id)) return { ok: false, grund: "Das hast du schon.", inventar: d.inventar, ayris: d.ayris };
    if (d.ayris.konto < preis) return { ok: false, grund: "Dafür reicht dein Ayris-Guthaben noch nicht.", ayris: d.ayris };
    d.ayris.konto -= preis; d.inventar.push(kat + ":" + id);
    d.laden = { ausgegeben: (d.laden?.ausgegeben || 0) + preis };
    return { ok: true, kat, id, name: eintrag.name, preis, inventar: d.inventar, ayris: d.ayris };
  });

  return {
    hash, googleHash, gueltigerCode, aktuell, besitzVon, AYRIS_START,
    laden, ladenCode, existiert, hochladen, speichernSofort, setzen, loeschen, eintraege, alleSchreiben,
    amKonto, ayrisLesen, kontoSync, buchenSync, buchen, verdienen, bonusHolen, aufgabeHolen,
    adventOeffnen, ladenKaufen,
  };
};
