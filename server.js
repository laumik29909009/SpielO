// =============================================================
//  Game Night – Server-Kern
//  Verwaltet Räume, Spieler und Host. Die eigentlichen Spiele
//  liegen als Module in ./spiele/ und werden hier nur aufgerufen.
//  Bewusst sparsam gebaut (Render Free, 0,1 CPU): Nachrichten
//  werden nur bei echten Änderungen verschickt.
// =============================================================
const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const SPIELE = {
  preis: require("./spiele/preis"),
  slf: require("./spiele/slf"),
  quartett: require("./spiele/quartett"),
  farbrausch: require("./spiele/farbrausch"),
  skat: require("./spiele/skat"),
  wuerfel: require("./spiele/wuerfel"),
  // arena: require("./spiele/arena"),       // ersetzt durch das Wissensduell
  duell: require("./spiele/duell"),
  millionen: require("./spiele/millionen"),
  schechingen: require("./spiele/schechingen"),
  baulowe: require("./spiele/baulowe"),
  ludo: require("./spiele/ludo"),
  // deckname: require("./spiele/deckname"), // vorübergehend ausgeblendet
  schlange: require("./spiele/schlange"),
  schiffe: require("./spiele/schiffe"),
  kreuz: require("./spiele/kreuz"),
  quizwand: require("./spiele/quizwand"),
  casino: require("./spiele/casino"),
  feldzug: require("./spiele/feldzug"),
};
const MAX_SPIELER = 10;
const LADE_MS = 1400; // Ladebildschirm vor jedem Spielstart
const AVATARE = ["🦊", "🐼", "🐸", "🦁", "🐙", "🦄", "🐵", "🐯", "🐨", "🦖", "🐧", "🦉", "🐝", "🐳", "🦩", "🐲"];

const app = express();
// gzip für HTML/CSS/JS: spart beim ersten Laden gut zwei Drittel der Datenmenge
app.use(require("compression")());
// Für einen externen Wecker (z. B. UptimeRobot), damit Render den Server nicht schlafen legt
app.get("/health", (_req, res) => res.set("Cache-Control", "no-store").type("text").send("ok"));
const server = http.createServer(app);
const io = new Server(server, { pingInterval: 25000, pingTimeout: 20000 });
// Wartungsmodus: in config.json "wartung": true setzen → alle sehen nur die Wartungsseite
// Was auf der Wartungsseite steht, kommt aus config.json ("wartungInfo")
const { wartung: WARTUNG, wartungInfo: INFO = {}, imAufbau: IM_AUFBAU = [], beta: BETA = [], patch: PATCH = null, musikAus: MUSIK_AUS = [], spende: SPENDE = null, demnaechst: DEMNAECHST = null, profilReset: PROFIL_RESET = null, figur: FIGUR_MODUS = "aus", abstimmung: ABST = null } = require("./config.json");

// Beliebtheit: Wie oft wurde jedes Spiel gestartet? (für die Reihenfolge auf der Startseite)
// Gespeichert in einer Datei; auf dem kostenlosen Render-Server geht sie bei einem Neustart verloren.
const BELIEBT_DATEI = process.env.BELIEBT_DATEI || require("path").join(require("os").tmpdir(), "spielo-beliebt.json");
let GESPIELT = {};
try { GESPIELT = JSON.parse(require("fs").readFileSync(BELIEBT_DATEI, "utf8")) || {}; } catch {}
let beliebtTimer = null;
// Gemeldete Quizfragen (Datei im Temp-Ordner; auf Render geht sie bei einem Neustart verloren, steht aber auch im Log)
const MELDUNG_DATEI = process.env.MELDUNG_DATEI || require("path").join(require("os").tmpdir(), "spielo-meldungen.json");
let MELDUNGEN = [];
try { MELDUNGEN = JSON.parse(require("fs").readFileSync(MELDUNG_DATEI, "utf8")) || []; } catch {}
let meldungenMinute = [];
function meldungSpeichern(m) {
  meldungenMinute = meldungenMinute.filter((t) => t > Date.now() - 60000);
  if (meldungenMinute.length >= 30) return; // Schutz vor Massen-Meldungen, die echte verdrängen
  meldungenMinute.push(Date.now());
  MELDUNGEN.push(m);
  if (MELDUNGEN.length > 500) MELDUNGEN.shift();
  console.log("⚑ Frage gemeldet:", JSON.stringify(m));
  require("fs").writeFile(MELDUNG_DATEI, JSON.stringify(MELDUNGEN), () => {});
  DB.meldungSpeichern(m);
}
function gespielt(spiel) {
  GESPIELT[spiel] = (GESPIELT[spiel] || 0) + 1;
  clearTimeout(beliebtTimer);
  beliebtTimer = setTimeout(() => require("fs").writeFile(BELIEBT_DATEI, JSON.stringify(GESPIELT), () => {}), 2000);
  DB.beliebtheitPlus(spiel);
}
// Dauerhafte Daten aus Supabase holen (falls eingerichtet); die Dateien bleiben als Rückfall
const DB = require("./datenbank");
const FT = require("./public/figur-teile.js"); // Teile-Katalog der Figürle (gleiche Datei wie im Browser)
const { tokenPruefen } = require("./google-anmeldung");
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || require("./config.json").googleClientId || ""; // öffentlich, kein Geheimnis
if (DB.aktiv) {
  console.log("Supabase verbunden: Beliebtheit, Meldungen und Casino-Bestenliste werden dauerhaft gespeichert.");
  DB.beliebtheitLaden().then((b) => { if (b) for (const [k, v] of Object.entries(b)) GESPIELT[k] = Math.max(GESPIELT[k] || 0, v); });
  DB.meldungenLaden().then((l) => { if (l) { const da = new Set(MELDUNGEN.map((m) => m.zeit)); MELDUNGEN = [...MELDUNGEN, ...l.filter((m) => !da.has(m.zeit))].sort((a, b) => String(a.zeit).localeCompare(String(b.zeit))).slice(-500); } });
  DB.wachHalten();
}
// ---------- Konten (Spielstand, Ayris, Laden, Kalender): siehe konto.js ----------
const K = require("./konto")({ DB, FT, PROFIL_RESET, datei: process.env.SPIELSTAND_DATEI || path.join(require("os").tmpdir(), "spielo-spielstaende.json") });
const gueltigerCode = K.gueltigerCode;
// Bremse pro IP-Adresse: höchstens `max` Ereignisse in `ms` (zaehlen=false: nur nachsehen)
const bremsen = new Map();
function bremse(art, ip, max, ms, zaehlen = true) {
  if (process.env.BREMSEN_AUS === "1") return true; // nur für Tests (rundgang.js startet viele Räume von einer Adresse)
  const k = art + "|" + ip, jetzt = Date.now(), l = (bremsen.get(k) || []).filter((t) => t > jetzt - ms);
  const frei = l.length < max;
  if (frei && zaehlen) l.push(jetzt);
  bremsen.set(k, l);
  return frei;
}
setInterval(() => { const vor = Date.now() - 3600000; for (const [k, l] of bremsen) if (!l.length || l[l.length - 1] < vor) bremsen.delete(k); }, 300000).unref();
// Letzter Eintrag = vom Render-Proxy gesetzt; den ersten kann jeder selbst mitschicken
const ipVon = (socket) => String(socket.handshake.headers["x-forwarded-for"] || socket.handshake.address || "").split(",").pop().trim();

// ---------- Abstimmung „Was soll als Nächstes kommen?“ (config.json "abstimmung") ----------
// Eine Stimme pro Konto (steht im Spielstand als "runde|wahl"); gezählt wird aus der Datenbank-Liste, Speicher geht vor.
let stimmenCache = { t: 0, z: null };
async function stimmenZaehlen() {
  if (stimmenCache.z && Date.now() - stimmenCache.t < 20000) return stimmenCache.z;
  const proKonto = new Map();
  if (DB.aktiv) for (const z of (await DB.spielstaendeListe()) || []) if (z.stimme && (!PROFIL_RESET || z.reset === PROFIL_RESET)) proKonto.set(z.schluessel, z.stimme);
  for (const [h, v] of K.eintraege()) { const s = v.daten?.stimme; if (s && K.aktuell(v.daten)) proKonto.set(h, s); else proKonto.delete(h); }
  const z = Object.fromEntries(ABST.optionen.map((o) => [o.id, 0]));
  for (const s of proKonto.values()) { const [runde, wahl] = String(s).split("|"); if (runde === ABST.id && wahl in z) z[wahl]++; }
  stimmenCache = { t: Date.now(), z };
  return z;
}
// Ergebnis nur für Leute, die schon abgestimmt haben (so beeinflusst es die Wahl nicht)
async function abstimmungAnsicht(meine) {
  const z = meine ? await stimmenZaehlen() : null;
  return { id: ABST.id, titel: ABST.titel, text: ABST.text, meine: meine || null, gesamt: z ? Object.values(z).reduce((a, b) => a + b, 0) : null,
    optionen: ABST.optionen.map((o) => ({ id: o.id, icon: o.icon, titel: o.titel, text: o.text, stimmen: z ? z[o.id] : null })) };
}

// Casino-Bestenliste: höchstens alle 30 s frisch aus der Datenbank
let bestenliste = { zeit: 0, liste: null };
async function casinoBestenliste() {
  if (!DB.aktiv) return null;
  if (Date.now() - bestenliste.zeit > 30000) {
    const l = await DB.bestenlisteLaden(10);
    if (l) bestenliste = { zeit: Date.now(), liste: l };
  }
  return bestenliste.liste;
}
// Spiele "im Aufbau" sind nur über den Vorschau-Link wählbar: /?vorschau=1
const waehlbar = (raum, spiel) => !!SPIELE[spiel] && (!IM_AUFBAU.includes(spiel) || raum.vorschau);
if (WARTUNG) {
  const escHtml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const seite = require("fs").readFileSync(path.join(__dirname, "wartung.html"), "utf8")
    .replace("<!--PUNKTE-->", (INFO.punkte || []).map((p) => `        <li>${escHtml(p)}</li>`).join("\n"))
    .replace("<!--ZAHLEN-->", INFO.zahlen?.length
      ? `<div class="zahlen">${INFO.zahlen.map((z) => `<div class="zahl"><b>${escHtml(z.wert)}</b><span>${escHtml(z.text)}</span></div>`).join("")}</div>`
      : "");
  app.use((req, res) => res.status(503).set({ "Retry-After": "600", "Cache-Control": "no-store" }).type("html").send(seite));
  io.use((_socket, next) => next(new Error("wartung")));
}

// Jede neue Version bekommt eine eigene Kennung. Sie wird an alle CSS-/JS-Dateien
// gehängt, damit Browser nach einem Update nie alte Dateien mit der neuen Seite mischen.
const VERSION = (process.env.RENDER_GIT_COMMIT || Date.now().toString(36)).slice(0, 10);
const fs = require("fs");
const INDEX = fs.readFileSync(path.join(__dirname, "public", "index.html"), "utf8")
  .replace(/(href|src)="(?!https?:|\/socket\.io)([^"]+\.(?:css|js))"/g, `$1="$2?v=${VERSION}"`);
// Link-Vorschau (Discord & Co.) braucht eine vollständige Bild-Adresse
app.get(["/", "/index.html"], (req, res) => {
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol).split(",")[0];
  const host = String(req.headers.host || "").replace(/[^\w.:-]/g, "");
  res.set("Cache-Control", "no-cache").type("html").send(INDEX.replace('content="/og.png"', `content="${proto}://${host}/og.png"`).replace("<!--VERSION-->", `<script>window.SPIELO_VERSION=${JSON.stringify(VERSION)}</script>`));
});

// Hintergrundmusik: jeder Unterordner von public/musik ist eine Musikrichtung (z. B. "jazz").
// Neue Lieder einfach in den Ordner legen, sie erscheinen nach dem nächsten Start automatisch.
const MUSIK_ORDNER = path.join(__dirname, "public", "musik");
const AUDIO = /\.(mp3|m4a|aac|ogg|oga|opus|wav|webm|flac)$/i;
const SYMBOLE = { jazz: "🎷", lofi: "🎧", chill: "🌙", klassik: "🎻", party: "🎉", rock: "🎸", pop: "🎤" };
function leseMusik() {
  try {
    return fs.readdirSync(MUSIK_ORDNER, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !MUSIK_AUS.includes(d.name.toLowerCase())) // config.json "musikAus": vorübergehend abgeschaltet
      .map((d) => {
        // Optional: titel.json im Ordner mit schönen Namen { "datei.mp3": "Künstler – Titel" }
        let namen = {};
        try { namen = JSON.parse(fs.readFileSync(path.join(MUSIK_ORDNER, d.name, "titel.json"), "utf8")); } catch {}
        return {
        id: d.name,
        name: d.name.charAt(0).toUpperCase() + d.name.slice(1),
        symbol: SYMBOLE[d.name.toLowerCase()] || "🎵",
        titel: fs.readdirSync(path.join(MUSIK_ORDNER, d.name))
          .filter((f) => AUDIO.test(f))
          .sort((a, b) => a.localeCompare(b, "de", { numeric: true }))
          .map((f) => ({
            datei: `/musik/${encodeURIComponent(d.name)}/${encodeURIComponent(f)}`,
            name: namen[f] || f.replace(AUDIO, "").replace(/^\d+[\s._-]*/, "").replace(/_+/g, " ")
              .replace(/\s*[([](official|offizielles|lyrics?|audio|video|hd|hq|remaster)[^)\]]*[)\]]/gi, "").trim() || f,
          })),
        };
      })
      .filter((k) => k.titel.length);
  } catch { return []; }
}
const MUSIK = leseMusik();
app.get("/api/musik", (_req, res) => res.set("Cache-Control", "no-cache").json({ richtungen: MUSIK }));

// Spenden: /spenden leitet zu PayPal weiter, /qr/spende.svg ist der QR-Code dazu (Link aus config.json "spende")
app.get("/spenden", (_req, res) => (SPENDE?.link ? res.redirect(302, SPENDE.link) : res.status(404).end()));
let SPENDE_QR = null;
// Feldzug: Umriss-Karten (Weltkarte) werden erst geladen, wenn sie gebraucht werden
app.get("/feldzug/:id.json", (req, res) => {
  const k = require("./daten/feldzug/karten").KARTEN[req.params.id];
  if (!k || k.form !== "umriss") return res.status(404).end();
  res.set("Cache-Control", "public, max-age=86400").json({ id: k.id, breite: k.breite, hoehe: k.hoehe, gebiete: k.gebiete.map((g) => ({ id: g.id, umriss: g.umriss })) });
});
app.get("/qr/spende.svg", async (_req, res) => {
  if (!SPENDE?.link) return res.status(404).end();
  try {
    SPENDE_QR ||= await require("qrcode").toString(SPENDE.link, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#141022", light: "#ffffff" } });
    res.set("Cache-Control", "public, max-age=86400").type("image/svg+xml").send(SPENDE_QR);
  } catch { res.status(500).end(); }
});

// QR-Code zum Beitreten: /qr/ABCD.svg zeigt auf https://<diese Seite>/?raum=ABCD
const QRCode = require("qrcode");
const QR_CACHE = new Map();
app.get("/qr/:code.svg", async (req, res) => {
  const code = String(req.params.code || "").toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) return res.status(404).end();
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol).split(",")[0];
  const host = String(req.headers.host || "").replace(/[^\w.:-]/g, "");
  const link = `${proto}://${host}/?raum=${code}`;
  try {
    let svg = QR_CACHE.get(link);
    if (!svg) {
      svg = await QRCode.toString(link, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#141022", light: "#ffffff" } });
      if (QR_CACHE.size > 200) QR_CACHE.clear();
      QR_CACHE.set(link, svg);
    }
    res.set("Cache-Control", "public, max-age=3600").type("image/svg+xml").send(svg);
  } catch { res.status(500).end(); }
});

app.use(express.static(path.join(__dirname, "public"), {
  // Versionierte Dateien dürfen lange im Cache bleiben, alles andere nur kurz
  setHeaders: (res, datei) => res.set("Cache-Control", /sw\.js$/.test(datei) ? "no-cache" : /\.(css|js)$/.test(datei) ? "public, max-age=604800, immutable" : "public, max-age=3600"),
}));

const raeume = {};

// ---------- Hilfsfunktionen ----------
function neuerRaumCode() {
  const zeichen = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // ohne I und O
  let code;
  do {
    code = Array.from({ length: 4 }, () => zeichen[Math.floor(Math.random() * zeichen.length)]).join("");
  } while (raeume[code]);
  return code;
}

const saubereId = (id) => String(id || "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
// Die Spieler-ID ist im Raum für alle sichtbar; zurück auf den eigenen Platz kommt nur, wer den geheimen Schlüssel hat
const gueltigerSchluessel = (k) => typeof k === "string" && /^[a-f0-9]{32}$/.test(k);
const daten = (d) => (d && typeof d === "object" ? d : {});

function modul(raum) {
  return SPIELE[raum.spiel];
}

// Diese Funktionen bekommen die Spiel-Module, um mit dem Raum zu arbeiten
const ctx = {
  sende: (raum) => sendeZustand(raum),
  // Ayris-Konto eines Spielers im Raum (null = kein Konto gemeldet)
  kontoLaden: (raum, id) => { const h = raum.spieler[id]?.konto; return h ? K.amKonto(h, (d) => d.ayris.konto) : Promise.resolve(null); },
  // echtes Guthaben im Speicher (sofort, ohne Pause) – das Casino gleicht damit vor jeder Aktion seinen Stand ab
  kontoSync: (raum, id) => { const h = raum.spieler[id]?.konto; return h ? K.kontoSync(h) : null; },
  // Buchung (delta kann 0 sein, dann nur Statistik); gibt das echte Guthaben zurück (null = Konto nicht im Speicher)
  kontoBuchen: (raum, id, delta, stat) => {
    const h = raum.spieler[id]?.konto;
    if (!h) return null;
    const k = K.buchenSync(h, delta, stat);
    if (k == null) K.buchen(h, delta, stat).catch((e) => console.error("Casino-Buchung:", e.message)); // Konto war nicht im Speicher
    return k;
  },
  privat: (raum, spielerId, ereignis, daten) => {
    const s = raum.spieler[spielerId];
    if (s && s.online) io.to(s.socketId).emit(ereignis, daten);
  },
  // Schnelle Echtzeit-Nachricht an alle im Raum (ohne den ganzen Zustand)
  funk: (raum, ereignis, daten) => io.to(raum.code).emit(ereignis, daten),
  onlineSpieler: (raum) => Object.values(raum.spieler).filter((s) => s.online),
  // Wer spielt diese Runde mit? (ohne Zuschauer, die erst später eingestiegen sind)
  teilnehmer: (raum) => Object.values(raum.spieler).filter((s) => !s.zuschauer),
  // Auf wen wird gewartet? (online, spielt mit und ist nicht als abwesend markiert)
  aktive: (raum) => Object.values(raum.spieler).filter((s) => s.online && !s.zuschauer && !s.afk),
  // Neue Runde: Zuschauer steigen ein
  neueRunde: (raum) => { for (const s of Object.values(raum.spieler)) s.zuschauer = false; },
  // Nach jeder Runde: Wer nichts gemacht hat, zählt hoch; nach `grenze` Runden ohne Eingabe → 💤 abwesend
  mitgemacht: (raum, ids, grenze = 2) => {
    for (const s of Object.values(raum.spieler)) {
      if (s.zuschauer || !s.online) continue;
      if (ids.has(s.id)) { s.ohneEingabe = 0; s.afk = false; }
      else if (++s.ohneEingabe >= grenze) s.afk = true;
    }
    neuerHostFallsNoetig(raum);
  },
  zurueck: (raum, id) => {
    const s = raum.spieler[id];
    if (s && (s.afk || s.ohneEingabe)) { s.afk = false; s.ohneEingabe = 0; return true; }
    return false;
  },
};

// Spieleabend: Nach jedem Spiel gibt es Abendpunkte nach Platz (10, 7, 5, 3, sonst 1), Gleichstand = gleicher Platz
const ABEND_PUNKTE = [10, 7, 5, 3];
// Ayris für normale Partien: Sieg 25, Podest 15, sonst 10 (Casino ausgenommen); Platz zählt auch gegen Computer
const verdientFuer = new WeakSet();
function verdienstErfassen(raum) {
  if (raum.phase !== "spiel" || raum.spiel === "casino" || !raum.daten || verdientFuer.has(raum.daten) || !modul(raum).istVorbei?.(raum)) return;
  verdientFuer.add(raum.daten);
  const menschen = Object.values(raum.spieler).filter((s) => !s.zuschauer);
  let bots = []; try { bots = modul(raum).ansicht?.(raum)?.bots || []; } catch {}
  const alle = [...menschen, ...bots], n = alle.length;
  for (const s of menschen) {
    if (!s.konto) continue;
    const platz = alle.filter((o) => (o.punkte || 0) > (s.punkte || 0)).length;
    const betrag = platz === 0 && n > 1 ? 25 : platz < 3 && n > 2 ? 15 : 10;
    K.verdienen(s.konto, betrag).then((r) => { if (r.plus && s.online) io.to(s.socketId).emit("ayris", { ...r.ayris, verdient: r.plus }); }).catch((e) => console.error("Partie-Verdienst:", e.message));
  }
}
function abendErfassen(raum) {
  const a = raum.abend;
  if (!a || a.fertig || a.erfasst === a.index || raum.phase !== "spiel" || !modul(raum).istVorbei?.(raum)) return;
  a.erfasst = a.index;
  const menschen = Object.values(raum.spieler).filter((s) => !s.zuschauer);
  const sortiert = [...menschen].sort((x, y) => (y.punkte || 0) - (x.punkte || 0));
  const ergebnis = {};
  sortiert.forEach((s) => {
    const platz = sortiert.filter((o) => (o.punkte || 0) > (s.punkte || 0)).length;
    const p = menschen.length > 1 ? (ABEND_PUNKTE[platz] ?? 1) : 0;
    a.punkte[s.id] = (a.punkte[s.id] || 0) + p;
    a.namen[s.id] = { name: s.name, avatar: s.avatar };
    ergebnis[s.id] = { platz: platz + 1, punkte: p };
  });
  a.ergebnisse.push({ spiel: raum.spiel, ergebnis });
  if (a.index >= a.spiele.length - 1) a.fertig = true;
}
function abendAnsicht(raum) {
  const a = raum.abend;
  if (!a) return null;
  return { spiele: a.spiele, index: a.index, punkte: a.punkte, namen: a.namen, ergebnisse: a.ergebnisse, fertig: !!a.fertig, erfasst: a.erfasst === a.index };
}

function sendeZustand(raum) {
  const m = modul(raum);
  abendErfassen(raum);
  verdienstErfassen(raum);
  const imSpiel = raum.phase === "spiel";
  io.to(raum.code).emit("zustand", {
    code: raum.code,
    hostId: raum.hostId,
    spiel: raum.spiel,
    vorschau: !!raum.vorschau,
    sichtbar: raum.sichtbar !== false,
    tempo: raum.tempo || "normal",
    abend: abendAnsicht(raum),
    phase: "lobby", // wird vom Spiel-Modul überschrieben, solange ein Spiel läuft
    einstellungen: raum.einstellungen[raum.spiel],
    spieler: Object.values(raum.spieler).map((s) => ({
      id: s.id,
      name: s.name,
      avatar: s.avatar,
      punkte: s.punkte,
      online: s.online,
      zuschauer: !!s.zuschauer,
      afk: !!s.afk,
      wunsch: s.wunsch || null,
      figur: s.figur || null,
      ...(imSpiel && m.spielerInfo ? m.spielerInfo(raum, s) : {}),
    })),
    ...(imSpiel ? m.ansicht(raum) : {}),
  });
}

// Host muss online sein. Ist er abwesend (💤), übernimmt jemand, der gerade mitspielt.
function neuerHostFallsNoetig(raum) {
  const host = raum.spieler[raum.hostId];
  const alle = Object.values(raum.spieler);
  const gut = (s) => s.online && !s.afk && !s.zuschauer;
  if (host && host.online && (!host.afk || !alle.some(gut))) return;
  const neuer = alle.find(gut) || alle.find((s) => s.online && !s.zuschauer) || alle.find((s) => s.online);
  if (!neuer) return;
  raum.hostId = neuer.id;
  neuer.zuschauer = false; // ein Host schaut nie nur zu
}

function alleZuruecksetzen(raum) {
  for (const s of Object.values(raum.spieler)) { s.zuschauer = false; s.afk = false; s.ohneEingabe = 0; }
}

function freierAvatar(raum, aktuell) {
  const belegt = new Set(Object.values(raum.spieler).map((s) => s.avatar));
  const start = Math.max(0, AVATARE.indexOf(aktuell));
  for (let i = 1; i <= AVATARE.length; i++) {
    const a = AVATARE[(start + i) % AVATARE.length];
    if (!belegt.has(a)) return a;
  }
  return aktuell || AVATARE[0];
}

function zurLobby(raum) {
  const m = modul(raum);
  raum.abend = null; // Lobby beendet einen laufenden Spieleabend
  m.beenden?.(raum);
  raum.phase = "lobby";
  raum.daten = null;
  for (const s of Object.values(raum.spieler)) {
    s.punkte = 0;
    if (!s.online) delete raum.spieler[s.id];
  }
  alleZuruecksetzen(raum);
}

// ---------- Admin-Seite (/admin) ----------
// Passwort kommt aus der Umgebungsvariable ADMIN_PASSWORT (auf Render unter „Environment“ setzen).
// Ohne Passwort ist die Seite abgeschaltet. Zu viele Fehlversuche sperren die IP für 10 Minuten.
const START_ZEIT = Date.now();
const fehlversuche = new Map();
// Zeitkonstanter Vergleich mit ADMIN_PASSWORT
function adminPasswortOk(eingabe) {
  const pw = process.env.ADMIN_PASSWORT;
  if (!pw) return false;
  const a = Buffer.from(String(eingabe || "")), b = Buffer.from(pw);
  return a.length === b.length && require("crypto").timingSafeEqual(a, b);
}
// God-Mode: Schlüssel fürs eigene Gerät, aus dem Passwort abgeleitet (neues Passwort = alle God-Mode-Geräte abgemeldet)
function adminOk(req, res) {
  const pw = process.env.ADMIN_PASSWORT;
  if (!pw) { res.status(503).json({ fehler: "Admin-Seite ist nicht eingerichtet (ADMIN_PASSWORT fehlt)." }); return false; }
  // Letzter Eintrag = vom Render-Proxy gesetzt; den ersten kann jeder selbst mitschicken
  const ip = String(req.headers["x-forwarded-for"] || req.ip || "").split(",").pop().trim();
  const f = fehlversuche.get(ip), zehnMin = Date.now() - 10 * 60 * 1000;
  fehlversuche.alle = (fehlversuche.alle || []).filter((t) => t > zehnMin);
  if ((f && f.n >= 8 && f.t > zehnMin) || fehlversuche.alle.length >= 50) { res.status(429).json({ fehler: "Zu viele Fehlversuche. Bitte 10 Minuten warten." }); return false; }
  if (!adminPasswortOk(req.headers["x-admin"] || req.headers["x-admin-key"])) {
    fehlversuche.set(ip, { n: (f && Date.now() - f.t < 10 * 60 * 1000 ? f.n : 0) + 1, t: Date.now() });
    fehlversuche.alle.push(Date.now());
    res.status(401).json({ fehler: "Falsches Passwort." });
    return false;
  }
  fehlversuche.delete(ip);
  return true;
}
app.get("/admin", (_req, res) => res.set("Cache-Control", "no-store").set("X-Robots-Tag", "noindex").sendFile(path.join(__dirname, "admin", "index.html")));
let tabellen = { zeit: 0, stand: null };
app.get("/api/admin/status", async (req, res) => {
  if (!adminOk(req, res)) return;
  if (DB.aktiv && Date.now() - tabellen.zeit > 5 * 60 * 1000) tabellen = { zeit: Date.now(), stand: await DB.tabellenPruefen() };
  const liste = Object.values(raeume).map((r) => {
    const sp = Object.values(r.spieler);
    return {
      code: r.code, spiel: r.spiel, titel: SPIELE[r.spiel]?.meta?.titel || r.spiel, phase: r.phase, erstellt: r.erstellt || null,
      abend: r.abend ? `${r.abend.index + 1}/${r.abend.spiele.length}` : null,
      spieler: sp.map((s) => ({ name: s.name, avatar: s.avatar, online: !!s.online, host: s.id === r.hostId, zuschauer: !!s.zuschauer })),
    };
  }).sort((x, y) => (y.erstellt || 0) - (x.erstellt || 0));
  res.set("Cache-Control", "no-store").json({
    version: VERSION, seit: START_ZEIT, jetzt: Date.now(),
    speicherMB: Math.round(process.memoryUsage().rss / 1048576),
    verbindungen: io.engine.clientsCount,
    raeume: liste,
    gespielt: Object.entries(GESPIELT).map(([id, n]) => ({ id, titel: SPIELE[id]?.meta?.titel || id, n })).sort((a, b) => b.n - a.n),
    meldungen: MELDUNGEN.slice().reverse(),
    wartung: !!WARTUNG, imAufbau: IM_AUFBAU,
    datenbank: { aktiv: DB.aktiv, tabellen: tabellen.stand },
  });
});
app.delete("/api/admin/meldung", express.json(), (req, res) => {
  if (!adminOk(req, res)) return;
  const zeit = String(req.body?.zeit || "");
  const i = MELDUNGEN.findIndex((m) => m.zeit === zeit);
  if (i < 0) return res.status(404).json({ fehler: "Nicht gefunden." });
  MELDUNGEN.splice(i, 1);
  require("fs").writeFile(MELDUNG_DATEI, JSON.stringify(MELDUNGEN), () => {});
  DB.meldungLoeschen(zeit);
  res.json({ ok: true });
});
// Meldungen als Text (für Claude/Plan: curl mit Header X-Admin-Key)
app.get("/api/admin/meldungen.md", (req, res) => {
  if (!adminOk(req, res)) return;
  const zeilen = MELDUNGEN.slice().reverse().map((m) => `- **${m.zeit}** · ${m.spiel} · ${m.grund || "?"}${m.id ? ` · ${m.id}` : ""}\n  ${String(m.frage).replace(/\n/g, " ")}${m.antworten?.length ? `\n  Antworten: ${m.antworten.join(" | ")} (richtig: ${m.richtig || "?"})` : ""}${m.kommentar ? `\n  > ${String(m.kommentar).replace(/\n/g, "\n  > ")}` : ""}`);
  res.set("Cache-Control", "no-store").type("text/markdown").send(`# SpielO-Meldungen (${MELDUNGEN.length})\n\n${zeilen.join("\n") || "Keine offenen Meldungen."}\n`);
});
// Spieler-Konten (Spielstände): Liste, Details, Löschen
app.get("/api/admin/konten", async (req, res) => {
  if (!adminOk(req, res)) return;
  const zeilen = new Map();
  for (const [h, v] of K.eintraege()) {
    const d = v.daten || {};
    zeilen.set(h, { schluessel: h, aktualisiert: new Date(v.t).toISOString(), name: d.name, xp: d.profil?.xp, gespielt: d.profil?.gesamt?.gespielt, siege: d.profil?.gesamt?.siege, ayris: d.ayris?.konto, reset: d.reset, konto: d.konto, code: d.code });
  }
  if (DB.aktiv) for (const z of (await DB.spielstaendeListe()) || []) if (!zeilen.has(z.schluessel) || z.aktualisiert > zeilen.get(z.schluessel).aktualisiert) zeilen.set(z.schluessel, z);
  const google = new Set([...zeilen.values()].filter((z) => z.konto === "google" && gueltigerCode(z.code)).map((z) => K.hash(z.code)));
  const konten = [...zeilen.values()].filter((z) => z.konto !== "google")
    .map(({ code, konto, ...z }) => ({ ...z, google: google.has(z.schluessel), alt: !K.aktuell(z) })) // Code nie an die Seite schicken
    .sort((a, b) => String(b.aktualisiert).localeCompare(String(a.aktualisiert)));
  res.set("Cache-Control", "no-store").json({ konten, googleKonten: google.size });
});
app.get("/api/admin/konto/:hash", async (req, res) => {
  if (!adminOk(req, res)) return;
  const d = await K.laden(String(req.params.hash));
  if (!d || d.konto) return res.status(404).json({ fehler: "Spielstand nicht gefunden." });
  res.set("Cache-Control", "no-store").json(d);
});
app.delete("/api/admin/konto/:hash", async (req, res) => {
  if (!adminOk(req, res)) return;
  await K.loeschen(String(req.params.hash));
  res.json({ ok: true });
});
// Rettung: Stand von Konto A komplett in Konto B kopieren (z. B. wenn das Google-Konto an einem leeren Stand hängt). A bleibt unverändert.
app.post("/api/admin/konto/:ziel/uebernehmen", express.json(), async (req, res) => {
  if (!adminOk(req, res)) return;
  const ziel = String(req.params.ziel), von = String(req.body?.von || "");
  if (!/^[a-f0-9]{64}$/.test(ziel) || !/^[a-f0-9]{64}$/.test(von) || ziel === von) return res.status(400).json({ fehler: "Ungültige Schlüssel." });
  const [quelle, alt] = [await K.laden(von), await K.laden(ziel)];
  if (!quelle || quelle.konto || !alt || alt.konto) return res.status(404).json({ fehler: "Spielstand nicht gefunden." });
  if ((alt.profil?.xp || 0) > (quelle.profil?.xp || 0) && !req.body?.erzwingen) return res.status(409).json({ fehler: `Das Ziel hat mehr XP (${alt.profil.xp}) als die Quelle (${quelle.profil?.xp || 0}). Mit „erzwingen“ trotzdem kopieren.` });
  K.setzen(ziel, { ...structuredClone(quelle), reset: alt.reset });
  res.json({ ok: true });
});
// Teile verschenken (Admin): { teile: ["hut:tanne"] } oder { alle: true } = alle Advent-Teile
app.post("/api/admin/konto/:hash/geschenk", express.json(), async (req, res) => {
  if (!adminOk(req, res)) return;
  const h = String(req.params.hash), d = await K.laden(h);
  if (!d || d.konto) return res.status(404).json({ fehler: "Spielstand nicht gefunden." });
  const alle = FT.ADVENT.map((a) => a.kat + ":" + a.id);
  const neu = req.body?.alle ? alle : (Array.isArray(req.body?.teile) ? req.body.teile.map(String).filter((t) => alle.includes(t)) : []);
  if (!neu.length) return res.status(400).json({ fehler: "Kein gültiges Teil (Format kategorie:id, z. B. hut:tanne)." });
  K.setzen(h, { ...d, inventar: [...new Set([...(d.inventar || []), ...neu])] });
  res.json({ ok: true, inventar: [...new Set([...(d.inventar || []), ...neu])] });
});
app.post("/api/admin/raumSchliessen", express.json(), (req, res) => {
  if (!adminOk(req, res)) return;
  const r = raeume[String(req.body?.code || "")];
  if (!r) return res.status(404).json({ fehler: "Raum gibt es nicht mehr." });
  modul(r).beenden?.(r);
  const code = r.code;
  delete raeume[code];
  io.to(code).emit("rausgeworfen", "Dieser Raum wurde geschlossen.");
  for (const id of [...(io.sockets.adapter.rooms.get(code) || [])]) io.sockets.sockets.get(id)?.data.rauswerfen?.();
  res.json({ ok: true });
});

// ---------- Verbindungen ----------
io.on("connection", (socket) => {
  let meinRaum = null;
  let meineId = null;
  let letzteNachricht = 0;

  socket.emit("meta", {
    spiele: Object.fromEntries(Object.entries(SPIELE).map(([id, m]) => [id, m.meta ? m.meta() : {}])),
    maxSpieler: MAX_SPIELER,
    version: VERSION,
    imAufbau: IM_AUFBAU,
    beta: BETA,
    patch: PATCH,
    demnaechst: DEMNAECHST,
    beliebt: GESPIELT,
    spende: SPENDE ? { text: SPENDE.text } : null,
    profilReset: PROFIL_RESET,
    figur: FIGUR_MODUS,
    google: GOOGLE_CLIENT_ID || null, // öffentliche Client-ID für den Google-Knopf
  });

  // Spam-Schutz: höchstens 40 Nachrichten pro Sekunde (kurze Bursts sind erlaubt)
  let anzahlImFenster = 0;
  socket.use((_, next) => {
    const jetzt = Date.now();
    if (jetzt - letzteNachricht > 1000) { letzteNachricht = jetzt; anzahlImFenster = 0; }
    if (++anzahlImFenster > 40) return;
    next();
  });

  const istHost = () => meinRaum && meinRaum.hostId === meineId;
  // Wird aufgerufen, wenn der Host diesen Spieler entfernt
  socket.data.rauswerfen = () => {
    if (meinRaum) socket.leave(meinRaum.code);
    meinRaum = null;
    meineId = null;
  };
  const auf = (ereignis, fn) => socket.on(ereignis, (...args) => {
    try { fn(...args); } catch (err) { console.error(`Fehler bei "${ereignis}":`, err.message); }
  });

  function beitreten(raum, spielerId, name, schluessel) {
    // Wer schon in einem anderen Raum ist, verlässt ihn zuerst (sonst bleibt dort ein "Geist" online)
    if (meinRaum && meinRaum !== raum) entfernen(true);
    meinRaum = raum;
    meineId = spielerId;
    socket.join(raum.code);
    const s = raum.spieler[spielerId];
    if (s) {
      s.online = true;
      s.socketId = socket.id;
      clearTimeout(s.entfernenTimer);
    } else {
      const frei = AVATARE.filter((a) => !Object.values(raum.spieler).some((x) => x.avatar === a));
      raum.spieler[spielerId] = {
        id: spielerId,
        schluessel,
        name,
        avatar: frei[Math.floor(Math.random() * frei.length)] || AVATARE[0],
        punkte: 0,
        online: true,
        socketId: socket.id,
        // Läuft schon ein Spiel, schaut man zu und steigt ab der nächsten Runde ein
        zuschauer: raum.phase === "spiel",
        afk: false,
        ohneEingabe: 0,
      };
    }
    neuerHostFallsNoetig(raum);
    socket.emit("beigetreten", { code: raum.code });
    if (raum.phase === "spiel") modul(raum).spielerZurueck?.(raum, spielerId, ctx);
    sendeZustand(raum);
  }

  // Arena: Tages-Rangliste abfragen und (nach einem Server-Neustart) eigenes Ergebnis erneut melden
  auf("arenaTag", (d) => {
    if (!SPIELE.arena) return; // Arena ist gerade ausgeblendet
    const { geraet, ergebnis } = daten(d);
    const id = saubereId(geraet);
    if (ergebnis && typeof ergebnis === "object") SPIELE.arena.ergebnisMelden({ ...ergebnis, geraet: id });
    socket.emit("arenaTag", SPIELE.arena.tagesStand(id));
  });

  // Casino: reichste Spieler (Spieler-IDs bleiben auf dem Server, nur „ich“ wird markiert)
  // Spielstand speichern/laden (Profil). Begrenzt: Größe, Häufigkeit
  let spielstandZeit = 0, spielstandLadeZahl = 0;
  auf("spielstandSpeichern", (x) => {
    const code = x?.code, daten = x?.daten;
    if (!gueltigerCode(code) || !daten || typeof daten !== "object") return;
    if (!K.aktuell(daten)) return socket.emit("spielstand", { ok: false, grund: "alt" }); // Seite von vor dem Zurücksetzen
    if (Date.now() - spielstandZeit < 4000) return socket.emit("spielstand", { ok: false, grund: "zu schnell" });
    spielstandZeit = Date.now();
    let text = "";
    try { text = JSON.stringify(daten); } catch { return; }
    if (text.length > 120000) return socket.emit("spielstand", { ok: false, grund: "zu groß" });
    K.hochladen(code, JSON.parse(text)).then((r) => socket.emit("spielstand", r)).catch((e) => { console.error("Spielstand speichern:", e.message); socket.emit("spielstand", { ok: false }); });
  });
  // Figürle: eigene Figur im Raum setzen (geprüft gegen den Besitz aus dem Spielstand) · Adventskalender
  let figurZeit = 0, adventZeit = 0;
  auf("figurSetzen", async (x) => {
    if (!meinRaum || !meinRaum.spieler[meineId] || !x || typeof x !== "object") return;
    if (Date.now() - figurZeit < 1000) return; figurZeit = Date.now();
    const sp = meinRaum.spieler[meineId];
    let besitz = new Set();
    if (gueltigerCode(x.code)) { try { besitz = K.besitzVon(await K.ladenCode(x.code)); } catch (e) { console.error("Besitz laden:", e.message); } }
    if (!x.figur) sp.figur = null; else sp.figur = FT.pruefen(x.figur, besitz);
    if (meinRaum.spieler[meineId] === sp) sendeZustand(meinRaum);
  });
  // Geste (nur die Grundgesten) an alle im Raum; Absender-Kennung = öffentliche Spieler-Nummer wie im Zustand
  const GESTEN_OK = new Set(["winken", "jubeln", "enttaeuscht", "nachdenken", "klatschen", "daumen", "achselzucken", "facepalm", "erschrecken", "tanzen", "schlafen", "zeigen", "stampfen", "siegessprung"]);
  let gesteZeit = 0;
  const GESTEN_ADVENT = new Set(["schneeball", "auspacken", "zittern", "weihnachtstanz"]); // nur mit Besitz aus dem Kalender
  auf("figurGeste", async (x) => {
    if (!meinRaum || !meinRaum.spieler[meineId] || !(GESTEN_OK.has(x?.name) || GESTEN_ADVENT.has(x?.name))) return;
    if (Date.now() - gesteZeit < 700) return; gesteZeit = Date.now();
    if (GESTEN_ADVENT.has(x.name)) {
      let hat = false;
      if (gueltigerCode(x.code)) { try { hat = K.besitzVon(await K.ladenCode(x.code)).has("geste:" + x.name); } catch (e) { console.error("Geste prüfen:", e.message); } }
      if (!hat) return;
    }
    if (meinRaum) io.to(meinRaum.code).emit("figurGeste", { id: meineId, name: x.name });
  });
  // ---------- Ayris-Konto dieses Spielers (liegt auf dem Server; Schlüssel = Hash des Spielstand-Codes) ----------
  const ip = ipVon(socket);
  let ayrisZeit = 0, standZeit = 0, kaufZeit = 0;
  const aufA = (ereignis, fn) => auf(ereignis, (x) => { Promise.resolve(fn(x)).catch((e) => console.error(`Fehler bei "${ereignis}":`, e.message)); });
  // Konto sicherstellen: bestehende laden wie immer, neue sind begrenzt (pro IP 30 je Stunde)
  const kontoSicher = async (h) => {
    if (await K.existiert(h)) return true;
    if (!bremse("konto", ip, 30, 3600000)) { socket.emit("fehler", "Von dieser Adresse wurden gerade sehr viele neue Konten angelegt. Bitte später noch einmal."); return false; }
    await K.amKonto(h, () => 0);
    return true;
  };
  const ayrisSenden = async (h, zusatz = {}) => socket.emit("ayris", { ...(await K.ayrisLesen(h)), ...zusatz });
  aufA("kontoMelden", async (x) => {
    if (!gueltigerCode(x?.code)) return;
    const h = K.hash(x.code);
    if (!(await kontoSicher(h))) return;
    if (meinRaum?.spieler[meineId]) meinRaum.spieler[meineId].konto = h;
  });
  aufA("ayrisStand", async (x) => {
    if (!gueltigerCode(x?.code) || Date.now() - standZeit < 1000) return; standZeit = Date.now();
    await ayrisSenden(K.hash(x.code));
  });
  aufA("ayrisBonus", async (x) => {
    if (!gueltigerCode(x?.code) || Date.now() - ayrisZeit < 800) return; ayrisZeit = Date.now();
    const h = K.hash(x.code);
    if (!(await kontoSicher(h))) return;
    const bonus = await K.bonusHolen(h);
    await ayrisSenden(h, { bonus });
  });
  // Wochen-Aufgaben: Woche und Lohn bestimmt der Server (nie das Gerät), siehe konto.js
  aufA("ayrisAufgabe", async (x) => {
    if (!gueltigerCode(x?.code) || typeof x.aufgabe !== "string" || Date.now() - ayrisZeit < 800) return; ayrisZeit = Date.now();
    const h = K.hash(x.code);
    if (!(await kontoSicher(h))) return;
    const lohn = await K.aufgabeHolen(h, x.aufgabe);
    await ayrisSenden(h, { lohn });
  });
  aufA("kaufen", async (x) => {
    if (!gueltigerCode(x?.code) || typeof x.kat !== "string" || typeof x.id !== "string") return;
    if (Date.now() - kaufZeit < 500) return; kaufZeit = Date.now();
    try {
      const h = K.hash(x.code);
      if (!(await kontoSicher(h))) return socket.emit("kaufErgebnis", { ok: false, grund: "Gerade nicht möglich." });
      socket.emit("kaufErgebnis", await K.ladenKaufen(x.code, x.kat, x.id));
    } catch (e) { console.error("Kauf:", e.message); socket.emit("kaufErgebnis", { ok: false, grund: "Gerade nicht erreichbar." }); }
  });
  let abstZeit = 0;
  aufA("abstimmungHolen", async (x) => {
    if (!ABST || Date.now() - abstZeit < 1000) return; abstZeit = Date.now();
    let meine = null;
    if (gueltigerCode(x?.code)) { const d = await K.laden(K.hash(x.code)); const [runde, wahl] = String((d && K.aktuell(d) && d.stimme) || "").split("|"); if (runde === ABST.id) meine = wahl; }
    socket.emit("abstimmung", await abstimmungAnsicht(meine));
  });
  aufA("abstimmen", async (x) => {
    if (!ABST || !gueltigerCode(x?.code) || !ABST.optionen.some((o) => o.id === x.wahl) || Date.now() - abstZeit < 1000) return; abstZeit = Date.now();
    const h = K.hash(x.code);
    if (!(await kontoSicher(h))) return;
    await K.amKonto(h, (d) => { d.stimme = ABST.id + "|" + x.wahl; });
    stimmenCache.t = 0;
    socket.emit("abstimmung", await abstimmungAnsicht(x.wahl));
  });
  aufA("adventStand", async (x) => {
    if (!gueltigerCode(x?.code)) return;
    const d = await K.laden(K.hash(x.code));
    socket.emit("adventStand", { heute: FT.adventHeute(), advent: (d && K.aktuell(d) && d.advent) || {}, inventar: (d && K.aktuell(d) && d.inventar) || [] });
  });
  aufA("adventOeffnen", async (x) => {
    if (!gueltigerCode(x?.code) || !Number.isInteger(x.tag)) return;
    if (Date.now() - adventZeit < 600) return; adventZeit = Date.now();
    try { socket.emit("adventErgebnis", await K.adventOeffnen(x.code, x.tag)); }
    catch (e) { console.error("Kalender:", e.message); socket.emit("adventErgebnis", { ok: false, grund: "Gerade nicht erreichbar." }); }
  });

  // „Mit Google anmelden“: Google-Konto verknüpft genau einen Spielstand-Code
  let googleVersuche = 0;
  auf("googleAnmelden", (x) => {
    if (++googleVersuche > 10) return socket.emit("googleAngemeldet", { ok: false, grund: "Zu viele Versuche. Bitte Seite neu laden." });
    tokenPruefen(x?.token, GOOGLE_CLIENT_ID).then(async ({ sub, name }) => {
      const h = K.googleHash(sub);
      const konto = await K.laden(h);
      if (konto && gueltigerCode(konto.code)) return socket.emit("googleAngemeldet", { ok: true, code: konto.code, neu: false, name });
      if (!gueltigerCode(x?.code)) return socket.emit("googleAngemeldet", { ok: false, grund: "Ungültiger Spielstand." });
      await K.speichernSofort(h, { konto: "google", code: x.code, seit: new Date().toISOString() });
      socket.emit("googleAngemeldet", { ok: true, code: x.code, neu: true, name });
    }).catch((e) => socket.emit("googleAngemeldet", { ok: false, grund: /erreichbar|fetch/i.test(e.message) ? "Google ist gerade nicht erreichbar." : "Anmeldung hat nicht geklappt." }));
  });
  auf("spielstandLaden", (x) => {
    const code = x?.code;
    if (!gueltigerCode(code)) return socket.emit("spielstandGeladen", { ok: false, grund: "Der Code hat 12 Zeichen (Buchstaben und Ziffern)." });
    if (++spielstandLadeZahl > 20) return socket.emit("spielstandGeladen", { ok: false, grund: "Zu viele Versuche. Bitte später noch einmal." });
    K.ladenCode(code).then((daten) => socket.emit("spielstandGeladen", daten ? { ok: true, daten } : { ok: false, grund: "Zu diesem Code gibt es keinen Spielstand." }))
      .catch(() => socket.emit("spielstandGeladen", { ok: false, grund: "Gerade nicht erreichbar." }));
  });
  auf("casinoBestenliste", () => {
    casinoBestenliste().then((liste) => socket.emit("casinoBestenliste", {
      aktiv: DB.aktiv,
      liste: (liste || []).map((z) => ({ name: z.name, konto: z.konto, ich: z.geraet === meineId })),
    })).catch(() => socket.emit("casinoBestenliste", { aktiv: DB.aktiv, liste: [] }));
  });

  auf("raumErstellen", (d) => {
    if (!bremse("raum", ip, 5, 60000)) return socket.emit("fehler", "Zu viele neue Räume. Bitte kurz warten.");
    let { name, spielerId, spiel, vorschau, schluessel } = daten(d);
    name = String(name || "").trim().slice(0, 16);
    spielerId = saubereId(spielerId);
    if (!name) return socket.emit("fehler", "Bitte gib einen Namen ein.");
    if (!spielerId || !gueltigerSchluessel(schluessel)) return socket.emit("fehler", "Bitte lade die Seite neu.");
    const code = neuerRaumCode();
    raeume[code] = {
      code,
      erstellt: Date.now(),
      hostId: spielerId,
      spiel: SPIELE[spiel] && (!IM_AUFBAU.includes(spiel) || vorschau === true) ? spiel : "preis",
      vorschau: vorschau === true,
      phase: "lobby",
      sichtbar: true, // erscheint in der Raumliste auf der Startseite (Host kann ihn verstecken)
      spieler: {},
      einstellungen: Object.fromEntries(Object.entries(SPIELE).map(([id, m]) => [id, m.standardEinstellungen()])),
      daten: null,
    };
    beitreten(raeume[code], spielerId, name, schluessel);
  });

  auf("raumBeitreten", (d) => {
    let { code, name, spielerId, schluessel } = daten(d);
    code = String(code || "").trim().toUpperCase().slice(0, 4);
    name = String(name || "").trim().slice(0, 16);
    spielerId = saubereId(spielerId);
    // Nur falsche Codes zählen (30 pro Minute und IP): so lässt sich kein privater Raum durch Probieren finden, Schulklassen stören sich nicht
    if (!bremse("beitritt", ip, 30, 60000, false)) return socket.emit("abgelehnt", "Zu viele Versuche. Bitte kurz warten.");
    const raum = Object.hasOwn(raeume, code) ? raeume[code] : null;
    // "abgelehnt": der Browser setzt sich zurück auf die Startseite (statt eingefroren stehen zu bleiben)
    if (!raum) { bremse("beitritt", ip, 30, 60000); return socket.emit("abgelehnt", `Raum "${code}" gibt es nicht (mehr).`); }
    if (!spielerId || !gueltigerSchluessel(schluessel)) return socket.emit("abgelehnt", "Bitte lade die Seite neu.");
    if (raum.spieler[spielerId] && raum.spieler[spielerId].schluessel !== schluessel) return socket.emit("abgelehnt", "Dieser Platz gehört jemand anderem.");
    if (raum.gesperrt?.[spielerId] > Date.now()) return socket.emit("abgelehnt", "Der Host hat dich aus diesem Raum entfernt.");
    if (!raum.spieler[spielerId]) {
      if (!name) return socket.emit("fehler", "Bitte gib einen Namen ein.");
      if (Object.keys(raum.spieler).length >= MAX_SPIELER) return socket.emit("abgelehnt", `Der Raum ist voll (max. ${MAX_SPIELER}).`);
    }
    beitreten(raum, spielerId, name, schluessel);
  });

  // Raumliste: offene Räume zum Beitreten (ohne Spieler-IDs; nur Code, Spiel, Host-Name, Anzahl, Zustand)
  let listeZeit = 0;
  auf("raumliste", () => {
    if (Date.now() - listeZeit < 2000) return;
    listeZeit = Date.now();
    const liste = Object.values(raeume)
      .filter((r) => r.sichtbar !== false && !r.vorschau && Object.values(r.spieler).some((x) => x.online))
      .map((r) => {
        const online = Object.values(r.spieler).filter((x) => x.online);
        return { code: r.code, spiel: r.spiel, host: (r.spieler[r.hostId] || online[0])?.name || "?", spieler: online.length, max: MAX_SPIELER,
          laeuft: r.phase === "spiel", voll: Object.keys(r.spieler).length >= MAX_SPIELER, seit: r.erstellt };
      })
      .sort((a, b) => a.laeuft - b.laeuft || a.voll - b.voll || b.spieler - a.spieler || b.seit - a.seit)
      .slice(0, 30);
    socket.emit("raumliste", liste);
  });
  // Host: Raum in der Liste zeigen oder verstecken
  auf("raumSichtbar", (an) => {
    if (!meinRaum || meinRaum.hostId !== meineId) return;
    meinRaum.sichtbar = !!an;
    sendeZustand(meinRaum);
  });

  auf("avatarWechseln", () => {
    if (!meinRaum || !meinRaum.spieler[meineId]) return;
    const s = meinRaum.spieler[meineId];
    s.avatar = freierAvatar(meinRaum, s.avatar);
    sendeZustand(meinRaum);
  });

  // Emoji-Reaktionen: fliegen bei allen im Raum über den Bildschirm (höchstens etwa 2 pro Sekunde)
  const REAKTIONEN = ["😂", "🔥", "😱", "👏", "😡", "❤️", "🤯", "🎉"];
  let letzteReaktion = 0;
  auf("reaktion", (e) => {
    if (!meinRaum || !meinRaum.spieler[meineId] || !REAKTIONEN.includes(e)) return;
    const jetzt = Date.now();
    if (jetzt - letzteReaktion < 450) return;
    letzteReaktion = jetzt;
    io.to(meinRaum.code).emit("reaktion", { id: meineId, e });
  });

  // Quizfrage melden (falsch, mehrdeutig, Tippfehler …); höchstens 10 pro Verbindung
  let meldungen = 0;
  auf("frageMelden", (m) => {
    m = daten(m);
    const kurz = (t, n) => String(t ?? "").slice(0, n);
    if (++meldungen > 10 || !m.frage) return;
    meldungSpeichern({
      zeit: new Date().toISOString(), spiel: kurz(m.spiel, 20), id: kurz(m.id, 40), frage: kurz(m.frage, 300),
      antworten: Array.isArray(m.antworten) ? m.antworten.slice(0, 4).map((a) => kurz(a, 120)) : [],
      richtig: kurz(m.richtig, 120), grund: kurz(m.grund, 40), kommentar: kurz(m.kommentar, 500),
    });
    socket.emit("frageGemeldet");
  });

  // Persönliche Wünsche für ein Spiel (z. B. Lieblingsfigur in Baulöwe), jeder für sich
  auf("wunsch", (w) => {
    if (!meinRaum || !meinRaum.spieler[meineId] || !w || typeof w !== "object") return;
    const s = meinRaum.spieler[meineId];
    s.wunsch = { ...(s.wunsch || {}) };
    for (const [k, v] of Object.entries(w).slice(0, 5)) if (/^\w{1,20}$/.test(k) && (typeof v === "string" ? v.length <= 12 : typeof v === "number" || typeof v === "boolean")) s.wunsch[k] = v;
    sendeZustand(meinRaum);
  });

  auf("spielWaehlen", (spiel) => {
    if (!istHost() || meinRaum.phase !== "lobby" || !waehlbar(meinRaum, spiel)) return;
    meinRaum.spiel = spiel;
    sendeZustand(meinRaum);
  });

  auf("einstellungen", (e) => {
    if (!istHost() || meinRaum.phase !== "lobby" || !e || typeof e !== "object") return;
    const m = modul(meinRaum);
    const neu = m.einstellungenSetzen(meinRaum.einstellungen[meinRaum.spiel], e);
    // KI-Stärke gilt für alle Spiele mit Computer-Gegnern (die Spiele lesen einstellungen.stufe)
    if (["einfach", "mittel", "schwer"].includes(e.stufe)) neu.stufe = e.stufe;
    // Tempo gilt für den ganzen Raum (alle Spiele)
    if (["gemuetlich", "normal", "flott"].includes(e.tempo)) meinRaum.tempo = e.tempo;
    meinRaum.einstellungen[meinRaum.spiel] = neu;
    sendeZustand(meinRaum);
  });

  // Spieleabend: mehrere Spiele hintereinander mit Gesamtwertung
  function laden(raum) {
    raum.laedt = true;
    io.to(raum.code).emit("spielLaedt", { spiel: raum.spiel, ms: LADE_MS });
    setTimeout(() => { raum.laedt = false; spielWirklichStarten(raum, socket); }, LADE_MS);
  }
  auf("abendStarten", (liste) => {
    if (!istHost() || meinRaum.phase !== "lobby" || meinRaum.laedt || !Array.isArray(liste)) return;
    const spiele = liste.filter((s) => typeof s === "string" && waehlbar(meinRaum, s)).slice(0, 8);
    if (spiele.length < 2) return socket.emit("fehler", "Wähle mindestens zwei Spiele für den Abend.");
    meinRaum.abend = { spiele, index: 0, punkte: {}, namen: {}, ergebnisse: [], erfasst: -1, fertig: false };
    meinRaum.spiel = spiele[0];
    laden(meinRaum);
  });
  auf("abendWeiter", () => {
    const raum = meinRaum, a = raum?.abend;
    if (!istHost() || !a || a.fertig || raum.laedt || a.erfasst !== a.index) return;
    a.index++;
    modul(raum).beenden?.(raum); // altes Spiel sauber aufräumen, bevor das neue Modul übernimmt
    raum.phase = "lobby";
    raum.daten = null;
    raum.spiel = a.spiele[a.index];
    laden(raum);
  });
  auf("abendBeenden", () => {
    if (!istHost() || !meinRaum.abend) return;
    meinRaum.abend = null;
    if (meinRaum.phase === "spiel") zurLobby(meinRaum);
    sendeZustand(meinRaum);
  });

  auf("spielStarten", () => {
    if (!istHost()) return;
    const raum = meinRaum;
    if (raum.phase === "spiel" && !modul(raum).istVorbei?.(raum)) return;
    if (raum.laedt) return;
    // Erst ruhig laden (alle sehen einen Ladebildschirm), dann geht es los
    raum.laedt = true;
    io.to(raum.code).emit("spielLaedt", { spiel: raum.spiel, ms: LADE_MS });
    setTimeout(() => { raum.laedt = false; spielWirklichStarten(raum, socket); }, LADE_MS);
  });
  function spielWirklichStarten(raum, socket) {
    if (raeume[raum.code] !== raum) return; // Raum wurde während des Ladebildschirms aufgelöst
    if (raum.phase === "spiel" && !modul(raum).istVorbei?.(raum)) return;
    for (const s of Object.values(raum.spieler)) {
      if (!s.online) delete raum.spieler[s.id];
      else s.punkte = 0;
    }
    alleZuruecksetzen(raum);
    modul(raum).beenden?.(raum);
    raum.phase = "spiel";
    const fehler = modul(raum).starten(raum, ctx);
    if (fehler) {
      raum.phase = "lobby";
      if (raum.abend) { raum.abend = null; sendeZustand(raum); }
      return socket.emit("fehler", fehler);
    }
    gespielt(raum.spiel);
    sendeZustand(raum);
  }

  // Alle spielspezifischen Aktionen (Antworten, Abstimmungen, ...)
  auf("aktion", (typ, nutzlast) => {
    const raum = meinRaum;
    if (!raum || raum.phase !== "spiel" || !raum.daten || typeof typ !== "string") return;
    const ich = raum.spieler[meineId];
    if (!ich) return;
    // "Ich bin wieder da" nach 💤, und jede echte Eingabe beendet die Abwesenheit
    if (typ === "da" || (typ !== "entwurf" && ctx.zurueck(raum, meineId))) {
      if (typ === "da") ctx.zurueck(raum, meineId);
      neuerHostFallsNoetig(raum);
      sendeZustand(raum);
      if (typ === "da") return;
    }
    if (ich.zuschauer && !istHost()) return; // Zuschauer warten auf die nächste Runde
    const ergebnis = modul(raum).aktion(raum, { spielerId: meineId, istHost: istHost() }, typ, nutzlast, ctx);
    if (typeof ergebnis === "string") socket.emit("fehler", ergebnis);
  });

  auf("zurLobby", () => {
    if (!istHost() || meinRaum.phase !== "spiel") return;
    zurLobby(meinRaum);
    sendeZustand(meinRaum);
  });

  // Host entfernt einen Spieler (5 Minuten Sperre, damit er nicht sofort zurückkommt)
  auf("rauswerfen", (id) => {
    if (!istHost() || typeof id !== "string" || id === meineId) return;
    const raum = meinRaum;
    if (!Object.hasOwn(raum.spieler, id)) return;
    const s = raum.spieler[id];
    clearTimeout(s.entfernenTimer);
    delete raum.spieler[id];
    raum.gesperrt = Object.fromEntries(Object.entries(raum.gesperrt || {}).filter(([, bis]) => bis > Date.now()));
    raum.gesperrt[id] = Date.now() + 5 * 60 * 1000;
    const sock = s.online && io.sockets.sockets.get(s.socketId);
    if (sock) {
      sock.data.rauswerfen?.();
      sock.emit("rausgeworfen", "Der Host hat dich aus dem Raum entfernt.");
    }
    if (raum.phase === "spiel") modul(raum).spielerWeg?.(raum, id, ctx);
    sendeZustand(raum);
  });

  auf("verlassen", () => entfernen(true));
  auf("disconnect", () => entfernen(false));

  function entfernen(sofort) {
    const raum = meinRaum;
    if (!raum || !raum.spieler[meineId]) return;
    const spieler = raum.spieler[meineId];
    if (spieler.socketId !== socket.id) return; // schon mit neuer Verbindung zurück
    spieler.online = false;
    socket.leave(raum.code);
    meinRaum = null;

    const weg = () => {
      if (raum.spieler[spieler.id]?.online) return;
      delete raum.spieler[spieler.id];
      if (Object.keys(raum.spieler).length === 0) {
        modul(raum).beenden?.(raum);
        delete raeume[raum.code];
        return;
      }
      neuerHostFallsNoetig(raum);
      if (raum.phase === "spiel") modul(raum).spielerWeg?.(raum, spieler.id, ctx);
      sendeZustand(raum);
    };

    if (sofort) return weg();
    spieler.entfernenTimer = setTimeout(weg, 3 * 60 * 1000); // 3 Minuten zum Zurückkommen
    neuerHostFallsNoetig(raum);
    if (raum.phase === "spiel") modul(raum).spielerWeg?.(raum, spieler.id, ctx);
    sendeZustand(raum);
  }
});

// Render beendet den Server bei Deploy oder Schlaf mit SIGTERM: offene Konten vorher in die Datenbank schreiben
let beendet = false;
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => { if (beendet) return; beendet = true; K.alleSchreiben().catch((e) => console.error("Beim Beenden:", e.message)).finally(() => process.exit(0)); });

// Sicherheitsnetz: Ein Fehler darf nie den ganzen Server (und alle Räume) beenden
process.on("uncaughtException", (err) => console.error("Unerwarteter Fehler:", err));
process.on("unhandledRejection", (err) => console.error("Unbehandelter Fehler:", err));

const PORT = process.env.PORT || 3000;
server.on("error", (err) => { console.error("Server konnte nicht starten:", err.message); process.exit(1); });
server.listen(PORT, () => {
  console.log(`SpielO läuft auf http://localhost:${PORT}`);
});
