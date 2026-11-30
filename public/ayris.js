// =============================================================
//  Ayris (Д) – das Spielgeld von SpielO. Liegt nur auf diesem Gerät (wie das Profil).
//  Kein Echtgeld: nichts kaufbar, nichts auszahlbar.
//  Tagesbonus: 200 Д + 50 Д pro Serientag (bis 500 Д). Wer einen Tag auslässt, verliert die Serie nicht,
//  sie pausiert nur (fair statt Druck).
// =============================================================
(() => {
  const SCHLUESSEL = "ayris";
  const START = 1000;
  const heute = () => new Date().toLocaleDateString("sv-SE"); // JJJJ-MM-TT in Ortszeit
  const leer = () => ({ konto: START, bonusTag: null, serie: 0, gesetzt: 0, zurueck: 0, runden: 0, groesster: 0, rekord: START, tische: {} });
  function laden() {
    try { const a = JSON.parse(GN.speicher(SCHLUESSEL) || "null"); return a && typeof a.konto === "number" ? { ...leer(), ...a } : leer(); } catch { return leer(); }
  }
  const speichern = (a) => GN.speicher(SCHLUESSEL, JSON.stringify(a));
  const zeichen = (n) => `${Math.floor(Number(n) || 0).toLocaleString("de-DE")} Д`;
  const bonusBetrag = (serie) => 200 + 50 * Math.min(6, serie);

  GN.ayris = {
    zeichen,
    laden,
    konto: () => laden().konto,
    setzen(n) {
      const a = laden();
      if (a.konto === n) return;
      a.konto = Math.max(0, Math.floor(n));
      a.rekord = Math.max(a.rekord || 0, a.konto);
      speichern(a);
      document.querySelectorAll("[data-ayris]").forEach((e) => (e.textContent = zeichen(a.konto)));
    },
    plus(n) { GN.ayris.setzen(laden().konto + n); },
    bonusOffen: () => laden().bonusTag !== heute(),
    bonusVorschau: () => bonusBetrag(laden().serie),
    bonusHolen() {
      const a = laden();
      if (a.bonusTag === heute()) return 0;
      const betrag = bonusBetrag(a.serie);
      a.serie = Math.min(99, a.serie + 1);
      a.bonusTag = heute();
      a.konto += betrag;
      a.rekord = Math.max(a.rekord || 0, a.konto);
      speichern(a);
      document.querySelectorAll("[data-ayris]").forEach((e) => (e.textContent = zeichen(a.konto)));
      return betrag;
    },
    // Bilanz aus dem Casino übernehmen (Deltas pro Sitzung)
    bilanz(tisch, d) {
      if (!d) return;
      const a = laden();
      a.gesetzt += d.gesetzt || 0; a.zurueck += d.zurueck || 0; a.runden += d.runden || 0;
      a.groesster = Math.max(a.groesster || 0, d.groesster || 0);
      const t = (a.tische[tisch] ||= { runden: 0, netto: 0 });
      t.runden += d.runden || 0; t.netto += (d.zurueck || 0) - (d.gesetzt || 0);
      speichern(a);
    },
    reset() { speichern(leer()); },
    // Für Sync-Code und Profil
    rohdaten: () => laden(),
    uebernehmen(a) { if (a && typeof a.konto === "number") speichern({ ...leer(), ...a }); },
  };
})();
