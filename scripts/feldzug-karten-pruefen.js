// Prüft alle Feldzug-Karten: Gebiete zusammenhängend, Nachbarschaften beidseitig,
// alles erreichbar, Kontinente gültig. Mit --zeigen wird jede Karte als Text gezeichnet.
const { KARTEN, ROH } = require("../daten/feldzug/karten");
const zeigen = process.argv.includes("--zeigen");
let fehler = 0;
const melde = (k, t) => { fehler++; console.log(`✗ ${k}: ${t}`); };
for (const roh of ROH) {
  const k = KARTEN[roh.id];
  const ids = new Set(k.gebiete.map((g) => g.id));
  // Zeichen im Raster ohne Gebiet?
  const imRaster = new Set(roh.raster.join("").replace(/[. ]/g, ""));
  for (const ch of imRaster) if (!ids.has(ch)) melde(k.id, `Zeichen "${ch}" im Raster hat kein Gebiet`);
  for (const g of k.gebiete) {
    if (!g.felder.length) { melde(k.id, `${g.id} ${g.name} hat keine Felder`); continue; }
    if (!k.kontinente[g.kontinent]) melde(k.id, `${g.id}: Kontinent ${g.kontinent} fehlt`);
    // zusammenhängend?
    const key = (f) => f.join(",");
    const alle = new Set(g.felder.map(key)), gesehen = new Set([key(g.felder[0])]), offen = [g.felder[0]];
    while (offen.length) {
      const [r, c] = offen.pop();
      const d = r % 2 ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
      for (const [dr, dc] of d) { const n = [r + dr, c + dc]; if (alle.has(key(n)) && !gesehen.has(key(n))) { gesehen.add(key(n)); offen.push(n); } }
    }
    if (gesehen.size !== alle.size) melde(k.id, `${g.id} ${g.name} ist nicht zusammenhängend`);
    for (const n of g.nachbarn) if (!k.gebiete.find((x) => x.id === n)?.nachbarn.includes(g.id)) melde(k.id, `${g.id}-${n} nicht beidseitig`);
    if (!g.nachbarn.length) melde(k.id, `${g.id} ${g.name} hat keine Nachbarn`);
  }
  for (const [a, b] of roh.seewege) if (!ids.has(a) || !ids.has(b)) melde(k.id, `Seeweg ${a}-${b} ungültig`);
  // erreichbar
  const start = k.gebiete[0].id, seen = new Set([start]), q = [start];
  while (q.length) { const cur = q.pop(); for (const n of k.gebiete.find((g) => g.id === cur).nachbarn) if (!seen.has(n)) { seen.add(n); q.push(n); } }
  if (seen.size !== k.gebiete.length) melde(k.id, `nicht alles erreichbar: ${k.gebiete.filter((g) => !seen.has(g.id)).map((g) => g.name).join(", ")}`);
  const proKont = {};
  for (const g of k.gebiete) proKont[g.kontinent] = (proKont[g.kontinent] || 0) + 1;
  console.log(`✓ ${k.name}: ${k.gebiete.length} Gebiete, Kontinente ${Object.entries(proKont).map(([x, n]) => `${x}:${n}(+${k.kontinente[x].bonus})`).join(" ")}`);
  if (zeigen) {
    roh.raster.forEach((z, r) => console.log((r % 2 ? " " : "") + [...z].join(" ")));
    for (const g of k.gebiete) console.log(`  ${g.id} ${g.name.padEnd(24)} → ${g.nachbarn.map((n) => k.gebiete.find((x) => x.id === n).name).join(", ")}`);
  }
}
console.log(fehler ? `${fehler} Fehler` : "Alle Karten in Ordnung");
process.exit(fehler ? 1 : 0);
