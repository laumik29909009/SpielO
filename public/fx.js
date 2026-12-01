// =============================================================
//  Qualität: Effekt-Werkzeugkasten (GN.fx), Knopf-Feedback und Einstellungen
//  - GN.fx.zahl:    Zahl zählt sichtbar hoch
//  - GN.fx.pop:     Element springt kurz auf
//  - GN.fx.funken:  Funkenregen an einer Stelle
//  - GN.fx.flug:    ein Inhalt fliegt von A nach B
//  - GN.fx.schuettel: Element wackelt (Fehler)
//  - Einstellungen: Lautstärke, Animationen, Farbsicht-Hilfe, Vibration (auf diesem Gerät)
// =============================================================
(() => {
  const { $, $$ } = GN;
  const html = document.documentElement;
  const wenigBewegung = () => html.dataset.animationen === "aus" || matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Einstellungen laden ----------
  const EIN = { animationen: "an", farbsicht: "aus", vibration: "an", reaktionen: "an", kontrast: "aus", text: "normal" };
  for (const k of Object.keys(EIN)) { const v = GN.speicher("e_" + k); if (v) EIN[k] = v; }
  function anwenden() {
    html.dataset.animationen = EIN.animationen;
    html.dataset.farbsicht = EIN.farbsicht;
    html.dataset.reaktionen = EIN.reaktionen;
    html.dataset.kontrast = EIN.kontrast;
    html.dataset.text = EIN.text;
  }
  anwenden();

  // Vibration zentral abschaltbar (alle Spiele rufen navigator.vibrate auf)
  const vibrierenOriginal = navigator.vibrate?.bind(navigator);
  if (vibrierenOriginal) navigator.vibrate = (muster) => (EIN.vibration === "an" ? vibrierenOriginal(muster) : false);

  // Konfetti bei reduzierten Animationen sparsamer
  const konfettiOriginal = GN.konfetti;
  if (konfettiOriginal) GN.konfetti = (n, ...rest) => konfettiOriginal(wenigBewegung() ? Math.min(n || 0, 18) : n, ...rest);

  // =============================================================
  //  Effekt-Werkzeugkasten
  // =============================================================
  const fx = (GN.fx = {
    // Zahl in el zählt von „von“ bis „bis“ (mit Abbremsen am Ende)
    zahl(el, von, bis, { dauer = 900, format = (n) => Math.round(n).toLocaleString("de-DE") } = {}) {
      if (!el) return;
      if (wenigBewegung() || von === bis) { el.textContent = format(bis); return; }
      const start = performance.now();
      const schritt = (t) => {
        const k = Math.min(1, (t - start) / dauer);
        const e = 1 - Math.pow(1 - k, 3);
        el.textContent = format(von + (bis - von) * e);
        if (k < 1) requestAnimationFrame(schritt);
      };
      requestAnimationFrame(schritt);
    },
    // Kurzes Aufspringen
    pop(el, staerke = 1) {
      if (!el || wenigBewegung()) return;
      el.animate([{ transform: "scale(1)" }, { transform: `scale(${1 + 0.18 * staerke})`, offset: 0.35 }, { transform: "scale(0.97)", offset: 0.7 }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.2,1.4,.4,1)" });
    },
    // Wackeln bei Fehlern
    schuettel(el) {
      if (!el) return;
      if (wenigBewegung()) { el.animate([{ outline: "3px solid #ff5a6a" }, { outline: "3px solid transparent" }], { duration: 500 }); return; }
      el.animate([0, -8, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380, easing: "ease-out" });
    },
    // Funkenregen an einem Element oder an einer Position {x, y}
    funken(ziel, { anzahl = 14, farben = ["#ffcf3f", "#ff7a3d", "#fff1a8", "#b363ff"], weite = 70 } = {}) {
      if (wenigBewegung()) return;
      const r = ziel instanceof Element ? ziel.getBoundingClientRect() : { left: ziel.x, top: ziel.y, width: 0, height: 0 };
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      for (let i = 0; i < anzahl; i++) {
        const f = document.createElement("i");
        f.className = "fx-funke";
        const w = (i / anzahl) * Math.PI * 2 + Math.random() * 0.5, d = weite * (0.5 + Math.random() * 0.7);
        f.style.cssText = `left:${x}px;top:${y}px;background:${farben[i % farben.length]}`;
        document.body.appendChild(f);
        f.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(w) * d}px), calc(-50% + ${Math.sin(w) * d + 20}px)) scale(0.2)`, opacity: 0 }],
          { duration: 550 + Math.random() * 350, easing: "cubic-bezier(.15,.7,.3,1)" }).onfinish = () => f.remove();
      }
    },
    // Ein Stück HTML fliegt von einem Element zu einem anderen (z. B. Punkte zur Anzeige)
    flug(von, zu, inhalt, { dauer = 700 } = {}) {
      if (!von || !zu || wenigBewegung()) return Promise.resolve();
      const a = von.getBoundingClientRect(), b = zu.getBoundingClientRect();
      const el = document.createElement("div");
      el.className = "fx-flug"; el.innerHTML = inhalt;
      el.style.cssText = `left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px`;
      document.body.appendChild(el);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      return new Promise((ok) => {
        el.animate([{ transform: "translate(-50%,-50%) scale(1)" }, { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 60}px)) scale(1.25)`, offset: 0.5 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.6)`, opacity: 0.6 }],
          { duration: dauer, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => { el.remove(); fx.pop(zu); ok(); };
      });
    },
  });

  // ---------- Vollständiger Baukasten mit festen Regeln ----------
  // Zahl zählt hoch, mit leisen Tick-Tönen (höchstens alle 70 ms)
  fx.zaehle = (el, von, bis, opt = {}) => {
    fx.zahl(el, von, bis, opt);
    if (wenigBewegung() || von === bis) return;
    const dauer = opt.dauer || 900, ende = performance.now() + dauer * 0.85;
    const tick = () => { if (performance.now() < ende) { Ton.tick(); setTimeout(tick, 70 + (performance.now() + dauer - ende) / 25); } };
    tick();
  };
  // Ansage-Zeile: die letzten 3 Ereignisse des Spiels oben am Bildschirmrand (neueste zuerst, leuchtet kurz auf)
  const ticker = document.createElement("div");
  ticker.id = "ansageTicker"; ticker.className = "ansage-ticker"; ticker.setAttribute("aria-live", "polite");
  // Eigener Streifen unter der Kopfzeile (im Seitenfluss): überdeckt nie das Spiel
  (document.getElementById("app") || document.body.lastChild).before(ticker);
  let letzteAnsage = "", letzteZeit = 0;
  GN.ansage = (html) => {
    let text = String(html || "").replace(/<br\s*\/?>/g, " · ").replace(/<\/(b|span|em|small)>\s*<(b|span|em|small)[^>]*>/g, " · ").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    if (text.includes("&")) { const t = document.createElement("textarea"); t.innerHTML = text; text = t.value; } // &amp; → & (Anzeige per textContent)
    if (!text || (text === letzteAnsage && Date.now() - letzteZeit < 1500)) return;
    letzteAnsage = text; letzteZeit = Date.now();
    const imSpiel = GN.zustand && GN.zustand.phase !== "lobby" && document.body.dataset.spiel !== "hub";
    if (!imSpiel) return;
    const z = document.createElement("div");
    z.className = "ansage neu";
    z.textContent = text;
    ticker.prepend(z);
    ticker.classList.add("an");
    setTimeout(() => z.classList.remove("neu"), 1200);
    [...ticker.children].slice(1).forEach((e) => e.remove()); // immer nur die neueste Meldung
    clearTimeout(ticker.aus); ticker.aus = setTimeout(() => ticker.classList.remove("an"), innerWidth < 700 ? 4500 : 9000);
  };
  // Gemeinsamer 3D-Würfel (CSS, Aussehen aus wuerfel.css): GN.wuerfel3d(zahl) → HTML, GN.wuerfelRollen(box) lässt alle Würfel darin auf ihre Zahl rollen
  const AUGEN = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const DREH = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
  GN.wuerfel3d = (n) => `<span class="w-wuerfel" data-n="${n}"><span class="w-kubus" style="transform:rotateX(${DREH[n][0]}deg) rotateY(${DREH[n][1]}deg)"><span class="w-kern k1"></span><span class="w-kern k2"></span><span class="w-kern k3"></span>${[1, 2, 3, 4, 5, 6].map((s) => `<span class="w-seite s${s}">${Array.from({ length: 9 }, (_, i) => `<i class="${AUGEN[s].includes(i + 1) ? "an" : ""}"></i>`).join("")}</span>`).join("")}</span></span>`;
  GN.wuerfelRollen = (box, ms = 650) => {
    if (wenigBewegung()) return;
    box.querySelectorAll(".w-wuerfel[data-n]").forEach((w, i) => {
      const k = w.firstElementChild, [x, y] = DREH[w.dataset.n];
      k.animate([{ transform: `rotateX(${x + 720 + i * 90}deg) rotateY(${y - 540 - i * 90}deg) translateY(-30%)` }, { transform: `rotateX(${x}deg) rotateY(${y}deg)` }],
        { duration: ms + i * 90, easing: "cubic-bezier(.2,.8,.3,1)" });
    });
  };
  GN.ansageLeeren = () => { ticker.innerHTML = ""; ticker.classList.remove("an"); };
  // Einheitliche Einblendung in drei Stufen: 1 klein, 2 mittel, 3 groß (mit Wackeln und Funken)
  fx.knall = (text, staerke = 1, unter = "") => {
    GN.ansage?.(`${text}${unter ? " · " + unter : ""}`);
    const el = document.createElement("div");
    el.className = `fx-knall s${staerke}`;
    el.innerHTML = `<b>${text}</b>${unter ? `<span>${unter}</span>` : ""}`;
    document.body.appendChild(el);
    const dauer = Math.round(([0, 1100, 1500, 2100][staerke] || 1300) * (GN.tempo?.() || 1));
    if (staerke >= 3) { fx.wackeln(2); fx.teilchen(el, null, "sterne"); }
    setTimeout(() => el.classList.add("weg"), dauer - 300);
    setTimeout(() => el.remove(), dauer);
    return el;
  };
  // Bildschirm wackelt: 1 = Kleinigkeit, 2 = Treffer, 3 = nur beim Sieg
  fx.wackeln = (staerke = 1) => {
    if (wenigBewegung()) return;
    const a = [0, 3, 7, 13][Math.min(3, staerke)] || 3;
    GN.app.animate([0, -a, a * 0.8, -a * 0.5, a * 0.25, 0].map((x, i) => ({ transform: `translate(${x}px, ${i % 2 ? a * 0.3 : 0}px)` })), { duration: 260 + staerke * 90, easing: "ease-out" });
    if (staerke >= 2) navigator.vibrate?.(staerke >= 3 ? [30, 40, 60] : 25);
  };
  // Teilchen an einer Stelle: Funken, Sterne oder Münzen
  fx.teilchen = (ort, y = null, art = "funken") => {
    if (art === "funken") return fx.funken(ort instanceof Element ? ort : { x: ort, y }, { anzahl: 16 });
    if (wenigBewegung()) return;
    const r = ort instanceof Element ? ort.getBoundingClientRect() : { left: ort, top: y, width: 0, height: 0 };
    const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
    const zeichen = art === "muenzen" ? ["🪙"] : art === "staub" ? ["💨", "☁️"] : ["⭐", "✨", "🌟"];
    for (let i = 0; i < 12; i++) {
      const t = document.createElement("i");
      t.className = "fx-teil"; t.textContent = zeichen[i % zeichen.length];
      t.style.cssText = `left:${x0}px;top:${y0}px`;
      document.body.appendChild(t);
      const w = (i / 12) * Math.PI * 2, d = 60 + Math.random() * 70;
      t.animate([{ transform: "translate(-50%,-50%) scale(.4)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(w) * d}px), calc(-50% + ${Math.sin(w) * d - 30}px)) scale(1)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${Math.cos(w) * d * 1.1}px), calc(-50% + ${Math.sin(w) * d + 40}px)) scale(.6)`, opacity: 0 }],
        { duration: 900 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => t.remove();
    }
  };
  // Gegenstand fliegt von A nach B
  fx.flieg = (von, nach, icon, opt) => fx.flug(von, nach, `<span class="fx-flieg-icon">${icon}</span>`, opt);
  // Hit-Stop: alles friert kurz ein (mit Blitz), danach geht es weiter
  fx.stopp = (ms = 140) => new Promise((ok) => {
    if (wenigBewegung()) return ok();
    document.body.classList.add("fx-stopp");
    const blitz = document.createElement("div"); blitz.className = "fx-blitz"; document.body.appendChild(blitz);
    setTimeout(() => { document.body.classList.remove("fx-stopp"); blitz.remove(); ok(); }, ms);
  });

  // =============================================================
  //  Knopf-Feedback: kleine Welle an der Stelle, an der getippt wurde
  // =============================================================
  document.addEventListener("pointerdown", (ev) => {
    const b = ev.target.closest?.(".btn, .modus-karte, .segment button, .icon-btn");
    if (!b || b.disabled || wenigBewegung()) return;
    const r = b.getBoundingClientRect();
    const w = document.createElement("span");
    w.className = "fx-welle";
    const g = Math.max(r.width, r.height) * 2.2;
    w.style.cssText = `width:${g}px;height:${g}px;left:${ev.clientX - r.left - g / 2}px;top:${ev.clientY - r.top - g / 2}px`;
    if (getComputedStyle(b).position === "static") b.style.position = "relative";
    b.classList.add("fx-welle-huelle");
    b.appendChild(w);
    w.animate([{ transform: "scale(0)", opacity: 0.35 }, { transform: "scale(1)", opacity: 0 }], { duration: 520, easing: "ease-out" }).onfinish = () => w.remove();
    if (b.matches(".btn.gross, #startBtn, .btn:not(.zweit):not(.link):not(.klein)")) navigator.vibrate?.(8);
  }, { passive: true });

  // =============================================================
  //  Karten neigen sich zur Maus und glänzen (nur mit Maus, nicht am Handy)
  // =============================================================
  let neigEl = null, neigRaf = 0;
  const neigAus = () => { if (neigEl) { neigEl.classList.remove("fx-neig"); neigEl.style.removeProperty("--tw"); neigEl = null; } };
  document.addEventListener("pointermove", (ev) => {
    if (ev.pointerType !== "mouse" || wenigBewegung()) return;
    const el = ev.target.closest?.(".fr-handkarte .fk, .sk-handkarte .sk, .q-gal-reihe .qkarte, .q-meine-karte .qkarte");
    if (el !== neigEl) neigAus();
    if (!el) return;
    neigEl = el;
    cancelAnimationFrame(neigRaf);
    neigRaf = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
      el.classList.add("fx-neig");
      el.style.setProperty("--ax", (-y).toFixed(3)); el.style.setProperty("--ay", x.toFixed(3));
      el.style.setProperty("--tw", `${Math.min(14, Math.hypot(x, y) * 26).toFixed(1)}deg`);
      el.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(0)}%`); el.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(0)}%`);
    });
  }, { passive: true });
  document.addEventListener("pointerleave", neigAus);

  // =============================================================
  //  Einstellungen-Fenster (⚙️ oben rechts)
  // =============================================================
  const knopf = $("#einstellungenBtn");
  function fenster() {
    let d = $("#einstellungenFenster");
    if (!d) {
      d = document.createElement("dialog");
      d.id = "einstellungenFenster"; d.className = "fenster e-fenster"; d.setAttribute("aria-label", "Einstellungen");
      document.body.appendChild(d);
      d.addEventListener("click", (ev) => { if (ev.target === d) d.close(); });
    }
    const schalter = (k, titel, text, an = "an", aus = "aus") => `
      <label class="e-zeile"><span><b>${titel}</b><small>${text}</small></span>
        <input type="checkbox" class="e-schalter" data-e="${k}" data-an="${an}" data-aus="${aus}" ${EIN[k] === an ? "checked" : ""}></label>`;
    const laut = Math.round((Ton.lautstaerke ?? 1) * 100);
    d.innerHTML = `
      <div class="fenster-kopf"><h2>⚙️ Einstellungen</h2><button class="icon-btn klein" data-schliessen aria-label="Schließen">✕</button></div>
      <div class="e-liste">
        <div class="e-zeile"><span><b>🔊 Soundeffekte</b><small>Lautstärke der Spielgeräusche</small></span>
          <span class="e-laut"><button class="icon-btn klein" id="eTonAus" aria-label="Soundeffekte an/aus">${Ton.an ? "🔊" : "🔇"}</button><input type="range" id="eLaut" min="0" max="100" step="5" value="${laut}" aria-label="Lautstärke"><em id="eLautZahl">${laut}%</em></span></div>
        ${schalter("animationen", "✨ Animationen", "Aus: weniger Bewegung, kein Wackeln, schlichte Übergänge")}
        ${schalter("farbsicht", "🎨 Farbsicht-Hilfe", "Zusätzliche Formen auf farbigen Karten (GoonO) und Spielerzeichen im Feldzug", "an", "aus")}
        ${schalter("kontrast", "🌓 Hoher Kontrast", "Hellere Nebentexte und deutlichere Ränder", "an", "aus")}
        <div class="e-zeile"><span><b>🔠 Textgröße</b><small>Gilt für die ganze Seite</small></span>
          <span class="segment klein">${[["klein", "A−"], ["normal", "A"], ["gross", "A+"], ["riesig", "A++"]].map(([k, t]) => `<button data-text="${k}" class="${EIN.text === k ? "aktiv" : ""}" aria-label="Textgröße ${k}">${t}</button>`).join("")}</span></div>
        <div class="e-zeile"><span><b>🎮 3D-Grafik</b><small>Auto passt sich deinem Gerät an. Niedrig spart Akku. Wirkt ab dem nächsten Spiel.</small></span>
          <span class="segment klein">${[["auto", "Auto"], ["sehrhoch", "Sehr hoch"], ["hoch", "Hoch"], ["mittel", "Mittel"], ["niedrig", "Niedrig"]].map(([k, t]) => `<button data-grafik="${k}" class="${(GN.grafikStufe?.() || "auto") === k ? "aktiv" : ""}">${t}</button>`).join("")}</span></div>
        ${schalter("vibration", "📳 Vibration", "Kurzes Vibrieren, wenn du dran bist (nur Handy)")}
        ${schalter("reaktionen", "😀 Emoji-Reaktionen", "Knopf unten links und fliegende Emojis der anderen")}
        <div class="e-zeile"><span><b>🎵 Musik</b><small>Lautstärke getrennt von den Effekten · Stücke über den Notenknopf</small></span>
          <span class="e-laut"><button class="btn zweit klein" id="eMusik" aria-label="Musik-Auswahl öffnen">🎵</button><input type="range" id="eMusikLaut" min="0" max="100" step="5" value="${Math.round(GN.musikLautstaerke?.() ?? 35)}" aria-label="Musiklautstärke"><em id="eMusikZahl">${Math.round(GN.musikLautstaerke?.() ?? 35)}%</em></span></div>
      </div>
      <p class="leise klein-text e-fuss">Gilt nur auf diesem Gerät.</p>
      <button class="btn zweit voll" id="eMelden" style="margin-top:12px">⚑ Fehler oder Idee melden${GN.zustand?.spiel && GN.spiele[GN.zustand.spiel] ? ` (${GN.esc(GN.spiele[GN.zustand.spiel].titel)})` : ""}</button>`;
    $("[data-schliessen]", d).onclick = () => d.close();
    $$(".e-schalter", d).forEach((c) => (c.onchange = () => {
      EIN[c.dataset.e] = c.checked ? c.dataset.an : c.dataset.aus;
      GN.speicher("e_" + c.dataset.e, EIN[c.dataset.e]);
      anwenden();
      Ton.klick();
      if (c.dataset.e === "vibration" && c.checked) navigator.vibrate?.(40);
    }));
    const regler = $("#eLaut", d);
    regler.oninput = () => { Ton.lautstaerke = regler.value / 100; $("#eLautZahl", d).textContent = regler.value + "%"; };
    regler.onchange = () => Ton.serie(3);
    $("#eTonAus", d).onclick = (ev) => { const an = Ton.umschalten(); ev.currentTarget.textContent = an ? "🔊" : "🔇"; const t = $("#tonBtn"); if (t) t.textContent = an ? "🔊" : "🔇"; };
    $("#eMusik", d).onclick = () => { d.close(); $("#musikBtn")?.click(); };
    $("#eMelden", d).onclick = () => { d.close(); GN.fehlerMelden(GN.zustand?.spiel || "allgemein"); };
    const mr = $("#eMusikLaut", d);
    mr.oninput = () => { GN.musikLautstaerke?.(+mr.value); $("#eMusikZahl", d).textContent = mr.value + "%"; };
    d.querySelectorAll("[data-text]").forEach((b) => (b.onclick = () => { EIN.text = b.dataset.text; GN.speicher("e_text", EIN.text); anwenden(); Ton.klick(); d.querySelectorAll("[data-text]").forEach((x) => x.classList.toggle("aktiv", x === b)); }));
    d.querySelectorAll("[data-grafik]").forEach((b) => (b.onclick = () => { GN.speicher("grafik", b.dataset.grafik); Ton.klick(); d.querySelectorAll("[data-grafik]").forEach((x) => x.classList.toggle("aktiv", x === b)); }));
    return d;
  }
  if (knopf) knopf.onclick = () => { Ton.klick(); const d = fenster(); d.showModal(); };
  GN.einstellungenOeffnen = () => knopf?.click();
})();
