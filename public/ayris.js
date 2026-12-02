// =============================================================
//  Ayris (Д) – das Spielgeld von SpielO. Das Konto liegt auf dem Server im Spielstand (Code/Google-Konto);
//  das Gerät hält nur eine Kopie zum Anzeigen. Kein Echtgeld: nichts kaufbar, nichts auszahlbar.
//  Verdienst: Tagesbonus (200 Д + 50 Д pro Serientag, bis 500 Д), Partien (10/15/25 Д, bis 150 Д am Tag), Wochen-Aufgaben.
// =============================================================
(() => {
  const SCHLUESSEL = "ayris";
  const leer = () => ({ konto: 0, bonusTag: null, serie: 0, gesetzt: 0, zurueck: 0, runden: 0, groesster: 0, rekord: 0, tische: {} });
  function laden() {
    try { const a = JSON.parse(GN.speicher(SCHLUESSEL) || "null"); return a && typeof a.konto === "number" ? { ...leer(), ...a } : leer(); } catch { return leer(); }
  }
  const speichern = (a) => GN.speicher(SCHLUESSEL, JSON.stringify(a));
  const zeichen = (n) => `${Math.floor(Number(n) || 0).toLocaleString("de-DE")} Д`;
  const zeigen = (konto) => document.querySelectorAll("[data-ayris]").forEach((e) => (e.textContent = zeichen(konto)));
  const heute = () => window.FigurTeile?.berlinTag() || new Date().toLocaleDateString("sv-SE");
  const code = () => GN.spielstandCode?.();
  let warten = []; // offene Anfragen (Tagesbonus, Aufgaben): jede wartet auf die Antwort, in der ihr Feld („bonus“/„lohn“) steht
  const anfrage = (ereignis, daten, feld) => new Promise((ok) => { const c = code(); if (!c) return ok(null); warten.push({ feld, ok }); GN.socket.emit(ereignis, { code: c, ...daten }); setTimeout(() => ok(null), 6000); });
  const melden = () => { const c = code(); if (!c) return; GN.socket.emit("kontoMelden", { code: c }); GN.socket.emit("ayrisStand", { code: c }); };
  GN.socket.on("connect", () => setTimeout(melden, 50));
  GN.socket.on("beigetreten", melden);
  setTimeout(melden, 0);
  GN.socket.on("ayris", (a) => {
    if (!a || typeof a.konto !== "number") return;
    speichern({ ...leer(), ...a }); zeigen(a.konto);
    if (a.verdient) GN.toast?.(`🪙 +${zeichen(a.verdient)} für die Partie`, "ok");
    warten = warten.filter((w) => (a[w.feld] === undefined ? true : (w.ok(a), false)));
  });
  const bonusBetrag = (serie) => 200 + 50 * Math.min(6, serie);

  GN.ayris = {
    zeichen,
    laden,
    konto: () => laden().konto,
    holen: melden,
    // nur Anzeige (z. B. Casino während einer Runde); das echte Konto ändert nur der Server
    setzen(n) { const a = laden(); if (a.konto === n) return; a.konto = Math.max(0, Math.floor(n)); speichern(a); zeigen(a.konto); },
    bonusOffen: () => laden().bonusTag !== heute(),
    bonusVorschau: () => bonusBetrag(laden().serie),
    bonusHolen: () => anfrage("ayrisBonus", {}, "bonus").then((a) => a?.bonus || 0),
    aufgabeLohn: (_woche, aufgabe) => anfrage("ayrisAufgabe", { aufgabe }, "lohn").then((a) => a?.lohn || 0), // die Woche rechnet der Server
    bilanz() {}, // Casino-Statistik bucht der Server mit
    reset() { speichern(leer()); },
    rohdaten: () => laden(),
    uebernehmen(a) { if (a && typeof a.konto === "number") { speichern({ ...leer(), ...a }); zeigen(a.konto); } },
  };
})();
