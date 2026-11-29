// =============================================================
//  Kreuz & Quiz: Antworten über Wikidata prüfen (kostenlos, ohne Schlüssel)
//  1. Name per Wikidata-Suche den passenden Einträgen zuordnen (bis zu 6 Kandidaten)
//  2. Mit einer SPARQL-Abfrage prüfen, ob einer davon alle Bedingungen erfüllt:
//     verein → P54 (spielte für) · land → P1532 (Nationalmannschaft) oder P27 (Staatsangehörigkeit)
//  Ergebnis: true / false / null (unklar oder Wikidata nicht erreichbar → Abstimmung)
// =============================================================
// Wikimedia verlangt einen aussagekräftigen User-Agent mit Kontaktmöglichkeit (sonst Drosselung)
const UA = "SpielO/1.0 (https://preis-schatzer.onrender.com; Partyspiele, Quiz-Schiedsrichter)";
const cache = new Map();

async function holen(url, ms = 4000) {
  const ab = new AbortController();
  const t = setTimeout(() => ab.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json, application/sparql-results+json" }, signal: ab.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; } finally { clearTimeout(t); }
}

// Liefert Kandidaten-IDs oder null, wenn Wikidata nicht antwortet (z. B. Drosselung)
async function kandidaten(name) {
  const ids = new Set();
  let antwort = false;
  for (const sprache of ["de", "en"]) {
    const j = await holen(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: "wbsearchentities", search: name, language: sprache, uselang: sprache, type: "item", limit: "7", format: "json" })}`);
    if (j) antwort = true;
    for (const e of j?.search || []) ids.add(e.id);
    if (ids.size >= 5) break;
  }
  if (!antwort) return null;
  return [...ids].filter((id) => /^Q\d+$/.test(id)).slice(0, 10);
}

const BED = {
  // p:/ps: statt wdt:, damit alle Stationen zählen (wdt liefert nur die „bevorzugten“, oft nur den aktuellen Verein)
  verein: (q) => `?p p:P54/ps:P54 wd:${q} .`,
  land: (q) => `{ ?p p:P1532/ps:P1532 wd:${q} } UNION { ?p p:P27/ps:P27 wd:${q} }`,
};

async function pruefe(name, bedingungen) {
  const gueltig = bedingungen.filter((b) => b && BED[b.p] && /^Q\d+$/.test(b.q));
  if (!gueltig.length || !name) return { ergebnis: null };
  const schluessel = name.toLowerCase() + "|" + gueltig.map((b) => b.p + b.q).join("|");
  if (cache.has(schluessel)) return cache.get(schluessel);
  const ids = await kandidaten(name);
  if (!ids) return { ergebnis: null, grund: "Wikidata gerade nicht erreichbar" };
  if (!ids.length) { const e = { ergebnis: null, grund: "Auf Wikidata nicht gefunden" }; cache.set(schluessel, e); return e; }
  const anfrage = `SELECT ?p ?pLabel WHERE { VALUES ?p { ${ids.map((i) => "wd:" + i).join(" ")} } ${gueltig.map((b) => BED[b.p](b.q)).join(" ")} SERVICE wikibase:label { bd:serviceParam wikibase:language "de,en". } } LIMIT 1`;
  const j = await holen(`https://query.wikidata.org/sparql?${new URLSearchParams({ query: anfrage, format: "json" })}`, 5000);
  if (!j) return { ergebnis: null, grund: "Wikidata gerade nicht erreichbar" };
  const treffer = j.results?.bindings?.[0];
  const e = treffer ? { ergebnis: true, name: treffer.pLabel?.value || name } : { ergebnis: false };
  cache.set(schluessel, e);
  return e;
}

module.exports = { pruefe };
