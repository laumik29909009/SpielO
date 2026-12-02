// =============================================================
//  SpielO Casino – Spielgeld „Ayris“ (Д). Kein Echtgeld, nichts kaufbar, nichts auszahlbar.
//  Tische: Roulette (europäisch, eine Null), Blackjack (6 Decks, Dealer steht auf Soft 17, BJ zahlt 3:2),
//  Spielautomat (3 Walzen, rund 97 % Auszahlung). Der Server zieht alle Zufallszahlen und rechnet ab;
//  das Gerät bucht den Kontostand ins eigene Profil (einfacher Schutz reicht, es ist Spielgeld).
// =============================================================
const crypto = require("crypto");
const { tf } = require("./tempo");
const DB = require("../datenbank");

const zufall = (n) => crypto.randomInt(n);
const MAX_KONTO = 1e9;
const TISCHE = ["roulette", "blackjack", "slots"];
const NAMEN = { roulette: "Roulette", blackjack: "Blackjack", slots: "Spielautomat" };
const GROSS = 1000; // ab diesem Gewinn läuft er durch den Ticker

// ---------- Roulette ----------
const ROT = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const R_MIN = 10, R_MAX_FELD = 10000, R_MAX_GESAMT = 50000;
// Rückgabe (Einsatz inklusive) als Vielfaches: 36 = 35:1, 3 = 2:1, 2 = 1:1
function rouletteFaktor(art, wert, z) {
  switch (art) {
    case "zahl": return z === wert ? 36 : 0;
    case "rot": return z > 0 && ROT.has(z) ? 2 : 0;
    case "schwarz": return z > 0 && !ROT.has(z) ? 2 : 0;
    case "gerade": return z > 0 && z % 2 === 0 ? 2 : 0;
    case "ungerade": return z % 2 === 1 ? 2 : 0;
    case "tief": return z >= 1 && z <= 18 ? 2 : 0;
    case "hoch": return z >= 19 ? 2 : 0;
    case "dutzend": return z > 0 && Math.ceil(z / 12) === wert ? 3 : 0;
    case "kolonne": return z > 0 && ((z - 1) % 3) + 1 === wert ? 3 : 0;
  }
  return 0;
}
const gueltigeWette = (art, wert) =>
  art === "zahl" ? Number.isInteger(wert) && wert >= 0 && wert <= 36
    : ["dutzend", "kolonne"].includes(art) ? [1, 2, 3].includes(wert)
    : ["rot", "schwarz", "gerade", "ungerade", "tief", "hoch"].includes(art);

// ---------- Blackjack ----------
const FARBEN = ["kreuz", "pik", "herz", "karo"];
const WERTE = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "D", "K", "A"];
const BJ_MIN = 10, BJ_MAX = 10000;
function schuh() {
  const s = [];
  for (let d = 0; d < 6; d++) for (const farbe of FARBEN) for (const wert of WERTE) s.push({ farbe, wert });
  for (let i = s.length - 1; i > 0; i--) { const j = zufall(i + 1); [s[i], s[j]] = [s[j], s[i]]; }
  return s;
}
const punkt = (k) => (k.wert === "A" ? 11 : ["B", "D", "K"].includes(k.wert) ? 10 : +k.wert);
function handWert(karten) {
  let summe = 0, asse = 0;
  for (const k of karten) { summe += punkt(k); if (k.wert === "A") asse++; }
  while (summe > 21 && asse) { summe -= 10; asse--; }
  return { summe, weich: asse > 0 };
}
const istBJ = (h) => h.karten.length === 2 && !h.ausTeilung && handWert(h.karten).summe === 21;

// ---------- Spielautomat ----------
const SYMBOLE = [["🍒", 10], ["🍋", 9], ["🍊", 8], ["🍇", 6], ["🔔", 4], ["⭐", 3], ["7️⃣", 2], ["💎", 1]];
const DREI = { "🍒": 10, "🍋": 12, "🍊": 16, "🍇": 20, "🔔": 40, "⭐": 75, "7️⃣": 150, "💎": 500 };
const ZWEI_KIRSCHEN = 4;
const SLOT_EINSAETZE = [10, 20, 50, 100, 200, 500, 1000];
const SUMME = SYMBOLE.reduce((a, [, w]) => a + w, 0);
function walzenSymbol() {
  let r = zufall(SUMME);
  for (const [s, w] of SYMBOLE) { if (r < w) return s; r -= w; }
  return SYMBOLE[0][0];
}
function slotFaktor(w) {
  if (w[0] === w[1] && w[1] === w[2]) return DREI[w[0]];
  return w.filter((x) => x === "🍒").length === 2 ? ZWEI_KIRSCHEN : 0;
}

// ---------- Hilfen ----------
const einst = (raum) => raum.einstellungen.casino;
const menschen = (raum) => Object.values(raum.spieler).filter((s) => s.online && !s.zuschauer);
let CTX = null; // Server-Hilfen (Konto); wird bei starten/aktion gesetzt
function buchen(raum, id, betrag) {
  const d = raum.daten, vor = d.konto[id] || 0;
  // Das Konto auf dem Server ist die Wahrheit: jede Buchung geht sofort dorthin und der Raum übernimmt das echte Guthaben
  const echt = CTX?.kontoBuchen(raum, id, Math.round(betrag));
  d.konto[id] = echt != null ? Math.min(MAX_KONTO, echt) : Math.max(0, Math.min(MAX_KONTO, Math.round(vor + betrag)));
  if (raum.spieler[id]) raum.spieler[id].punkte = d.konto[id];
}
const bestenTimer = new Map();
function bestenlisteMerken(raum, id) {
  if (!DB.aktiv || !raum.spieler[id]) return;
  clearTimeout(bestenTimer.get(id));
  bestenTimer.set(id, setTimeout(() => {
    bestenTimer.delete(id);
    const konto = raum.daten?.konto?.[id], name = raum.spieler[id]?.name;
    if (konto == null || !name) return;
    DB.bestenlisteSetzen({ geraet: id, name: String(name).slice(0, 16), konto: Math.floor(konto) });
  }, 5000));
}
function gewinnMelden(raum, id, einsatz, rueck, tisch) {
  const d = raum.daten;
  bestenlisteMerken(raum, id);
  const b = (d.bilanz[id] ||= { gesetzt: 0, zurueck: 0, groesster: 0, runden: 0 });
  b.gesetzt += einsatz; b.zurueck += rueck; b.runden++;
  const netto = rueck - einsatz;
  if (netto > b.groesster) b.groesster = netto;
  CTX?.kontoBuchen(raum, id, 0, { gesetzt: einsatz, zurueck: rueck, runden: 1, groesster: Math.max(0, netto), tisch });
  if (netto >= GROSS) d.ticker = [{ id, name: raum.spieler[id]?.name || "Jemand", netto, tisch, t: Date.now() }, ...d.ticker].slice(0, 8);
}
const uhr = (raum, schluessel, ms, fn) => {
  const d = raum.daten;
  clearTimeout(d.timer[schluessel]);
  d.endetUm[schluessel] = Date.now() + ms;
  d.timer[schluessel] = setTimeout(fn, ms);
};
const uhrAus = (raum, schluessel) => { const d = raum.daten; clearTimeout(d.timer[schluessel]); d.endetUm[schluessel] = null; };

const sendeNur = (raum, ctx) => ctx.sende(raum);
// =============================================================
//  Roulette
// =============================================================
function rNeu(raum) {
  const d = raum.daten;
  const vor = d.r?.naechste || {};
  d.r = { phase: "setzen", einsaetze: {}, naechste: {}, bereit: [], zahl: null, gewinne: {}, verlauf: d.r?.verlauf || [], letzte: d.r?.letzte || {}, nr: (d.r?.nr || 0) + 1 };
  uhrAus(raum, "r");
  // Während der letzten Runde vorgemerkte Einsätze jetzt setzen (wenn das Guthaben reicht)
  for (const [id, liste] of Object.entries(vor)) {
    const summe = liste.reduce((a, w) => a + w.betrag, 0);
    if (!summe || summe > (d.konto[id] || 0)) continue;
    d.r.einsaetze[id] = liste; buchen(raum, id, -summe);
  }
}
// Andere am Tisch, die noch nichts gesetzt haben, bekommen ein paar Sekunden (statt sofort loszulegen)
function nochWarten(raum, schluessel, ohneEinsatz, ms, fn) {
  const d = raum.daten;
  if (!ohneEinsatz.length) return fn();
  const rest = d.endetUm[schluessel] ? d.endetUm[schluessel] - Date.now() : Infinity;
  if (rest > ms * tf(raum)) uhr(raum, schluessel, ms * tf(raum), fn);
}
function rDrehen(raum, ctx) {
  const d = raum.daten, r = d.r;
  if (r.phase !== "setzen") return;
  r.phase = "dreht";
  r.zahl = zufall(37);
  r.letzte = Object.fromEntries(Object.entries(r.einsaetze).filter(([, l]) => l.length));
  uhr(raum, "r", 9000 * tf(raum), () => rAuswerten(raum, ctx));
  ctx.sende(raum);
}
function rAuswerten(raum, ctx) {
  const d = raum.daten, r = d.r;
  if (r.phase !== "dreht") return;
  r.phase = "ergebnis";
  r.verlauf = [r.zahl, ...r.verlauf].slice(0, 14);
  for (const [id, liste] of Object.entries(r.einsaetze)) {
    const einsatz = liste.reduce((a, w) => a + w.betrag, 0);
    const rueck = liste.reduce((a, w) => a + w.betrag * rouletteFaktor(w.art, w.wert, r.zahl), 0);
    if (rueck) buchen(raum, id, rueck);
    r.gewinne[id] = { einsatz, rueck };
    gewinnMelden(raum, id, einsatz, rueck, "roulette");
  }
  uhr(raum, "r", 6000 * tf(raum), () => { if (d.tisch === "roulette") { rNeu(raum); ctx.sende(raum); } });
  ctx.sende(raum);
}
function rAktion(raum, id, typ, x, ctx) {
  const d = raum.daten, r = d.r;
  if (typ === "rSetzen") {
    const art = String(x?.art || ""), wert = x?.wert == null ? null : +x.wert, betrag = Math.floor(+x?.betrag || 0);
    if (!gueltigeWette(art, wert)) return;
    if (r.phase !== "setzen") {
      // Runde läuft schon: für die nächste Runde vormerken (wird erst dann abgebucht)
      if (betrag < R_MIN) return `Mindesteinsatz ${R_MIN} Д.`;
      const l = (r.naechste[id] ||= []);
      const f = l.find((w) => w.art === art && w.wert === wert);
      if (l.reduce((a, w) => a + w.betrag, 0) + betrag > Math.min(R_MAX_GESAMT, d.konto[id])) return "Dafür reicht dein Guthaben nicht.";
      if (f) f.betrag = Math.min(R_MAX_FELD, f.betrag + betrag); else l.push({ art, wert, betrag });
      return sendeNur(raum, ctx);
    }
    if (betrag < R_MIN) return `Mindesteinsatz ${R_MIN} Д.`;
    if (betrag > d.konto[id]) return "Dafür reicht dein Guthaben nicht.";
    const liste = (r.einsaetze[id] ||= []);
    const feld = liste.find((w) => w.art === art && w.wert === wert);
    if ((feld?.betrag || 0) + betrag > R_MAX_FELD) return `Höchstens ${R_MAX_FELD.toLocaleString("de-DE")} Д pro Feld.`;
    if (liste.reduce((a, w) => a + w.betrag, 0) + betrag > R_MAX_GESAMT) return `Höchstens ${R_MAX_GESAMT.toLocaleString("de-DE")} Д pro Runde.`;
    if (feld) feld.betrag += betrag; else liste.push({ art, wert, betrag });
    buchen(raum, id, -betrag);
    r.bereit = r.bereit.filter((b) => b !== id);
    if (!d.endetUm.r) uhr(raum, "r", 30000 * tf(raum), () => rDrehen(raum, ctx));
  } else if (typ === "rZurueck") {
    if (r.phase !== "setzen") return;
    const liste = r.einsaetze[id] || [];
    buchen(raum, id, liste.reduce((a, w) => a + w.betrag, 0));
    delete r.einsaetze[id];
    r.bereit = r.bereit.filter((b) => b !== id);
  } else if (typ === "rNochmal") {
    if (r.phase !== "setzen" || r.einsaetze[id]?.length) return;
    const l = r.letzte[id];
    if (!l?.length) return "Noch keine letzte Runde.";
    const summe = l.reduce((a, w) => a + w.betrag, 0);
    if (summe > d.konto[id]) return "Dafür reicht dein Guthaben nicht.";
    r.einsaetze[id] = l.map((w) => ({ ...w }));
    buchen(raum, id, -summe);
    if (!d.endetUm.r) uhr(raum, "r", 30000 * tf(raum), () => rDrehen(raum, ctx));
  } else if (typ === "rDrehen") {
    if (r.phase !== "setzen" || !r.einsaetze[id]?.length) return;
    if (!r.bereit.includes(id)) r.bereit.push(id);
    const mitEinsatz = menschen(raum).filter((s) => r.einsaetze[s.id]?.length);
    if (mitEinsatz.every((s) => r.bereit.includes(s.id))) return nochWarten(raum, "r", menschen(raum).filter((s) => !r.einsaetze[s.id]?.length), 6000, () => rDrehen(raum, ctx)) ?? ctx.sende(raum);
  } else return;
  ctx.sende(raum);
}

// =============================================================
//  Blackjack
// =============================================================
function bNeu(raum) {
  const d = raum.daten;
  const alt = d.b;
  d.b = { phase: "setzen", einsatz: {}, naechste: {}, bereit: [], haende: {}, dealer: [], dran: null, nr: (alt?.nr || 0) + 1, letzte: alt?.letzte || {}, schuh: alt?.schuh?.length > 78 ? alt.schuh : schuh(), neuGemischt: !(alt?.schuh?.length > 78) };
  uhrAus(raum, "b");
  // Vorgemerkte Einsätze aus der letzten Runde übernehmen
  for (const [id, betrag] of Object.entries(alt?.naechste || {})) {
    if (betrag >= BJ_MIN && betrag <= (d.konto[id] || 0)) { d.b.einsatz[id] = betrag; buchen(raum, id, -betrag); }
  }
}
const ziehe = (b) => b.schuh.shift() || (b.schuh = schuh()).shift();
function bAusteilen(raum, ctx) {
  const d = raum.daten, b = d.b;
  if (b.phase !== "setzen") return;
  const sitz = Object.keys(b.einsatz).filter((id) => b.einsatz[id] > 0);
  if (!sitz.length) return;
  b.reihe = sitz;
  b.letzte = { ...b.letzte, ...b.einsatz };
  for (const id of sitz) b.haende[id] = [{ karten: [ziehe(b), ziehe(b)], einsatz: b.einsatz[id], fertig: false }];
  b.dealer = [ziehe(b), ziehe(b)];
  // Dealer schaut bei Ass oder Zehn nach Blackjack
  if (handWert(b.dealer).summe === 21) return bAbrechnen(raum, ctx, true);
  for (const id of sitz) { const h = b.haende[id][0]; if (istBJ(h)) h.fertig = true; }
  b.phase = "spielen";
  bWeiter(raum, ctx);
}
function bWeiter(raum, ctx) {
  const d = raum.daten, b = d.b;
  for (const id of b.reihe) {
    const i = (b.haende[id] || []).findIndex((h) => !h.fertig);
    if (i >= 0) {
      b.dran = { id, h: i };
      uhr(raum, "b", 20000 * tf(raum), () => { const h = b.haende[id]?.[i]; if (h && !h.fertig) { h.fertig = true; bWeiter(raum, ctx); } });
      return ctx.sende(raum);
    }
  }
  b.dran = null;
  bDealer(raum, ctx);
}
function bDealer(raum, ctx) {
  const d = raum.daten, b = d.b;
  b.phase = "dealer";
  uhrAus(raum, "b");
  const offen = Object.values(b.haende).flat().some((h) => handWert(h.karten).summe <= 21 && !istBJ(h));
  const schritt = () => {
    if (d.b !== b) return;
    const w = handWert(b.dealer);
    if (offen && w.summe < 17) { b.dealer.push(ziehe(b)); ctx.sende(raum); d.timer.bd = setTimeout(schritt, 1100 * tf(raum)); }
    else bAbrechnen(raum, ctx, false);
  };
  ctx.sende(raum);
  d.timer.bd = setTimeout(schritt, 1300 * tf(raum));
}
function bAbrechnen(raum, ctx, dealerBJ) {
  const d = raum.daten, b = d.b;
  b.phase = "ergebnis"; b.dran = null; b.dealerBJ = dealerBJ;
  const dw = handWert(b.dealer).summe;
  for (const [id, haende] of Object.entries(b.haende)) {
    let einsatz = 0, rueck = 0;
    for (const h of haende) {
      const w = handWert(h.karten).summe;
      einsatz += h.einsatz;
      let f;
      if (dealerBJ) f = istBJ(h) ? 1 : 0;
      else if (w > 21) f = 0;
      else if (istBJ(h)) f = 2.5;
      else if (dw > 21 || w > dw) f = 2;
      else f = w === dw ? 1 : 0;
      h.ergebnis = f === 2.5 ? "blackjack" : f === 2 ? "gewonnen" : f === 1 ? "push" : w > 21 ? "ueber" : "verloren";
      h.rueck = Math.floor(h.einsatz * f);
      rueck += h.rueck;
    }
    if (rueck) buchen(raum, id, rueck);
    gewinnMelden(raum, id, einsatz, rueck, "blackjack");
  }
  uhr(raum, "b", 6500 * tf(raum), () => { if (d.tisch === "blackjack") { bNeu(raum); ctx.sende(raum); } });
  ctx.sende(raum);
}
function bAktion(raum, id, typ, x, ctx) {
  const d = raum.daten, b = d.b;
  if (typ === "bEinsatz") {
    const neu = Math.floor(+x || 0);
    if (b.phase !== "setzen") {
      // Runde läuft: Einsatz für die nächste Runde vormerken
      if (neu !== 0 && (neu < BJ_MIN || neu > BJ_MAX)) return `Einsatz zwischen ${BJ_MIN} und ${BJ_MAX.toLocaleString("de-DE")} Д.`;
      if (neu > d.konto[id]) return "Dafür reicht dein Guthaben nicht.";
      if (neu) b.naechste[id] = neu; else delete b.naechste[id];
      return ctx.sende(raum);
    }
    const alt = b.einsatz[id] || 0;
    if (neu !== 0 && (neu < BJ_MIN || neu > BJ_MAX)) return `Einsatz zwischen ${BJ_MIN} und ${BJ_MAX.toLocaleString("de-DE")} Д.`;
    if (neu - alt > d.konto[id]) return "Dafür reicht dein Guthaben nicht.";
    buchen(raum, id, alt - neu);
    if (neu) b.einsatz[id] = neu; else delete b.einsatz[id];
    b.bereit = b.bereit.filter((x) => x !== id);
    if (neu && !d.endetUm.b) uhr(raum, "b", 25000 * tf(raum), () => bAusteilen(raum, ctx));
  } else if (typ === "bAusteilen") {
    if (b.phase !== "setzen" || !b.einsatz[id]) return;
    if (!b.bereit.includes(id)) b.bereit.push(id);
    const sitz = menschen(raum).filter((s) => b.einsatz[s.id]);
    if (sitz.every((s) => b.bereit.includes(s.id))) {
      const ohne = menschen(raum).filter((s) => !b.einsatz[s.id]);
      if (!ohne.length) return bAusteilen(raum, ctx);
      nochWarten(raum, "b", ohne, 6000, () => bAusteilen(raum, ctx));
    }
  } else if (["bKarte", "bStehen", "bVerdoppeln", "bTeilen"].includes(typ)) {
    if (b.phase !== "spielen" || b.dran?.id !== id) return;
    const haende = b.haende[id], h = haende[b.dran.h];
    if (typ === "bKarte") {
      h.karten.push(ziehe(b));
      if (handWert(h.karten).summe >= 21) h.fertig = true;
    } else if (typ === "bStehen") {
      h.fertig = true;
    } else if (typ === "bVerdoppeln") {
      if (h.karten.length !== 2 || h.asseGeteilt) return "Verdoppeln geht nur mit zwei Karten.";
      if (h.einsatz > d.konto[id]) return "Dafür reicht dein Guthaben nicht.";
      buchen(raum, id, -h.einsatz);
      h.einsatz *= 2; h.verdoppelt = true;
      h.karten.push(ziehe(b)); h.fertig = true;
    } else if (typ === "bTeilen") {
      if (haende.length > 1 || h.karten.length !== 2 || punkt(h.karten[0]) !== punkt(h.karten[1])) return "Teilen geht nur mit einem Paar.";
      if (h.einsatz > d.konto[id]) return "Dafür reicht dein Guthaben nicht.";
      buchen(raum, id, -h.einsatz);
      const asse = h.karten[0].wert === "A";
      const zweite = { karten: [h.karten.pop(), ziehe(b)], einsatz: h.einsatz, ausTeilung: true, asseGeteilt: asse, fertig: asse };
      h.karten.push(ziehe(b)); h.ausTeilung = true; h.asseGeteilt = asse; h.fertig = asse;
      haende.push(zweite);
      for (const x of haende) if (handWert(x.karten).summe === 21) x.fertig = true;
    }
    return bWeiter(raum, ctx);
  } else return;
  ctx.sende(raum);
}

// =============================================================
//  Spielautomat (jeder an seinem eigenen Gerät)
// =============================================================
function sAktion(raum, id, typ, x, ctx) {
  const d = raum.daten;
  if (typ !== "sDrehen") return;
  const einsatz = Math.floor(+x || 0);
  if (!SLOT_EINSAETZE.includes(einsatz)) return;
  const letzt = d.slots[id];
  if (letzt && Date.now() - letzt.t < 1800) return;
  if (einsatz > d.konto[id]) return "Dafür reicht dein Guthaben nicht.";
  const walzen = [walzenSymbol(), walzenSymbol(), walzenSymbol()];
  const rueck = einsatz * slotFaktor(walzen);
  buchen(raum, id, rueck - einsatz);
  d.slots[id] = { walzen, einsatz, rueck, nr: (letzt?.nr || 0) + 1, t: Date.now() };
  gewinnMelden(raum, id, einsatz, rueck, "slots");
  ctx.sende(raum);
}

// =============================================================
//  Tischwechsel: offene Einsätze zurückgeben
// =============================================================
function tischRaeumen(raum) {
  const d = raum.daten;
  if (d.r?.phase === "setzen") for (const [id, l] of Object.entries(d.r.einsaetze)) buchen(raum, id, l.reduce((a, w) => a + w.betrag, 0));
  if (d.b?.phase === "setzen") for (const [id, e] of Object.entries(d.b.einsatz)) buchen(raum, id, e);
  for (const k of Object.keys(d.timer)) clearTimeout(d.timer[k]);
  d.endetUm = {};
}
function tischBesetzt(d) {
  return (d.tisch === "roulette" && d.r.phase !== "setzen") || (d.tisch === "blackjack" && d.b.phase !== "setzen");
}

module.exports = {
  meta: () => ({ bestenliste: DB.aktiv, tische: TISCHE.map((id) => ({ id, name: NAMEN[id] })), symbole: SYMBOLE.map(([s]) => s), drei: DREI, zweiKirschen: ZWEI_KIRSCHEN, slotEinsaetze: SLOT_EINSAETZE, rot: [...ROT], grenzen: { rMin: R_MIN, rFeld: R_MAX_FELD, bjMin: BJ_MIN, bjMax: BJ_MAX } }),
  standardEinstellungen: () => ({ tisch: "roulette" }),
  einstellungenSetzen(alt, e) {
    const n = { ...alt };
    if (TISCHE.includes(e.tisch)) n.tisch = e.tisch;
    return n;
  },
  starten(raum, ctx) {
    CTX = ctx;
    raum.daten = { tisch: einst(raum).tisch || "roulette", konto: {}, bilanz: {}, slots: {}, ticker: [], timer: {}, endetUm: {}, nachschub: {} };
    for (const s of Object.values(raum.spieler)) { s.zuschauer = false; s.punkte = 0; }
    rNeu(raum); bNeu(raum);
    ctx.sende(raum);
  },
  beenden(raum) {
    const d = raum.daten;
    if (d?.timer) for (const k of Object.keys(d.timer)) clearTimeout(d.timer[k]);
  },
  istVorbei: () => false,
  aktion(raum, { spielerId: id, istHost }, typ, x, ctx) {
    CTX = ctx;
    const d = raum.daten;
    if (!d) return;
    // vor jeder Aktion das echte Guthaben übernehmen (zwischendurch im Laden ausgegeben? zweiter Raum?): gesetzt wird nur, was wirklich da ist
    const echt = d.konto[id] != null ? ctx.kontoSync(raum, id) : null;
    if (echt != null && echt !== d.konto[id]) { d.konto[id] = Math.min(MAX_KONTO, echt); if (raum.spieler[id]) raum.spieler[id].punkte = d.konto[id]; }
    if (typ === "konto") {
      // Guthaben kommt vom Ayris-Konto auf dem Server (nie vom Gerät); danach bucht jede Runde direkt dorthin
      if (d.konto[id] != null || d.laedt?.[id]) return;
      (d.laedt ||= {})[id] = true;
      ctx.kontoLaden(raum, id).then((k) => {
        d.laedt[id] = false;
        if (raum.daten !== d || d.konto[id] != null || k == null) return;
        d.konto[id] = Math.max(0, Math.min(MAX_KONTO, Math.floor(k)));
        if (raum.spieler[id]) raum.spieler[id].punkte = d.konto[id];
        ctx.sende(raum);
      }).catch(() => { d.laedt[id] = false; });
      return;
    }
    if (d.konto[id] == null) return "Dein Guthaben wird noch geladen …";
    if (typ === "tisch") {
      if (!istHost || !TISCHE.includes(x) || x === d.tisch) return;
      if (tischBesetzt(d)) return "Warte, bis die laufende Runde vorbei ist.";
      tischRaeumen(raum);
      d.tisch = x;
      raum.einstellungen.casino = { ...einst(raum), tisch: x };
      rNeu(raum); bNeu(raum);
      return ctx.sende(raum);
    }
    if (d.tisch === "roulette") return rAktion(raum, id, typ, x, ctx);
    if (d.tisch === "blackjack") return bAktion(raum, id, typ, x, ctx);
    if (d.tisch === "slots") return sAktion(raum, id, typ, x, ctx);
  },
  spielerZurueck(raum, id) {
    const s = raum.spieler[id];
    if (s) s.zuschauer = false;
  },
  spielerWeg(raum, id, ctx) {
    const d = raum.daten;
    if (!d) return;
    // Laufende Blackjack-Hand: stehen bleiben
    if (d.b?.phase === "spielen" && d.b.dran?.id === id) { for (const h of d.b.haende[id] || []) h.fertig = true; bWeiter(raum, ctx); }
  },
  spielerInfo: (raum, s) => ({ konto: raum.daten?.konto?.[s.id] ?? null }),
  ansicht(raum) {
    const d = raum.daten, r = d.r, b = d.b;
    const rest = (k) => (d.endetUm[k] ? Math.max(0, d.endetUm[k] - Date.now()) : 0);
    const verdeckt = b.phase === "spielen";
    return {
      phase: "casino",
      tisch: d.tisch,
      konto: d.konto,
      bilanz: d.bilanz,
      ticker: d.ticker,
      roulette: { phase: r.phase, einsaetze: r.einsaetze, naechste: r.naechste || {}, bereit: r.bereit, zahl: r.phase === "setzen" ? null : r.zahl, verlauf: r.verlauf, gewinne: r.phase === "ergebnis" ? r.gewinne : {}, nr: r.nr, restMs: rest("r"), letzte: Object.keys(r.letzte) },
      blackjack: {
        phase: b.phase, einsatz: b.einsatz, naechste: b.naechste || {}, bereit: b.bereit, nr: b.nr, restMs: rest("b"), dran: b.dran, letzte: b.letzte, neuGemischt: b.neuGemischt,
        dealer: verdeckt ? [b.dealer[0], null] : b.dealer, dealerWert: b.dealer.length ? handWert(verdeckt ? [b.dealer[0]] : b.dealer).summe : null, dealerBJ: !!b.dealerBJ,
        haende: Object.fromEntries(Object.entries(b.haende).map(([id, l]) => [id, l.map((h) => ({ karten: h.karten, einsatz: h.einsatz, fertig: h.fertig, verdoppelt: !!h.verdoppelt, ergebnis: h.ergebnis || null, rueck: h.rueck || 0, wert: handWert(h.karten).summe, weich: handWert(h.karten).weich, bj: istBJ(h), kannTeilen: l.length === 1 && h.karten.length === 2 && punkt(h.karten[0]) === punkt(h.karten[1]), kannVerdoppeln: h.karten.length === 2 && !h.asseGeteilt }))])),
      },
      slots: d.slots,
    };
  },
  _intern: { rouletteFaktor, handWert, slotFaktor, walzenSymbol, SYMBOLE },
};
