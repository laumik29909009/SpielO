// Selbsttest der Google-Anmeldung (google-anmeldung.js) ohne Netz:
// eigener RSA-Schlüssel statt Googles, fetch wird umgeleitet. Aufruf: node scripts/anmeldung-pruefen.js
const assert = require("assert"), crypto = require("crypto");
const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "t1", alg: "RS256" };
global.fetch = async () => new Response(JSON.stringify({ keys: [jwk] }), { headers: { "cache-control": "max-age=60" } });
const { tokenPruefen } = require("../google-anmeldung");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const token = (d, kopf = { alg: "RS256", kid: "t1" }) => {
  const t = Math.floor(Date.now() / 1000), k = b64(kopf), p = b64({ iss: "https://accounts.google.com", aud: "cid", sub: "42", exp: t + 600, iat: t, ...d });
  return `${k}.${p}.${crypto.sign("RSA-SHA256", Buffer.from(`${k}.${p}`), privateKey).toString("base64url")}`;
};
const faellt = (t, grund) => assert.rejects(tokenPruefen(t, "cid"), undefined, grund);
(async () => {
  assert.strictEqual((await tokenPruefen(token({}), "cid")).sub, "42");
  await faellt(token({ aud: "andere" }), "falsche Client-ID");
  await faellt(token({ iss: "evil.com" }), "falscher Aussteller");
  await faellt(token({ exp: Math.floor(Date.now() / 1000) - 100 }), "abgelaufen");
  await faellt(token({}, { alg: "none", kid: "t1" }), "alg none");
  const [k, , s] = token({}).split("."); await faellt(`${k}.${b64({ sub: "1", aud: "cid", iss: "accounts.google.com", exp: 9e9 })}.${s}`, "manipuliert");
  await assert.rejects(tokenPruefen(token({}), ""), undefined, "ohne Client-ID");
  console.log("✅ Google-Anmeldung: alle 7 Prüfungen bestanden");
})().catch((e) => { console.error("❌", e.message); process.exit(1); });
