// =============================================================
//  Einheitlicher Spielrahmen
//  · ❓ oben in jedem Spiel: Steuerung, Regeln, Vollbild – immer an derselben Stelle
//  · Beim ersten Start eines Spiels ein kurzer Steuerungshinweis (einmal pro Gerät)
//  · 3D-Grafikstufen (Auto/Hoch/Mittel/Niedrig): Auto misst die Bildrate und schaltet
//    bei ruckelnden Geräten Auflösung und Schatten herunter
// =============================================================
(() => {
  const { $, esc } = GN;
  const STEUERUNG = {
    preis: "Tippe deine Schätzung ein und bestätige. Je näher am echten Preis, desto mehr Punkte.",
    slf: "Schreib zu jeder Kategorie ein Wort mit dem gezogenen Buchstaben. Danach stimmt ihr über wackelige Antworten ab.",
    quartett: "Tippe den Wert deiner obersten Karte, mit dem du stechen willst. Wer den besseren Wert hat, gewinnt die Karten.",
    farbrausch: "Tippe eine passende Karte (gleiche Farbe oder Zahl). Keine passt? Tippe auf den Stapel. Bei der letzten Karte rechtzeitig rufen!",
    skat: "Tippe Karten an, um sie auszuwählen, dann den Knopf zum Ablegen oder Tauschen. Was gerade erlaubt ist, leuchtet.",
    wuerfel: "Würfeln, Würfel zum Behalten antippen, nochmal würfeln – nach höchstens drei Würfen trägst du dein Ergebnis in den Block ein.",
    duell: "Wähle eine Kategorie und tippe die richtige Antwort. Schnelle Antworten bringen Bonuspunkte.",
    millionen: "Antwort antippen und mit „Einloggen“ bestätigen. Die Joker helfen je einmal. Aussteigen sichert dein Geld.",
    schechingen: "Würfeln, Rohstoffe sammeln, dann über die Leiste unten bauen und tauschen. Wer zuerst genug Siegpunkte hat, gewinnt.",
    baulowe: "Würfeln, Straßen kaufen, Häuser bauen und Miete kassieren. Bauen und Handeln geht über deine Besitzkarten.",
    ludo: "Würfeln, dann die leuchtende Figur antippen. Eine 6 bringt eine Figur raus und du darfst nochmal.",
    schlange: "Finger oder Maus führen die Schlange. Turbo: Knopf gedrückt halten (Handy) oder Maustaste/Leertaste. Am Computer lenken auch die Pfeiltasten.",
    schiffe: "Flotte aufstellen: Schiff ziehen oder antippen, nochmal tippen dreht es. Dann tippe ein Feld auf dem gegnerischen Meer, um zu feuern.",
    kreuz: "Tippe ein freies Feld und nenne eine Antwort, die zu Zeile und Spalte passt. Drei in einer Reihe gewinnt.",
    quizwand: "Wer dran ist, tippt ein Feld und beantwortet die Frage – danach ist der Nächste dran. Im Buzzer-Modus antwortet, wer zuerst drückt. Falsch kostet Punkte.",
    feldzug: "Tippe eigene Gebiete zum Verstärken. Angreifen: eigenes Gebiet antippen, dann ein rot blinkendes Nachbargebiet. Unten: Würfeln, Blitz, Zug beenden.",
    casino: "Chip wählen und aufs Feld tippen, um zu setzen. Der Gastgeber wechselt oben den Tisch. Spielgeld, kein Echtgeld.",
  };
  GN.steuerung = (id) => STEUERUNG[id] || GN.spiele[id]?.kurz || "";

  // ---------- ❓-Knopf in der Kopfleiste ----------
  const rechts = document.querySelector(".topbar-rechts");
  const hilfe = document.createElement("button");
  hilfe.id = "hilfeBtn"; hilfe.className = "icon-btn versteckt"; hilfe.title = "Steuerung & Regeln"; hilfe.setAttribute("aria-label", "Steuerung und Regeln");
  hilfe.textContent = "❓";
  rechts?.insertBefore(hilfe, document.getElementById("profilBtn"));
  let letztesSpiel = null;
  GN.rahmenAktualisieren = (z) => {
    const imSpiel = !!z && z.phase !== "lobby";
    hilfe.classList.toggle("versteckt", !imSpiel);
    document.body.classList.toggle("im-spiel", imSpiel);
    if (imSpiel && z.spiel !== letztesSpiel) {
      letztesSpiel = z.spiel;
      const schluessel = "hinweis_" + z.spiel;
      if (!GN.speicher(schluessel) && GN.steuerung(z.spiel)) { GN.speicher(schluessel, "1"); setTimeout(() => hinweis(z.spiel), 1800); }
    }
    if (!imSpiel) letztesSpiel = null;
  };
  function hinweis(id) {
    const s = GN.spiele[id];
    if (!s) return;
    const el = document.createElement("div");
    el.className = "steuer-hinweis";
    el.setAttribute("role", "status");
    el.innerHTML = `<span>${s.icon}</span><div><b>So spielst du ${esc(s.titel)}</b><p>${esc(GN.steuerung(id))}</p></div><button class="icon-btn klein" aria-label="Hinweis schließen">✕</button>`;
    document.body.appendChild(el);
    const weg = () => { el.classList.add("weg"); setTimeout(() => el.remove(), 400); };
    el.querySelector("button").onclick = weg;
    setTimeout(weg, 9000);
    // erster Tipp irgendwo (z. B. ins Eingabefeld) schließt den Hinweis, damit er nichts verdeckt
    setTimeout(() => document.addEventListener("pointerdown", (ev) => { if (!el.contains(ev.target)) weg(); }, { once: true, capture: true }), 300);
  }
  function hilfeFenster() {
    const z = GN.zustand, s = GN.spiele[z?.spiel];
    if (!s) return;
    let d = $("#hilfeFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "hilfeFenster"; d.className = "fenster"; document.body.appendChild(d); d.addEventListener("click", (ev) => ev.target === d && d.close()); }
    let regeln = "";
    try { regeln = (s.abschnitte?.(z, false) || []).find((a) => a.id === "regeln")?.html || ""; } catch {}
    // Regel-Abschnitte mit Bedienelementen nur als Text zeigen
    if (/<button|<input|<select/.test(regeln)) regeln = "";
    const vollbildGeht = !!document.documentElement.requestFullscreen;
    d.innerHTML = `<div class="fenster-kopf"><h2>${s.icon} ${esc(s.titel)}</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fenster-inhalt">
        <h3>🎮 Steuerung</h3><p>${esc(GN.steuerung(z.spiel))}</p>
        <h3>📖 Worum geht's?</h3><p>${esc(s.beschreibung || s.kurz || "")}</p>
        ${regeln ? `<div class="hilfe-regeln">${regeln}</div>` : ""}
        <div class="hilfe-knoepfe">
          ${vollbildGeht ? `<button class="btn zweit" id="hilfeVollbild">${document.fullscreenElement ? "🗗 Vollbild beenden" : "⛶ Vollbild"}</button>` : ""}
          <button class="btn zweit" id="hilfeTon">${Ton.an ? "🔇 Ton aus" : "🔊 Ton an"}</button>
          <button class="btn zweit" id="hilfeEinst">⚙️ Einstellungen</button>
        </div>
      </div>`;
    $("[data-zu]", d).onclick = () => d.close();
    $("#hilfeVollbild", d)?.addEventListener("click", () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: "hide" })).catch(() => {}); d.close(); });
    $("#hilfeTon", d).onclick = () => { $("#tonBtn")?.click(); d.close(); };
    $("#hilfeEinst", d).onclick = () => { d.close(); GN.einstellungenOeffnen?.(); };
    if (!d.open) d.showModal();
  }
  hilfe.onclick = () => { Ton.klick(); hilfeFenster(); };

  // ---------- 3D-Grafikstufen ----------
  const STUFEN = { sehrhoch: { pr: 3, schatten: true }, hoch: { pr: 2, schatten: true }, mittel: { pr: 1.25, schatten: true }, niedrig: { pr: 1, schatten: false } };
  GN.grafikStufe = () => GN.speicher("grafik") || "auto";
  GN.grafikAnwenden = (r) => {
    if (!r || r._grafik) return r;
    r._grafik = true;
    const stufe = GN.grafikStufe();
    const dpr = devicePixelRatio || 1;
    if (stufe !== "auto") {
      const s = STUFEN[stufe];
      r.setPixelRatio(Math.min(s.pr, dpr));
      r.shadowMap.enabled = s.schatten;
      return r;
    }
    // Auto: Bildrate messen (nach 1,5 s Einschwingen, 3 s lang); bei < 40 fps erst Auflösung, dann Schatten runter
    const orig = r.render.bind(r);
    let start = 0, bilder = 0, schritt = 0;
    r.render = (...a) => {
      orig(...a);
      const t = performance.now();
      if (!start) start = t;
      if (t - start < 1500 || document.hidden) { bilder = 0; r._messAb = t; return; }
      bilder++;
      const dauer = t - r._messAb;
      if (dauer >= 3000) {
        const fps = (bilder * 1000) / dauer;
        r._fps = Math.round(fps);
        if (fps < 40 && schritt === 0) { r.setPixelRatio(1); schritt = 1; }
        else if (fps < 32 && schritt === 1) { r.shadowMap.enabled = false; schritt = 2; }
        else if (schritt >= 1 || fps >= 40) { r.render = orig; } // passt – Messung beenden
        bilder = 0; r._messAb = t;
      }
    };
    return r;
  };
})();
