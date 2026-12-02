// Geld-Wege testen: node --test  (oder npm test). Kein Netz, keine Datenbank – eine Fake-DB und eine Temp-Datei.
const test = require("node:test");
const assert = require("node:assert/strict");
const os = require("os"), path = require("path");
const FT = require("../public/figur-teile.js");

const neu = (DB = { aktiv: false }) => require("../konto")({ DB, FT, PROFIL_RESET: "t", datei: path.join(os.tmpdir(), `spielo-test-${process.pid}-${Math.random().toString(36).slice(2)}.json`) });
let n = 0; const hashVon = (k) => k.hash("ABCDEFGHJK" + String(++n).padStart(2, "2"));

test("Tagesbonus gibt es nur einmal, auch bei vielen gleichzeitigen Anfragen", async () => {
  const k = neu(), h = hashVon(k);
  const r = await Promise.all(Array.from({ length: 20 }, () => k.bonusHolen(h)));
  assert.equal(r.filter((x) => x > 0).length, 1);
  assert.equal((await k.ayrisLesen(h)).konto, k.AYRIS_START + 200);
});

test("Wochen-Aufgaben: höchstens 3 pro Woche, jede nur einmal – die Woche kann das Gerät nicht erfinden", async () => {
  const k = neu(), h = hashVon(k);
  assert.ok(await k.aufgabeHolen(h, "spiele5"));
  assert.equal(await k.aufgabeHolen(h, "spiele5"), 0, "dieselbe Aufgabe zweimal");
  assert.ok(await k.aufgabeHolen(h, "siege2"));
  assert.ok(await k.aufgabeHolen(h, "quiz"));
  assert.equal(await k.aufgabeHolen(h, "podest3"), 0, "vierte Aufgabe in derselben Woche");
  assert.equal(await k.aufgabeHolen(h, "gibtEsNicht"), 0);
  assert.equal(k.aufgabeHolen.length, 2, "kein Wochen-Parameter von außen");
});

test("Kalenderwoche nach ISO", () => {
  assert.equal(FT.wocheVon("2026-12-02"), "2026-W49");
  assert.equal(FT.wocheVon("2027-01-01"), "2026-W53");
  assert.equal(FT.wocheVon("2024-12-30"), "2025-W01");
});

test("Laden: zu wenig Guthaben, Kauf, doppelter Kauf, unbekanntes Teil, Kalender-Teil", async () => {
  const k = neu(), code = "ABCDEFGHJKLM", h = k.hash(code);
  await k.amKonto(h, (d) => { d.ayris.konto = 500; });
  assert.equal((await k.ladenKaufen(code, "hut", "koch")).ok, false, "800 Д mit 500 Д");
  await k.amKonto(h, (d) => { d.ayris.konto = 5000; });
  const r = await k.ladenKaufen(code, "hut", "koch");
  assert.equal(r.ok, true);
  assert.equal((await k.ayrisLesen(h)).konto, 5000 - r.preis);
  assert.equal((await k.ladenKaufen(code, "hut", "koch")).ok, false, "doppelt");
  assert.equal((await k.ladenKaufen(code, "hut", "gibtEsNicht")).ok, false);
  assert.equal((await k.ladenKaufen(code, "hut", "tanne")).ok, false, "Kalender-Teile gibt es nicht zu kaufen");
});

test("Casino und Laden zugleich: ausgegebenes Geld lässt sich nicht noch einmal setzen", async () => {
  const k = neu(), code = "ABCDEFGHJKLN", h = k.hash(code);
  await k.amKonto(h, (d) => { d.ayris.konto = 1000; });
  const kauf = await k.ladenKaufen(code, "extra", "kopfhoerer");
  assert.equal(kauf.ok, true);
  const echt = k.kontoSync(h);
  assert.equal(echt, 1000 - kauf.preis);
  k.buchenSync(h, -1000); // Wette über das echte Guthaben hinaus: nie unter 0
  assert.equal(k.kontoSync(h), 0);
});

test("Verdienst aus Partien ist am Tag gedeckelt (150 Д)", async () => {
  const k = neu(), h = hashVon(k);
  await Promise.all([100, 100, 100].map((b) => k.verdienen(h, b)));
  assert.equal((await k.ayrisLesen(h)).konto, k.AYRIS_START + 150);
});

test("Spielstand-Upload kann Ayris, Besitz und Kalender nicht fälschen", async () => {
  const k = neu(), code = "ABCDEFGHJKLP", h = k.hash(code);
  await k.amKonto(h, (d) => { d.ayris.konto = 1234; d.inventar = ["hut:koch"]; });
  const r = await k.hochladen(code, { reset: "t", profil: { xp: 5 }, ayris: { konto: 99999999 }, inventar: ["hut:krone"], advent: { 24: 1 }, figur: { hut: "krone" } });
  assert.equal(r.ok, true);
  const d = await k.laden(h);
  assert.equal(d.ayris.konto, 1234);
  assert.deepEqual(d.inventar, ["hut:koch"]);
  assert.deepEqual(d.advent, {});
  assert.notEqual(d.figur.hut, "krone", "nicht besessenes Teil wird ersetzt");
});

test("Datenbank-Fehler legt nie ein neues Konto über ein vorhandenes", async () => {
  const k = neu({ aktiv: true, spielstandLaden: async () => null, spielstandSpeichern: async () => { throw new Error("darf nicht gespeichert werden"); } });
  await assert.rejects(k.amKonto(hashVon(k), () => 0), /nicht erreichbar/);
});

test("Beim Herunterfahren wird alles Offene in die Datenbank geschrieben", async () => {
  const gespeichert = [];
  const k = neu({ aktiv: true, spielstandLaden: async () => false, spielstandSpeichern: async (h, d) => { gespeichert.push([h, d.ayris.konto]); return true; } });
  const h = hashVon(k);
  await k.bonusHolen(h);
  await k.alleSchreiben();
  assert.deepEqual(gespeichert, [[h, k.AYRIS_START + 200]]);
});
