// =============================================================
//  Figürle-Adventskalender 2026: 24 Türchen mit Weihnachts-Teilen fürs Figürle
//  - Der Server entscheidet (Berliner Datum), was offen ist, und trägt geöffnete Teile im Spielstand ein
//  - 1.–24. Dezember, danach bis 6. Januar nachholbar; im God-Mode lässt sich ein Testdatum einstellen
// =============================================================
(() => {
  const F = GN.figur, T = F.T, { $, $$, esc } = GN;
  const ORDNUNG = [7, 19, 3, 12, 24, 1, 16, 9, 21, 5, 14, 23, 2, 11, 18, 6, 22, 10, 4, 15, 20, 8, 13, 17];
  const SELTEN = { selten: "Besonders", legendaer: "✨ Legendär ✨" };
  const FIGUR_KAT = new Set(T.KATEGORIEN.map((k) => k.id));

  // Gleiche Regel wie auf dem Server (server.js adventHeute)
  GN.adventHeute = (datumTest) => {
    const d = datumTest ? new Date(datumTest) : new Date();
    if (isNaN(d)) return 0;
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d).map((x) => [x.type, +x.value]));
    if (p.year === 2026 && p.month === 12) return Math.min(24, p.day);
    if (p.year === 2027 && p.month === 1 && p.day <= 6) return 24;
    return 0;
  };
  const testDatum = () => (GN.gott && GN.adventTestDatum ? GN.adventTestDatum : null);
  const heute = () => GN.adventHeute(testDatum());

  GN.adventOeffnen = (tag) => new Promise((ok) => {
    const t = setTimeout(() => { GN.socket.off("adventErgebnis", antwort); ok({ ok: false, grund: "Keine Antwort vom Server." }); }, 7000);
    const antwort = (r) => { clearTimeout(t); ok(r); };
    GN.socket.once("adventErgebnis", antwort);
    GN.socket.emit("adventOeffnen", { code: GN.spielstandCode?.(), tag, datum: testDatum() || undefined });
  });

  GN.adventFenster = () => {
    let d = $("#adventFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "adventFenster"; d.className = "fenster advent-fenster"; document.body.appendChild(d); d.addEventListener("click", (ev) => ev.target === d && d.close()); }
    const zeichnen = () => {
      const stand = GN.adventStand(), h = heute(), offen = Object.keys(stand).length, bereit = T.ADVENT.filter((a) => a.tag <= h && !stand[a.tag]).length;
      d.innerHTML = `<div class="fenster-kopf"><h2>🎄 Figürle-Adventskalender</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
        <div class="av-inhalt">
          <p class="av-info">${h ? (bereit ? `<b>${bereit} Türchen ${bereit === 1 ? "wartet" : "warten"} auf dich!</b> ` : "Alles geöffnet, was heute dran ist. ") + "Jeden Tag ein neues Teil für dein Figürle – nur in diesem Advent." : "Der Kalender öffnet am 1. Dezember."}</p>
          <div class="av-fortschritt"><span style="width:${(offen / 24) * 100}%"></span><em>${offen} von 24</em></div>
          <div class="av-tuerchen" id="avTuerchen">${ORDNUNG.map((n) => {
            const a = T.ADVENT.find((x) => x.tag === n), auf = !!stand[n], da = n <= h;
            return `<button class="av-tuer ${auf ? "auf" : da ? "bereit" : "zu"} ${auf && a.selten === "legendaer" ? "legendaer" : ""}" data-tag="${n}" aria-label="Türchen ${n}${auf ? ": " + esc(a.name) : da ? ", bereit zum Öffnen" : ", noch zu"}">
              <span class="av-nr">${n}</span><span class="av-hinten">${auf ? F.ICON?.[a.kat] || GN.figurIcon?.[a.kat] || "🎁" : "🎁"}<small>${auf ? esc(a.name) : ""}</small></span>${!da ? '<i class="av-schloss">🔒</i>' : ""}</button>`;
          }).join("")}</div>
          ${GN.gott ? `<label class="av-god">🛠 Testdatum <input type="date" id="avDatum" value="${GN.adventTestDatum || ""}" min="2026-11-25" max="2027-01-10"> <button class="link-knopf" id="avDatumAus">zurück</button></label>` : ""}
          <div class="av-panel" id="avPanel" hidden></div>
        </div>`;
      $("[data-zu]", d).onclick = () => d.close();
      $$(".av-tuer", d).forEach((b) => (b.onclick = () => tuer(+b.dataset.tag, b)));
      $("#avDatum", d)?.addEventListener("change", (ev) => { GN.adventTestDatum = ev.target.value || null; zeichnen(); });
      $("#avDatumAus", d)?.addEventListener("click", () => { GN.adventTestDatum = null; zeichnen(); });
    };
    async function tuer(n, el) {
      const a = T.ADVENT.find((x) => x.tag === n), stand = GN.adventStand();
      if (stand[n]) return zeigen(a, false);
      if (n > heute()) { Ton.falsch?.(); GN.fx?.schuettel?.(el); return GN.toast(`🔒 Türchen ${n} öffnet sich am ${n}. Dezember – noch ein bisschen Geduld!`); }
      el.classList.add("oeffnet");
      const r = await GN.adventOeffnen(n);
      el.classList.remove("oeffnet");
      if (!r?.ok) { Ton.falsch?.(); return GN.toast(r?.grund || "Das hat nicht geklappt."); }
      GN.figurBesitzSetzen(r.inventar, r.advent);
      el.classList.add("auf"); Ton.fanfare?.(); GN.fx?.funken?.(el, { anzahl: 18 });
      if (a.selten === "legendaer") { GN.fx?.konfetti?.(); GN.fx?.knall?.("✨ LEGENDÄR ✨", 3, a.name); }
      setTimeout(() => { zeichnen(); zeigen(a, true); }, 650);
    }
    function zeigen(a, neu) {
      const panel = $("#avPanel", d), wearable = FIGUR_KAT.has(a.kat), basis = GN.eigeneFigur() || T.START[0];
      panel.hidden = false;
      const vorschau = wearable ? F.html({ ...basis, [a.kat]: a.id }, { art: ["hut", "brille", "bart", "augen"].includes(a.kat) ? "kopf" : "ganz", px: 150, gefuehl: "jubel" }) : `<span class="av-gross">${GN.figurIcon?.[a.kat] || "🎁"}</span>`;
      panel.innerHTML = `<div class="av-karte ${a.selten === "legendaer" ? "legendaer" : ""}">
          <div class="av-vorschau">${vorschau}</div>
          <div class="av-text"><small>${neu ? "Neu aus Türchen " + a.tag : "Türchen " + a.tag}</small><h3>${esc(a.name)}</h3><p>${SELTEN[a.selten] || ""} · Advent 2026${a.kat === "titel" ? " · Titel für dein Profil" : a.kat === "geste" ? " · Geste im Figürle-Editor" : ""}</p>
            <div class="ft-knoepfe">${wearable ? `<button class="btn" id="avAn">🧍 Anziehen</button>` : ""}<button class="btn zweit" id="avWeiter">Weiter</button></div></div></div>`;
      $("#avWeiter", d).onclick = () => { panel.hidden = true; };
      $("#avAn", d)?.addEventListener("click", () => { GN.figurSpeichern({ ...basis, [a.kat]: a.id }); GN.toast("✅ Angezogen!"); panel.hidden = true; });
      panel.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    }
    zeichnen();
    if (!d.open) d.showModal();
  };
  // Teile-Icons auch für den Kalender bereitstellen
  F.ICON = { hut: "🎅", extra: "🧣", oberteil: "🧥", brille: "👓", schuhe: "🥾", bart: "🎅", augen: "⭐", geste: "🎬", titel: "🏷️" };

  // ---------- Startseiten-Hinweis ----------
  GN.startErgaenzen = (box) => {
    box = box || $("#startExtra");
    if (!box || !GN.figurAn?.() || $(".fig-start", box)) return;
    const h = heute(), stand = GN.adventStand(), bereit = T.ADVENT.filter((a) => a.tag <= h && !stand[a.tag]).length, f = GN.eigeneFigur();
    const html = `<section class="fig-start kapitel rein" style="--d:1.3s">
      <div class="fig-start-karte">
        <div class="fig-start-bild">${f ? F.html(f, { art: "kopf", px: 64 }) : "🧍"}</div>
        <div class="fig-start-text"><b>${f ? "Dein Figürle" : "Neu: Gestalte dein Figürle!"}</b><small>${f ? "Ändern, Gesten ausprobieren, Sammlung ansehen" : "Eigene Sammelfigur für alle Spiele – Vorschau"}</small></div>
        <button class="btn ${f ? "zweit" : ""} klein" id="figStartEditor">${f ? "Bearbeiten" : "Los geht’s"}</button><button class="btn zweit klein" id="figStartLaden">🛍️ Laden</button></div>
      ${h ? `<div class="fig-start-karte advent ${bereit ? "bereit" : ""}"><div class="fig-start-bild">🎄</div>
        <div class="fig-start-text"><b>Adventskalender</b><small>${bereit ? `${bereit} Türchen ${bereit === 1 ? "wartet" : "warten"} auf dich` : "Heute schon alles geöffnet"}</small></div>
        <button class="btn klein" id="figStartAdvent">Öffnen</button></div>` : ""}</section>`;
    box.insertAdjacentHTML("afterbegin", html);
    $("#figStartEditor", box)?.addEventListener("click", () => { Ton.klick(); GN.figurEditor(); });
    $("#figStartLaden", box)?.addEventListener("click", () => { Ton.klick(); GN.ladenFenster?.(); });
    $("#figStartAdvent", box)?.addEventListener("click", () => { Ton.klick(); GN.adventFenster(); });
  };
  GN.startSeiteNeu = () => { const box = $("#startExtra"); if (!box) return; $$(".fig-start", box).forEach((e) => e.remove()); GN.startErgaenzen(box); };

  // ---------- Winter-Stimmung (1.12.–6.1.): leichter Schnee auf Startseite und Lobby, aus bei „Animationen aus“ ----------
  GN.winter = () => GN.figurAn?.() && !!GN.adventHeute();
  const schnee = document.createElement("div");
  schnee.id = "schnee"; schnee.setAttribute("aria-hidden", "true");
  schnee.innerHTML = Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--d:${8 + (i * 7) % 9}s;--v:${-((i * 5) % 12)}s;--g:${3 + (i % 4)}px;--x:${(i % 2 ? 1 : -1) * (10 + (i * 3) % 30)}px"></i>`).join("");
  document.body.appendChild(schnee);
  setInterval(() => { const an = GN.winter() && ["start", "lobby"].includes(GN.ansicht) && !document.hidden && !ruhig(); if (schnee.classList.contains("an") !== an) schnee.classList.toggle("an", an); }, 1000);
  function ruhig() { return matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.animationen === "aus"; }
})();
