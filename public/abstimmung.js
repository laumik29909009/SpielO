// =============================================================
//  Abstimmung auf der Startseite: „Was soll als Nächstes kommen?“ (Optionen stehen in config.json → "abstimmung").
//  Eine Stimme pro Konto, jederzeit änderbar; das Ergebnis sieht man erst nach der eigenen Stimme.
// =============================================================
(() => {
  const { $, $$, esc } = GN;

  function zeichnen(k, a) {
    const max = Math.max(1, ...a.optionen.map((o) => o.stimmen || 0));
    k.hidden = false;
    k.innerHTML = `<h2>🗳️ ${esc(a.titel)}</h2><p>${esc(a.text || "")}</p>
      <div class="abst-liste">${a.optionen.map((o) => `<button class="abst-opt ${a.meine === o.id ? "meine" : ""}" data-wahl="${esc(o.id)}" aria-pressed="${a.meine === o.id}">
        ${o.stimmen != null ? `<i class="ab-balken" style="width:${Math.round((o.stimmen / max) * 100)}%"></i>` : ""}
        <span class="ab-icon">${esc(o.icon || "")}</span><b>${esc(o.titel)}</b>
        <span class="ab-zahl">${o.stimmen != null ? `${a.gesamt ? Math.round((o.stimmen / a.gesamt) * 100) : 0} % · ${o.stimmen}` : ""}${a.meine === o.id ? " ✓" : ""}</span>
        <small>${esc(o.text || "")}</small></button>`).join("")}</div>
      <div class="abst-fuss">${a.meine ? `✓ Deine Stimme zählt. ${a.gesamt} Stimmen insgesamt – antippen, um zu wechseln.` : "Tippe eine Option an, um abzustimmen."}</div>`;
    $$("[data-wahl]", k).forEach((b) => (b.onclick = () => { Ton.klick?.(); GN.socket.emit("abstimmen", { code: GN.spielstandCode?.(), wahl: b.dataset.wahl }); }));
  }

  GN.abstimmungZeigen = (box) => {
    if (!box || $("#abstKarte", box)) return;
    const k = document.createElement("section");
    k.id = "abstKarte"; k.className = "abst-karte"; k.hidden = true;
    box.appendChild(k);
    GN.socket.emit("abstimmungHolen", { code: GN.spielstandCode?.() });
  };
  GN.socket.on("abstimmung", (a) => { const k = $("#abstKarte"); if (k && a) zeichnen(k, a); });
})();
