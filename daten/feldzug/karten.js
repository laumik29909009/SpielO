// =============================================================
//  Feldzug – Karten
//  Jede Karte ist ein Sechseck-Raster (Zeilen versetzt, "odd-r"): ein Zeichen = ein Feld,
//  gleiches Zeichen = gleiches Gebiet, "." = Wasser. Umrisse und Nachbarschaften werden daraus
//  berechnet. Seewege verbinden Gebiete über das Wasser.
//  Prüfen: node scripts/feldzug-karten-pruefen.js
// =============================================================
const KARTEN = [
  {
    id: "insel",
    name: "Kleine Inselgruppe",
    text: "Drei Inseln, 12 Gebiete – schnelle Partie für 2 bis 3",
    spieler: [2, 3],
    raster: [
      "...................",
      "..AAABB......EEFF..",
      ".AAABBB.....EEEFFF.",
      ".CCCDDB......GGHHF.",
      "..CCDDD.....GGGHH..",
      "...CC.D......GG....",
      "...................",
      ".....IIJJJ.KK......",
      "....IIIJJKKKLL.....",
      ".....IIJJ.KKLL.....",
      "........J..LL......",
      "...................",
    ],
    kontinente: {
      west: { name: "Westinsel", bonus: 2, farbe: "#7fae5a" },
      nord: { name: "Nordinsel", bonus: 2, farbe: "#7fa3c9" },
      sued: { name: "Südinsel", bonus: 2, farbe: "#d8b25c" },
    },
    gebiete: {
      A: ["Leuchtturm", "west"], B: ["Hafenstadt", "west"], C: ["Moorwiesen", "west"], D: ["Steinbruch", "west"],
      E: ["Gletscher", "nord"], F: ["Fjordheim", "nord"], G: ["Kiefernwald", "nord"], H: ["Bärenpass", "nord"],
      I: ["Palmenbucht", "sued"], J: ["Vulkan", "sued"], K: ["Mangroven", "sued"], L: ["Korallenriff", "sued"],
    },
    seewege: [["B", "E"], ["D", "I"], ["G", "K"]],
  },
  {
    id: "deutschland",
    name: "Deutschland",
    text: "Die 16 Bundesländer in vier Regionen – für 2 bis 4",
    spieler: [2, 4],
    raster: [
      "........SS.......",
      ".......SSSMMMM...",
      "......NHSMMMMMM..",
      ".....RNNNNMMMMP..",
      "....NNNNNNNPPPPP.",
      "...NNNNNNNAAPBPP.",
      "..WWNNNNNAAAPPPP.",
      "..WWWWWNNNAAPPP..",
      "..WWWWWWEETAAXXX.",
      "...WWWWEEETTXXXX.",
      "...ZZWEEETTTXXX..",
      "..ZZZZEEEYYYYY...",
      "..ZZZZKEEYYYYYY..",
      "..LLZKKKYYYYYYY..",
      "...LZKKKYYYYYYY..",
      "....KKKKKYYYYYY..",
      ".....KKKKYYYYY...",
      ".................",
    ],
    kontinente: {
      nord: { name: "Norden", bonus: 3, farbe: "#7fa3c9" },
      ost: { name: "Osten", bonus: 4, farbe: "#c98f7f" },
      west: { name: "Westen", bonus: 3, farbe: "#7fae5a" },
      sued: { name: "Süden", bonus: 2, farbe: "#d8b25c" },
    },
    gebiete: {
      S: ["Schleswig-Holstein", "nord"], H: ["Hamburg", "nord"], R: ["Bremen", "nord"], N: ["Niedersachsen", "nord"], M: ["Mecklenburg-Vorpommern", "nord"],
      B: ["Berlin", "ost"], P: ["Brandenburg", "ost"], A: ["Sachsen-Anhalt", "ost"], X: ["Sachsen", "ost"], T: ["Thüringen", "ost"],
      W: ["Nordrhein-Westfalen", "west"], E: ["Hessen", "west"], Z: ["Rheinland-Pfalz", "west"], L: ["Saarland", "west"],
      K: ["Baden-Württemberg", "sued"], Y: ["Bayern", "sued"],
    },
    seewege: [],
  },
  {
    id: "fantasia",
    name: "Fantasia",
    text: "Fünf Reiche, 26 Gebiete – für 3 bis 6",
    spieler: [2, 6],
    raster: [
      "..............................",
      "..AAABBB.........KKKLLL.......",
      ".AAAABBBCC......KKKKLLLMM.....",
      "..DDDBBCCC.......NNNLLMMM.....",
      "..DDDEECC........NNNOOMMM.....",
      "...DDEEE..........NNOOO.......",
      "....EEE.......................",
      "..............................",
      ".......FFFGGG.....PPPQQQ......",
      "......FFFFGGGH...PPPPQQQRR....",
      ".......IIIGGHH....SSSQQRRR....",
      "......IIIJJHHH....SSSTTRR.....",
      ".......IIJJJ.......SSTTT......",
      "..............................",
      "..........UUU....XXX..........",
      ".........UUUVVV.XXXYY.........",
      "..........WWVVV..ZZYYY........",
      "..........WWW....ZZZ..........",
      "..............................",
    ],
    kontinente: {
      eis: { name: "Eisreich", bonus: 3, farbe: "#a9c7de" },
      elfen: { name: "Elfenwald", bonus: 3, farbe: "#7fae5a" },
      wueste: { name: "Wüstenreich", bonus: 4, farbe: "#d8b25c" },
      zwerge: { name: "Zwergenberge", bonus: 5, farbe: "#a08a7a" },
      drachen: { name: "Dracheninseln", bonus: 2, farbe: "#c97f7f" },
    },
    gebiete: {
      A: ["Frostgipfel", "eis"], B: ["Eiszahn", "eis"], C: ["Nordlichtbucht", "eis"], D: ["Schneefeld", "eis"], E: ["Wolfstal", "eis"],
      K: ["Mondhain", "elfen"], L: ["Silberquell", "elfen"], M: ["Elfenhafen", "elfen"], N: ["Rankenmoor", "elfen"], O: ["Sternenlichtung", "elfen"],
      F: ["Sandmeer", "wueste"], G: ["Oase Amun", "wueste"], H: ["Glutküste", "wueste"], I: ["Skorpiondünen", "wueste"], J: ["Pyramidenfeld", "wueste"],
      P: ["Eisenberg", "zwerge"], Q: ["Goldmine", "zwerge"], R: ["Ambossfeste", "zwerge"], S: ["Tiefenschacht", "zwerge"], T: ["Runentor", "zwerge"],
      U: ["Feuerkrater", "drachen"], V: ["Schuppenküste", "drachen"], W: ["Aschefeld", "drachen"],
      X: ["Drachenhort", "drachen"], Y: ["Klauenriff", "drachen"], Z: ["Rauchinsel", "drachen"],
    },
    seewege: [["C", "K"], ["E", "F"], ["O", "Q"], ["H", "P"], ["J", "U"], ["T", "X"], ["V", "X"], ["N", "C"]],
  },
];

// ---------- Geometrie aus dem Raster berechnen ----------
const NACHBAR_GERADE = [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
const NACHBAR_UNGERADE = [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]];
function aufbereiten(k) {
  const felder = {}; // Zeichen -> [[r,c], ...]
  k.raster.forEach((zeile, r) => [...zeile].forEach((ch, c) => { if (ch !== "." && ch !== " ") (felder[ch] ||= []).push([r, c]); }));
  const zeichen = (r, c) => { const ch = k.raster[r]?.[c]; return ch && ch !== "." && ch !== " " ? ch : null; };
  const nachbarn = {};
  for (const [ch, liste] of Object.entries(felder)) {
    const n = new Set();
    for (const [r, c] of liste) for (const [dr, dc] of (r % 2 ? NACHBAR_UNGERADE : NACHBAR_GERADE)) { const x = zeichen(r + dr, c + dc); if (x && x !== ch) n.add(x); }
    nachbarn[ch] = n;
  }
  for (const [a, b] of k.seewege) { nachbarn[a]?.add(b); nachbarn[b]?.add(a); }
  const gebiete = Object.keys(k.gebiete).map((id) => {
    const f = felder[id] || [];
    // Mittelpunkt: Feld, das dem Schwerpunkt am nächsten liegt (damit die Truppenzahl im Gebiet steht)
    const xy = f.map(([r, c]) => [c + (r % 2 ? 0.5 : 0), r]);
    const sx = xy.reduce((a, p) => a + p[0], 0) / (xy.length || 1), sy = xy.reduce((a, p) => a + p[1], 0) / (xy.length || 1);
    const mitte = xy.reduce((best, p) => (!best || (p[0] - sx) ** 2 + (p[1] - sy) ** 2 < (best[0] - sx) ** 2 + (best[1] - sy) ** 2 ? p : best), null) || [0, 0];
    return { id, name: k.gebiete[id][0], kontinent: k.gebiete[id][1], felder: f, mitte, nachbarn: [...(nachbarn[id] || [])].filter((x) => k.gebiete[x]).sort() };
  });
  return {
    id: k.id, name: k.name, text: k.text, spieler: k.spieler, kontinente: k.kontinente, seewege: k.seewege,
    breite: Math.max(...k.raster.map((z) => z.length)), hoehe: k.raster.length,
    gebiete, wasser: null,
  };
}
// Weltkarte mit echten Umrissen (erzeugt von scripts/feldzug-welt.py aus Natural Earth, gemeinfrei)
let WELT = null;
try {
  const w = require("./welt.json");
  WELT = { id: "welt", name: "Weltkarte", text: "46 Gebiete auf 6 Kontinenten – das große Spiel für 2 bis 6", spieler: [2, 6], form: "umriss",
    breite: w.breite, hoehe: w.hoehe, kontinente: w.kontinente, seewege: w.seewege, gebiete: w.gebiete };
} catch { WELT = null; }
const AUFBEREITET = Object.fromEntries([...(WELT ? [["welt", WELT]] : []), ...KARTEN.map((k) => [k.id, aufbereiten(k)])]);
module.exports = { KARTEN: AUFBEREITET, ROH: KARTEN };
