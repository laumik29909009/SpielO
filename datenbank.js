// =============================================================
//  Dauerhafte Daten in Supabase (über die REST-Schnittstelle, ohne zusätzliches Paket)
//  Aktiv nur, wenn SUPABASE_URL und SUPABASE_SECRET gesetzt sind. Sonst arbeitet der Server
//  wie bisher mit Dateien im Temp-Ordner (gehen bei einem Neustart verloren).
//  Tabellen anlegen: daten/supabase.sql im Supabase-SQL-Editor ausführen.
// =============================================================
const URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SCHLUESSEL = process.env.SUPABASE_SECRET || "";
const aktiv = !!(URL && SCHLUESSEL);
let letzterFehler = 0;

async function rest(pfad, { methode = "GET", daten, prefer } = {}) {
  if (!aktiv) return null;
  const ab = new AbortController();
  const t = setTimeout(() => ab.abort(), 6000);
  try {
    const r = await fetch(`${URL}/rest/v1/${pfad}`, {
      method: methode,
      // Neue Supabase-Schlüssel (sb_secret_…) gehören in den Header „apikey“, nicht in „Authorization“
      headers: { apikey: SCHLUESSEL, "Content-Type": "application/json", Accept: "application/json", ...(prefer ? { Prefer: prefer } : {}) },
      body: daten === undefined ? undefined : JSON.stringify(daten),
      signal: ab.signal,
    });
    if (!r.ok) {
      if (Date.now() - letzterFehler > 60000) { letzterFehler = Date.now(); console.warn(`Supabase ${methode} ${pfad.split("?")[0]}: ${r.status} ${(await r.text()).slice(0, 200)}`); }
      return null;
    }
    const text = await r.text();
    return text ? JSON.parse(text) : true;
  } catch (e) {
    if (Date.now() - letzterFehler > 60000) { letzterFehler = Date.now(); console.warn("Supabase nicht erreichbar:", e.message); }
    return null;
  } finally { clearTimeout(t); }
}

const DB = {
  aktiv,
  // Beliebtheit
  async beliebtheitLaden() {
    const zeilen = await rest("beliebtheit?select=spiel,anzahl");
    return Array.isArray(zeilen) ? Object.fromEntries(zeilen.map((z) => [z.spiel, z.anzahl])) : null;
  },
  beliebtheitPlus: (spiel) => rest("rpc/beliebtheit_plus", { methode: "POST", daten: { p_spiel: spiel } }),
  // Gemeldete Fragen
  async meldungenLaden() {
    const zeilen = await rest("meldungen?select=zeit,daten&order=zeit.asc&limit=500");
    return Array.isArray(zeilen) ? zeilen.map((z) => ({ ...z.daten, zeit: z.daten?.zeit ?? z.zeit })) : null;
  },
  meldungSpeichern: (m) => rest("meldungen", { methode: "POST", daten: { zeit: String(m.zeit), daten: m }, prefer: "resolution=ignore-duplicates,return=minimal" }),
  meldungLoeschen: (zeit) => rest(`meldungen?zeit=eq.${encodeURIComponent(String(zeit))}`, { methode: "DELETE", prefer: "return=minimal" }),
  // Casino-Bestenliste
  bestenlisteSetzen: ({ geraet, name, konto }) => rest("casino_bestenliste?on_conflict=geraet", {
    methode: "POST",
    daten: { geraet, name, konto, aktualisiert: new Date().toISOString() },
    prefer: "resolution=merge-duplicates,return=minimal",
  }),
  async bestenlisteLaden(anzahl = 10) {
    const zeilen = await rest(`casino_bestenliste?select=geraet,name,konto&order=konto.desc&limit=${Math.min(50, anzahl)}`);
    return Array.isArray(zeilen) ? zeilen : null;
  },
  // Spielstand (Profil) – Schlüssel ist ein Hash des Spielstand-Codes, nie der Code selbst
  async spielstandLaden(hash) {
    const zeilen = await rest(`spielstand?select=daten,aktualisiert&schluessel=eq.${encodeURIComponent(hash)}&limit=1`);
    return Array.isArray(zeilen) ? zeilen[0] || false : null;
  },
  // Admin: alle Spielstände als Übersicht (nur die Kennzahlen, nicht die ganzen Daten)
  async spielstaendeListe() {
    const z = await rest("spielstand?select=schluessel,aktualisiert,name:daten->>name,xp:daten->profil->xp,gespielt:daten->profil->gesamt->gespielt,siege:daten->profil->gesamt->siege,ayris:daten->ayris->konto,reset:daten->>reset,konto:daten->>konto,code:daten->>code,stimme:daten->>stimme&order=aktualisiert.desc&limit=1000");
    return Array.isArray(z) ? z : null;
  },
  spielstandLoeschen: (hash) => rest(`spielstand?schluessel=eq.${encodeURIComponent(hash)}`, { methode: "DELETE", prefer: "return=minimal" }),
  spielstandSpeichern: (hash, daten) => rest("spielstand?on_conflict=schluessel", {
    methode: "POST",
    daten: { schluessel: hash, daten, aktualisiert: new Date().toISOString() },
    prefer: "resolution=merge-duplicates,return=minimal",
  }),
  // Kostenlose Supabase-Projekte pausieren bei langer Ruhe → einmal am Tag kurz anfragen
  // Admin: Welche Tabellen gibt es? (fehlende Tabelle = REST-Fehler 404 → null)
  async tabellenPruefen() {
    const namen = ["beliebtheit", "meldungen", "casino_bestenliste", "spielstand"];
    const da = await Promise.all(namen.map((t) => rest(`${t}?select=*&limit=0`)));
    return Object.fromEntries(namen.map((t, i) => [t, Array.isArray(da[i])]));
  },
  wachHalten() {
    if (!aktiv) return;
    const t = setInterval(() => rest("beliebtheit?select=spiel&limit=1"), 24 * 60 * 60 * 1000);
    t.unref?.();
  },
};
module.exports = DB;
