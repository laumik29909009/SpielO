// =============================================================
//  Kreuz & Quiz: fertige Raster
//  Jedes Raster: 3 Zeilen- und 3 Spalten-Bedingungen, pro Feld die bekannten richtigen Antworten.
//  wd = Wikidata-Bedingung (für Antworten, die nicht in der Liste stehen):
//       { p: "verein", q } → spielte für den Verein (P54) · { p: "land", q } → Nationalmannschaft/Staatsangehörigkeit
//  pool = Vorschlagsliste beim Tippen (enthält absichtlich auch falsche Namen).
// =============================================================
const V = (t, q) => ({ t, wd: { p: "verein", q } });
const L = (t, q) => ({ t, wd: { p: "land", q } });

const raster = [
  {
    id: "fb1", thema: "fussball", titel: "Fußball: Bayern, BVB & Real", pool: "fussball",
    spalten: [V("FC Bayern München", "Q15789"), V("Borussia Dortmund", "Q41420"), V("Real Madrid", "Q8682")],
    zeilen: [L("Deutschland", "Q183"), L("Frankreich", "Q142"), L("Brasilien", "Q155")],
    felder: [
      [["Thomas Müller", "Manuel Neuer", "Philipp Lahm", "Bastian Schweinsteiger", "Oliver Kahn", "Joshua Kimmich", "Leon Goretzka", "Jamal Musiala", "Leroy Sané", "Mats Hummels", "Jérôme Boateng", "Gerd Müller", "Franz Beckenbauer", "Lothar Matthäus", "Miroslav Klose", "Mario Götze", "Toni Kroos", "Michael Ballack", "Serge Gnabry", "Lukas Podolski", "Karl-Heinz Rummenigge", "Sepp Maier", "Paul Breitner"],
       ["Marco Reus", "Mats Hummels", "Mario Götze", "Roman Weidenfeller", "Jürgen Kohler", "Matthias Sammer", "Andreas Möller", "Lars Ricken", "Karl-Heinz Riedle", "Sebastian Kehl", "Christoph Metzelder", "Kevin Großkreutz", "İlkay Gündoğan", "Marcel Schmelzer", "Julian Brandt", "Niklas Süle", "Nico Schlotterbeck", "Karim Adeyemi", "Emre Can", "Jens Lehmann", "Stefan Reuter"],
       ["Toni Kroos", "Mesut Özil", "Sami Khedira", "Antonio Rüdiger", "Bodo Illgner", "Uli Stielike", "Günter Netzer", "Paul Breitner", "Bernd Schuster", "Christoph Metzelder"]],
      [["Franck Ribéry", "Kingsley Coman", "Bixente Lizarazu", "Willy Sagnol", "Benjamin Pavard", "Lucas Hernández", "Dayot Upamecano", "Corentin Tolisso", "Valérien Ismaël", "Michael Olise", "Mathys Tel"],
       ["Ousmane Dembélé", "Dan-Axel Zagadou", "Anthony Modeste"],
       ["Zinédine Zidane", "Karim Benzema", "Raphaël Varane", "Kylian Mbappé", "Claude Makélélé", "Eduardo Camavinga", "Aurélien Tchouaméni", "Ferland Mendy", "Christian Karembeu", "Lassana Diarra"]],
      [["Giovane Élber", "Lúcio", "Zé Roberto", "Dante", "Rafinha", "Douglas Costa", "Philippe Coutinho", "Paulo Sérgio", "Breno", "Luiz Gustavo"],
       ["Dedê", "Ewerthon", "Tinga", "Felipe Santana", "Márcio Amoroso"],
       ["Ronaldo", "Roberto Carlos", "Marcelo", "Kaká", "Vinícius Júnior", "Rodrygo", "Casemiro", "Robinho", "Éder Militão", "Júlio Baptista"]],
    ],
  },
  {
    id: "fb2", thema: "fussball", titel: "Fußball: Barça, Liverpool & Juve", pool: "fussball",
    spalten: [V("FC Barcelona", "Q7156"), V("FC Liverpool", "Q1130849"), V("Juventus Turin", "Q1422")],
    zeilen: [L("Spanien", "Q29"), L("Niederlande", "Q55"), L("Argentinien", "Q414")],
    felder: [
      [["Xavi", "Andrés Iniesta", "Carles Puyol", "Gerard Piqué", "Sergio Busquets", "Pedri", "Gavi", "Jordi Alba", "Víctor Valdés", "Cesc Fàbregas", "David Villa", "Pep Guardiola", "Lamine Yamal"],
       ["Fernando Torres", "Xabi Alonso", "Pepe Reina", "Luis García", "Thiago Alcántara", "Álvaro Arbeloa"],
       ["Álvaro Morata", "Fernando Llorente"]],
      [["Frenkie de Jong", "Ronald Koeman", "Patrick Kluivert", "Johan Cruyff", "Marc Overmars", "Edgar Davids", "Giovanni van Bronckhorst", "Phillip Cocu", "Memphis Depay", "Frank de Boer", "Ronald de Boer"],
       ["Virgil van Dijk", "Georginio Wijnaldum", "Dirk Kuyt", "Ryan Babel", "Cody Gakpo", "Ryan Gravenberch", "Sander Westerveld"],
       ["Edgar Davids", "Matthijs de Ligt", "Edwin van der Sar", "Teun Koopmeiners"]],
      [["Lionel Messi", "Diego Maradona", "Javier Mascherano", "Javier Saviola", "Sergio Agüero", "Juan Román Riquelme"],
       ["Javier Mascherano", "Maxi Rodríguez", "Alexis Mac Allister", "Emiliano Insúa", "Gabriel Heinze"],
       ["Omar Sívori", "Gonzalo Higuaín", "Carlos Tévez", "Paulo Dybala", "Ángel Di María", "Leandro Paredes"]],
    ],
  },
  {
    id: "la1", thema: "laender", titel: "Länder: Kontinent × Anfangsbuchstabe", pool: "laender",
    spalten: [{ t: "beginnt mit S", anfang: "S" }, { t: "beginnt mit M", anfang: "M" }, { t: "beginnt mit B", anfang: "B" }],
    zeilen: [{ t: "liegt in Europa", kont: ["Q46"] }, { t: "liegt in Afrika", kont: ["Q15"] }, { t: "liegt in Asien", kont: ["Q48"] }],
    felder: [
      [["Schweden", "Schweiz", "Spanien", "Serbien", "Slowakei", "Slowenien", "San Marino"], ["Malta", "Moldau", "Moldawien", "Monaco", "Montenegro"], ["Belgien", "Bulgarien", "Bosnien und Herzegowina", "Belarus"]],
      [["Senegal", "Somalia", "Sudan", "Südsudan", "Südafrika", "Sambia", "Simbabwe", "Sierra Leone", "Seychellen", "São Tomé und Príncipe"], ["Marokko", "Mali", "Mauretanien", "Mosambik", "Madagaskar", "Malawi", "Mauritius"], ["Botswana", "Benin", "Burkina Faso", "Burundi"]],
      [["Saudi-Arabien", "Singapur", "Sri Lanka", "Syrien", "Südkorea"], ["Malaysia", "Mongolei", "Myanmar", "Malediven"], ["Bangladesch", "Bhutan", "Brunei", "Bahrain"]],
    ],
  },
  {
    id: "la2", thema: "laender", titel: "Länder: Kontinent × Anfangsbuchstabe 2", pool: "laender",
    spalten: [{ t: "beginnt mit K", anfang: "K" }, { t: "beginnt mit T", anfang: "T" }, { t: "beginnt mit N", anfang: "N" }],
    zeilen: [{ t: "liegt in Afrika", kont: ["Q15"] }, { t: "liegt in Asien", kont: ["Q48"] }, { t: "liegt in Europa oder Amerika", kont: ["Q46", "Q49", "Q18"] }],
    felder: [
      [["Kenia", "Kamerun", "Kongo", "Komoren", "Kap Verde", "Demokratische Republik Kongo"], ["Tansania", "Togo", "Tunesien", "Tschad"], ["Niger", "Nigeria", "Namibia"]],
      [["Kasachstan", "Kirgisistan", "Kambodscha", "Katar", "Kuwait"], ["Thailand", "Taiwan", "Tadschikistan", "Turkmenistan", "Timor-Leste"], ["Nepal", "Nordkorea"]],
      [["Kroatien", "Kosovo", "Kanada", "Kolumbien", "Kuba", "Costa Rica"], ["Tschechien", "Türkei", "Trinidad und Tobago"], ["Norwegen", "Niederlande", "Nordmazedonien", "Nicaragua"]],
    ],
  },
  {
    id: "st1", thema: "staedte", titel: "Städte: Land × Anfangsbuchstabe", pool: "staedte",
    spalten: [{ t: "beginnt mit B", anfang: "B" }, { t: "beginnt mit M", anfang: "M" }, { t: "beginnt mit L", anfang: "L" }],
    zeilen: [{ t: "liegt in Deutschland", wd: { p: "ort", q: "Q183" } }, { t: "liegt in Italien", wd: { p: "ort", q: "Q38" } }, { t: "liegt in Spanien", wd: { p: "ort", q: "Q29" } }],
    felder: [
      [["Berlin", "Bremen", "Bonn", "Bochum", "Bielefeld", "Braunschweig", "Bamberg", "Bayreuth", "Baden-Baden", "Bremerhaven", "Bottrop", "Böblingen"], ["München", "Mainz", "Mannheim", "Magdeburg", "Münster", "Mönchengladbach", "Marburg", "Mülheim an der Ruhr"], ["Leipzig", "Lübeck", "Ludwigsburg", "Ludwigshafen", "Leverkusen", "Lüneburg", "Landshut", "Lindau"]],
      [["Bologna", "Bari", "Bergamo", "Brescia", "Bozen"], ["Mailand", "Modena", "Messina", "Monza"], ["Lecce", "Livorno", "Lucca", "La Spezia"]],
      [["Barcelona", "Bilbao", "Badajoz", "Burgos"], ["Madrid", "Málaga", "Murcia", "Marbella"], ["Las Palmas", "León", "Lleida", "Logroño"]],
    ],
  },
];

// ---------- Vollständige Listen aus Wikidata (scripts/kreuz-daten.js) ergänzen ----------
// Die Hand-Listen oben bleiben als „bekannt“ (der Computer nennt nur solche), die Felder enthalten alles Richtige.
let WD = null;
try { WD = require("./wikidata.json"); } catch { WD = null; }
const ersterBuchstabe = (t) => String(t || "").trim().charAt(0).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const passtAnfang = (name, b) => !b || ersterBuchstabe(name) === ersterBuchstabe(b);
function felderErgaenzen(r) {
  r.bekannt = r.felder.map((z) => z.map((l) => [...l]));
  if (!WD) return;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const zb = r.zeilen[i], sb = r.spalten[j], extra = [];
    if (r.pool === "laender") {
      const kont = zb.kont || sb.kont, anfang = zb.anfang || sb.anfang;
      for (const l of WD.laender) if (!kont || l.k.some((k) => kont.includes(k))) for (const n of [l.n, ...l.a]) if (passtAnfang(n, anfang)) extra.push(n);
    } else if (r.pool === "staedte") {
      const land = (zb.wd?.p === "ort" && zb.wd.q) || (sb.wd?.p === "ort" && sb.wd.q), anfang = zb.anfang || sb.anfang;
      for (const g of WD.staedte[land] || []) for (const n of g) if (passtAnfang(n, anfang)) extra.push(n);
    } else if (r.pool === "fussball" && zb.wd && sb.wd) {
      const verein = [zb.wd, sb.wd].find((b) => b.p === "verein")?.q, land = [zb.wd, sb.wd].find((b) => b.p === "land")?.q;
      for (const g of WD.spieler[`${verein}|${land}`] || []) extra.push(...g.filter((x) => typeof x === "string"));
    }
    r.felder[i][j] = [...new Set([...r.felder[i][j], ...extra])];
  }
}
raster.forEach(felderErgaenzen);

// Vorschlagslisten (richtige UND falsche Kandidaten, damit die Vorschläge nichts verraten)
const fussballExtra = ["Cristiano Ronaldo", "Zlatan Ibrahimović", "Erling Haaland", "Harry Kane", "Robert Lewandowski", "Luka Modrić", "Mohamed Salah", "Kevin De Bruyne", "Neymar", "Ronaldinho", "Thierry Henry", "Wayne Rooney", "Steven Gerrard", "Frank Lampard", "David Beckham", "Andrea Pirlo", "Gianluigi Buffon", "Alessandro Del Piero", "Francesco Totti", "Arjen Robben", "Wesley Sneijder", "Rafael van der Vaart", "Michael Owen", "Didier Drogba", "Samuel Eto'o", "Luis Suárez", "Antoine Griezmann", "Paul Pogba", "N'Golo Kanté", "Sadio Mané", "Jadon Sancho", "Jude Bellingham", "Kai Havertz", "Timo Werner", "Florian Wirtz", "Per Mertesacker", "Rudi Völler", "Jürgen Klinsmann", "Uwe Seeler", "Christian Pulisic", "Shinji Kagawa", "Pierre-Emerick Aubameyang", "Henrikh Mkhitaryan", "Łukasz Piszczek", "Jakub Błaszczykowski"];
const pools = {
  fussball: [...new Set([...raster.filter((r) => r.pool === "fussball").flatMap((r) => r.felder.flat(2)), ...fussballExtra])].sort((a, b) => a.localeCompare(b, "de")),
  laender: [...new Set([...Object.values(require("../quiz/laender.json")).map((l) => l.name), ...(WD?.laender || []).flatMap((l) => [l.n, ...l.a]), ...raster.filter((r) => r.pool === "laender").flatMap((r) => r.felder.flat(2))])].sort((a, b) => a.localeCompare(b, "de")),
  staedte: [...new Set([...raster.filter((r) => r.pool === "staedte").flatMap((r) => r.felder.flat(2)), ...Object.values(WD?.staedte || {}).flat(2), "Hamburg", "Köln", "Frankfurt", "Stuttgart", "Dresden", "Rom", "Neapel", "Turin", "Florenz", "Venedig", "Sevilla", "Valencia", "Granada", "Zaragoza", "Paris", "Lyon", "Wien", "Zürich", "Amsterdam", "London"])].sort((a, b) => a.localeCompare(b, "de")),
};
// Bei Ländern/Städten ist die Liste vollständig: Wer etwas aus dem Pool nennt, das nicht passt, liegt falsch.
// Städte: für Deutschland, Italien und Spanien liegen alle Städte/Gemeinden vor → ein bekannter Ort im falschen Land ist falsch.
const vollstaendig = { laender: true, staedte: !!WD, fussball: false };

module.exports = { raster, pools, vollstaendig };
