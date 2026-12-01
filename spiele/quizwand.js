// =============================================================
//  Spiel-Modul: Quizwand
//  - Wand mit 6 Kategorien × 5 Fragen (100–500 Punkte, je höher desto schwerer)
//  - Spielweise „Reihum“ (Standard, wie am Spieltisch): Wer dran ist, wählt ein Feld und beantwortet die Frage;
//    danach ist immer der Nächste dran – egal ob richtig oder falsch.
//  - Spielweise „Buzzer“: Alle sehen die Frage, wer zuerst buzzert, antwortet.
//    Richtig: + Wert und man wählt weiter. Falsch: − Wert (abschaltbar), die anderen dürfen buzzern.
//  - Doppelt-Felder: Nur der Wähler antwortet und setzt vorher einen Einsatz.
//  - Finale: Alle mit Punkten setzen einen Einsatz auf eine letzte Frage.
//  - Wände: automatisch aus dem Fragenkatalog (Thema/Zufall, Ü18 abschaltbar) oder eigene Wand
//    (eigene Fragen mit oder ohne Auswahlantworten; freie Antworten werden tippfehler-tolerant verglichen).
// =============================================================
const Q = require("../daten/quiz/katalog");
const { tf } = require("./tempo");
const WERTE = [100, 200, 300, 400, 500];
const BOTS = [{ name: "Professor Quiz", avatar: "🦉" }, { name: "Robo-Rudi", avatar: "🤖" }, { name: "Lotti Luchs", avatar: "🦊" }];
const WAHL_MS = 20000, BUZZ_MS = 12000, ANTWORT_MS = 12000, REIHUM_MS = 25000, AUFLOESUNG_MS = 3000, EINSATZ_MS = 15000, FINALE_MS = 25000;
const einst = (raum) => raum.einstellungen.quizwand;
const mischen = Q.mischen;
const istBot = (d, id) => d.bots.some((b) => b.id === id);
const reihum = (raum) => einst(raum).modus !== "buzzer";
const WISSEN = { einfach: 0.55, mittel: 0.72, schwer: 0.88 };
const EIGENE = new Map(); let eigeneNr = 0;

const norm = (t) => String(t || "").toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
function aehnlich(a, b) {
  a = norm(a); b = norm(b);
  if (!a || !b) return false;
  if (a === b) return true;
  const lev = (x, y) => { let v = Array.from({ length: y.length + 1 }, (_, i) => i); for (let i = 1; i <= x.length; i++) { const n = [i]; for (let j = 1; j <= y.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); v = n; } return v[y.length]; };
  return lev(a, b) <= (b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0);
}

// ---------- Wand bauen ----------
function wandAusKatalog(e) {
  const kats = Q.ALLE_KATEGORIEN.filter((k) => (e.ue18 !== false || !k.ue18) && !["flaggen", "umrisse", "hauptstaedte", "emoji"].includes(k.id));
  let gewaehlt = e.thema && e.thema !== "zufall" ? kats.filter((k) => k.id === e.thema) : [];
  const hart = (k) => Q.ziehen(k.id, 999).filter((f) => f.s >= 4).length; // Kategorien mit zu wenig schweren Fragen geben kein 500er-Feld her
  const rest = kats.filter((k) => !gewaehlt.includes(k)), gut = rest.filter((k) => hart(k) >= 3);
  gewaehlt = [...gewaehlt, ...mischen(gut.length >= 6 ? gut : rest)].slice(0, 6);
  const gesehen = new Set();
  return {
    titel: "Quizwand", eigen: false,
    spalten: gewaehlt.map((k) => {
      // je höher das Feld, desto schwerer: nächstliegende Stufe, bei Gleichstand die schwerere (500 = das Schwerste der Kategorie)
      const alle = Q.ziehen(k.id, 999);
      const fragen = WERTE.map((_, i) => {
        const ziel = i + 1;
        const f = alle.filter((x) => !gesehen.has(x.id)).sort((x, y) => Math.abs(x.s - ziel) - Math.abs(y.s - ziel) || y.s - x.s)[0];
        if (f) gesehen.add(f.id);
        return f ? { text: f.text, richtig: f.richtig, falsch: f.falsch, bild: f.bild || null } : null;
      });
      return { name: k.name, icon: k.icon, farbe: k.farbe, fragen };
    }).filter((s) => s.fragen.every(Boolean)),
  };
}
function eigeneWandPruefen(w) {
  if (!w || typeof w !== "object" || !Array.isArray(w.spalten)) return null;
  const txt = (x, n) => String(x || "").trim().slice(0, n);
  const spalten = w.spalten.slice(0, 6).map((s) => ({
    name: txt(s?.name, 30) || "Kategorie", icon: txt(s?.icon, 4) || "❓", farbe: "#3949ab",
    fragen: (Array.isArray(s?.fragen) ? s.fragen : []).slice(0, 5).map((f) => ({ text: txt(f?.text, 200), richtig: txt(f?.richtig, 80), falsch: (Array.isArray(f?.falsch) ? f.falsch : []).map((x) => txt(x, 80)).filter(Boolean).slice(0, 3), bild: null })),
  })).filter((s) => s.fragen.length === 5 && s.fragen.every((f) => f.text && f.richtig));
  if (spalten.length < 2) return null;
  return { titel: txt(w.titel, 50) || "Eigene Wand", eigen: true, spalten };
}

// ---------- Ablauf ----------
function planen(raum, ms, fn) {
  const d = raum.daten;
  clearTimeout(d.timer);
  const nr = ++d.planNr;
  d.endetUm = ms ? Date.now() + ms : null;
  if (ms) d.timer = setTimeout(() => { if (raum.daten === d && d.planNr === nr) fn(); }, ms);
}
const teilnehmer = (raum) => { const d = raum.daten; return d.reihenfolge.filter((id) => istBot(d, id) || raum.spieler[id]); };
function punkte(raum, id, p) {
  const d = raum.daten;
  d.punkte[id] = (d.punkte[id] || 0) + p;
  const b = d.bots.find((x) => x.id === id);
  if (b) b.punkte = d.punkte[id]; else if (raum.spieler[id]) raum.spieler[id].punkte = d.punkte[id];
}
function offeneFelder(d) { const l = []; d.wand.spalten.forEach((s, i) => s.fragen.forEach((_, j) => { if (!d.genommen.has(`${i}-${j}`)) l.push([i, j]); })); return l; }

function waehlen(raum, ctx) {
  const d = raum.daten;
  if (!offeneFelder(d).length) return finaleStarten(raum, ctx);
  d.phase = "wahl"; d.frage = null; d.buzzer = null; d.raus = []; d.antwortVon = null;
  const bot = istBot(d, d.waehler) || !raum.spieler[d.waehler]?.online;
  planen(raum, bot ? 1800 : WAHL_MS, () => feldNehmen(raum, ctx, botFeld(d)));
  ctx.sende(raum);
}
const botFeld = (d) => { const o = offeneFelder(d); return o.sort((a, b) => a[1] - b[1])[Math.floor(Math.random() * Math.min(4, o.length))]; };
function feldNehmen(raum, ctx, [i, j]) {
  const d = raum.daten;
  if (d.phase !== "wahl" || d.genommen.has(`${i}-${j}`)) return;
  d.genommen.add(`${i}-${j}`);
  const f = d.wand.spalten[i].fragen[j];
  const mc = f.falsch.length === 3;
  const antworten = mc ? mischen([f.richtig, ...f.falsch]) : null;
  d.frage = { i, j, wert: WERTE[j], text: f.text, bild: f.bild, antworten, richtigIdx: mc ? antworten.indexOf(f.richtig) : null, richtig: f.richtig, doppelt: d.doppelt.has(`${i}-${j}`), start: Date.now() };
  if (d.frage.doppelt) {
    d.phase = "einsatz";
    d.antwortVon = d.waehler;
    const max = Math.max(500, d.punkte[d.waehler] || 0);
    d.frage.maxEinsatz = max;
    const bot = istBot(d, d.waehler) || !raum.spieler[d.waehler]?.online;
    planen(raum, bot ? 1500 : EINSATZ_MS, () => einsatzSetzen(raum, ctx, d.waehler, bot ? Math.round(max * (0.3 + Math.random() * 0.5) / 50) * 50 : d.frage.wert));
  } else if (reihum(raum)) {
    const b = d.bots.find((x) => x.id === d.waehler);
    if (b) b.weiss = Math.random() < (WISSEN[einst(raum).stufe || "mittel"] - j * 0.07);
    return antwortPhase(raum, ctx, d.waehler);
  } else {
    d.phase = "frage";
    planen(raum, BUZZ_MS + 1500, () => aufloesen(raum, ctx, null, null));
    botsBuzzern(raum, ctx);
  }
  ctx.sende(raum);
}
function einsatzSetzen(raum, ctx, id, betrag) {
  const d = raum.daten;
  if (d.phase !== "einsatz" || id !== d.antwortVon) return;
  d.frage.einsatz = Math.max(50, Math.min(d.frage.maxEinsatz, Math.round(+betrag || d.frage.wert)));
  antwortPhase(raum, ctx, id);
}
// Computer buzzern mit Verzögerung, abhängig von Stärke und Schwierigkeit
function botsBuzzern(raum, ctx) {
  const d = raum.daten, f = d.frage;
  const stufe = einst(raum).stufe || "mittel";
  for (const b of d.bots) {
    if (d.raus.includes(b.id)) continue;
    const weiss = Math.random() < (WISSEN[stufe] - f.j * 0.07);
    if (!weiss && Math.random() < 0.6) continue;
    const ms = 1800 + Math.random() * 3500 + f.j * 500;
    const nr = d.planNr;
    setTimeout(() => { if (raum.daten === d && d.frage === f && d.phase === "frage" && !d.raus.includes(b.id)) { b.weiss = weiss; buzzern(raum, ctx, b.id); } }, ms);
  }
}
function buzzern(raum, ctx, id) {
  const d = raum.daten;
  if (d.phase !== "frage" || d.raus.includes(id)) return;
  d.buzzer = id;
  antwortPhase(raum, ctx, id);
}
function antwortPhase(raum, ctx, id) {
  const d = raum.daten;
  d.phase = "antwort";
  d.antwortVon = id;
  if (istBot(d, id) || !raum.spieler[id]?.online) {
    const b = d.bots.find((x) => x.id === id);
    const weiss = b ? (b.weiss ?? Math.random() < 0.6) : false;
    planen(raum, 1800, () => {
      const f = d.frage;
      if (f.antworten) antworten(raum, ctx, id, weiss ? f.richtigIdx : [0, 1, 2, 3].filter((x) => x !== f.richtigIdx)[Math.floor(Math.random() * 3)]);
      else antworten(raum, ctx, id, weiss ? f.richtig : "?");
    });
  } else planen(raum, reihum(raum) ? REIHUM_MS : ANTWORT_MS, () => antworten(raum, ctx, id, null));
  ctx.sende(raum);
}
function antworten(raum, ctx, id, wahl) {
  const d = raum.daten, f = d.frage;
  if (d.phase !== "antwort" || id !== d.antwortVon) return;
  const richtig = wahl !== null && wahl !== undefined && (f.antworten ? +wahl === f.richtigIdx : aehnlich(wahl, f.richtig));
  const wert = f.doppelt ? f.einsatz : f.wert;
  f.versuche = [...(f.versuche || []), { id, wahl, richtig }];
  if (richtig) { punkte(raum, id, wert); if (!reihum(raum)) d.waehler = id; return aufloesen(raum, ctx, id, true); }
  // Reihum: keine Antwort (Zeit um) kostet nichts, eine falsche schon
  const keine = wahl === null || wahl === undefined || wahl === "";
  if ((einst(raum).minus !== false && !(reihum(raum) && keine)) || f.doppelt) punkte(raum, id, -wert);
  d.raus.push(id);
  if (reihum(raum)) return aufloesen(raum, ctx, id, false);
  // Andere dürfen noch buzzern (nicht bei Doppelt)
  const noch = teilnehmer(raum).filter((x) => !d.raus.includes(x));
  if (f.doppelt || !noch.length) return aufloesen(raum, ctx, id, false);
  d.phase = "frage"; d.buzzer = null; d.antwortVon = null;
  planen(raum, 7000, () => aufloesen(raum, ctx, null, null));
  botsBuzzern(raum, ctx);
  ctx.sende(raum);
}
function aufloesen(raum, ctx, id, richtig) {
  const d = raum.daten;
  d.phase = "aufloesung";
  // Reihum: nach jeder Frage ist der Nächste dran
  if (reihum(raum)) {
    const l = teilnehmer(raum);
    d.waehler = l[(l.indexOf(d.waehler) + 1) % l.length] || l[0];
  }
  d.ergebnis = { id, richtig, wert: d.frage.doppelt ? d.frage.einsatz : d.frage.wert };
  planen(raum, AUFLOESUNG_MS * tf(raum), () => waehlen(raum, ctx));
  ctx.sende(raum);
}

// ---------- Finale ----------
function finaleStarten(raum, ctx) {
  const d = raum.daten;
  const dabei = teilnehmer(raum).filter((id) => (d.punkte[id] || 0) > 0);
  if (!einst(raum).finale || !dabei.length || !d.finaleFrage) return ende(raum, ctx);
  d.phase = "finaleEinsatz";
  d.finale = { dabei, einsatz: {}, antworten: {} };
  for (const id of dabei) if (istBot(d, id)) d.finale.einsatz[id] = Math.round((d.punkte[id] * (0.3 + Math.random() * 0.6)) / 50) * 50;
  planen(raum, EINSATZ_MS, () => finaleFrage(raum, ctx));
  ctx.sende(raum);
}
function finaleFrage(raum, ctx) {
  const d = raum.daten;
  if (d.phase !== "finaleEinsatz") return;
  for (const id of d.finale.dabei) d.finale.einsatz[id] ??= 0;
  const f = d.finaleFrage;
  const antworten = mischen([f.richtig, ...f.falsch]);
  d.frage = { text: f.text, antworten, richtigIdx: antworten.indexOf(f.richtig), richtig: f.richtig, finale: true, kat: f.kat };
  d.phase = "finale";
  for (const id of d.finale.dabei) if (istBot(d, id)) d.finale.antworten[id] = Math.random() < 0.6 ? d.frage.richtigIdx : Math.floor(Math.random() * 4);
  planen(raum, FINALE_MS, () => finaleAuswerten(raum, ctx));
  ctx.sende(raum);
}
function finaleAuswerten(raum, ctx) {
  const d = raum.daten;
  if (d.phase !== "finale") return;
  for (const id of d.finale.dabei) {
    const ok = d.finale.antworten[id] === d.frage.richtigIdx;
    punkte(raum, id, ok ? d.finale.einsatz[id] : -d.finale.einsatz[id]);
  }
  d.phase = "finaleAufloesung";
  planen(raum, 5000 * tf(raum), () => ende(raum, ctx));
  ctx.sende(raum);
}
function ende(raum, ctx) {
  const d = raum.daten;
  clearTimeout(d.timer);
  d.phase = "ende";
  d.endetUm = null;
  ctx.sende(raum);
}

module.exports = {
  meta: () => ({ kategorien: Q.ALLE_KATEGORIEN.filter((k) => !["flaggen", "umrisse", "hauptstaedte", "emoji"].includes(k.id)), werte: WERTE }),
  standardEinstellungen: () => ({ thema: "zufall", modus: "reihum", bots: 1, minus: true, doppelt: true, finale: true, ue18: false }),
  einstellungenSetzen(alt, e) {
    const neu = { ...alt };
    if (e.thema !== undefined && typeof e.thema === "string" && e.thema.length < 30) neu.thema = e.thema;
    if (e.modus !== undefined) neu.modus = e.modus === "buzzer" ? "buzzer" : "reihum";
    if (e.bots !== undefined) neu.bots = Math.min(3, Math.max(0, parseInt(e.bots) || 0));
    for (const k of ["minus", "doppelt", "finale", "ue18"]) if (e[k] !== undefined) neu[k] = !!e[k];
    if (e.eigene !== undefined) {
      const w = eigeneWandPruefen(e.eigene);
      if (w) { const id = "w" + ++eigeneNr; EIGENE.set(id, w); if (EIGENE.size > 200) EIGENE.delete(EIGENE.keys().next().value); neu.thema = "eigene"; neu.eigeneId = id; neu.eigeneTitel = w.titel; }
    }
    return neu;
  },
  starten(raum, ctx) {
    const e = einst(raum);
    const menschen = Object.values(raum.spieler).filter((s) => s.online && !s.zuschauer);
    if (!menschen.length) return "Niemand da.";
    let botAnzahl = Math.min(e.bots, 3);
    if (menschen.length + botAnzahl < 2) botAnzahl = 1;
    const bots = mischen(BOTS).slice(0, botAnzahl).map((b, i) => ({ ...b, id: "bot" + (i + 1), punkte: 0 }));
    const wand = e.thema === "eigene" && EIGENE.has(e.eigeneId) ? EIGENE.get(e.eigeneId) : wandAusKatalog(e);
    if (wand.spalten.length < 2) return "Für diese Auswahl gibt es nicht genug Fragen.";
    const reihenfolge = mischen([...menschen.map((s) => s.id), ...bots.map((b) => b.id)]);
    const felder = wand.spalten.flatMap((s, i) => s.fragen.map((_, j) => `${i}-${j}`)).filter((k) => +k.split("-")[1] >= 1);
    const doppelt = new Set(e.doppelt ? mischen(felder).slice(0, wand.spalten.length >= 5 ? 2 : 1) : []);
    const ff = Q.ziehen(mischen(Q.ALLE_KATEGORIEN.filter((k) => (e.ue18 !== false || !k.ue18) && !["flaggen", "umrisse", "hauptstaedte", "emoji"].includes(k.id)))[0].id, 1, { sMin: 4, sMax: 5 })[0];
    raum.daten = {
      wand, bots, reihenfolge, punkte: Object.fromEntries(reihenfolge.map((id) => [id, 0])), genommen: new Set(), doppelt,
      waehler: reihenfolge[0], phase: "wahl", frage: null, buzzer: null, raus: [], antwortVon: null, ergebnis: null,
      finaleFrage: ff ? { text: ff.text, richtig: ff.richtig, falsch: ff.falsch, kat: Q.katInfo(ff.kat)?.name } : null, finale: null,
      timer: null, planNr: 0, endetUm: null,
    };
    waehlen(raum, ctx);
  },
  beenden(raum) { if (raum.daten) clearTimeout(raum.daten.timer); },
  istVorbei: (raum) => raum.daten?.phase === "ende",
  aktion(raum, { spielerId }, typ, daten, ctx) {
    const d = raum.daten;
    if (!d || !d.reihenfolge.includes(spielerId)) return;
    if (typ === "feld" && d.phase === "wahl" && d.waehler === spielerId) { const [i, j] = [parseInt(daten?.i), parseInt(daten?.j)]; if (d.wand.spalten[i]?.fragen[j]) return feldNehmen(raum, ctx, [i, j]); return; }
    if (typ === "buzzer") return buzzern(raum, ctx, spielerId);
    if (typ === "einsatz") return einsatzSetzen(raum, ctx, spielerId, daten);
    if (typ === "antwort") return antworten(raum, ctx, spielerId, typeof daten === "number" ? daten : String(daten || "").slice(0, 80));
    if (typ === "finaleEinsatz" && d.phase === "finaleEinsatz" && d.finale.dabei.includes(spielerId) && !(spielerId in d.finale.einsatz)) {
      d.finale.einsatz[spielerId] = Math.max(0, Math.min(d.punkte[spielerId] || 0, Math.round(+daten || 0)));
      if (d.finale.dabei.every((id) => id in d.finale.einsatz)) planen(raum, 600, () => finaleFrage(raum, ctx));
      return ctx.sende(raum);
    }
    if (typ === "finaleAntwort" && d.phase === "finale" && d.finale.dabei.includes(spielerId) && !(spielerId in d.finale.antworten)) {
      d.finale.antworten[spielerId] = parseInt(daten);
      if (d.finale.dabei.every((id) => id in d.finale.antworten)) planen(raum, 600, () => finaleAuswerten(raum, ctx));
      return ctx.sende(raum);
    }
  },
  spielerZurueck() {},
  spielerWeg(raum, id, ctx) {
    const d = raum.daten;
    if (!d || d.phase === "ende") return;
    if (d.phase === "antwort" && d.antwortVon === id) planen(raum, 800, () => antworten(raum, ctx, id, null));
    if (d.phase === "wahl" && d.waehler === id) planen(raum, 1500, () => feldNehmen(raum, ctx, botFeld(d)));
  },
  spielerInfo: () => ({}),
  ansicht(raum) {
    const d = raum.daten, f = d.frage;
    const offen = ["aufloesung", "finaleAufloesung", "ende"].includes(d.phase);
    return {
      phase: d.phase, modus: reihum(raum) ? "reihum" : "buzzer", waehler: d.waehler, buzzer: d.buzzer, antwortVon: d.antwortVon, raus: d.raus, punkte: d.punkte, ergebnis: d.ergebnis,
      wand: { titel: d.wand.titel, eigen: d.wand.eigen, spalten: d.wand.spalten.map((s) => ({ name: s.name, icon: s.icon, farbe: s.farbe })) },
      genommen: [...d.genommen], werte: WERTE,
      frage: f ? { i: f.i, j: f.j, wert: f.wert, text: f.text, bild: f.bild, antworten: f.antworten, doppelt: !!f.doppelt, einsatz: f.einsatz || null, maxEinsatz: f.maxEinsatz || null, finale: !!f.finale, kat: f.kat || null,
        frei: !f.antworten, richtigIdx: offen ? f.richtigIdx : null, richtig: offen ? f.richtig : null, versuche: offen ? f.versuche || [] : null } : null,
      finale: d.finale ? { dabei: d.finale.dabei, gesetzt: Object.keys(d.finale.einsatz), geantwortet: Object.keys(d.finale.antworten),
        einsatz: d.phase === "finaleAufloesung" || d.phase === "ende" ? d.finale.einsatz : null, antworten: d.phase === "finaleAufloesung" || d.phase === "ende" ? d.finale.antworten : null } : null,
      restMs: d.endetUm ? Math.max(0, d.endetUm - Date.now()) : 0,
      bots: d.bots.map((b) => ({ id: b.id, name: b.name, avatar: b.avatar, punkte: b.punkte, online: true, bot: true })),
    };
  },
  _intern: { wandAusKatalog, eigeneWandPruefen, aehnlich },
};
