// =============================================================
//  Figürle: Katalog aller Teile (gemeinsam für Browser und Server)
//  - Browser: window.FigurTeile, Server: require("./public/figur-teile.js")
//  - Eine Figur ist ein kleines Objekt { haut: "2", frisur: "kurz", … }; jeder Wert ist eine Teil-ID dieser Liste
//  - Teile mit `advent` (Tag 1–24) gibt es nur über den Adventskalender (gehören dann zum Besitz des Spielers)
//  - pruefen() ersetzt unbekannte oder nicht besessene Teile durch Standardwerte (Server und Browser)
// =============================================================
(function (wurzel, fabrik) {
  const x = fabrik();
  if (typeof module !== "undefined" && module.exports) module.exports = x;
  else wurzel.FigurTeile = x;
})(typeof self !== "undefined" ? self : this, function () {
  const FARBEN = {
    haut: [["Porzellan", "#fbe3d0"], ["Hell", "#f6d2b8"], ["Sand", "#eebd9a"], ["Honig", "#e0a57b"], ["Oliv", "#cf8e60"], ["Karamell", "#b9774d"], ["Braun", "#9a5d3b"], ["Kakao", "#7a4529"], ["Ebenholz", "#5a301c"], ["Rosé", "#f2c9c0"]],
    haar: [["Schwarz", "#1c1614"], ["Dunkelbraun", "#3b2416"], ["Braun", "#5a3a22"], ["Kastanie", "#7a4a2a"], ["Hellbraun", "#94683e"], ["Dunkelblond", "#b08a4e"], ["Blond", "#dcb96a"], ["Platin", "#ecdcb0"],
      ["Kupfer", "#a8431f"], ["Ingwer", "#cf6a2c"], ["Grau", "#9a9a9a"], ["Weiß", "#f1f1f1"], ["Blau", "#3b6fd4"], ["Rosa", "#e86fa8"], ["Grün", "#3fa86a"], ["Lila", "#8a5bc4"]],
    kleid: [["Rot", "#d8423a"], ["Orange", "#ee8a2c"], ["Gelb", "#f2c230"], ["Grün", "#4aa35a"], ["Türkis", "#2fb3a8"], ["Blau", "#3a74d4"], ["Dunkelblau", "#2a3f8a"], ["Lila", "#8a56c2"], ["Pink", "#e5649a"], ["Weiß", "#f4f1ea"], ["Grau", "#8c8f98"], ["Schwarz", "#2b2b33"]],
    schuh: [["Weiß", "#f4f1ea"], ["Schwarz", "#2b2b33"], ["Braun", "#7a4a2a"], ["Rot", "#d8423a"], ["Blau", "#3a74d4"], ["Gelb", "#f2c230"], ["Grün", "#4aa35a"], ["Grau", "#8c8f98"]],
    auge: [["Braun", "#5a331b"], ["Dunkelbraun", "#2b1a10"], ["Blau", "#2f6fc4"], ["Grün", "#3a8a4a"], ["Grau", "#6c7480"], ["Haselnuss", "#8a5a2a"], ["Schwarz", "#151515"], ["Violett", "#7a4ac0"]],
  };

  // Kategorien in der Reihenfolge des Editors. typ "farbe": Werte sind Indizes in FARBEN[farben]
  const KATEGORIEN = [
    { id: "haut", gruppe: "koerper", titel: "Haut", icon: "🖐️", typ: "farbe", farben: "haut" },
    { id: "kopf", gruppe: "koerper", titel: "Kopfform", icon: "🥚" },
    { id: "statur", gruppe: "koerper", titel: "Statur", icon: "📏" },
    { id: "augen", gruppe: "gesicht", titel: "Augen", icon: "👀" },
    { id: "augenfarbe", gruppe: "gesicht", titel: "Augenfarbe", icon: "🎨", typ: "farbe", farben: "auge" },
    { id: "brauen", gruppe: "gesicht", titel: "Brauen", icon: "🤨" },
    { id: "nase", gruppe: "gesicht", titel: "Nase", icon: "👃" },
    { id: "mund", gruppe: "gesicht", titel: "Mund", icon: "👄" },
    { id: "frisur", gruppe: "haar", titel: "Frisur", icon: "💇" },
    { id: "haarfarbe", gruppe: "haar", titel: "Haarfarbe", icon: "🎨", typ: "farbe", farben: "haar" },
    { id: "bart", gruppe: "haar", titel: "Bart", icon: "🧔" },
    { id: "oberteil", gruppe: "kleidung", titel: "Oberteil", icon: "👕" },
    { id: "oberteilfarbe", gruppe: "kleidung", titel: "Farbe Oberteil", icon: "🎨", typ: "farbe", farben: "kleid" },
    { id: "hose", gruppe: "kleidung", titel: "Hose / Rock", icon: "👖" },
    { id: "hosenfarbe", gruppe: "kleidung", titel: "Farbe Hose", icon: "🎨", typ: "farbe", farben: "kleid" },
    { id: "schuhe", gruppe: "kleidung", titel: "Schuhe", icon: "👟" },
    { id: "schuhfarbe", gruppe: "kleidung", titel: "Farbe Schuhe", icon: "🎨", typ: "farbe", farben: "schuh" },
    { id: "brille", gruppe: "extras", titel: "Brille", icon: "👓" },
    { id: "hut", gruppe: "extras", titel: "Kopfbedeckung", icon: "🧢" },
    { id: "hutfarbe", gruppe: "extras", titel: "Farbe Kopfbedeckung", icon: "🎨", typ: "farbe", farben: "kleid" },
    { id: "extra", gruppe: "extras", titel: "Extras", icon: "✨" },
  ];
  const GRUPPEN = [["koerper", "🧍 Körper"], ["gesicht", "😀 Gesicht"], ["haar", "💇 Haare"], ["kleidung", "👕 Kleidung"], ["extras", "✨ Extras"]];

  const L = (...paare) => paare.map(([id, name]) => ({ id, name }));
  const TEILE = {
    kopf: L(["rund", "Rund"], ["oval", "Oval"], ["breit", "Breit"]),
    statur: L(["normal", "Normal"], ["schlank", "Schlank"], ["rund", "Kugelrund"]),
    augen: L(["gross", "Kulleraugen"], ["rund", "Rund"], ["mandel", "Mandel"], ["klein", "Klein"], ["wimpern", "Wimpern"], ["muede", "Verschlafen"], ["staunend", "Staunend"], ["schmal", "Schmal"], ["katze", "Katze"], ["lach", "Lachaugen"]),
    brauen: L(["bogen", "Geschwungen"], ["gerade", "Gerade"], ["frech", "Frech"], ["dick", "Dick"], ["duenn", "Dünn"], ["sanft", "Sanft"], ["buschig", "Buschig"], ["kurz", "Kurz"]),
    nase: L(["knopf", "Knopf"], ["rund", "Rund"], ["spitz", "Spitz"], ["klein", "Klein"]),
    mund: L(["laecheln", "Lächeln"], ["breit", "Breites Lächeln"], ["grinsen", "Grinsen"], ["links", "Schmunzeln links"], ["rechts", "Schmunzeln rechts"], ["klein", "Kleiner Mund"], ["offen", "Offen lächelnd"], ["zunge", "Zunge raus"], ["gerade", "Gerade"], ["kuss", "Kussmund"]),
    frisur: L(["glatze", "Glatze"], ["kurz", "Kurz"], ["pilz", "Pilzkopf"], ["lang", "Lang"], ["zopf", "Pferdeschwanz"], ["zoepfe", "Zöpfe"], ["dutt", "Dutt"], ["afro", "Afro"], ["stachel", "Stachelig"], ["locken", "Locken"], ["tolle", "Tolle"], ["scheitel", "Seitenscheitel"], ["dutts", "Zwei Dutts"], ["kranz", "Haarkranz"]),
    bart: L(["x", "Kein Bart"], ["stoppel", "Stoppeln"], ["voll", "Vollbart"], ["schnauz", "Schnauzer"], ["ziege", "Ziegenbart"], ["koteletten", "Koteletten"]),
    oberteil: L(["tshirt", "T-Shirt"], ["pulli", "Pullover"], ["hoodie", "Kapuzenpulli"], ["jacke", "Jacke"]),
    hose: L(["lang", "Lange Hose"], ["kurz", "Shorts"], ["rock", "Rock"]),
    schuhe: L(["sneaker", "Sneaker"], ["stiefel", "Stiefel"], ["halb", "Halbschuhe"]),
    brille: L(["x", "Keine Brille"], ["rund", "Runde Brille"], ["eckig", "Eckige Brille"]),
    hut: L(["x", "Ohne"], ["muetze", "Wollmütze"], ["kappe", "Basecap"]),
    extra: L(["x", "Ohne"]),
  };
  for (const k of KATEGORIEN) {
    if (k.typ === "farbe") TEILE[k.id] = FARBEN[k.farben].map(([name], i) => ({ id: String(i), name }));
    for (const t of TEILE[k.id]) t.gratis = true;
  }

  // Adventskalender 2026: Tag → Gegenstand. kat = Kategorie der Figur, oder "geste" / "titel"
  const ADVENT = [
    { tag: 1, kat: "hut", id: "weihnacht", name: "Weihnachtsmütze" },
    { tag: 2, kat: "titel", id: "wichtel", name: "Titel „Wichtel“" },
    { tag: 3, kat: "extra", id: "schal", name: "Strickschal" },
    { tag: 4, kat: "hut", id: "geweih", name: "Rentier-Geweih" },
    { tag: 5, kat: "geste", id: "schneeball", name: "Geste: Schneeball werfen" },
    { tag: 6, kat: "oberteil", id: "lebkuchen", name: "Lebkuchen-Pulli" },
    { tag: 7, kat: "extra", id: "elfenohren", name: "Elfenohren" },
    { tag: 8, kat: "hut", id: "ohrenschuetzer", name: "Ohrenschützer" },
    { tag: 9, kat: "brille", id: "zucker", name: "Zuckerstangen-Brille" },
    { tag: 10, kat: "titel", id: "lebkuchenprofi", name: "Titel „Lebkuchen-Profi“" },
    { tag: 11, kat: "extra", id: "faeustlinge", name: "Fäustlinge" },
    { tag: 12, kat: "geste", id: "auspacken", name: "Geste: Geschenk auspacken" },
    { tag: 13, kat: "oberteil", id: "schneemann", name: "Schneemann-Pulli" },
    { tag: 14, kat: "extra", id: "glocke", name: "Glöckchen-Halsband" },
    { tag: 15, kat: "schuhe", id: "wichtel", name: "Wichtel-Schuhe" },
    { tag: 16, kat: "titel", id: "christkindhelfer", name: "Titel „Christkind-Helfer“" },
    { tag: 17, kat: "geste", id: "zittern", name: "Geste: Frieren" },
    { tag: 18, kat: "extra", id: "ohrringe", name: "Christbaumkugel-Ohrringe" },
    { tag: 19, kat: "hut", id: "stern", name: "Stern-Haarreif" },
    { tag: 20, kat: "geste", id: "weihnachtstanz", name: "Geste: Weihnachtstanz" },
    { tag: 21, kat: "hut", id: "tanne", name: "Tannenbaum-Hut" },
    { tag: 22, kat: "augen", id: "sterne", name: "Sternenaugen" },
    { tag: 23, kat: "bart", id: "santa", name: "Weihnachtsmann-Bart" },
    { tag: 24, kat: "extra", id: "fluegel", name: "Christkind-Flügel", selten: "legendaer" },
  ];
  for (const a of ADVENT) if (TEILE[a.kat]) TEILE[a.kat].push({ id: a.id, name: a.name, advent: a.tag, selten: a.selten || "selten", jahr: 2026 });

  // SpielO-Laden: feste Preise in Ayris (Д), keine Zufallskisten. Weitere Teile später einfach hier anhängen.
  const PREIS = { gewoehnlich: 800, selten: 3000, episch: 12000, legendaer: 60000 };
  const LADEN_DEF = [
    ["hut", "koch", "Kochmütze", "gewoehnlich"], ["hut", "propeller", "Propeller-Kappe", "gewoehnlich"], ["hut", "cowboy", "Cowboyhut", "selten"],
    ["hut", "pirat", "Piratenhut", "selten"], ["hut", "zylinder", "Zylinder", "selten"], ["hut", "krone", "Krone", "episch"],
    ["brille", "sonne", "Sonnenbrille", "gewoehnlich"], ["brille", "herz", "Herzchen-Brille", "selten"],
    ["extra", "kopfhoerer", "Kopfhörer", "gewoehnlich"], ["extra", "cape", "Heldencape", "selten"], ["extra", "heiligenschein", "Heiligenschein", "episch"],
    ["oberteil", "ringel", "Ringelshirt", "gewoehnlich"], ["schuhe", "gold", "Goldene Sneaker", "episch"],
    ["titel", "kartenhai", "Kartenhai", "gewoehnlich"], ["titel", "wuerfelkoenig", "Würfelkönig", "gewoehnlich"], ["titel", "quizprofi", "Quiz-Profi", "gewoehnlich"],
    ["titel", "glueckspilz", "Glückspilz", "selten"], ["titel", "stratege", "Stratege", "selten"], ["titel", "spieleabendkoenig", "König des Spieleabends", "episch"],
  ];
  const LADEN = LADEN_DEF.map(([kat, id, name, selten]) => ({ kat, id, name, selten, preis: PREIS[selten] }));
  for (const a of LADEN) if (TEILE[a.kat]) TEILE[a.kat].push({ id: a.id, name: a.name, laden: true, selten: a.selten, preis: a.preis });
  const TITEL = { wichtel: "Wichtel", lebkuchenprofi: "Lebkuchen-Profi", christkindhelfer: "Christkind-Helfer", ...Object.fromEntries(LADEN.filter((a) => a.kat === "titel").map((a) => [a.id, a.name])) };

  // Datum in Deutschland (JJJJ-MM-TT) – Server und Browser rechnen gleich
  const berlinTag = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(d);
  // ISO-Kalenderwoche eines Datums „JJJJ-MM-TT“ (die Woche rechnet immer der Server, nie das Gerät)
  const wocheVon = (tag) => {
    const [j, m, d] = String(tag).split("-").map(Number), t = new Date(Date.UTC(j, m - 1, d));
    t.setUTCDate(t.getUTCDate() + 3 - ((t.getUTCDay() + 6) % 7)); // Donnerstag der Woche
    const w1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
    return t.getUTCFullYear() + "-W" + String(1 + Math.round(((t - w1) / 86400000 - 3 + ((w1.getUTCDay() + 6) % 7)) / 7)).padStart(2, "0");
  };
  // Adventskalender 2026: Berliner Datum bestimmt, welche Türchen offen sind (1.–24.12., danach bis 6.1. alle)
  const adventHeute = (datumTest) => {
    const d = datumTest ? new Date(datumTest) : new Date();
    if (isNaN(d)) return 0;
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d).map((x) => [x.type, +x.value]));
    if (p.year === 2026 && p.month === 12) return Math.min(24, p.day);
    if (p.year === 2027 && p.month === 1 && p.day <= 6) return 24;
    return 0; // vor dem 1. Dezember oder nach dem 6. Januar: zu
  };
  // Tagesangebot: 3 Teile mit 20 % Rabatt, nach Datum gemischt (für alle gleich), nur was man noch nicht hat, nie Legendäres
  function angebote(tag, besitz) {
    let h = [...String(tag)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 17);
    const pool = LADEN.filter((a) => a.selten !== "legendaer").map((a) => { h = (h * 1103515245 + 12345) >>> 0; return [h, a]; }).sort((x, y) => x[0] - y[0]).map(([, a]) => a);
    return pool.filter((a) => !besitz?.has?.(a.kat + ":" + a.id)).slice(0, 3).map((a) => ({ ...a, alt: a.preis, preis: Math.round((a.preis * 0.8) / 10) * 10 }));
  }
  const preisHeute = (kat, id, besitz, tag = berlinTag()) => { const a = LADEN.find((x) => x.kat === kat && x.id === id); if (!a) return null; return angebote(tag, besitz).find((x) => x.kat === kat && x.id === id)?.preis ?? a.preis; };

  const STANDARD = {
    haut: "2", kopf: "rund", statur: "normal", augen: "gross", augenfarbe: "1", brauen: "bogen", nase: "knopf", mund: "laecheln",
    frisur: "kurz", haarfarbe: "2", bart: "x", oberteil: "tshirt", oberteilfarbe: "5", hose: "lang", hosenfarbe: "6",
    schuhe: "sneaker", schuhfarbe: "0", brille: "x", hut: "x", hutfarbe: "0", extra: "x",
  };
  const figur = (teil) => ({ ...STANDARD, ...teil });
  const START = [
    figur({ haut: "1", frisur: "tolle", haarfarbe: "1", oberteilfarbe: "0", hosenfarbe: "6" }),
    figur({ haut: "5", frisur: "afro", haarfarbe: "0", oberteil: "hoodie", oberteilfarbe: "6", hosenfarbe: "11", schuhfarbe: "5", augen: "lach" }),
    figur({ haut: "0", frisur: "zopf", haarfarbe: "6", oberteil: "pulli", oberteilfarbe: "8", hose: "rock", hosenfarbe: "7", augen: "wimpern", mund: "breit" }),
    figur({ haut: "3", frisur: "pilz", haarfarbe: "8", oberteilfarbe: "3", hosenfarbe: "10", brille: "rund", mund: "grinsen" }),
    figur({ haut: "7", frisur: "locken", haarfarbe: "0", oberteil: "jacke", oberteilfarbe: "1", hosenfarbe: "11", augen: "rund", mund: "offen" }),
    figur({ haut: "2", frisur: "dutt", haarfarbe: "5", oberteilfarbe: "4", hose: "kurz", hosenfarbe: "9", schuhfarbe: "3", augen: "mandel", brauen: "sanft" }),
    figur({ haut: "4", frisur: "stachel", haarfarbe: "12", oberteilfarbe: "2", hosenfarbe: "6", bart: "stoppel", brauen: "dick", mund: "links" }),
    figur({ haut: "9", frisur: "lang", haarfarbe: "13", oberteil: "hoodie", oberteilfarbe: "7", hosenfarbe: "10", schuhfarbe: "1", augen: "katze", mund: "kuss" }),
    figur({ haut: "1", frisur: "scheitel", haarfarbe: "9", oberteil: "pulli", oberteilfarbe: "6", brille: "eckig", bart: "voll", brauen: "buschig", statur: "rund" }),
    figur({ haut: "6", frisur: "dutts", haarfarbe: "15", oberteilfarbe: "8", hose: "rock", hosenfarbe: "11", schuhe: "stiefel", schuhfarbe: "1", augen: "staunend", mund: "zunge" }),
    figur({ haut: "0", frisur: "kranz", haarfarbe: "10", oberteil: "jacke", oberteilfarbe: "3", hosenfarbe: "6", bart: "schnauz", hut: "kappe", hutfarbe: "5", statur: "schlank" }),
    figur({ haut: "8", frisur: "zoepfe", haarfarbe: "0", oberteilfarbe: "2", hose: "kurz", hosenfarbe: "5", schuhe: "halb", schuhfarbe: "2", augen: "klein", mund: "klein", hut: "muetze", hutfarbe: "0", kopf: "breit" }),
  ];
  const TIERE = ["🦊", "🐼", "🐸", "🦁", "🐙", "🦄", "🐵", "🐯", "🐨", "🦖", "🐧", "🦉", "🐝", "🐳", "🦩", "🐲"];

  const finde = (kat, id) => (TEILE[kat] || []).find((t) => t.id === id);
  // besitz: Menge der Teil-Kennungen "kategorie:id" aus dem Adventskalender (und später Laden)
  function frei(kat, t, besitz) { return !!t && (t.gratis || (besitz && besitz.has(kat + ":" + t.id))); }
  // Unbekannte oder nicht besessene Werte → Standard. Gibt immer ein vollständiges, gültiges Objekt zurück.
  function pruefen(f, besitz, mitTier = false) {
    const aus = {};
    const quelle = f && typeof f === "object" ? f : {};
    for (const k of KATEGORIEN) {
      const t = finde(k.id, String(quelle[k.id] ?? ""));
      aus[k.id] = frei(k.id, t, besitz) ? t.id : STANDARD[k.id];
    }
    if (mitTier && TIERE.includes(quelle.tier)) aus.tier = quelle.tier; // nur für Computer-Figuren (Client), der Server lässt es nie zu
    return aus;
  }
  const schluessel = (f) => KATEGORIEN.map((k) => f[k.id]).join("|") + (f.tier || "");
  const zufall = (besitz, rnd = Math.random) => {
    const f = {};
    for (const k of KATEGORIEN) {
      const liste = TEILE[k.id].filter((t) => frei(k.id, t, besitz));
      f[k.id] = liste[Math.floor(rnd() * liste.length)].id;
    }
    // gleiche Farbe für Oberteil und Hose vermeiden
    if (f.hosenfarbe === f.oberteilfarbe) f.hosenfarbe = String((+f.hosenfarbe + 5) % FARBEN.kleid.length);
    return f;
  };
  return { FARBEN, KATEGORIEN, GRUPPEN, TEILE, STANDARD, START, TIERE, ADVENT, LADEN, PREIS, TITEL, berlinTag, wocheVon, adventHeute, angebote, preisHeute, finde, frei, pruefen, schluessel, zufall };
});
