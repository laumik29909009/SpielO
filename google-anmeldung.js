// =============================================================
//  „Mit Google anmelden“: prüft das ID-Token, das der Browser von Google bekommt
//  (Signatur mit Googles öffentlichen Schlüsseln, Aussteller, Client-ID, Ablaufzeit).
//  Ohne Zusatzpakete: node:crypto kann JWK-Schlüssel direkt lesen.
//  Wir merken uns nur die Google-Konto-Nummer (sub) als Hash – keine E-Mail.
// =============================================================
const crypto = require("crypto");

const SCHLUESSEL_URL = "https://www.googleapis.com/oauth2/v3/certs";
const AUSSTELLER = ["accounts.google.com", "https://accounts.google.com"];
let cache = { bis: 0, schluessel: {} };

async function schluesselHolen(kid) {
  if (Date.now() < cache.bis && cache.schluessel[kid]) return cache.schluessel[kid];
  const r = await fetch(SCHLUESSEL_URL);
  if (!r.ok) throw new Error("Google-Schlüssel nicht erreichbar");
  const { keys = [] } = await r.json();
  const alter = /max-age=(\d+)/.exec(r.headers.get("cache-control") || "");
  cache = { bis: Date.now() + Math.min(86400, +(alter?.[1] || 3600)) * 1000, schluessel: Object.fromEntries(keys.map((k) => [k.kid, k])) };
  return cache.schluessel[kid] || null;
}

const b64 = (s) => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");

// Gibt { sub, name } zurück oder wirft einen Fehler
async function tokenPruefen(token, clientId) {
  if (!clientId) throw new Error("Google-Anmeldung ist nicht eingerichtet");
  if (typeof token !== "string" || token.length > 4096) throw new Error("Ungültiges Token");
  const teile = token.split(".");
  if (teile.length !== 3) throw new Error("Ungültiges Token");
  let kopf, daten;
  try { kopf = JSON.parse(b64(teile[0]).toString("utf8")); daten = JSON.parse(b64(teile[1]).toString("utf8")); } catch { throw new Error("Ungültiges Token"); }
  if (kopf.alg !== "RS256" || typeof kopf.kid !== "string") throw new Error("Ungültiges Token");
  const jwk = await schluesselHolen(kopf.kid);
  if (!jwk) throw new Error("Unbekannter Schlüssel");
  const ok = crypto.verify("RSA-SHA256", Buffer.from(teile[0] + "." + teile[1]), crypto.createPublicKey({ key: jwk, format: "jwk" }), b64(teile[2]));
  if (!ok) throw new Error("Signatur falsch");
  const jetzt = Math.floor(Date.now() / 1000);
  if (!AUSSTELLER.includes(daten.iss)) throw new Error("Falscher Aussteller");
  if (daten.aud !== clientId) throw new Error("Falsche Client-ID");
  if (!(daten.exp > jetzt - 30)) throw new Error("Anmeldung abgelaufen");
  if (daten.iat && daten.iat > jetzt + 300) throw new Error("Token aus der Zukunft");
  if (typeof daten.sub !== "string" || !daten.sub) throw new Error("Ungültiges Token");
  return { sub: daten.sub, name: String(daten.given_name || daten.name || "").slice(0, 40) };
}

module.exports = { tokenPruefen };
