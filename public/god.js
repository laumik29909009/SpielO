// =============================================================
//  God-Mode: nur für den Admin (Schlüssel holt die Admin-Seite, liegt dann im Gerät).
//  Knopf 🛠 unten rechts: Spielzustand mit allen geheimen Daten ansehen, Spiel sofort beenden,
//  Turbo-Tempo, eigenes Level/Erfolge/Ayris setzen. Der Server prüft den Schlüssel bei jeder Verbindung.
// =============================================================
(() => {
  const { $, esc } = GN;
  const schluessel = () => GN.speicher("godToken");
  const anmelden = () => { if (schluessel()) GN.socket.emit("godmode", { schluessel: schluessel() }); };
  GN.socket.on("connect", anmelden);
  if (GN.socket.connected) anmelden();
  GN.socket.on("godmode", (an) => {
    GN.gott = !!an;
    $("#godBtn")?.remove();
    if (!an) { if (schluessel()) { GN.speicher("godToken", null); GN.toast("🛠 God-Mode abgelaufen – auf der Admin-Seite neu aktivieren."); } return; }
    const b = document.createElement("button");
    b.id = "godBtn"; b.className = "god-knopf"; b.textContent = "🛠"; b.title = "God-Mode"; b.setAttribute("aria-label", "God-Mode öffnen");
    b.onclick = fenster;
    document.body.appendChild(b);
  });
  GN.socket.on("godZustand", (text) => {
    const pre = $("#godZustand");
    if (pre) pre.textContent = text || "Du bist in keinem Raum.";
  });
  const befehl = (befehl, wert) => GN.socket.emit("god", { befehl, wert });

  function fenster() {
    let d = $("#godFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "godFenster"; d.className = "fenster god-fenster"; document.body.appendChild(d); d.addEventListener("click", (ev) => ev.target === d && d.close()); }
    const z = GN.zustand, p = GN.profilKurz?.();
    d.innerHTML = `
      <div class="fenster-kopf"><h2>🛠 God-Mode</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fenster-inhalt god-inhalt">
        <h3>🎮 Raum ${z ? esc(z.code) : "– (nicht in einem Raum)"}</h3>
        <div class="god-reihe">
          <button class="btn zweit klein" id="godSehen" ${z ? "" : "disabled"}>👁 Zustand ansehen (alles, auch Geheimes)</button>
          <button class="btn zweit klein" id="godLobby" ${z && z.phase !== "lobby" ? "" : "disabled"}>⏹ Spiel beenden → Lobby</button>
        </div>
        <div class="god-reihe"><span>⏩ Tempo:</span><span class="segment klein">${["turbo", "flott", "normal", "gemuetlich"].map((t) => `<button data-godtempo="${t}" class="${(z?.tempo || "normal") === t ? "aktiv" : ""}" ${z ? "" : "disabled"}>${t === "turbo" ? "🚀 Turbo" : t === "gemuetlich" ? "Gemütlich" : t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</span></div>
        <pre class="god-zustand" id="godZustand" hidden></pre>
        <h3>👤 Mein Profil <small>(Lv ${p?.lv ?? "?"})</small></h3>
        <div class="god-reihe">
          <label>Level <input class="feld" type="number" id="godLevel" min="1" max="99" value="${p?.lv ?? 1}"></label><button class="btn zweit klein" id="godLevelSetzen">Setzen</button>
          <button class="btn zweit klein" id="godErfolge">🏅 Alle Erfolge</button>
          <button class="btn zweit klein" id="godLeeren">🧹 Profil leeren</button>
        </div>
        <h3>🪙 Ayris</h3>
        <div class="god-reihe"><input class="feld" type="number" id="godAyris" min="0" step="1000" value="${GN.ayris?.konto() ?? 0}"><button class="btn zweit klein" id="godAyrisSetzen">Setzen</button></div>
        <p class="leise klein-text">Nur auf diesem Gerät. Wirkt sofort; Profil und Ayris werden wie immer gesichert.</p>
        <button class="link-knopf" id="godAus">God-Mode auf diesem Gerät beenden</button>
      </div>`;
    $("[data-zu]", d).onclick = () => d.close();
    $("#godSehen", d).onclick = () => { $("#godZustand", d).hidden = false; $("#godZustand", d).textContent = "Lädt …"; befehl("zustand"); };
    $("#godLobby", d).onclick = () => { if (confirm("Laufendes Spiel für alle beenden?")) { befehl("lobby"); d.close(); } };
    d.querySelectorAll("[data-godtempo]").forEach((b) => (b.onclick = () => { befehl("tempo", b.dataset.godtempo); d.querySelectorAll("[data-godtempo]").forEach((x) => x.classList.toggle("aktiv", x === b)); }));
    $("#godLevelSetzen", d).onclick = () => { GN.godProfil.level(Math.max(1, Math.min(99, +$("#godLevel", d).value || 1))); GN.toast("✅ Level gesetzt"); fenster(); };
    $("#godErfolge", d).onclick = () => { GN.godProfil.alleErfolge(); GN.toast("🏅 Alle Erfolge frei"); };
    $("#godLeeren", d).onclick = () => { if (confirm("Eigenes Profil wirklich leeren?")) { GN.godProfil.leeren(); fenster(); } };
    $("#godAyrisSetzen", d).onclick = () => { GN.ayris?.setzen(+$("#godAyris", d).value || 0); GN.toast("🪙 Ayris gesetzt"); };
    $("#godAus", d).onclick = () => { GN.speicher("godToken", null); GN.gott = false; $("#godBtn")?.remove(); d.close(); GN.toast("God-Mode beendet"); };
    if (!d.open) d.showModal();
  }
})();
