// =============================================================
//  Spiel-Modul: Kreuz & Quiz (Tic-Tac-Toe mit Kategorien)
//  - Modus „Raster“: 3×3-Feld, über jeder Spalte und neben jeder Zeile eine Bedingung.
//    Ein Feld bekommt, wer etwas nennt, das BEIDE erfüllt (z. B. FC Bayern × Frankreich → Ribéry).
//    Prüfung: Antwortliste → Wikidata → Abstimmung der Mitspieler.
//  - Modus „Normal“: klassisches Tic-Tac-Toe.
//  - Zwei Seiten (✖ und ◯); mit mehr Menschen spielen Teams, allein spielt der Computer mit.
//  - Drei in einer Reihe gewinnt; ist das Feld voll oder geht nichts mehr, zählen die Felder.
//  - Hausregel „Klauen“: ein gegnerisches Feld mit einer anderen richtigen Antwort übernehmen.
// =============================================================
const { raster: RASTER, pools: POOLS, vollstaendig: VOLL } = require("../daten/kreuz/raster");
const WD = require("./kreuz-wikidata");
const { tf } = require("./tempo");
const LINIEN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const BOTS = [{ name: "Robo-Rudi", avatar: "🤖" }, { name: "Professor Quiz", avatar: "🦉" }, { name: "Kara Kartenhai", avatar: "🦈" }];
const ABSTIMMUNG_MS = 12000, ERGEBNIS_MS = 2600, BOT_MS = [1600, 3200], MAX_ZUEGE = 40;
const einst = (raum) => raum.einstellungen.kreuz;
const mischen = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const istBot = (d, id) => d.bots.some((b) => b.id === id);

// Eigene Raster: liegen nur auf dem Server (die Antwortlisten sollen nicht an alle Geräte gehen)
const EIGENE = new Map();
let eigeneNr = 0;

// ---------- Text vergleichen (Tippfehler-tolerant) ----------
const norm = (t) => String(t || "").toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
function levenshtein(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    v = n;
  }
  return v[b.length];
}
// Passt ein Name zu einem Listeneintrag? (auch nur Nachname bei Personen mit 2+ Wörtern)
function treffer(antwort, liste) {
  const a = norm(antwort);
  if (a.length < 2) return null;
  // 1. genau gleich
  for (const e of liste) if (norm(e) === a) return e;
  // 2. Anfang oder Ende eines längeren Namens: „Bad Homburg“ → „Bad Homburg vor der Höhe“, „Van Dijk“ → „Virgil van Dijk“
  if (a.length >= 4) for (const e of liste) { const n = norm(e); if (n.startsWith(a + " ") || n.endsWith(" " + a)) return e; }
  // 3. mit kleinen Tippfehlern
  for (const e of liste) {
    const n = norm(e);
    const tol = n.length >= 9 ? 2 : n.length >= 5 ? 1 : 0;
    if (n === a || levenshtein(n, a) <= tol) return e;
    const teile = n.split(" ");
    if (teile.length > 1 && a.length >= 4 && levenshtein(teile[teile.length - 1], a) <= (a.length >= 7 ? 1 : 0)) return e;
  }
  return null;
}

// ---------- Ablauf ----------
function planen(raum, ms, fn) {
  const d = raum.daten;
  clearTimeout(d.timer);
  const nr = ++d.planNr;
  d.endetUm = ms ? Date.now() + ms : null;
  if (ms) d.timer = setTimeout(() => { if (raum.daten === d && d.planNr === nr) fn(); }, ms);
}
const werAntwortet = (d) => { const s = d.seiten[d.dran]; return s.spieler[d.zugNr[d.dran] % s.spieler.length]; };

function zugStarten(raum, ctx) {
  const d = raum.daten;
  d.phase = "zug";
  d.pruefung = null;
  const id = werAntwortet(d);
  const sek = einst(raum).sekunden;
  if (istBot(d, id) || !raum.spieler[id]?.online) planen(raum, BOT_MS[0] + Math.random() * (BOT_MS[1] - BOT_MS[0]), () => botZug(raum, ctx));
  else if (sek) planen(raum, sek * 1000, () => { d.letzte = { seite: d.dran, von: id, feld: null, antwort: null, richtig: false, grund: "Zeit abgelaufen" }; weiter(raum, ctx, false); });
  else planen(raum, 0);
  ctx.sende(raum);
}

function weiter(raum, ctx, erfolg) {
  const d = raum.daten;
  d.zuege++;
  d.zugNr[d.dran]++;
  d.passeInFolge = erfolg ? 0 : d.passeInFolge + 1;
  const sieger = gewinner(d);
  const voll = d.brett.every(Boolean);
  if (sieger !== null || voll || d.zuege >= MAX_ZUEGE || d.passeInFolge >= 4) return ende(raum, ctx, sieger);
  d.dran = 1 - d.dran;
  d.phase = "ergebnis";
  planen(raum, ERGEBNIS_MS * tf(raum), () => zugStarten(raum, ctx));
  ctx.sende(raum);
}
function gewinner(d) {
  for (const l of LINIEN) {
    const [a, b, c] = l.map((i) => d.brett[i]?.s);
    if (a !== undefined && a === b && b === c) { d.linie = l; return a; }
  }
  return null;
}
function ende(raum, ctx, sieger) {
  const d = raum.daten;
  clearTimeout(d.timer);
  const zahl = [0, 1].map((s) => d.brett.filter((f) => f?.s === s).length);
  if (sieger === null && zahl[0] !== zahl[1]) sieger = zahl[0] > zahl[1] ? 0 : 1;
  d.sieger = sieger;
  d.phase = "ende";
  d.endetUm = null;
  for (const [i, s] of d.seiten.entries()) {
    const punkte = zahl[i] * 10 + (sieger === i ? 100 : sieger === null ? 30 : 0);
    for (const id of s.spieler) {
      const b = d.bots.find((x) => x.id === id);
      if (b) b.punkte = punkte; else if (raum.spieler[id]) raum.spieler[id].punkte = punkte;
    }
  }
  ctx.sende(raum);
}

// ---------- Raster: Antwort prüfen ----------
const schonGenannt = (d, roh) => [...d.benutzt].find((b) => norm(b) === norm(roh) || levenshtein(norm(b), norm(roh)) <= 1);
function feldFrei(raum, d, feld, seite) {
  const f = d.brett[feld];
  if (!f) return true;
  return einst(raum).klauen && d.modus === "raster" && f.s !== seite;
}
async function antwortPruefen(raum, ctx, id, feld, text) {
  const d = raum.daten;
  const r = d.raster;
  const zeile = Math.floor(feld / 3), spalte = feld % 3;
  const liste = r.felder[zeile][spalte] || [];
  const roh = String(text || "").trim().slice(0, 60);
  if (!roh) return;
  d.phase = "pruefen";
  d.pruefung = { feld, antwort: roh, von: id, seite: d.dran, schritt: "liste" };
  planen(raum, 0);
  ctx.sende(raum);
  // 0. Genau ein bekannter Begriff, der hier nicht passt (z. B. „Bremen“ bei Italien): falsch, ohne Tippfehler-Spielraum
  const poolListe = r.pool && POOLS[r.pool] ? POOLS[r.pool] : [];
  const exakt = (l) => l.find((n) => norm(n) === norm(roh));
  if (!exakt(liste) && exakt(poolListe) && VOLL[r.pool]) return urteil(raum, ctx, false, exakt(poolListe), "passt nicht zu beiden Bedingungen");
  // 1. Liste (vollständig aus Wikidata, siehe scripts/kreuz-daten.js)
  const t = treffer(roh, liste);
  if (t) return urteil(raum, ctx, true, t, "Antwortliste");
  // 1b. Anfangsbuchstabe kann man sofort prüfen
  const anfang = r.zeilen[zeile].anfang || r.spalten[spalte].anfang;
  const erster = (x) => norm(x).charAt(0);
  if (anfang && erster(roh) !== erster(anfang)) return urteil(raum, ctx, false, roh, `beginnt nicht mit ${anfang}`);
  // 2. Bei vollständigen Listen: bekannter, aber unpassender Begriff ist falsch
  const poolName = r.pool && POOLS[r.pool] ? treffer(roh, POOLS[r.pool]) : null;
  if (poolName && VOLL[r.pool]) return urteil(raum, ctx, false, poolName, "passt nicht zu beiden Bedingungen");
  // 3. Wikidata (z. B. Fußballer: Verein und Nationalität)
  // Bedingungen, die Wikidata prüfen kann (Anfangsbuchstabe ist oben schon geprüft)
  const bed = [r.zeilen[zeile], r.spalten[spalte]].filter((b) => !b.anfang).map((b) => b.wd);
  if (bed.length && bed.every(Boolean)) {
    d.pruefung.schritt = "wikidata";
    ctx.sende(raum);
    const w = await WD.pruefe(poolName || roh, bed);
    if (raum.daten !== d || d.phase !== "pruefen") return;
    if (w.ergebnis === true) return urteil(raum, ctx, true, w.name || roh, "laut Wikidata");
  }
  // 4. Abstimmung der anderen (sonst: unbekannt = falsch)
  const waehler = Object.values(raum.spieler).filter((s) => s.online && !s.zuschauer && s.id !== id).map((s) => s.id);
  if (!waehler.length) return urteil(raum, ctx, false, roh, "nicht in der Liste und nicht bestätigt");
  d.phase = "abstimmung";
  d.pruefung.schritt = "abstimmung";
  d.pruefung.stimmen = {};
  d.pruefung.waehler = waehler;
  planen(raum, ABSTIMMUNG_MS, () => abstimmungEnde(raum, ctx));
  ctx.sende(raum);
}
function abstimmungEnde(raum, ctx) {
  const d = raum.daten;
  if (d.phase !== "abstimmung") return;
  const st = Object.values(d.pruefung.stimmen);
  const ja = st.filter(Boolean).length, nein = st.length - ja;
  urteil(raum, ctx, ja > nein, d.pruefung.antwort, ja > nein ? `Abstimmung ${ja}:${nein}` : `Abstimmung ${ja}:${nein}`);
}
function urteil(raum, ctx, richtig, name, grund) {
  const d = raum.daten;
  const p = d.pruefung;
  d.letzte = { seite: p.seite, von: p.von, feld: p.feld, antwort: name, richtig, grund };
  if (richtig) {
    d.benutzt.add(name);
    d.brett[p.feld] = { s: p.seite, antwort: name, von: p.von };
  }
  d.pruefung = null;
  weiter(raum, ctx, richtig);
}

// ---------- Computer ----------
const STUFE_WISSEN = { einfach: 0.45, mittel: 0.7, schwer: 0.9 };
function besteFelder(d, seite, frei) {
  // Gewinnen > Blocken > Mitte > Ecken > Rest
  for (const l of LINIEN) { const eig = l.filter((i) => d.brett[i]?.s === seite).length; const f = l.filter((i) => frei(i)); if (eig === 2 && f.length === 1) return [f[0]]; }
  for (const l of LINIEN) { const geg = l.filter((i) => d.brett[i]?.s === 1 - seite).length; const f = l.filter((i) => frei(i) && !d.brett[i]); if (geg === 2 && f.length === 1) return [f[0]]; }
  return [4, 0, 2, 6, 8, 1, 3, 5, 7].filter(frei);
}
function minimax(brett, seite, ich) {
  for (const l of LINIEN) { const [a, b, c] = l.map((i) => brett[i]); if (a !== null && a === b && b === c) return a === ich ? 10 : -10; }
  if (brett.every((x) => x !== null)) return 0;
  const werte = [];
  for (let i = 0; i < 9; i++) if (brett[i] === null) { brett[i] = seite; werte.push(minimax(brett, 1 - seite, ich)); brett[i] = null; }
  return seite === ich ? Math.max(...werte) : Math.min(...werte);
}
function botZug(raum, ctx) {
  const d = raum.daten;
  if (d.phase !== "zug") return;
  const stufe = einst(raum).stufe || "mittel";
  const seite = d.dran, id = werAntwortet(d);
  const frei = (i) => feldFrei(raum, d, i, seite);
  if (d.modus === "normal") {
    const offen = [...Array(9).keys()].filter((i) => !d.brett[i]);
    let feld;
    if (stufe === "schwer" || (stufe === "mittel" && Math.random() < 0.7)) {
      const b = d.brett.map((f) => (f ? f.s : null));
      let best = -99;
      for (const i of mischen(offen)) { b[i] = seite; const w = minimax(b, 1 - seite, seite); b[i] = null; if (w > best) { best = w; feld = i; } }
    } else feld = stufe === "mittel" ? besteFelder(d, seite, (i) => !d.brett[i])[0] : offen[Math.floor(Math.random() * offen.length)];
    d.pruefung = { feld, seite, von: id };
    d.letzte = { seite, von: id, feld, richtig: true };
    d.brett[feld] = { s: seite, von: id };
    d.pruefung = null;
    return weiter(raum, ctx, true);
  }
  // Raster: Feld mit bekannter Antwort wählen (oder passen)
  const bekannt = (i) => (d.raster.bekannt?.[Math.floor(i / 3)][i % 3]?.length ? d.raster.bekannt : d.raster.felder)[Math.floor(i / 3)][i % 3] || [];
  const kandidaten = besteFelder(d, seite, frei).filter((i) => {
    const l = bekannt(i);
    return l.some((a) => !d.benutzt.has(a));
  });
  if (!kandidaten.length || Math.random() > STUFE_WISSEN[stufe]) {
    // weiß nichts: passt (oder rät falsch)
    d.letzte = { seite, von: id, feld: null, antwort: null, richtig: false, grund: "passt" };
    return weiter(raum, ctx, false);
  }
  const feld = stufe === "einfach" ? kandidaten[Math.floor(Math.random() * kandidaten.length)] : kandidaten[0];
  const l = bekannt(feld).filter((a) => !d.benutzt.has(a) && !schonGenannt(d, a));
  if (!l.length) { d.letzte = { seite, von: id, feld: null, antwort: null, richtig: false, grund: "passt" }; return weiter(raum, ctx, false); }
  antwortPruefen(raum, ctx, id, feld, l[Math.floor(Math.random() * l.length)]).catch((e) => console.error("Kreuz & Quiz:", e));
}

// ---------- Raster auswählen ----------
function rasterFuer(e) {
  if (e.raster === "eigenes" && EIGENE.has(e.eigenesId)) return EIGENE.get(e.eigenesId);
  const passend = RASTER.filter((r) => e.raster === "zufall" || r.id === e.raster || (e.raster?.startsWith("thema:") && r.thema === e.raster.slice(6)));
  return (passend.length ? mischen(passend) : mischen(RASTER))[0];
}
function eigenesPruefen(r) {
  if (!r || typeof r !== "object") return null;
  const txt = (x, n = 40) => String(x || "").trim().slice(0, n);
  const zeilen = (Array.isArray(r.zeilen) ? r.zeilen : []).slice(0, 3).map((z) => ({ t: txt(z?.t ?? z) }));
  const spalten = (Array.isArray(r.spalten) ? r.spalten : []).slice(0, 3).map((z) => ({ t: txt(z?.t ?? z) }));
  if (zeilen.length !== 3 || spalten.length !== 3 || [...zeilen, ...spalten].some((z) => !z.t)) return null;
  const felder = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (Array.isArray(r.felder?.[i]?.[j]) ? r.felder[i][j] : []).slice(0, 40).map((a) => txt(a, 50)).filter(Boolean)));
  return { id: "eigenes", thema: "eigenes", titel: txt(r.titel, 50) || "Eigenes Raster", zeilen, spalten, felder, pool: null, eigen: true };
}

module.exports = {
  meta: () => ({ raster: RASTER.map((r) => ({ id: r.id, titel: r.titel, thema: r.thema })) }),
  standardEinstellungen: () => ({ modus: "raster", raster: "zufall", sekunden: 45, klauen: false, bots: 1 }),
  einstellungenSetzen(alt, e) {
    const neu = { ...alt };
    if (e.modus !== undefined) neu.modus = e.modus === "normal" ? "normal" : "raster";
    if (e.raster !== undefined && typeof e.raster === "string" && e.raster.length < 40) neu.raster = e.raster;
    if (e.sekunden !== undefined) neu.sekunden = [0, 30, 45, 60].includes(+e.sekunden) ? +e.sekunden : 45;
    if (e.klauen !== undefined) neu.klauen = !!e.klauen;
    if (e.eigenes !== undefined) {
      const r = eigenesPruefen(e.eigenes);
      if (r) {
        const id = "e" + ++eigeneNr;
        EIGENE.set(id, r);
        if (EIGENE.size > 300) EIGENE.delete(EIGENE.keys().next().value);
        neu.raster = "eigenes"; neu.eigenesId = id; neu.eigenesTitel = r.titel;
      }
    }
    return neu;
  },
  starten(raum, ctx) {
    const e = einst(raum);
    const menschen = Object.values(raum.spieler).filter((s) => s.online && !s.zuschauer);
    if (!menschen.length) return "Niemand da.";
    const ids = mischen(menschen.map((s) => s.id));
    const bots = ids.length < 2 ? [{ ...mischen(BOTS)[0], id: "bot1", punkte: 0 }] : [];
    const seiten = [{ zeichen: "X", spieler: [] }, { zeichen: "O", spieler: [] }];
    [...ids, ...bots.map((b) => b.id)].forEach((id, i) => seiten[i % 2].spieler.push(id));
    const r = e.modus === "raster" ? rasterFuer(e) : null;
    raum.daten = {
      modus: e.modus, raster: r, seiten, bots, brett: Array(9).fill(null), benutzt: new Set(),
      dran: Math.random() < 0.5 ? 0 : 1, zugNr: [0, 0], zuege: 0, passeInFolge: 0,
      phase: "zug", pruefung: null, letzte: null, linie: null, sieger: null, timer: null, planNr: 0, endetUm: null,
    };
    zugStarten(raum, ctx);
  },
  beenden(raum) { if (raum.daten) clearTimeout(raum.daten.timer); },
  istVorbei: (raum) => raum.daten?.phase === "ende",
  aktion(raum, { spielerId }, typ, daten, ctx) {
    const d = raum.daten;
    if (!d) return;
    if (typ === "stimme" && d.phase === "abstimmung" && d.pruefung?.waehler.includes(spielerId)) {
      d.pruefung.stimmen[spielerId] = !!daten;
      if (d.pruefung.waehler.every((w) => w in d.pruefung.stimmen)) return abstimmungEnde(raum, ctx);
      return ctx.sende(raum);
    }
    if (d.phase !== "zug" || werAntwortet(d) !== spielerId) return;
    const feld = parseInt(daten?.feld);
    if (typ === "passen" && d.modus === "raster") { d.letzte = { seite: d.dran, von: spielerId, feld: null, antwort: null, richtig: false, grund: "passt" }; return weiter(raum, ctx, false); }
    if (!(feld >= 0 && feld < 9) || !feldFrei(raum, d, feld, d.dran)) return "Dieses Feld ist schon belegt.";
    if (typ === "setzen" && d.modus === "normal") { d.brett[feld] = { s: d.dran, von: spielerId }; d.letzte = { seite: d.dran, von: spielerId, feld, richtig: true }; return weiter(raum, ctx, true); }
    if (typ === "antwort" && d.modus === "raster") {
      const roh = String(daten?.text || "").trim();
      if (!roh) return "Bitte eine Antwort eingeben.";
      const schon = schonGenannt(d, roh);
      if (schon) return `„${schon}“ wurde schon genannt.`;
      antwortPruefen(raum, ctx, spielerId, feld, roh).catch((e) => console.error("Kreuz & Quiz:", e));
    }
  },
  spielerZurueck() {},
  spielerWeg(raum, id, ctx) {
    const d = raum.daten;
    if (!d || d.phase === "ende") return;
    if (d.phase === "zug" && werAntwortet(d) === id) planen(raum, 1500, () => botZug(raum, ctx));
  },
  spielerInfo: () => ({}),
  ansicht(raum) {
    const d = raum.daten, r = d.raster;
    return {
      phase: d.phase, modus: d.modus, dran: d.dran, wer: d.phase === "zug" ? werAntwortet(d) : null,
      seiten: d.seiten, brett: d.brett, linie: d.linie, sieger: d.sieger, letzte: d.letzte, zuege: d.zuege,
      pruefung: d.pruefung ? { feld: d.pruefung.feld, antwort: d.pruefung.antwort, von: d.pruefung.von, seite: d.pruefung.seite, schritt: d.pruefung.schritt, waehler: d.pruefung.waehler, abgestimmt: d.pruefung.stimmen ? Object.keys(d.pruefung.stimmen) : [] } : null,
      raster: r ? { titel: r.titel, thema: r.thema, zeilen: r.zeilen.map((z) => z.t), spalten: r.spalten.map((z) => z.t), pool: r.pool, eigen: !!r.eigen,
        // Am Ende: Beispiel-Lösungen je Feld zeigen
        loesungen: d.phase === "ende" ? (r.bekannt || r.felder).map((z, i) => z.map((l, j) => (l.length ? l : r.felder[i][j]).slice(0, 4))) : null } : null,
      benutzt: [...d.benutzt], klauen: !!einst(raum).klauen,
      restMs: d.endetUm ? Math.max(0, d.endetUm - Date.now()) : 0, sekunden: einst(raum).sekunden,
      bots: d.bots.map((b) => ({ id: b.id, name: b.name, avatar: b.avatar, punkte: b.punkte, online: true, bot: true })),
    };
  },
  _intern: { treffer, norm, eigenesPruefen, RASTER },
};
