// =============================================================
//  Kreuz & Quiz: vollständige Antwortlisten einmalig aus Wikidata holen (CC0)
//  → daten/kreuz/wikidata.json (liegt nur auf dem Server, geht nie an die Browser)
//
//  Aufruf (in der Sandbox mit Proxy):
//    NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node scripts/kreuz-daten.js
//
//  Inhalt:
//    laender: [{ n: Name, a: [weitere Namen], k: [Kontinent-Q-IDs] }]
//    staedte: { Land-Q: [[Name, weitere Namen …], …] }   alle Gemeinden/Städte
//    spieler: { "Verein-Q|Land-Q": [[Name, weitere Namen …, Beliebtheit], …] }
// =============================================================
const fs = require("fs");
const path = require("path");
const { raster } = require("../daten/kreuz/raster");

const UA = "SpielO-Datenskript/1.0 (Partyspiele; einmaliger Abzug)";
async function sparql(q, versuch = 0) {
  const r = await fetch("https://query.wikidata.org/sparql", {
    method: "POST",
    headers: { "User-Agent": UA, Accept: "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ query: q, format: "json" }),
  });
  // Bei Zeitüberschreitung bricht Wikidata die Antwort mitten im JSON ab → noch einmal versuchen
  let j = null;
  if (r.ok) { try { j = JSON.parse(await r.text()); } catch {} } else await r.text().catch(() => {});
  if (!j) {
    if (versuch < 3) { await new Promise((ok) => setTimeout(ok, 5000 * (versuch + 1))); return sparql(q, versuch + 1); }
    throw new Error(`Wikidata-Abfrage fehlgeschlagen (Status ${r.status})`);
  }
  return j.results.bindings;
}
const wert = (b, k) => b[k]?.value;
const qid = (u) => u?.split("/").pop();
const sauber = (t) => String(t || "").replace(/\s*\([^)]*\)\s*$/, "").trim(); // „Bonn (Stadt)“ → „Bonn“
// Gruppen zusammenführen: Element-ID → Set aller Namen
function sammeln(zeilen, felder) {
  const m = new Map();
  for (const b of zeilen) {
    const id = qid(wert(b, "x"));
    if (!m.has(id)) m.set(id, { namen: new Set(), extra: {} });
    const e = m.get(id);
    for (const f of felder) { const t = sauber(wert(b, f)); if (t && !/^Q\d+$/.test(t) && t.length <= 60) e.namen.add(t); }
    for (const k of Object.keys(b)) if (k.startsWith("x_")) (e.extra[k] ||= new Set()).add(qid(wert(b, k)) || wert(b, k));
  }
  return m;
}

const KONTINENTE = { Q46: "Europa", Q15: "Afrika", Q48: "Asien", Q49: "Nordamerika", Q18: "Südamerika", Q538: "Ozeanien", Q55643: "Ozeanien", Q51: "Antarktis" };

async function laender() {
  // Staaten (souverän + weitere anerkannte Länder) mit deutschen Namen, Aliassen und Kontinenten
  const z = await sparql(`SELECT ?x ?de ?alias ?en ?x_k WHERE {
    { ?x wdt:P31 wd:Q3624078 } UNION { ?x wdt:P31 wd:Q6256 }
    FILTER NOT EXISTS { ?x wdt:P576 ?aufgeloest }
    ?x wdt:P30 ?x_k .
    OPTIONAL { ?x rdfs:label ?de FILTER(LANG(?de) = "de") }
    OPTIONAL { ?x skos:altLabel ?alias FILTER(LANG(?alias) = "de") }
    OPTIONAL { ?x rdfs:label ?en FILTER(LANG(?en) = "en") }
  }`);
  const m = sammeln(z, ["de", "alias", "en"]);
  const l = [];
  for (const [, e] of m) {
    const namen = [...e.namen].filter((n) => !/^[A-Z]{2,3}$/.test(n)); // keine Kürzel wie „DE“
    const k = [...(e.extra.x_k || [])].filter((q) => KONTINENTE[q]).map((q) => (q === "Q55643" ? "Q538" : q));
    if (!namen.length || !k.length) continue;
    const de = z.find((b) => qid(wert(b, "x")) === [...m.entries()].find(([, v]) => v === e)[0] && wert(b, "de"));
    const haupt = sauber(wert(de || {}, "de")) || namen[0];
    l.push({ n: haupt, a: namen.filter((n) => n !== haupt), k: [...new Set(k)] });
  }
  return l.sort((a, b) => a.n.localeCompare(b.n, "de"));
}

// Gemeinden je Land: Klasse der Gemeinde + Großstädte; deutscher Name und Name in Landessprache
// Direkte Klassen (ohne teure Unterklassen-Suche): Gemeinde, Stadt, kreisfreie Stadt, Großstadt, Stadtstaat
const GEMEINDE = { Q183: ["Q262166", "Q42744322", "Q22865", "Q1549591", "Q1221156", "Q515", "Q134626", "Q116621859", "Q2327515", "Q253030"], Q38: ["Q747074", "Q1549591", "Q515"], Q29: ["Q2074737", "Q1549591", "Q515", "Q2276925"] };
const SPRACHE = { Q183: "de", Q38: "it", Q29: "es" };
async function staedte(land) {
  const z = await sparql(`SELECT ?x ?de ?lokal WHERE {
    VALUES ?klasse { ${GEMEINDE[land].map((k) => "wd:" + k).join(" ")} }
    ?x wdt:P31 ?klasse ; wdt:P17 wd:${land} .
    FILTER NOT EXISTS { ?x wdt:P576 ?aufgeloest }
    OPTIONAL { ?x rdfs:label ?de FILTER(LANG(?de) = "de") }
    OPTIONAL { ?x rdfs:label ?lokal FILTER(LANG(?lokal) = "${SPRACHE[land]}") }
  }`);
  const m = sammeln(z, ["de", "lokal"]);
  return [...m.values()].map((e) => [...e.namen]).filter((g) => g.length).sort((a, b) => a[0].localeCompare(b[0], "de"));
}

async function spieler(verein, land) {
  const z = await sparql(`SELECT ?x ?de ?en ?alias ?x_sl WHERE {
    ?x p:P54/ps:P54 wd:${verein} .
    { ?x p:P1532/ps:P1532 wd:${land} } UNION { ?x p:P27/ps:P27 wd:${land} }
    ?x wdt:P106 wd:Q937857 .
    OPTIONAL { ?x rdfs:label ?de FILTER(LANG(?de) = "de") }
    OPTIONAL { ?x rdfs:label ?en FILTER(LANG(?en) = "en") }
    OPTIONAL { ?x skos:altLabel ?alias FILTER(LANG(?alias) IN ("de", "en")) }
    OPTIONAL { ?x wikibase:sitelinks ?x_sl }
  }`);
  const m = sammeln(z, ["de", "en", "alias"]);
  return [...m.values()].filter((e) => e.namen.size)
    .map((e) => ({ namen: [...e.namen], sl: Math.max(0, ...[...(e.extra.x_sl || [])].map(Number)) }))
    .sort((a, b) => b.sl - a.sl)
    .map((e) => [...e.namen, e.sl]);
}

(async () => {
  const daten = { stand: new Date().toISOString().slice(0, 10), quelle: "Wikidata (CC0)", laender: [], staedte: {}, spieler: {} };
  daten.laender = await laender();
  console.log("Länder:", daten.laender.length);
  for (const land of Object.keys(GEMEINDE)) {
    daten.staedte[land] = await staedte(land);
    console.log("Städte", land, daten.staedte[land].length);
  }
  for (const r of raster.filter((x) => x.pool === "fussball")) {
    for (const s of r.spalten) for (const z of r.zeilen) {
      const key = `${s.wd.q}|${z.wd.q}`;
      if (daten.spieler[key]) continue;
      daten.spieler[key] = await spieler(s.wd.q, z.wd.q);
      console.log("Spieler", s.t, "×", z.t, daten.spieler[key].length);
    }
  }
  const ziel = path.join(__dirname, "..", "daten", "kreuz", "wikidata.json");
  fs.writeFileSync(ziel, JSON.stringify(daten));
  console.log("→", ziel, Math.round(fs.statSync(ziel).size / 1024), "KB");
})().catch((e) => { console.error(e); process.exit(1); });
