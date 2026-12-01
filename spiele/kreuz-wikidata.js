// =============================================================
//  Kreuz & Quiz: Antworten über Wikidata prüfen (kostenlos, ohne Schlüssel)
//  1. Name per Wikidata-Suche den passenden Einträgen zuordnen (bis zu 6 Kandidaten)
//  2. Mit einer SPARQL-Abfrage prüfen, ob einer davon alle Bedingungen erfüllt:
//     verein → P54 (spielte für) · land → P1532 (Nationalmannschaft) oder P27 (Staatsangehörigkeit)
//  Ergebnis: true / false / null (unklar oder Wikidata nicht erreichbar → Abstimmung)
// =============================================================
// Wikimedia verlangt einen aussagekräftigen User-Agent mit Kontaktmöglichkeit (sonst Drosselung)
const UA = "SpielO/1.0 (https://spielo.onrender.com; Partyspiele, Quiz-Schiedsrichter)";
const cache = new Map();

async function holen(url, ms = 4000, versuch = 0) {
  const ab = new AbortController();
  const t = setTimeout(() => ab.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json, application/sparql-results+json" }, signal: ab.signal });
    // Gedrosselt (zu viele Anfragen kurz hintereinander): kurz warten, ein zweites Mal versuchen
    if ((r.status === 429 || r.status >= 500) && versuch < 1) { clearTimeout(t); await new Promise((ok) => setTimeout(ok, 1200)); return holen(url, ms, versuch + 1); }
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; } finally { clearTimeout(t); }
}
const vereinfacht = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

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
  // Ort (Stadt, Gemeinde, Ortschaft) in einem Land
  // (auch über den Kreis/Bezirk, falls am Ort selbst kein Land eingetragen ist – z. B. Aalen)
  ort: (q) => `?p wdt:P1082 ?einwohner . { ?p wdt:P17 wd:${q} } UNION { ?p wdt:P131/wdt:P17 wd:${q} } UNION { ?p wdt:P131/wdt:P131/wdt:P17 wd:${q} } FILTER NOT EXISTS { ?p wdt:P31 wd:Q192611 }`,
};

async function pruefe(name, bedingungen) {
  const gueltig = bedingungen.filter((b) => b && BED[b.p] && /^Q\d+$/.test(b.q));
  if (!gueltig.length || !name) return { ergebnis: null };
  const schluessel = name.toLowerCase() + "|" + gueltig.map((b) => b.p + b.q).join("|");
  if (cache.has(schluessel)) return cache.get(schluessel);
  const ids = await kandidaten(name);
  if (!ids) return { ergebnis: null, grund: "Wikidata gerade nicht erreichbar" };
  if (!ids.length) { const e = { ergebnis: null, grund: "Auf Wikidata nicht gefunden" }; cache.set(schluessel, e); return e; }
  // Ohne Label-Dienst (der ist langsam): deutscher Name direkt als rdfs:label
  const anfrage = `SELECT ?p ?pLabel WHERE { VALUES ?p { ${ids.map((i) => "wd:" + i).join(" ")} } ${gueltig.map((b) => BED[b.p](b.q)).join(" ")} OPTIONAL { ?p rdfs:label ?pLabel FILTER(LANG(?pLabel) = "de") } } LIMIT 10`;
  const j = await holen(`https://query.wikidata.org/sparql?${new URLSearchParams({ query: anfrage, format: "json" })}`, 7000);
  if (!j) return { ergebnis: null, grund: "Wikidata gerade nicht erreichbar" };
  // Von allen passenden Einträgen den nehmen, dessen Name der Eingabe am nächsten kommt (Stadt statt Wahlkreis)
  const alle = j.results?.bindings || [];
  const nah = (b) => { const l = vereinfacht(b.pLabel?.value), e = vereinfacht(name); return l === e ? 0 : !l ? 1 : l.startsWith(e) ? 2 : l.includes(e) ? 3 : 4; };
  const treffer = alle.sort((a, b) => nah(a) - nah(b))[0];
  // Angezeigter Name: der gefundene, wenn er zur Eingabe passt – sonst die Eingabe selbst (kein „Q3951“ und kein Ortsteil)
  const gefunden = treffer?.pLabel?.value;
  const passt = gefunden && !/^Q\d+$/.test(gefunden) && (vereinfacht(gefunden).startsWith(vereinfacht(name)) || vereinfacht(name).startsWith(vereinfacht(gefunden)));
  const e = treffer ? { ergebnis: true, name: passt ? gefunden : name } : { ergebnis: false };
  cache.set(schluessel, e);
  return e;
}

module.exports = { pruefe };
