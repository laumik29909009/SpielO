// =============================================================
//  SpielO Casino – Browser-Teil
//  Eigener Bereich (nicht in der Spielliste): Eingang auf der Startseite, Tische Roulette, Blackjack,
//  Spielautomat. Spielgeld Ayris (Д) aus dem Gerät; der Server zieht die Zufallszahlen und rechnet ab.
// =============================================================
(() => {
  const { $, $$, esc } = GN;
  const app = GN.app;
  const M = () => GN.meta.spiele.casino || {};
  const A = () => GN.ayris;
  const D = (n) => `${Math.floor(Number(n) || 0).toLocaleString("de-DE")} Д`;
  const T = () => GN.tempo?.() || 1;
  const CHIPS = [10, 50, 100, 500, 1000, 5000];
  const chipKlasse = (w) => "c" + w;
  let chip = +(GN.speicher("casinoChip") || 50);
  let gemeldet = false, bilanzAlt = null, tickerGesehen = 0, sitzung = null;
  // Animationszustand
  let rad = { w: 0, b: 0, nr: 0 }, slotNr = 0, slotLaeuft = false, slotZurueckgehalten = 0, bjKarten = {};

  const TISCHE = {
    roulette: { icon: "🎡", name: "Roulette", text: "Europäisch, eine Null. Zahl 35:1, Farbe 1:1, Dutzend 2:1." },
    blackjack: { icon: "🃏", name: "Blackjack", text: "Komm näher an 21 als der Dealer. Blackjack zahlt 3:2." },
    slots: { icon: "🎰", name: "Spielautomat", text: "Drei gleiche gewinnen. Bis zu 500-fach beim 💎." },
  };

  // ---------- Startseite: Eingang zum Casino ----------
  function startseite(el) {
    const a = A().laden();
    const offen = A().bonusOffen();
    el.insertAdjacentHTML("beforeend", `<section class="kapitel casino-eingang rein" style="--d:1.5s">
      <div class="ce-glanz" aria-hidden="true"></div>
      <div class="ce-kopf"><span class="ce-icon">🎰</span><div><h2>SpielO Casino</h2><p>Roulette, Blackjack und Spielautomat – allein oder mit Freunden.</p></div></div>
      <div class="ce-konto"><small>Dein Guthaben</small><b data-ayris>${D(a.konto)}</b></div>
      <div class="ce-knoepfe">
        ${offen ? `<button class="btn zweit" id="ceBonus">🎁 Tagesbonus +${D(A().bonusVorschau())}</button>` : `<span class="ce-bonus-da">✓ Bonus heute abgeholt · Serie ${a.serie}</span>`}
        <button class="btn" id="ceRein">Casino betreten</button>
      </div>
      <p class="ce-hinweis">Spielgeld „Ayris“ (Д): kein Echtgeld, nichts kaufbar, nichts auszahlbar.</p>
    </section>`);
    $("#ceBonus")?.addEventListener("click", async (ev) => {
      ev.target.disabled = true;
      const b = await A().bonusHolen();
      if (b) { Ton.fanfare?.(); GN.fx?.knall?.(`🎁 +${D(b)}`, 2, "Tagesbonus"); ev.target.outerHTML = `<span class="ce-bonus-da">✓ +${D(b)} gutgeschrieben</span>`; }
    });
    $("#ceRein")?.addEventListener("click", () => {
      Ton.entsperren?.();
      let n = $("#nameInput")?.value.trim();
      if (!n) { n = GN.zufallsName?.() || "Gast"; if ($("#nameInput")) $("#nameInput").value = n; }
      GN.speicher("name", n);
      GN.sofortStart = true;
      GN.raumErstellen?.(n, "casino");
    });
  }

  // ---------- Lobby ----------
  function abschnitte(z, host) {
    const e = z.einstellungen, dis = host ? "" : "disabled";
    return [{
      id: "tisch", wichtig: true, icon: "🎲", titel: "Tisch", info: TISCHE[e.tisch]?.name || "",
      html: `<div class="cs-tischwahl">${Object.entries(TISCHE).map(([id, t]) => `<button data-cs-tisch="${id}" class="${e.tisch === id ? "aktiv" : ""}" ${dis}><span>${t.icon}</span><b>${t.name}</b><small>${t.text}</small></button>`).join("")}</div>
        <p class="leise klein-text">Jeder spielt mit seinem eigenen Guthaben (${D(A().konto())} auf deinem Konto). Der Tisch lässt sich auch während des Spiels wechseln. Spielgeld, kein Echtgeld.</p>`,
    }];
  }
  function binde(el) {
    $$("[data-cs-tisch]", el).forEach((b) => (b.onclick = () => { Ton.klick(); GN.einstellungen({ tisch: b.dataset.csTisch }); }));
  }

  // ---------- Spiel ----------
  function zeige(z, vorher) {
    if (GN.ansicht !== "casino" || !$(".cs-buehne")) aufbauen(z);
    const ich = GN.ich;
    // Guthaben einmalig melden, danach dem Server folgen
    // Guthaben kommt vom Ayris-Konto auf dem Server; so lange nachfragen, bis es da ist
    if (z.konto[ich] == null) { if (!gemeldet || Date.now() - gemeldet > 2500) { gemeldet = Date.now(); A().holen(); GN.aktion("konto"); } }
    else if (!slotLaeuft) A().setzen(z.konto[ich]);
    // Bilanz (Deltas) ins Profil
    const b = z.bilanz?.[ich];
    if (b) {
      const alt = bilanzAlt || { gesetzt: 0, zurueck: 0, runden: 0, groesster: 0 };
      if (b.runden > alt.runden) A().bilanz(z.tisch, { gesetzt: b.gesetzt - alt.gesetzt, zurueck: b.zurueck - alt.zurueck, runden: b.runden - alt.runden, groesster: b.groesster });
      bilanzAlt = { ...b };
    }
    kopf(z);
    ticker(z);
    const buehne = $("#csTisch");
    if (buehne.dataset.tisch !== z.tisch) { buehne.dataset.tisch = z.tisch; buehne.innerHTML = ""; rad = { w: 0, b: 0, nr: 0 }; bjKarten = {}; }
    if (z.tisch === "roulette") roulette(z, buehne);
    else if (z.tisch === "blackjack") blackjack(z, buehne);
    else slots(z, buehne);
  }
  function aufbauen(z) {
    GN.ansicht = "casino";
    gemeldet = false; bilanzAlt = null; tickerGesehen = Date.now(); slotNr = z.slots?.[GN.ich]?.nr || 0;
    app.innerHTML = `<div class="cs-buehne">
      <div class="cs-kopf" id="csKopf"></div>
      <div class="cs-tisch" id="csTisch"></div>
      <p class="cs-fuss">🎲 Spielgeld „Ayris“ – kein Echtgeld, nichts kaufbar, nichts auszahlbar. Faire Quoten wie im echten Casino.</p>
    </div>`;
  }
  function kopf(z) {
    const ich = GN.ich, host = z.hostId === ich;
    const konto = z.konto[ich];
    const anzeige = konto == null ? "…" : D(konto - (slotLaeuft ? slotZurueckgehalten : 0));
    const andere = z.spieler.filter((s) => s.id !== ich && z.konto[s.id] != null);
    const html = `<div class="cs-konto"><small>Guthaben</small><b>${anzeige}</b>${konto != null && konto < 10 ? `<span class="cs-pleite">Pleite? Spiel eine Partie oder hol dir morgen den Tagesbonus.</span>` : ""}${M().bestenliste ? `<button class="icon-btn klein" id="csBeste" title="Reichste Spieler" aria-label="Bestenliste der reichsten Spieler">🏆</button>` : ""}</div>
      <div class="cs-tabs">${Object.entries(TISCHE).map(([id, t]) => `<button data-tab="${id}" class="${z.tisch === id ? "aktiv" : ""}" ${host ? "" : "disabled"} title="${host ? "Tisch wechseln" : "Nur der Gastgeber wechselt den Tisch"}">${t.icon}<span> ${t.name}</span></button>`).join("")}</div>
      ${andere.length ? `<div class="cs-andere">${andere.map((s) => `<span>${GN.av(s)} ${esc(s.name)} <b>${D(z.konto[s.id])}</b></span>`).join("")}</div>` : ""}`;
    const box = $("#csKopf");
    if (box.dataset.html === html) return;
    box.dataset.html = html; box.innerHTML = html;
    $$("[data-tab]", box).forEach((b) => (b.onclick = () => { Ton.klick(); GN.aktion("tisch", b.dataset.tab); }));
    $("#csBeste", box)?.addEventListener("click", () => { Ton.klick(); bestenliste(); });
  }
  // Bestenliste der reichsten Spieler (aus Supabase, nur wenn verbunden)
  function bestenliste() {
    let d = $("#csBesteFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "csBesteFenster"; d.className = "fenster"; document.body.appendChild(d); d.addEventListener("click", (ev) => ev.target === d && d.close()); }
    d.innerHTML = `<div class="fenster-kopf"><h2>🏆 Reichste Spieler</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div><div class="fenster-inhalt"><p class="leise">Wird geladen …</p></div>`;
    $("[data-zu]", d).onclick = () => d.close();
    if (!d.open) d.showModal();
    GN.socket.once("casinoBestenliste", ({ aktiv, liste }) => {
      const inhalt = $(".fenster-inhalt", d);
      if (!inhalt) return;
      inhalt.innerHTML = !aktiv ? '<p class="leise">Die Bestenliste ist gerade nicht verfügbar.</p>'
        : !liste.length ? '<p class="leise">Noch niemand drauf – spiel eine Runde, dann stehst du ganz oben.</p>'
        : `<ol class="cs-beste">${liste.map((z, i) => `<li class="${z.ich ? "ich" : ""}"><span>${["🥇", "🥈", "🥉"][i] || i + 1}</span><b>${esc(z.name)}${z.ich ? " (du)" : ""}</b><em>${D(z.konto)}</em></li>`).join("")}</ol>
          <p class="leise klein-text">Spielgeld „Ayris“ – kein Echtgeld. Aktualisiert sich nach jeder Runde.</p>`;
    });
    GN.socket.emit("casinoBestenliste");
  }
  function ticker(z) {
    for (const t of [...(z.ticker || [])].reverse()) {
      if (t.t <= tickerGesehen) continue;
      tickerGesehen = t.t;
      GN.ansage?.(`💰 ${esc(t.id === GN.ich ? "Du hast" : t.name + " hat")} ${D(t.netto)} am ${TISCHE[t.tisch]?.name || "Tisch"} gewonnen!`);
    }
  }
  function chipLeiste(id) {
    return `<div class="cs-chips" id="${id}">${CHIPS.map((w) => `<button class="cs-chip ${chipKlasse(w)} ${w === chip ? "aktiv" : ""}" data-chip="${w}" aria-label="Chip ${w}">${w >= 1000 ? w / 1000 + "k" : w}</button>`).join("")}</div>`;
  }
  function chipBinden(box) {
    $$("[data-chip]", box).forEach((b) => (b.onclick = () => { chip = +b.dataset.chip; GN.speicher("casinoChip", chip); Ton.klick(); $$("[data-chip]", box).forEach((x) => x.classList.toggle("aktiv", +x.dataset.chip === chip)); }));
  }
  // Ein paar Chips fliegen vom Tisch zum Ziel (Gewinn) – mit wenig Bewegung nur ein kurzes Aufleuchten
  function chipsFliegen(ziel, n = 4) {
    if (!ziel || matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.animationen === "aus") return;
    const zr = ziel.getBoundingClientRect(), tisch = $(".bj-filz, .rl-filz")?.getBoundingClientRect() || zr;
    for (let i = 0; i < n; i++) {
      const c = document.createElement("i");
      c.className = `cs-flug cs-chip mini ${chipKlasse(CHIPS[Math.min(CHIPS.length - 1, i % 4 + 1)])}`;
      const sx = tisch.left + tisch.width * (0.4 + Math.random() * 0.2), sy = tisch.top + tisch.height * 0.25;
      c.style.cssText = `left:${sx}px;top:${sy}px;--dx:${zr.left + zr.width / 2 - sx}px;--dy:${zr.top + zr.height / 2 - sy}px;animation-delay:${i * 0.08}s`;
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 1400);
    }
  }
  function uhrText(ms) { return ms > 0 ? `${Math.ceil(ms / 1000)} s` : ""; }

  // =============================================================
  //  Roulette
  // =============================================================
  const RAD = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const SCHRITT = 360 / 37;
  // Rote Zahlen sind fest (europäisches Roulette); nicht aus GN.meta, das beim Laden der Seite noch fehlt
  const ROT = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const istRot = (n) => ROT.has(n);
  function radSvg() {
    const teile = RAD.map((n, i) => {
      const a0 = ((i - 0.5) * SCHRITT - 90) * Math.PI / 180, a1 = ((i + 0.5) * SCHRITT - 90) * Math.PI / 180;
      const p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
      const farbe = n === 0 ? "#0f8a4b" : istRot(n) ? "#b3141f" : "#17171c";
      const ta = i * SCHRITT;
      return `<path d="M${p(64, a0)} L${p(100, a0)} A100 100 0 0 1 ${p(100, a1)} L${p(64, a1)} A64 64 0 0 0 ${p(64, a0)} Z" fill="${farbe}" stroke="#c9a54a" stroke-width=".6"/>
        <text transform="rotate(${ta}) translate(0 -88)" text-anchor="middle" dominant-baseline="middle" font-size="8.5" font-weight="800" fill="#fff">${n}</text>`;
    }).join("");
    return `<svg viewBox="-110 -110 220 220" class="rl-rad-svg" aria-hidden="true">
      <defs><radialGradient id="rlHolz" cx="50%" cy="50%" r="50%"><stop offset=".6" stop-color="#5a3415"/><stop offset=".85" stop-color="#3a1f0b"/><stop offset="1" stop-color="#20110a"/></radialGradient>
      <radialGradient id="rlMitte" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f6dc8b"/><stop offset=".5" stop-color="#b8862b"/><stop offset="1" stop-color="#5e3d0e"/></radialGradient></defs>
      <circle r="109" fill="url(#rlHolz)"/><circle r="101" fill="#2a1608" stroke="#c9a54a" stroke-width="1.5"/>
      <g class="rl-drehteil">${teile}<circle r="64" fill="#3b220c" stroke="#c9a54a" stroke-width="1"/><circle r="44" fill="#4a2b10"/>
        ${[0, 1, 2, 3].map((k) => `<rect x="-3" y="-42" width="6" height="40" rx="3" fill="url(#rlMitte)" transform="rotate(${k * 45})"/>`).join("")}
        <circle r="13" fill="url(#rlMitte)" stroke="#5e3d0e"/></g>
    </svg>`;
  }
  // Wett-Felder mit Lage auf dem Tisch quer (q) und hochkant (h)
  function felder() {
    const f = [{ art: "zahl", wert: 0, label: "0", kl: "gruen", q: [1, 1, 1, 3], h: [1, 1, 3, 1] }];
    for (let n = 1; n <= 36; n++) {
      const sp = Math.ceil(n / 3), zeile = (n - 1) % 3;
      f.push({ art: "zahl", wert: n, label: String(n), kl: istRot(n) ? "rot" : "schwarz", q: [sp + 1, 3 - zeile, 1, 1], h: [zeile + 1, sp + 1, 1, 1] });
    }
    for (let k = 1; k <= 3; k++) f.push({ art: "kolonne", wert: k, label: "2:1", kl: "aussen", q: [14, 4 - k, 1, 1], h: [k, 14, 1, 1] });
    ["1–12", "13–24", "25–36"].forEach((l, i) => f.push({ art: "dutzend", wert: i + 1, label: l, kl: "aussen", q: [2 + i * 4, 4, 4, 1], h: [4, 2 + i * 4, 1, 4] }));
    [["tief", "1–18"], ["gerade", "Gerade"], ["rot", "◆"], ["schwarz", "◆"], ["ungerade", "Ungerade"], ["hoch", "19–36"]].forEach(([art, l], i) =>
      f.push({ art, wert: null, label: l, kl: "aussen " + (art === "rot" ? "rot-raute" : art === "schwarz" ? "schwarz-raute" : ""), q: [2 + i * 2, 5, 2, 1], h: [5, 2 + i * 2, 1, 2] }));
    return f;
  }
  const FELDER = felder();
  const schluessel = (art, wert) => `${art}:${wert ?? ""}`;
  function roulette(z, box) {
    const r = z.roulette, ich = GN.ich;
    if (!$(".rl-wrap", box)) {
      box.innerHTML = `<div class="rl-wrap">
        <div class="rl-oben">
          <div class="rl-rad"><div class="rl-rad-innen">${radSvg()}</div><div class="rl-bahn"><span class="rl-kugel"></span></div><div class="rl-zeiger" aria-hidden="true"></div></div>
          <div class="rl-info"><div class="rl-status" id="rlStatus"></div><div class="rl-verlauf" id="rlVerlauf"></div></div>
        </div>
        <div class="rl-filz"><div class="rl-brett" id="rlBrett">${FELDER.map((f) => `<button class="rl-f ${f.kl}" data-art="${f.art}" data-wert="${f.wert ?? ""}" style="--q:${f.q.join(" ")};--h:${f.h.join(" ")}"><span>${f.label}</span><i class="rl-einsatz"></i><em class="rl-fremd"></em></button>`).join("")}</div></div>
        <div class="rl-steuer">${chipLeiste("rlChips")}
          <div class="rl-knoepfe"><button class="btn zweit klein" id="rlZurueck">↩️ Zurücknehmen</button><button class="btn zweit klein" id="rlNochmal">🔁 Wie zuletzt</button><button class="btn" id="rlDrehen">🎯 Drehen</button></div></div>
      </div>`;
      $$(".rl-f", box).forEach((f) => {
        const [c, r0, cs, rs] = f.style.getPropertyValue("--q").trim().split(" ").map(Number);
        const [hc, hr, hcs, hrs] = f.style.getPropertyValue("--h").trim().split(" ").map(Number);
        f.style.setProperty("--lq", `${r0} / ${c} / span ${rs} / span ${cs}`);
        f.style.setProperty("--lh", `${hr} / ${hc} / span ${hrs} / span ${hcs}`);
        f.onclick = () => {
          const vor = GN.zustand?.roulette?.phase !== "setzen";
          Ton.chip?.(); navigator.vibrate?.(15);
          GN.aktion("rSetzen", { art: f.dataset.art, wert: f.dataset.wert === "" ? null : +f.dataset.wert, betrag: chip });
          if (vor) GN.toast?.("Für die nächste Runde vorgemerkt");
        };
      });
      chipBinden(box);
      $("#rlZurueck").onclick = () => { Ton.klick(); GN.aktion("rZurueck"); };
      $("#rlNochmal").onclick = () => { Ton.abgeben?.(); GN.aktion("rNochmal"); };
      $("#rlDrehen").onclick = () => { Ton.abgeben?.(); GN.aktion("rDrehen"); };
      // Rad ohne Animation auf die letzte Zahl stellen
      radStellen(r.verlauf?.[0] ?? 0, false);
      // 3D-Rad (Kugel rollt wirklich), sonst bleibt das flache Rad
      rad3d?.entsorgen?.(); rad3d = null;
      if (window.Roulette3D?.moeglich() && GN.speicher("rlAnsicht") !== "2d") {
        const huelle = $(".rl-rad", box);
        window.Roulette3D.einhaengen(huelle, { rot: [...ROT], rad: RAD }).then((k) => {
          if (!huelle.isConnected) return k.entsorgen();
          rad3d = k; huelle.classList.add("drei");
          k.stellen(GN.zustand?.roulette?.verlauf?.[0] ?? 0, false);
        }).catch(() => {});
      }
    }
    // Einsätze auf dem Brett
    const meine = Object.fromEntries((r.einsaetze[ich] || []).map((w) => [schluessel(w.art, w.wert), w.betrag]));
    const fremd = {};
    const vorgemerkt = Object.fromEntries((r.naechste?.[ich] || []).map((w) => [schluessel(w.art, w.wert), w.betrag]));
    for (const [id, l] of Object.entries(r.einsaetze)) if (id !== ich) for (const w of l) fremd[schluessel(w.art, w.wert)] = (fremd[schluessel(w.art, w.wert)] || 0) + 1;
    const gewonnen = r.phase === "ergebnis" ? r.zahl : null;
    $$(".rl-f", box).forEach((f) => {
      const k = schluessel(f.dataset.art, f.dataset.wert === "" ? null : +f.dataset.wert);
      const e = $(".rl-einsatz", f), m = meine[k] || 0;
      const t = m ? (m >= 1000 ? (m / 1000).toLocaleString("de-DE") + "k" : m) : "";
      if (e.textContent !== String(t)) { e.textContent = t; e.className = `rl-einsatz ${m ? "da " + chipKlasse(CHIPS.filter((c) => c <= m).pop() || 10) : ""}`; }
      $(".rl-fremd", f).textContent = fremd[k] ? "●".repeat(Math.min(3, fremd[k])) : "";
      f.classList.toggle("vorgemerkt", !!vorgemerkt[k]);
      const sieg = gewonnen != null && f.dataset.art === "zahl" && +f.dataset.wert === gewonnen;
      f.classList.toggle("sieg", sieg);
      f.classList.toggle("gesperrt", r.phase !== "setzen");
    });
    // Rad drehen bei neuer Runde
    if (r.phase === "dreht" && rad.nr !== r.nr) {
      rad.nr = r.nr;
      radStellen(r.zahl, true);
      Ton.wusch?.();
      GN.ansage?.("🎡 Rien ne va plus – nichts geht mehr!");
    }
    if (r.phase === "ergebnis" && rad.erg !== r.nr) {
      rad.erg = r.nr;
      if (rad.nr !== r.nr) { rad.nr = r.nr; radStellen(r.zahl, false); }
      const g = r.gewinne[ich];
      const farbe = r.zahl === 0 ? "🟢" : istRot(r.zahl) ? "🔴" : "⚫";
      if (g && g.rueck > 0) { GN.fx?.knall?.(`${farbe} ${r.zahl}`, 2, `Du gewinnst ${D(g.rueck)}`); Ton.richtig?.(); Ton.gewinnChips?.(); chipsFliegen($(".cs-konto"), 5); if (g.rueck - g.einsatz >= 1000) GN.fx?.konfetti?.(); }
      else { GN.fx?.knall?.(`${farbe} ${r.zahl}`, 1, g ? "Diesmal nicht" : ""); if (g) Ton.falsch?.(); }
    }
    // Status
    const meinEinsatz = (r.einsaetze[ich] || []).reduce((a, w) => a + w.betrag, 0);
    const mitspieler = Object.keys(r.einsaetze).length;
    const st = r.phase === "setzen"
      ? `<b>Setzt eure Chips!</b> ${meinEinsatz ? `Dein Einsatz: <b>${D(meinEinsatz)}</b>` : "Tippe aufs Feld."}${r.restMs ? ` <span class="rl-uhr">⏱️ ${uhrText(r.restMs)}</span>` : ""}${mitspieler > 1 ? `<small>${r.bereit.length}/${mitspieler} bereit</small>` : ""}`
      : r.phase === "dreht" ? "<b>Die Kugel rollt …</b>" : `<b>${r.zahl === 0 ? "🟢" : istRot(r.zahl) ? "🔴" : "⚫"} ${r.zahl}</b> ${r.gewinne[ich] ? (r.gewinne[ich].rueck ? `· +${D(r.gewinne[ich].rueck)}` : "· leider nichts") : ""}`;
    if ($("#rlStatus").innerHTML !== st) $("#rlStatus").innerHTML = st;
    const v = (r.verlauf || []).map((n) => `<span class="${n === 0 ? "gruen" : istRot(n) ? "rot" : "schwarz"}">${n}</span>`).join("");
    if ($("#rlVerlauf").innerHTML !== v) $("#rlVerlauf").innerHTML = v;
    $("#rlDrehen").disabled = r.phase !== "setzen" || !meinEinsatz || r.bereit.includes(ich);
    $("#rlDrehen").textContent = r.bereit.includes(ich) ? "⏳ Warte auf andere" : "🎯 Drehen";
    $("#rlZurueck").disabled = r.phase !== "setzen" || !meinEinsatz;
    $("#rlNochmal").disabled = r.phase !== "setzen" || !!meinEinsatz || !r.letzte?.includes(ich);
    if (r.restMs > 0 && r.phase === "setzen") uhrTick(r.restMs);
  }
  let uhrTimer = null;
  function uhrTick(ms) {
    clearInterval(uhrTimer);
    const ende = Date.now() + ms;
    uhrTimer = setInterval(() => { const u = $(".rl-uhr"); if (!u || GN.zustand?.roulette?.phase !== "setzen") return clearInterval(uhrTimer); u.textContent = `⏱️ ${uhrText(ende - Date.now())}`; }, 500);
  }
  let rad3d = null;
  function radStellen(zahl, animiert) {
    if (rad3d) rad3d.stellen(zahl, animiert, 8.5 * T());
    const teil = $(".rl-drehteil"), bahn = $(".rl-bahn"), kugel = $(".rl-kugel");
    if (!teil || !bahn) return;
    const idx = RAD.indexOf(zahl);
    const dauer = 8.5 * T();
    if (animiert) {
      rad.w += 360 * 3 + Math.random() * 360;
      let ziel = rad.w + idx * SCHRITT;
      while (ziel > rad.b - 360 * 7) ziel -= 360;
      rad.b = ziel;
      teil.style.transition = `transform ${dauer}s cubic-bezier(.12,.6,.2,1)`;
      bahn.style.transition = `transform ${dauer}s cubic-bezier(.1,.55,.2,1)`;
      kugel.classList.remove("innen"); void kugel.offsetWidth;
      kugel.style.transitionDelay = `${dauer * 0.62}s`; kugel.style.transitionDuration = `${dauer * 0.3}s`;
      kugel.classList.add("innen");
      setTimeout(() => Ton.klick?.(), dauer * 1000);
    } else {
      rad.b = rad.w + idx * SCHRITT;
      teil.style.transition = bahn.style.transition = "none";
      kugel.style.transitionDelay = "0s"; kugel.style.transitionDuration = "0s";
      kugel.classList.add("innen");
    }
    teil.style.transform = `rotate(${rad.w}deg)`;
    bahn.style.transform = `rotate(${rad.b}deg)`;
  }

  // =============================================================
  //  Blackjack
  // =============================================================
  // Neue Karten fliegen nacheinander aus dem Schlitten (Verzögerung je Karte), verdeckte drehen sich beim Aufdecken
  let austeilIdx = 0;
  function karteHtml(k, neu, aufdecken) {
    const v = neu ? ` style="--v:${(austeilIdx++ * 0.22).toFixed(2)}s"` : "";
    return `<div class="bj-karte ${neu ? "neu" : ""} ${aufdecken ? "aufdecken" : ""}"${v}>${k ? GN.skKarte(k) : GN.skRuecken()}</div>`;
  }
  function handHtml(schl, karten) {
    const alt = bjKarten[schl] || 0;
    bjKarten[schl] = karten.length;
    return karten.map((k, i) => karteHtml(k, i >= alt)).join("");
  }
  // Punkte groß und eindeutig: grün bei 21, rot über 21, „weich“ bei Ass als 11
  function punkteHtml(wert, { bj, weich, unklar } = {}) {
    if (wert == null) return "";
    const kl = bj ? "bj" : wert > 21 ? "ueber" : wert === 21 ? "einundzwanzig" : "";
    return `<span class="bj-punkte ${kl}" title="Punkte">${bj ? "BJ" : wert}${unklar ? "<small>+?</small>" : ""}</span>${weich && wert < 21 && !bj ? `<span class="bj-weich">weich</span>` : ""}`;
  }
  const chipStapel = (betrag, extra = "") => `<span class="bj-chips ${extra}" title="Einsatz"><i class="cs-chip mini ${chipKlasse(CHIPS.filter((c) => c <= betrag).pop() || 10)}"></i>${D(betrag)}</span>`;
  const ERG = { blackjack: "♠️ Blackjack!", gewonnen: "✅ Gewonnen", push: "🤝 Unentschieden", ueber: "💥 Über 21", verloren: "❌ Verloren" };
  function blackjack(z, box) {
    const b = z.blackjack, ich = GN.ich;
    if (!$(".bj-wrap", box)) {
      box.innerHTML = `<div class="bj-wrap"><div class="bj-filz">
        <div class="bj-dealer"><div class="bj-titel">🎩 Dealer <b id="bjDealerWert"></b></div><div class="bj-hand" id="bjDealer"></div></div>
        <div class="bj-ablage" aria-hidden="true">${["#1f5fbf", "#c62828", "#7b3fb5", "#d99a12", "#1f9d55", "#2a2a2a", "#c62828", "#1f5fbf"].map((c) => `<i style="--c:${c}"></i>`).join("")}</div>
        <svg class="bj-bogen" viewBox="0 0 1000 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><path id="bjB1" d="M70 30 Q500 250 930 30"/><path id="bjB2" d="M150 80 Q500 270 850 80"/></defs>
          <text class="b1"><textPath href="#bjB1" startOffset="50%" text-anchor="middle">BLACKJACK ZAHLT 3 ZU 2</textPath></text>
          <text class="b2"><textPath href="#bjB2" startOffset="50%" text-anchor="middle">Dealer zieht bis 16 · steht ab 17</textPath></text></svg>
        <div class="bj-plaetze" id="bjPlaetze"></div>
      </div>
      <div class="bj-steuer" id="bjSteuer"></div></div>`;
      bjKarten = {};
    }
    if (b.phase === "setzen" && bjKarten._nr !== b.nr) { bjKarten = { _nr: b.nr }; }
    austeilIdx = 0;
    // Dealer
    const dh = b.dealer || [];
    const dKey = "dealer:" + dh.map((k) => (k ? k.farbe + k.wert : "x")).join();
    const dBox = $("#bjDealer");
    if (dBox.dataset.k !== dKey) {
      dBox.dataset.k = dKey;
      const altZahl = bjKarten.dealer || 0;
      const warVerdeckt = bjKarten.dealerVerdeckt;
      // verdeckte Karte, die aufgedeckt wird, dreht sich um
      dBox.innerHTML = dh.map((k, i) => karteHtml(k, i >= altZahl, i === 1 && warVerdeckt && k)).join("");
      bjKarten.dealerVerdeckt = dh[1] === null;
      bjKarten.dealer = dh.length;
      if (dh.length > altZahl || (dh[1] && altZahl === 2)) Ton.austeilen?.();
    }
    const dw = punkteHtml(b.dealerWert, { unklar: b.phase === "spielen", bj: b.dealerBJ });
    if ($("#bjDealerWert").innerHTML !== dw) $("#bjDealerWert").innerHTML = dw;
    // Plätze
    const ids = [...new Set([...(b.phase === "setzen" ? Object.keys(b.einsatz) : Object.keys(b.haende)), ...Object.keys(b.naechste || {}), ich])];
    // „Du“ sitzt in der Mitte des Halbkreises
    ids.splice(ids.indexOf(ich), 1); ids.splice(Math.floor(ids.length / 2), 0, ich);
    const pHtml = ids.map((id) => {
      const s = GN.spieler(id), haende = b.haende[id];
      const dran = b.dran?.id === id;
      const inhalt = haende ? haende.map((h, i) => `<div class="bj-h ${dran && b.dran.h === i ? "dran" : ""} ${h.ergebnis || ""}">
          <div class="bj-hand">${handHtml(id + ":" + i, h.karten)}</div>
          <div class="bj-wert">${punkteHtml(h.wert, { bj: h.bj, weich: h.weich })}${chipStapel(h.einsatz, h.verdoppelt ? "doppelt" : "")}</div>
          ${h.ergebnis ? `<div class="bj-erg">${ERG[h.ergebnis]}${h.rueck ? ` +${D(h.rueck)}` : ""}</div>` : ""}</div>`).join("")
        : `<div class="bj-leer">${b.einsatz[id] ? `<span class="cs-chip gross ${chipKlasse(CHIPS.filter((c) => c <= b.einsatz[id]).pop() || 10)}" data-chipwert="${b.einsatz[id]}">${D(b.einsatz[id])}</span>${b.bereit.includes(id) ? "<small>✓ bereit</small>" : ""}` : id === ich ? `<small>${b.phase === "setzen" ? "Setz einen Einsatz" : b.naechste?.[ich] ? "Nächste Runde bist du dabei" : "Du schaust zu"}</small>` : ""}</div>`;
      const vor = b.naechste?.[id] ? `<div class="bj-vor">Nächste Runde: ${chipStapel(b.naechste[id])}</div>` : "";
      return `<div class="bj-platz ${id === ich ? "ich" : ""} ${dran ? "dran" : ""}"><div class="bj-name">${GN.av(s)} ${esc(id === ich ? "Du" : s.name)}</div>${inhalt}${vor}</div>`;
    }).join("");
    const pBox = $("#bjPlaetze");
    if (pBox.dataset.html !== pHtml) {
      const neueKarte = pHtml.includes("bj-karte neu");
      pBox.dataset.html = pHtml; pBox.innerHTML = pHtml;
      // Plätze entlang des Tischbogens: außen höher, Mitte tiefer
      const kids = [...pBox.children], m = (kids.length - 1) / 2;
      kids.forEach((k, i) => k.style.setProperty("--bogen", `${m ? (1 - ((i - m) / m) ** 2) : 1}`));
      if (neueKarte) { Ton.austeilen?.(); if (pHtml.split("bj-karte neu").length > 2) Ton.austeilen?.(0.22); }
    }
    // Ergebnis-Effekt
    if (b.phase === "ergebnis" && bjKarten._erg !== b.nr) {
      bjKarten._erg = b.nr;
      const l = b.haende[ich];
      if (l) {
        const einsatz = l.reduce((a, h) => a + h.einsatz, 0), rueck = l.reduce((a, h) => a + h.rueck, 0);
        if (rueck > einsatz) { GN.fx?.knall?.(l.some((h) => h.bj) ? "♠️ BLACKJACK" : "✅ Gewonnen", 2, `+${D(rueck)}`); Ton.richtig?.(); Ton.gewinnChips?.(); chipsFliegen($(".bj-platz.ich"), Math.min(8, 3 + Math.round(Math.log10(rueck)))); }
        else if (rueck === einsatz) GN.fx?.knall?.("🤝 Unentschieden", 1, "Einsatz zurück");
        else { GN.fx?.knall?.(b.dealerBJ ? "🎩 Dealer-Blackjack" : "❌ Verloren", 1, ""); Ton.falsch?.(); }
      }
    }
    // Steuerung
    let st = "";
    const meinE = b.einsatz[ich] || 0;
    if (b.phase === "setzen") {
      st = `${chipLeiste("bjChips")}<div class="bj-knoepfe">
        <button class="btn zweit klein" id="bjPlus">➕ ${D(chip)}</button>
        <button class="btn zweit klein" id="bjLeer" ${meinE ? "" : "disabled"}>↩️ Leeren</button>
        ${!meinE && b.letzte?.[ich] ? `<button class="btn zweit klein" id="bjWieder">🔁 ${D(b.letzte[ich])}</button>` : ""}
        <button class="btn" id="bjGeben" ${meinE && !b.bereit.includes(ich) ? "" : "disabled"}>${b.bereit.includes(ich) ? "⏳ Warte auf andere" : "🃏 Austeilen"}</button></div>
        ${b.restMs ? `<small class="leise">Automatisch in ${uhrText(b.restMs)}</small>` : ""}${b.neuGemischt ? `<small class="leise">🔀 Neuer Kartenschlitten (6 Decks)</small>` : ""}`;
      if (b.neuGemischt && bjKarten._misch !== b.nr) { bjKarten._misch = b.nr; Ton.mischen?.(); }
    } else if (b.phase === "spielen" && b.dran?.id === ich) {
      const h = b.haende[ich][b.dran.h];
      st = `<div class="bj-knoepfe gross"><button class="btn" id="bjKarte">➕ Karte</button><button class="btn zweit" id="bjStehen">✋ Stehen</button>
        ${h.kannVerdoppeln ? `<button class="btn zweit" id="bjDoppel">✖️2 Verdoppeln</button>` : ""}${h.kannTeilen ? `<button class="btn zweit" id="bjTeilen">✂️ Teilen</button>` : ""}</div>`;
    } else if (b.phase === "spielen") {
      const s = GN.spieler(b.dran?.id);
      st = `<p class="leise">${GN.av(s)} ${esc(s.name)} ist dran${GN.wartePunkte()}</p>`;
    } else if (b.phase === "dealer") st = `<p class="leise">🎩 Der Dealer zieht${GN.wartePunkte()}</p>`;
    else st = `<p class="leise">Nächste Runde gleich …</p>`;
    // Wer gerade nicht spielt, kann für die nächste Runde schon setzen
    if (b.phase !== "setzen" && !(b.phase === "spielen" && b.dran?.id === ich)) {
      const vor = b.naechste?.[ich] || 0;
      st += `<div class="bj-vormerken">${chipLeiste("bjChips")}<div class="bj-knoepfe"><button class="btn zweit klein" id="bjVor">➕ ${D(chip)} für die nächste Runde</button>${vor ? `<button class="btn zweit klein" id="bjVorLeer">↩️ ${D(vor)} zurück</button>` : ""}</div></div>`;
    }
    const sBox = $("#bjSteuer");
    if (sBox.dataset.html !== st) {
      sBox.dataset.html = st; sBox.innerHTML = st;
      chipBinden(sBox);
      $("#bjChips") && $$("[data-chip]", sBox).forEach((x) => x.addEventListener("click", () => { const p = $("#bjPlus"); if (p) p.textContent = `➕ ${D(chip)}`; }));
      $("#bjPlus")?.addEventListener("click", () => { Ton.chip?.(); GN.aktion("bEinsatz", Math.min(10000, meinE + chip)); });
      $("#bjLeer")?.addEventListener("click", () => GN.aktion("bEinsatz", 0));
      $("#bjWieder")?.addEventListener("click", () => GN.aktion("bEinsatz", b.letzte[ich]));
      $("#bjGeben")?.addEventListener("click", () => { Ton.abgeben?.(); GN.aktion("bAusteilen"); });
      $("#bjKarte")?.addEventListener("click", () => GN.aktion("bKarte"));
      $("#bjStehen")?.addEventListener("click", () => GN.aktion("bStehen"));
      $("#bjDoppel")?.addEventListener("click", () => GN.aktion("bVerdoppeln"));
      $("#bjTeilen")?.addEventListener("click", () => GN.aktion("bTeilen"));
      $("#bjVor")?.addEventListener("click", () => { Ton.chip?.(); GN.aktion("bEinsatz", Math.min(10000, (GN.zustand.blackjack.naechste?.[GN.ich] || 0) + chip)); GN.toast?.("Für die nächste Runde vorgemerkt"); });
      $("#bjVorLeer")?.addEventListener("click", () => GN.aktion("bEinsatz", 0));
    }
  }

  // =============================================================
  //  Spielautomat
  // =============================================================
  let slotEinsatz = +(GN.speicher("slotEinsatz") || 20);
  function slots(z, box) {
    const ich = GN.ich, sym = M().symbole || ["🍒"];
    if (!$(".sl-wrap", box)) {
      const streifen = () => Array.from({ length: 24 }, (_, i) => `<span>${sym[(i * 5 + 3) % sym.length]}</span>`).join("");
      box.innerHTML = `<div class="sl-wrap"><div class="sl-automat">
        <div class="sl-krone">✦ SPIELO ✦ JACKPOT ✦</div>
        <div class="sl-fenster">${[0, 1, 2].map((i) => `<div class="sl-walze"><div class="sl-streifen" id="slW${i}">${streifen()}</div></div>`).join("")}<div class="sl-linie"></div></div>
        <div class="sl-anzeige" id="slAnzeige">Viel Glück!</div>
        <div class="sl-einsatz">${(M().slotEinsaetze || [10, 20, 50, 100]).map((w) => `<button class="cs-chip ${chipKlasse(CHIPS.filter((c) => c <= w).pop() || 10)} ${w === slotEinsatz ? "aktiv" : ""}" data-sl="${w}">${w >= 1000 ? w / 1000 + "k" : w}</button>`).join("")}</div>
        <button class="sl-hebel" id="slDrehen">DREHEN</button>
      </div>
      <details class="sl-tabelle"><summary>Gewinntabelle</summary><div>${Object.entries(M().drei || {}).reverse().map(([s, f]) => `<span>${s}${s}${s} <b>${f}×</b></span>`).join("")}<span>🍒🍒 + beliebig <b>${M().zweiKirschen || 4}×</b></span><small>Auszahlung im Schnitt rund 97 % – auf Dauer gewinnt das Haus ein bisschen, wie im echten Casino.</small></div></details>
      <div class="sl-andere" id="slAndere"></div></div>`;
      $$("[data-sl]", box).forEach((b) => (b.onclick = () => { slotEinsatz = +b.dataset.sl; GN.speicher("slotEinsatz", slotEinsatz); Ton.klick(); $$("[data-sl]", box).forEach((x) => x.classList.toggle("aktiv", +x.dataset.sl === slotEinsatz)); }));
      $("#slDrehen").onclick = () => { if (slotLaeuft) return; Ton.abgeben?.(); GN.aktion("sDrehen", slotEinsatz); };
      const s0 = z.slots?.[ich];
      if (s0) walzenZeigen(s0.walzen, false);
    }
    const s = z.slots?.[ich];
    if (s && s.nr !== slotNr) {
      slotNr = s.nr;
      slotLaeuft = true; slotZurueckgehalten = s.rueck;
      kopf(z);
      walzenZeigen(s.walzen, true, () => {
        slotLaeuft = false; slotZurueckgehalten = 0;
        A().setzen(GN.zustand?.konto?.[ich] ?? A().konto());
        kopf(GN.zustand || z);
        const hebel = $("#slDrehen");
        if (hebel) hebel.disabled = (GN.zustand?.konto?.[ich] ?? 0) < slotEinsatz;
        const a = $("#slAnzeige");
        if (s.rueck > 0) {
          a.innerHTML = `🎉 <b>${D(s.rueck)}</b> gewonnen!`; a.classList.add("gewinn");
          GN.fx?.knall?.(s.rueck >= s.einsatz * 40 ? "🎰 JACKPOT!" : `+${D(s.rueck)}`, s.rueck >= s.einsatz * 40 ? 3 : 1, s.walzen.join(" "));
          Ton.richtig?.(); Ton.gewinnChips?.(); if (s.rueck >= s.einsatz * 40) GN.fx?.konfetti?.();
        } else { a.textContent = "Leider nichts – nochmal?"; a.classList.remove("gewinn"); }
      });
      $("#slAnzeige").textContent = "…";
    }
    $("#slDrehen").disabled = slotLaeuft || (z.konto[ich] ?? 0) < slotEinsatz;
    const andere = Object.entries(z.slots || {}).filter(([id, x]) => id !== ich && x.rueck > 0).sort((a, b) => b[1].t - a[1].t).slice(0, 4)
      .map(([id, x]) => `<span>${GN.av(GN.spieler(id))} ${esc(GN.spieler(id).name)}: ${x.walzen.join("")} +${D(x.rueck)}</span>`).join("");
    if ($("#slAndere").innerHTML !== andere) $("#slAndere").innerHTML = andere;
  }
  function walzenZeigen(walzen, animiert, fertig) {
    const sym = M().symbole || [];
    walzen.forEach((w, i) => {
      const el = $(`#slW${i}`);
      if (!el) return;
      // Zielsymbol an Position 22 des Streifens setzen (Mitte der Anzeige = Position 22)
      const spans = el.children;
      spans[22].textContent = w;
      spans[21].textContent = sym[(sym.indexOf(w) + 3) % sym.length];
      spans[23].textContent = sym[(sym.indexOf(w) + 5) % sym.length];
      const ziel = `translateY(calc(-${22 - 1} * var(--sl-h)))`;
      if (!animiert) { el.style.transition = "none"; el.style.transform = ziel; return; }
      el.style.transition = "none"; el.style.transform = "translateY(0)"; void el.offsetWidth;
      const dauer = (1.1 + i * 0.45) * Math.min(1.3, T());
      el.style.transition = `transform ${dauer}s cubic-bezier(.3,.1,.2,1.08)`;
      el.style.transform = ziel;
      setTimeout(() => Ton.klick?.(), dauer * 1000);
      if (i === 2) setTimeout(() => fertig?.(), dauer * 1000 + 150);
    });
  }

  GN.spiele.casino = {
    icon: "🎰",
    titel: "SpielO Casino",
    kurz: "Roulette, Blackjack und Spielautomat mit Spielgeld.",
    beschreibung: "Willkommen im SpielO Casino! Setz deine Ayris (Д) am Roulettekessel, fordere den Dealer beim Blackjack heraus oder zieh am Spielautomaten. Reines Spielgeld: kein Echtgeld, nichts kaufbar, nichts auszahlbar.",
    tags: ["🎲 Spielgeld", "👥 1–10 Spieler"],
    versteckt: true,
    startseite,
    abschnitte,
    binde,
    zeige,
  };
})();
