// =============================================================
//  Feldzug – Strategie mit Gebieten, Truppen und Würfeln (eigenes Spiel im Stil der Eroberungsspiele)
//  Zug: Verstärken → Angreifen (Angreifer bis 3, Verteidiger bis 2 Würfel, Gleichstand hält der
//  Verteidiger) → einmal Truppen verschieben. Wer erobert, zieht eine Karte; 3er-Sets bringen Truppen.
//  Siegziele: Welteroberung, geheime Mission oder Rundenlimit (Punkte).
//  Regeln wie im klassischen Brettspiel: Gebiete werden verteilt, Starttruppen reihum einzeln gesetzt,
//  Gebietskarten (Symbol + Gebiet, 2 Joker) mit +2 für ein eigenes Gebiet auf einer getauschten Karte,
//  Pflichttausch ab 5 Karten, Karten des Ausgelöschten übernehmen (ab 6 sofort tauschen),
//  zu zweit mit neutraler Armee.
// =============================================================
const crypto = require("crypto");
const { tf } = require("./tempo");
const { KARTEN } = require("../daten/feldzug/karten");

const zufall = (n) => crypto.randomInt(n);
const wuerfel = () => 1 + zufall(6);
const FARBEN = ["#e5484d", "#3e8ef7", "#30a46c", "#f5c542", "#9b6bdf", "#f08c3a"];
const SYMBOLE = ["⚔️", "🐎", "💣", "⭐"]; // Soldat, Reiter, Kanone, Joker
const BOT_NAMEN = [["General Grimm", "🎖️"], ["Feldmarschall Fuchs", "🦊"], ["Kaiserin Kralle", "🦅"], ["Hauptmann Hai", "🦈"], ["Baronin Bär", "🐻"], ["Ritter Rost", "🤖"]];
const BONUS_STEIGEND = [4, 6, 8, 10, 12, 15];
const START_TRUPPEN = { 2: 40, 3: 35, 4: 30, 5: 25, 6: 20 }; // je Spieler, für 42 Gebiete (wird an die Kartengröße angepasst)
const NEUTRAL = "neutral";
const misch = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = zufall(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MAX_ZUEGE = 400; // Sicherheitsnetz gegen Endlosspiele

const einst = (raum) => raum.einstellungen.feldzug;
const karteVon = (d) => KARTEN[d.karte];
const geb = (d, id) => karteVon(d).gebiete.find((g) => g.id === id);
const besitz = (d, pid) => Object.keys(d.gebiete).filter((g) => d.gebiete[g].b === pid);
const imSpiel = (d) => d.reihenfolge.filter((id) => !d.raus.includes(id));
const istBot = (d, id) => d.bots.some((b) => b.id === id) || d.vertreten.includes(id);
const name = (raum, id) => raum.spieler[id]?.name || raum.daten.bots.find((b) => b.id === id)?.name || "?";

function kontinentBonus(d, pid) {
  const k = karteVon(d);
  let bonus = 0;
  const liste = [];
  for (const [kid, kont] of Object.entries(k.kontinente)) {
    const alle = k.gebiete.filter((g) => g.kontinent === kid);
    if (alle.every((g) => d.gebiete[g.id].b === pid)) { bonus += kont.bonus; liste.push(kid); }
  }
  return { bonus, liste };
}
function verstaerkung(d, pid) {
  return Math.max(3, Math.floor(besitz(d, pid).length / 3)) + kontinentBonus(d, pid).bonus;
}
// Karten sind { g: Gebiet oder null (Joker), s: Symbol 0–2 oder 3 = Joker }
const sym = (k) => (typeof k === "object" && k ? k.s : k);
function setWert(d, karten) {
  // gültiges Set? 3 gleiche, 3 verschiedene, Joker ersetzt alles
  if (karten.length !== 3) return 0;
  karten = karten.map(sym);
  const ohne = karten.filter((k) => k !== 3);
  const gleich = new Set(ohne).size <= 1;
  const verschieden = new Set(ohne).size === ohne.length;
  if (!gleich && !verschieden) return 0;
  if (d.kartenBonus === "fest") {
    if (ohne.length && new Set(ohne).size === 1 && ohne.length === 3) return [4, 6, 8][ohne[0]];
    return 10;
  }
  return d.tausch < BONUS_STEIGEND.length ? BONUS_STEIGEND[d.tausch] : 15 + 5 * (d.tausch - BONUS_STEIGEND.length + 1);
}
function bestesSet(d, hand) {
  // Index-Kombination mit gültigem Set (bevorzugt ohne Joker)
  let best = null;
  for (let a = 0; a < hand.length; a++) for (let b = a + 1; b < hand.length; b++) for (let c = b + 1; c < hand.length; c++) {
    const s = [hand[a], hand[b], hand[c]];
    if (setWert(d, s)) { const j = s.filter((x) => sym(x) === 3).length; if (!best || j < best.j) best = { idx: [a, b, c], j }; }
  }
  return best?.idx || null;
}
// Verbunden über eigene Gebiete?
function verbunden(d, pid, von, nach) {
  const k = karteVon(d), offen = [von], gesehen = new Set([von]);
  while (offen.length) {
    const x = offen.pop();
    if (x === nach) return true;
    for (const n of geb(d, x).nachbarn) if (!gesehen.has(n) && d.gebiete[n].b === pid) { gesehen.add(n); offen.push(n); }
  }
  return false;
}

// ---------- Missionen ----------
const gebieteZiel = (k) => Math.ceil(k.gebiete.length * (k.gebiete.length < 20 ? 0.75 : 0.6));
function missionVergeben(d) {
  const k = karteVon(d);
  // Weltkarte: klassische Geheimaufträge
  if (["na", "sa", "eu", "af", "as", "oz"].every((x) => k.kontinente[x])) {
    const n = k.gebiete.length, viel = Math.round((n * 24) / 42), zwei = Math.round((n * 18) / 42);
    const stapel = misch([
      { typ: "gebiete", ziel: viel }, { typ: "gebiete", ziel: zwei, min: 2 },
      { typ: "kontinente", ziel: ["na", "af"] }, { typ: "kontinente", ziel: ["na", "oz"] }, { typ: "kontinente", ziel: ["as", "sa"] }, { typ: "kontinente", ziel: ["as", "af"] },
      { typ: "kontinente", ziel: ["eu", "sa"], plus: 1 }, { typ: "kontinente", ziel: ["eu", "oz"], plus: 1 },
      ...imSpiel(d).map((x) => ({ typ: "vernichten", ziel: x })),
    ]);
    d.missionen = {};
    for (const pid of imSpiel(d)) {
      let m = stapel.pop();
      if (m.typ === "vernichten" && m.ziel === pid) m = { typ: "gebiete", ziel: viel }; // eigene Farbe gezogen → 24er-Auftrag
      d.missionen[pid] = m;
    }
    return;
  }
  const konts = Object.keys(k.kontinente);
  const spieler = imSpiel(d);
  d.missionen = {};
  for (const pid of spieler) {
    const r = zufall(3);
    const andere = spieler.filter((x) => x !== pid);
    if (r === 0 && andere.length >= 2) d.missionen[pid] = { typ: "vernichten", ziel: andere[zufall(andere.length)] };
    else if (r === 1 && konts.length >= 3) {
      const a = konts[zufall(konts.length)];
      let b = konts[zufall(konts.length)];
      while (b === a) b = konts[zufall(konts.length)];
      d.missionen[pid] = { typ: "kontinente", ziel: [a, b] };
    } else d.missionen[pid] = { typ: "gebiete", ziel: gebieteZiel(k) };
  }
}
function missionText(raum, m) {
  const d = raum.daten, k = karteVon(d);
  if (!m) return "";
  if (m.typ === "vernichten") return `Vernichte ${name(raum, m.ziel)}. (Ist das schon passiert, reichen ${gebieteZiel(k)} Gebiete.)`;
  if (m.typ === "kontinente") return `Erobere ${m.ziel.map((x) => k.kontinente[x].name).join(" und ")} vollständig${m.plus ? " – und dazu einen weiteren Kontinent deiner Wahl" : ""}.`;
  if (m.min) return `Besitze ${m.ziel} Gebiete mit jeweils mindestens ${m.min} Truppen.`;
  return `Besitze ${m.ziel} Gebiete gleichzeitig.`;
}
function missionErfuellt(d, pid) {
  const m = d.missionen?.[pid];
  if (!m) return false;
  const k = karteVon(d);
  if (m.typ === "vernichten") {
    if (d.raus.includes(m.ziel)) return d.vernichtetVon[m.ziel] === pid || besitz(d, pid).length >= gebieteZiel(k);
    return false;
  }
  const komplett = (kid) => k.gebiete.filter((g) => g.kontinent === kid).every((g) => d.gebiete[g.id].b === pid);
  if (m.typ === "kontinente") return m.ziel.every(komplett) && Object.keys(k.kontinente).filter((x) => !m.ziel.includes(x) && komplett(x)).length >= (m.plus || 0);
  if (m.min) return besitz(d, pid).filter((g) => d.gebiete[g].t >= m.min).length >= m.ziel;
  return besitz(d, pid).length >= m.ziel;
}
function missionenSenden(raum, ctx) {
  const d = raum.daten;
  if (d.ziel !== "mission" || !d.missionen) return; // Missionen gibt es erst nach der Startaufstellung
  for (const pid of d.reihenfolge) if (raum.spieler[pid]) ctx.privat(raum, pid, "feldzug:mission", { text: missionText(raum, d.missionen[pid]), erfuellt: missionErfuellt(d, pid) });
}

// ---------- Startaufstellung: reihum je 1 Truppe (Original), frei (alle gleichzeitig) oder zufällig ----------
const aufstellungOffen = (d) => d.reihenfolge.filter((id) => (d.start[id] || 0) > 0);
function zufallSetzen(d, pid, n) {
  // bevorzugt Grenzgebiete (auch für Neutral und Zeitablauf)
  const meine = besitz(d, pid);
  for (let i = 0; i < n; i++) {
    const front = meine.filter((g) => geb(d, g).nachbarn.some((x) => d.gebiete[x].b !== pid));
    const l = front.length && zufall(4) ? front : meine;
    d.gebiete[l[zufall(l.length)]].t++;
  }
}
function aufstellenWeiter(raum, ctx) {
  const d = raum.daten;
  clearTimeout(d.uhr); clearTimeout(d.botTimer);
  const offen = aufstellungOffen(d);
  if (!offen.length) return aufstellenEnde(raum, ctx);
  if (d.aufstellung === "frei") {
    // Computer setzen sofort alles, Menschen in Ruhe (mit Zeitlimit)
    for (const id of offen) if (istBot(d, id)) { while (d.start[id] > 0) { d.gebiete[botZiel(d, id, einst(raum).stufe || "mittel")].t++; d.start[id]--; } }
    if (!aufstellungOffen(d).length) return aufstellenEnde(raum, ctx);
    const sek = einst(raum).sekunden;
    d.endetUm = sek ? Date.now() + sek * 1000 * tf(raum) : null;
    if (sek) d.uhr = setTimeout(() => { for (const id of aufstellungOffen(d)) { zufallSetzen(d, id, d.start[id]); d.start[id] = 0; } aufstellenEnde(raum, ctx); }, sek * 1000 * tf(raum));
    return sende(raum, ctx);
  }
  // reihum: der Nächste mit Truppen übrig
  const i = d.reihenfolge.indexOf(d.dran);
  for (let k = 1; k <= d.reihenfolge.length; k++) { const id = d.reihenfolge[(i + k) % d.reihenfolge.length]; if (d.start[id] > 0) { d.dran = id; break; } }
  d.endetUm = null;
  const nr = ++d.zugNr;
  if (istBot(d, d.dran)) {
    d.botTimer = setTimeout(() => { if (d.zugNr !== nr || d.phase !== "aufstellen") return; d.gebiete[botZiel(d, d.dran, einst(raum).stufe || "mittel")].t++; d.start[d.dran]--; aufstellenWeiter(raum, ctx); }, 220 * tf(raum));
  } else {
    const ms = (einst(raum).sekunden ? 20000 : 60000) * tf(raum);
    // kein Zeitbalken pro einzelner Truppe (er würde bei jedem Setzen neu starten und flackern); die Uhr läuft nur im Hintergrund
    d.uhr = setTimeout(() => { if (d.zugNr !== nr || d.phase !== "aufstellen") return; zufallSetzen(d, d.dran, 1); d.start[d.dran]--; aufstellenWeiter(raum, ctx); }, ms);
  }
  sende(raum, ctx);
}
function aufstellenEnde(raum, ctx) {
  const d = raum.daten;
  clearTimeout(d.uhr);
  d.phase = "verstaerken"; d.endetUm = null;
  d.dran = d.reihenfolge[0];
  if (d.ziel === "mission") { missionVergeben(d); missionenSenden(raum, ctx); }
  zugStarten(raum, ctx);
}

// ---------- Ablauf ----------
function zugStarten(raum, ctx) {
  const d = raum.daten;
  if (d.phase === "ende") return;
  if (++d.zuege > MAX_ZUEGE) return ende(raum, ctx, null, "limit");
  d.phase = "verstaerken";
  d.reserve = verstaerkung(d, d.dran);
  d.erobert = false; d.verschoben = false; d.nachruecken = null;
  d.gesetzt = []; d.gekaempft = false; // für „Rückgängig“: nur bis zum ersten Würfeln
  d.zugNr++;
  const kb = kontinentBonus(d, d.dran);
  d.meldung = { typ: "zug", id: d.dran, reserve: d.reserve, kontinente: kb.liste, nr: d.zugNr };
  uhrStellen(raum, ctx);
  sende(raum, ctx);
  if (istBot(d, d.dran)) botPlanen(raum, ctx);
}
function uhrStellen(raum, ctx) {
  const d = raum.daten;
  clearTimeout(d.uhr);
  d.endetUm = null;
  const sek = einst(raum).sekunden;
  if (!sek || istBot(d, d.dran)) return;
  d.endetUm = Date.now() + sek * 1000 * tf(raum);
  const nr = d.zugNr;
  d.uhr = setTimeout(() => {
    if (d.zugNr !== nr || d.phase === "ende") return;
    // Zeit abgelaufen: Rest automatisch erledigen (Truppen setzen, Zug beenden)
    autoBeenden(raum, ctx);
  }, sek * 1000 * tf(raum));
}
function autoBeenden(raum, ctx) {
  const d = raum.daten, pid = d.dran;
  if (d.phase === "verstaerken") {
    while ((d.karten[pid] || []).length >= 5) { const idx = bestesSet(d, d.karten[pid]); if (!idx || tauschen(raum, pid, idx)) break; }
    while (d.reserve > 0) { const ziel = botZiel(d, pid, "mittel"); d.gebiete[ziel].t += d.reserve; d.reserve = 0; }
  }
  if (d.phase === "nachruecken") nachruecken(raum, pid, d.nachruecken.max, ctx, true);
  zugEnde(raum, ctx);
}
function zugEnde(raum, ctx) {
  const d = raum.daten;
  if (d.phase === "ende") return;
  clearTimeout(d.uhr);
  if (d.erobert) { const k = karteZiehen(d); if (k) (d.karten[d.dran] ||= []).push(k); }
  if (d.ziel === "mission" && missionErfuellt(d, d.dran)) return ende(raum, ctx, d.dran, "mission");
  const ids = imSpiel(d);
  const i = ids.indexOf(d.dran);
  const naechster = ids[(i + 1) % ids.length];
  if (d.reihenfolge.indexOf(naechster) <= d.reihenfolge.indexOf(d.dran)) {
    d.runde++;
    if (d.ziel === "runden" && d.runde > einst(raum).runden) return ende(raum, ctx, null, "runden");
  }
  d.dran = naechster;
  zugStarten(raum, ctx);
}
function tauschen(raum, pid, idx) {
  const d = raum.daten, hand = d.karten[pid] || [];
  if (!Array.isArray(idx) || idx.length !== 3 || new Set(idx).size !== 3 || idx.some((i) => !Number.isInteger(i) || i < 0 || i >= hand.length)) return "Wähle drei Karten.";
  const karten = idx.map((i) => hand[i]);
  const wert = setWert(d, karten);
  if (!wert) return "Das ist kein gültiges Set (3 gleiche oder 3 verschiedene).";
  d.karten[pid] = hand.filter((_, i) => !idx.includes(i));
  d.ablage.push(...karten);
  d.reserve += wert; d.tausch++;
  // +2 Truppen direkt auf ein eigenes Gebiet, das auf einer der Karten abgebildet ist
  const eigen = karten.find((k) => k?.g && d.gebiete[k.g]?.b === pid);
  if (eigen) d.gebiete[eigen.g].t += 2;
  d.meldung = { typ: "tausch", id: pid, wert, bonusGebiet: eigen?.g || null, nr: ++d.meldNr };
  return null;
}
// Karte vom Stapel ziehen (leer → Ablage mischen)
function karteZiehen(d) {
  if (!d.stapel.length && d.ablage.length) { d.stapel = misch(d.ablage); d.ablage = []; }
  return d.stapel.pop() || null;
}
// Handkarten sind geheim: jeder bekommt nur seine eigenen
function kartenSenden(raum, ctx) {
  const d = raum.daten;
  if (!d?.karten) return;
  for (const pid of d.reihenfolge) if (raum.spieler[pid]) ctx.privat(raum, pid, "feldzug:karten", { hand: d.karten[pid] || [] });
}
function sende(raum, ctx) { ctx.sende(raum); kartenSenden(raum, ctx); }
// halt: Blitz hört auf, sobald im Angriffsgebiet nur noch so viele Truppen stehen (Standard 1 = bis zum Schluss)
function kampf(raum, pid, von, nach, blitz, anzahl, halt = 1) {
  const d = raum.daten;
  const A = d.gebiete[von], V = d.gebiete[nach];
  d.gekaempft = true;
  const ergebnis = { nr: ++d.kampfNr, von, nach, angreifer: pid, verteidiger: V.b, runden: [], verlusteA: 0, verlusteV: 0, erobert: false, blitz: !!blitz };
  let letzteWuerfel = 1;
  do {
    const a = Math.max(1, Math.min(3, A.t - 1, anzahl || 3));
    const v = Math.min(2, V.t);
    const wa = Array.from({ length: a }, wuerfel).sort((x, y) => y - x);
    const wv = Array.from({ length: v }, wuerfel).sort((x, y) => y - x);
    let la = 0, lv = 0;
    for (let i = 0; i < Math.min(a, v); i++) { if (wa[i] > wv[i]) lv++; else la++; }
    A.t -= la; V.t -= lv;
    ergebnis.verlusteA += la; ergebnis.verlusteV += lv;
    if (ergebnis.runden.length < 30) ergebnis.runden.push({ wa, wv, la, lv });
    letzteWuerfel = a;
    const st = (d.stat[pid] ||= {}); st.wuerfe = (st.wuerfe || 0) + 1; st.sechsen = (st.sechsen || 0) + wa.filter((x) => x === 6).length;
  } while (blitz && V.t > 0 && A.t > Math.max(1, halt));
  ergebnis.gestoppt = blitz && V.t > 0 && A.t > 1; // Blitz an der Haltemarke angehalten
  (d.stat[pid] ||= {}).verluste = (d.stat[pid].verluste || 0) + ergebnis.verlusteA;
  if (V.b) (d.stat[V.b] ||= {}).verluste = (d.stat[V.b].verluste || 0) + ergebnis.verlusteV;
  if (V.t <= 0) {
    const alter = V.b;
    V.b = pid; V.t = 0;
    ergebnis.erobert = true;
    d.erobert = true;
    d.stat[pid].eroberungen = (d.stat[pid].eroberungen || 0) + 1;
    // Nachrücken: mindestens so viele wie Würfel, höchstens alle bis auf eine
    const min = Math.min(letzteWuerfel, A.t - 1), max = A.t - 1;
    A.t -= min; V.t = min;
    d.nachruecken = { von, nach, min, max: max, extra: max - min };
    // Ausgelöscht?
    if (alter && !besitz(d, alter).length) {
      d.raus.push(alter);
      d.vernichtetVon[alter] = pid;
      d.platz.unshift(alter);
      (d.karten[pid] ||= []).push(...(d.karten[alter] || []));
      d.karten[alter] = [];
      ergebnis.vernichtet = alter;
      if (d.karten[pid].length >= 6) d.pflichtTausch = true;
      d.stat[pid].vernichtet = (d.stat[pid].vernichtet || 0) + 1;
    }
  }
  d.kampf = ergebnis;
  return ergebnis;
}
function nachruecken(raum, pid, n, ctx, still) {
  const d = raum.daten, nr = d.nachruecken;
  if (!nr) return;
  const extra = Math.max(0, Math.min(nr.extra, Math.floor(+n || 0) - nr.min));
  d.gebiete[nr.von].t -= extra; d.gebiete[nr.nach].t += extra;
  d.nachruecken = null;
  d.phase = "angriff";
  if (!still) sende(raum, ctx);
}
function siegPruefen(raum, ctx) {
  const d = raum.daten;
  const ids = imSpiel(d);
  if (ids.length === 1) { ende(raum, ctx, ids[0], "welt"); return true; }
  if (d.ziel === "mission" && missionErfuellt(d, d.dran)) { ende(raum, ctx, d.dran, "mission"); return true; }
  return false;
}
function ende(raum, ctx, sieger, grund = "welt") {
  const d = raum.daten;
  clearTimeout(d.uhr); clearTimeout(d.botTimer);
  d.phase = "ende"; d.dran = null; d.endetUm = null;
  const k = karteVon(d);
  // Punkte: Gebiete × 10 + Kontinent-Boni × 10, Sieger +1000; Ausgeschiedene nach Reihenfolge
  const punkte = {};
  for (const pid of d.reihenfolge) {
    const g = besitz(d, pid).length;
    punkte[pid] = d.raus.includes(pid) ? d.raus.indexOf(pid) + 1 : g * 10 + kontinentBonus(d, pid).bonus * 10 + 50;
  }
  if (!sieger) sieger = Object.entries(punkte).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (sieger) punkte[sieger] += 1000;
  d.punkte = punkte; d.sieger = sieger; d.grund = grund;
  d.missionenOffen = d.ziel === "mission" ? Object.fromEntries(Object.entries(d.missionen).map(([pid, m]) => [pid, missionText(raum, m)])) : null;
  for (const s of Object.values(raum.spieler)) if (punkte[s.id] != null) s.punkte = punkte[s.id];
  d.auszeichnungen = auszeichnungen(raum);
  sende(raum, ctx);
}
function auszeichnungen(raum) {
  const d = raum.daten, l = [];
  const best = (f) => Object.entries(d.stat).filter(([, s]) => f(s) > 0).sort((a, b) => f(b[1]) - f(a[1]))[0];
  const e = best((s) => s.eroberungen || 0); if (e) l.push({ id: e[0], icon: "🚩", titel: "Feldherr", text: `${e[1].eroberungen} Gebiete erobert` });
  const v = best((s) => s.vernichtet || 0); if (v) l.push({ id: v[0], icon: "💀", titel: "Vernichter", text: `${v[1].vernichtet} Gegner ausgelöscht` });
  const p = best((s) => (s.verluste || 0)); if (p) l.push({ id: p[0], icon: "🎲", titel: "Würfelpech", text: `${p[1].verluste} Truppen verloren` });
  const sx = best((s) => (s.wuerfe >= 5 ? (s.sechsen || 0) / s.wuerfe : 0)); if (sx) l.push({ id: sx[0], icon: "🍀", titel: "Glückswürfel", text: `${sx[1].sechsen} Sechsen gewürfelt` });
  return l.map((a) => ({ ...a, spieler: [a.id], name: name(raum, a.id) }));
}

// ---------- Computer-Gegner ----------
function feindDruck(d, pid, gid) {
  return geb(d, gid).nachbarn.reduce((a, n) => a + (d.gebiete[n].b !== pid ? d.gebiete[n].t : 0), 0);
}
function zielKontinent(d, pid) {
  // Kontinent mit dem höchsten eigenen Anteil (noch nicht komplett)
  const k = karteVon(d);
  let best = null;
  for (const kid of Object.keys(k.kontinente)) {
    const alle = k.gebiete.filter((g) => g.kontinent === kid);
    const meine = alle.filter((g) => d.gebiete[g.id].b === pid).length;
    const anteil = meine / alle.length + k.kontinente[kid].bonus * 0.02;
    if (meine < alle.length && (!best || anteil > best.anteil)) best = { kid, anteil };
  }
  return best?.kid;
}
function botZiel(d, pid, stufe) {
  const meine = besitz(d, pid);
  const front = meine.filter((g) => geb(d, g).nachbarn.some((n) => d.gebiete[n].b !== pid));
  const liste = front.length ? front : meine;
  if (stufe === "einfach") return liste[zufall(liste.length)];
  const zk = zielKontinent(d, pid);
  let best = null;
  for (const g of liste) {
    const druck = feindDruck(d, pid, g);
    let wert = druck - d.gebiete[g].t * 0.6;
    if (stufe === "schwer" && geb(d, g).kontinent === zk) wert += 6;
    // schwache Nachbarn = Angriffschance
    const schwach = geb(d, g).nachbarn.filter((n) => d.gebiete[n].b !== pid && d.gebiete[n].t <= 2).length;
    wert += schwach * 2;
    if (!best || wert > best.wert) best = { g, wert };
  }
  return best.g;
}
function botPlanen(raum, ctx) {
  const d = raum.daten;
  clearTimeout(d.botTimer);
  const pid = d.dran, nr = d.zugNr;
  const stufe = einst(raum).stufe || "mittel";
  const warte = (ms, fn) => { d.botTimer = setTimeout(() => { if (d.zugNr === nr && d.dran === pid && d.phase !== "ende") fn(); }, ms * tf(raum)); };
  // 1. Verstärken
  warte(900, () => {
    while ((d.karten[pid] || []).length >= 3) {
      const idx = bestesSet(d, d.karten[pid]);
      if (!idx || (stufe === "einfach" && d.karten[pid].length < 5) || (d.karten[pid].length < 5 && d.tausch > 0 && stufe === "mittel" && zufall(2))) break;
      if (tauschen(raum, pid, idx)) break;
    }
    const ziel = botZiel(d, pid, stufe);
    d.gebiete[ziel].t += d.reserve;
    d.meldung = { typ: "setzen", id: pid, g: ziel, n: d.reserve, nr: ++d.meldNr };
    d.reserve = 0;
    d.phase = "angriff";
    sende(raum, ctx);
    let angriffe = 0;
    const angreifen = () => {
      const plan = botAngriff(d, pid, stufe, angriffe);
      if (!plan) return warte(900, verschieben);
      angriffe++;
      kampf(raum, pid, plan.von, plan.nach, true);
      if (d.nachruecken) {
        // Nachrücken: Alles nach vorne, wenn das alte Gebiet sicher ist, sonst die Hälfte
        const sicher = feindDruck(d, pid, plan.von) === 0;
        nachruecken(raum, pid, sicher ? d.nachruecken.max : Math.ceil((d.nachruecken.min + d.nachruecken.max) / 2), ctx, true);
      }
      if (d.pflichtTausch) {
        while ((d.karten[pid] || []).length >= 5) { const idx = bestesSet(d, d.karten[pid]); if (!idx || tauschen(raum, pid, idx)) break; }
        if (d.reserve > 0) { d.gebiete[botZiel(d, pid, stufe)].t += d.reserve; d.reserve = 0; }
        d.pflichtTausch = false; d.phase = "angriff";
      }
      sende(raum, ctx);
      if (siegPruefen(raum, ctx)) return;
      warte(d.kampf.erobert ? 2600 : 2000, angreifen);
    };
    const verschieben = () => {
      const zug = botVerschieben(d, pid);
      if (zug) { d.gebiete[zug.von].t -= zug.n; d.gebiete[zug.nach].t += zug.n; d.meldung = { typ: "verschieben", id: pid, ...zug, nr: ++d.meldNr }; sende(raum, ctx); }
      warte(zug ? 1200 : 300, () => zugEnde(raum, ctx));
    };
    warte(1100, angreifen);
  });
}
function botAngriff(d, pid, stufe, anzahl) {
  const grenze = stufe === "einfach" ? 4 : stufe === "mittel" ? 10 : 25;
  const dabei = d.reihenfolge.filter((x) => !d.raus.includes(x)).length;
  if (anzahl >= grenze) return null;
  const zk = zielKontinent(d, pid);
  const k = karteVon(d);
  const staerkster = imSpiel(d).filter((x) => x !== pid).sort((a, b) => besitz(d, b).length - besitz(d, a).length)[0];
  let best = null;
  for (const von of besitz(d, pid)) {
    const A = d.gebiete[von].t;
    if (A < 3) continue;
    for (const nach of geb(d, von).nachbarn) {
      const V = d.gebiete[nach];
      if (V.b === pid) continue;
      const verh = (A - 1) / Math.max(1, V.t);
      // Je länger die Partie, desto mutiger (verhindert Stellungskriege)
      const mut = Math.max(0.55, 1 - (d.runde - 1) * 0.03);
      const noetig = (stufe === "einfach" ? 1.2 : stufe === "mittel" ? 1.5 : 1.35) * mut;
      if (verh < noetig) continue;
      let wert = verh;
      if (geb(d, nach).kontinent === zk) wert += stufe === "einfach" ? 0 : 1.5;
      if (V.b && besitz(d, V.b).length <= 2) wert += 2; // Gegner fast raus
      // Fremden Kontinent aufbrechen (nimmt dem Gegner den Bonus) – wie echte Spieler es tun
      if (V.b && stufe !== "einfach" && kontinentBonus(d, V.b).liste.includes(geb(d, nach).kontinent)) wert += 1.2 + k.kontinente[geb(d, nach).kontinent].bonus * 0.15;
      // Den Stärksten bremsen
      if (V.b && V.b === staerkster && stufe === "schwer") wert += 0.6;
      if (dabei === 2 && d.runde > 8) wert += 0.5; // Endkampf: dranbleiben
      if (stufe === "schwer" && d.ziel === "mission" && d.missionen?.[pid]?.typ === "vernichten" && d.missionen[pid].ziel === V.b) wert += 3;
      if (stufe === "einfach") wert += Math.random() * 2;
      if (!best || wert > best.wert) best = { von, nach, wert };
    }
  }
  return best;
}
function botVerschieben(d, pid) {
  const meine = besitz(d, pid);
  const innen = meine.filter((g) => feindDruck(d, pid, g) === 0 && d.gebiete[g].t > 1).sort((a, b) => d.gebiete[b].t - d.gebiete[a].t);
  if (!innen.length) return null;
  const von = innen[0];
  const front = meine.filter((g) => feindDruck(d, pid, g) > 0 && verbunden(d, pid, von, g)).sort((a, b) => feindDruck(d, pid, b) - d.gebiete[b].t - (feindDruck(d, pid, a) - d.gebiete[a].t));
  if (!front.length) return null;
  return { von, nach: front[0], n: d.gebiete[von].t - 1 };
}

// =============================================================
module.exports = {
  meta: () => ({
    // Umriss-Karten (Welt) schicken ihre Umrisse nicht mit, der Browser lädt sie bei Bedarf (/feldzug/<id>.json)
    karten: Object.values(KARTEN).map((k) => ({ id: k.id, name: k.name, text: k.text, quelle: k.quelle, spieler: k.spieler, breite: k.breite, hoehe: k.hoehe, kontinente: k.kontinente, seewege: k.seewege, form: k.form || "raster",
      gebiete: k.form === "umriss" ? k.gebiete.map(({ umriss, ...g }) => g) : k.gebiete })),
    farben: FARBEN, symbole: SYMBOLE,
  }),
  standardEinstellungen: () => ({ karte: KARTEN.welt ? "welt" : "deutschland", bots: 2, ziel: "mission", runden: 12, kartenBonus: "steigend", sekunden: 120, stufe: "mittel", aufstellung: "reihum", neutral: true }),
  einstellungenSetzen(alt, e) {
    const n = { ...alt };
    if (KARTEN[e.karte]) n.karte = e.karte;
    if ([0, 1, 2, 3, 4, 5].includes(e.bots)) n.bots = e.bots;
    if (["welt", "mission", "runden"].includes(e.ziel)) n.ziel = e.ziel;
    if ([6, 8, 12, 16, 20].includes(e.runden)) n.runden = e.runden;
    if (["steigend", "fest"].includes(e.kartenBonus)) n.kartenBonus = e.kartenBonus;
    if ([0, 60, 120, 180].includes(e.sekunden)) n.sekunden = e.sekunden;
    if (["reihum", "frei", "zufall"].includes(e.aufstellung)) n.aufstellung = e.aufstellung;
    if (typeof e.neutral === "boolean") n.neutral = e.neutral;
    return n;
  },
  starten(raum, ctx) {
    const e = einst(raum);
    const k = KARTEN[e.karte];
    const menschen = Object.values(raum.spieler).filter((s) => s.online && !s.zuschauer);
    const maxSpieler = Math.min(6, Math.floor(k.gebiete.length / 3));
    if (menschen.length > maxSpieler) return `Auf „${k.name}“ passen höchstens ${maxSpieler} Spieler.`;
    let anzBots = Math.min(e.bots, maxSpieler - menschen.length);
    if (menschen.length + anzBots < 2) anzBots = 1;
    const mitNeutral = menschen.length + anzBots === 2 && e.neutral !== false;
    const bots = BOT_NAMEN.slice(0, anzBots).map(([n, a], i) => ({ id: "bot" + (i + 1), name: n, avatar: a }));
    const ids = [...menschen.map((s) => s.id), ...bots.map((b) => b.id)];
    for (let i = ids.length - 1; i > 0; i--) { const j = zufall(i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const d = (raum.daten = {
      karte: k.id, ziel: e.ziel, kartenBonus: e.kartenBonus, reihenfolge: ids, bots, vertreten: [], raus: [], platz: [], vernichtetVon: {},
      farben: Object.fromEntries([...ids.map((id, i) => [id, FARBEN[i]]), [NEUTRAL, "#9a9a9a"]]), gebiete: {}, karten: {}, tausch: 0, stat: {},
      phase: "aufstellen", aufstellung: e.aufstellung || "reihum", start: {}, neutral: mitNeutral ? NEUTRAL : null,
      stapel: [], ablage: [], pflichtTausch: false,
      dran: ids[ids.length - 1], reserve: 0, runde: 1, zuege: 0, zugNr: 0, kampfNr: 0, meldNr: 0, kampf: null, meldung: null, nachruecken: null,
    });
    // Kartenstapel: jedes Gebiet eine Karte (Soldat, Reiter, Kanone gleich verteilt) + 2 Joker
    d.stapel = misch([...misch(k.gebiete.map((g) => g.id)).map((g, i) => ({ g, s: i % 3 })), { g: null, s: 3 }, { g: null, s: 3 }]);
    // Gebiete reihum verteilen (zu zweit bekommt die neutrale Armee ein Drittel)
    const besitzer = mitNeutral ? [...ids, NEUTRAL] : ids;
    misch(k.gebiete.map((g) => g.id)).forEach((g, i) => (d.gebiete[g] = { b: besitzer[i % besitzer.length], t: 1 }));
    // Starttruppen wie im Original (2: 40, 3: 35, 4: 30, 5: 25, 6: 20), an die Kartengröße angepasst
    const proSpieler = Math.max(Math.ceil(k.gebiete.length / besitzer.length) + 2, Math.round((START_TRUPPEN[ids.length] * k.gebiete.length) / 42));
    for (const pid of besitzer) d.start[pid] = Math.max(0, proSpieler - besitz(d, pid).length);
    if (mitNeutral) { zufallSetzen(d, NEUTRAL, d.start[NEUTRAL]); delete d.start[NEUTRAL]; }
    for (const s of Object.values(raum.spieler)) { s.punkte = 0; }
    if (d.aufstellung === "zufall") { for (const pid of ids) { zufallSetzen(d, pid, d.start[pid]); d.start[pid] = 0; } return aufstellenEnde(raum, ctx); }
    aufstellenWeiter(raum, ctx);
  },
  beenden(raum) { const d = raum.daten; if (d) { clearTimeout(d.uhr); clearTimeout(d.botTimer); } },
  istVorbei: (raum) => raum.daten?.phase === "ende",
  aktion(raum, { spielerId: pid }, typ, x, ctx) {
    const d = raum.daten;
    if (!d || d.phase === "ende") return;
    if (typ === "mission") return missionenSenden(raum, ctx);
    if (typ === "karten") return kartenSenden(raum, ctx);
    // Startaufstellung
    if (d.phase === "aufstellen") {
      if (typ !== "setzen" || !(d.start[pid] > 0)) return;
      const id = typeof x?.g === "string" && d.gebiete[x.g] ? x.g : null;
      if (!id || d.gebiete[id].b !== pid) return "Setz Truppen nur in deine eigenen Gebiete.";
      if (d.aufstellung === "frei") {
        const m = Math.max(1, Math.min(d.start[pid], Math.floor(+x?.n || 1)));
        d.gebiete[id].t += m; d.start[pid] -= m;
        d.meldung = { typ: "setzen", id: pid, g: id, n: m, nr: ++d.meldNr };
        if (!aufstellungOffen(d).length) return aufstellenEnde(raum, ctx);
        return sende(raum, ctx);
      }
      if (d.dran !== pid) return "Warte, bis du dran bist.";
      d.gebiete[id].t++; d.start[pid]--;
      d.meldung = { typ: "setzen", id: pid, g: id, n: 1, nr: ++d.meldNr };
      return aufstellenWeiter(raum, ctx);
    }
    if (d.dran !== pid || istBot(d, pid)) return;
    const g = (id) => (typeof id === "string" && d.gebiete[id] ? id : null);
    if (typ === "tauschen") {
      if (d.phase !== "verstaerken") return "Karten tauschst du zu Beginn deines Zuges.";
      const f = tauschen(raum, pid, x);
      if (f) return f;
    } else if (typ === "setzen") {
      if (d.phase !== "verstaerken") return;
      if ((d.karten[pid] || []).length >= 5) return `Du hast ${d.karten[pid].length} Karten – tausch zuerst ein Set ein.`;
      const id = g(x?.g), n = Math.floor(+x?.n || 1);
      if (!id || d.gebiete[id].b !== pid) return "Setz Truppen nur in deine eigenen Gebiete.";
      const m = Math.max(1, Math.min(d.reserve, n));
      d.gebiete[id].t += m; d.reserve -= m;
      d.gesetzt.push({ g: id, n: m });
      d.meldung = { typ: "setzen", id: pid, g: id, n: m, nr: ++d.meldNr };
      if (d.reserve <= 0) { d.phase = "angriff"; d.pflichtTausch = false; }
    } else if (typ === "zurueck") {
      // Letztes Setzen zurücknehmen – geht nur, solange in diesem Zug noch nicht gewürfelt wurde
      if (d.gekaempft || !["verstaerken", "angriff"].includes(d.phase) || !d.gesetzt?.length) return "Rückgängig geht nur vor dem ersten Würfeln.";
      const l = d.gesetzt.pop();
      d.gebiete[l.g].t -= l.n; d.reserve += l.n;
      d.phase = "verstaerken";
      d.meldung = { typ: "zurueck", id: pid, g: l.g, n: l.n, nr: ++d.meldNr };
    } else if (typ === "angriff") {
      if (d.phase !== "angriff") return;
      const von = g(x?.von), nach = g(x?.nach);
      if (!von || !nach || d.gebiete[von].b !== pid || d.gebiete[nach].b === pid) return;
      if (!geb(d, von).nachbarn.includes(nach)) return "Diese Gebiete grenzen nicht aneinander.";
      if (d.gebiete[von].t < 2) return "Zum Angreifen brauchst du mindestens 2 Truppen.";
      const halt = Number.isInteger(x?.halt) ? Math.max(1, Math.min(d.gebiete[von].t - 1, x.halt)) : 1;
      kampf(raum, pid, von, nach, !!x?.blitz, [1, 2, 3].includes(x?.wuerfel) ? x.wuerfel : 3, halt);
      if (d.nachruecken) {
        d.phase = d.nachruecken.extra > 0 ? "nachruecken" : "angriff";
        if (d.phase === "angriff") d.nachruecken = null;
      }
      if (siegPruefen(raum, ctx)) return;
      // Gegner ausgelöscht und 6+ Karten: sofort tauschen und setzen (nach dem Nachrücken)
      if (d.pflichtTausch && d.phase === "angriff") d.phase = "verstaerken";
      missionenSenden(raum, ctx);
    } else if (typ === "nachruecken") {
      if (d.phase !== "nachruecken") return;
      nachruecken(raum, pid, x, ctx, true);
      if (d.pflichtTausch) d.phase = "verstaerken";
    } else if (typ === "weiter") {
      if (d.phase === "angriff") d.phase = "verschieben";
      else if (d.phase === "verschieben") return zugEnde(raum, ctx);
      else return;
    } else if (typ === "verschieben") {
      if (d.phase !== "verschieben" && d.phase !== "angriff") return;
      const von = g(x?.von), nach = g(x?.nach), n = Math.floor(+x?.n || 0);
      if (!von || !nach || von === nach || d.gebiete[von].b !== pid || d.gebiete[nach].b !== pid) return;
      if (n < 1 || n > d.gebiete[von].t - 1) return "Eine Truppe muss zurückbleiben.";
      if (!verbunden(d, pid, von, nach)) return "Die Gebiete sind nicht über eigenes Land verbunden.";
      d.gebiete[von].t -= n; d.gebiete[nach].t += n;
      d.meldung = { typ: "verschieben", id: pid, von, nach, n, nr: ++d.meldNr };
      return zugEnde(raum, ctx);
    } else return;
    sende(raum, ctx);
  },
  spielerWeg(raum, id, ctx) {
    const d = raum.daten;
    if (!d || d.phase === "ende" || !d.reihenfolge.includes(id)) return;
    if (!d.vertreten.includes(id)) d.vertreten.push(id);
    if (d.phase === "aufstellen") {
      if (d.aufstellung === "frei") { zufallSetzen(d, id, d.start[id] || 0); d.start[id] = 0; if (!aufstellungOffen(d).length) return aufstellenEnde(raum, ctx); return sende(raum, ctx); }
      if (d.dran === id) { zufallSetzen(d, id, 1); d.start[id]--; aufstellenWeiter(raum, ctx); }
      return;
    }
    if (d.dran === id) { clearTimeout(d.uhr); if (d.phase === "nachruecken") nachruecken(raum, id, d.nachruecken.max, ctx, true); if (d.phase === "verstaerken") botPlanen(raum, ctx); else zugEnde(raum, ctx); }
  },
  spielerZurueck(raum, id, ctx) {
    const d = raum.daten;
    if (!d) return;
    d.vertreten = d.vertreten.filter((x) => x !== id);
    missionenSenden(raum, ctx);
  },
  spielerInfo: () => ({}),
  ansicht(raum) {
    const d = raum.daten;
    return {
      phase: d.phase, karte: d.karte, ziel: d.ziel, dran: d.dran, reserve: d.reserve, runde: d.runde, maxRunden: d.ziel === "runden" ? einst(raum).runden : null,
      gebiete: d.gebiete, reihenfolge: d.reihenfolge, raus: d.raus, farben: d.farben, vertreten: d.vertreten,
      bots: d.bots.map((b) => ({ ...b, bot: true, online: true, punkte: d.punkte?.[b.id] ?? besitz(d, b.id).length })),
      kartenAnzahl: Object.fromEntries(d.reihenfolge.map((id) => [id, (d.karten[id] || []).length])),
      // Handkarten sind geheim (kommen per „feldzug:karten“), hier nur die Anzahl
      aufstellung: d.phase === "aufstellen" ? { art: d.aufstellung, offen: d.start } : null, neutral: d.neutral, pflichtTausch: !!d.pflichtTausch,
      stapel: d.stapel.length,
      naechsterTausch: setWert(d, [0, 0, 0]),
      kampf: d.kampf, meldung: d.meldung, nachruecken: d.nachruecken, erobert: d.erobert,
      rueckgaengig: !!d.gesetzt?.length && !d.gekaempft && ["verstaerken", "angriff"].includes(d.phase),
      truppen: Object.fromEntries(d.reihenfolge.map((id) => [id, besitz(d, id).reduce((a, g) => a + d.gebiete[g].t, 0)])),
      verstaerkung: Object.fromEntries(d.reihenfolge.map((id) => [id, verstaerkung(d, id)])),
      restMs: d.endetUm ? Math.max(0, d.endetUm - Date.now()) : 0,
      sieger: d.sieger || null, grund: d.grund || null, punkte: d.punkte || null, missionenOffen: d.missionenOffen || null, auszeichnungen: d.auszeichnungen || null,
    };
  },
  _intern: { setWert, verstaerkung, kontinentBonus, verbunden, missionErfuellt },
};
