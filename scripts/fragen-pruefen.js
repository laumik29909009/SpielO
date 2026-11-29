// =============================================================
//  Prüft alle Quizfragen auf Antworten, die zu leicht zu erraten sind:
//  - doppelte Antworten
//  - richtige Antwort hat einen anderen Typ als die falschen (Zahl ↔ Text)
//  - richtige Antwort fällt durch Länge auf (viel länger/kürzer als die falschen)
//  - nur die richtige Antwort hat Klammern
//  - Zahlen: falsche Antworten liegen viel zu weit weg
//  Aufruf: node scripts/fragen-pruefen.js        (zeigt alle Funde)
//          node scripts/fragen-pruefen.js --kurz (nur die Anzahl je Art)
// =============================================================
const KAT = [...require("../daten/quiz/fragen"), ...require("../daten/quiz/fragen-neu"), ...require("../daten/quiz/fragen-ue18")];
const SCHWER = require("../daten/quiz/schwer");
const zahl = (t) => { const m = String(t).replace(/\./g, "").replace(",", ".").match(/^-?\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
const funde = [];
for (const k of KAT) {
  for (const f of [...k.fragen, ...(SCHWER[k.id] || [])]) {
    const [text, richtig, ...rest] = f;
    const falsch = rest.slice(0, 3);
    const alle = [richtig, ...falsch].map(String);
    const melde = (art, info = "") => funde.push({ art, kat: k.id, text, richtig, falsch, info });
    if (new Set(alle.map((a) => a.toLowerCase())).size !== 4) melde("doppelt");
    const zr = zahl(richtig), zf = falsch.map(zahl);
    if ((zr === null) !== zf.every((x) => x === null) && zf.some((x) => x !== null) !== (zr !== null)) melde("typ");
    const lf = falsch.map((a) => String(a).length), mittel = lf.reduce((a, b) => a + b, 0) / 3, lr = String(richtig).length;
    if (lr > 14 && lr > mittel * 1.7) melde("lang", `${lr} vs. Ø ${Math.round(mittel)}`);
    if (mittel > 14 && lr < mittel * 0.45) melde("kurz", `${lr} vs. Ø ${Math.round(mittel)}`);
    if (/\(/.test(richtig) && !falsch.some((a) => /\(/.test(a))) melde("klammer");
    if (zr !== null && zf.every((x) => x !== null) && Math.abs(zr) > 0) {
      const weit = zf.filter((x) => Math.abs(x - zr) / Math.abs(zr) > (zr > 1000 && zr < 2100 ? 0.04 : 2.5));
      if (weit.length >= 2) melde("zahl-weit", weit.join(", "));
    }
  }
}
const nachArt = funde.reduce((m, f) => ((m[f.art] = (m[f.art] || 0) + 1), m), {});
if (process.argv.includes("--kurz")) console.log(nachArt);
else { for (const f of funde) console.log(`[${f.art}] ${f.kat}: ${f.text}\n   ✔ ${f.richtig} | ✘ ${f.falsch.join(" | ")} ${f.info}`); console.log("\nGesamt:", nachArt); }
