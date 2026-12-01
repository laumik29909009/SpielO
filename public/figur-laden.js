// =============================================================
//  SpielO-Laden: Figürle-Teile und Titel für Ayris (Д) kaufen. Feste Preise, keine Zufallskisten.
//  Katalog + Preise stehen in figur-teile.js (T.LADEN); den Besitz schreibt nur der Server („kaufen“).
// =============================================================
(() => {
  const { $, $$, esc } = GN, F = GN.figur, T = F.T;
  const SEL = { gewoehnlich: "Gewöhnlich", selten: "Selten", episch: "Episch", legendaer: "Legendär" };
  const KAT = { hut: "🎩 Kopfbedeckung", brille: "👓 Brillen", extra: "✨ Extras", oberteil: "👕 Oberteile", schuhe: "👟 Schuhe", titel: "🏷️ Titel" };
  const KOPFTEIL = (a) => a.kat === "hut" || a.kat === "brille" || ["kopfhoerer", "heiligenschein"].includes(a.id);
  const zahl = (n) => GN.ayris.zeichen(n);

  GN.ladenFenster = () => {
    let d = $("#ladenFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "ladenFenster"; d.className = "fenster laden-fenster"; document.body.appendChild(d); d.addEventListener("click", (ev) => { if (ev.target === d) d.close(); }); }
    const zeichnen = () => {
      const inv = new Set(GN.figurBesitz()), konto = GN.ayris.konto(), basis = GN.eigeneFigur() || T.START[0];
      const hab = T.LADEN.filter((a) => inv.has(a.kat + ":" + a.id)).length;
      d.innerHTML = `<div class="fenster-kopf"><h2>🛍️ SpielO-Laden</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
        <div class="fenster-inhalt"><p class="ld-kopf"><b>${zahl(konto)}</b><span>Gesammelt: ${hab} von ${T.LADEN.length}</span></p>
        <p class="leise klein-text">Nur Spielgeld, nichts kostet echtes Geld. Feste Preise – Neues kommt regelmäßig dazu.</p>
        ${Object.entries(KAT).map(([kat, titel]) => `<h3>${titel}</h3><div class="ld-raster">${T.LADEN.filter((a) => a.kat === kat).map((a) => {
          const hat = inv.has(a.kat + ":" + a.id), bild = a.kat === "titel" ? `<div class="ld-titel">„${esc(a.name)}“</div>` : F.html({ ...basis, [a.kat]: a.id }, { art: KOPFTEIL(a) ? "kopf" : "ganz", px: KOPFTEIL(a) ? 84 : 66 });
          return `<div class="ld-karte ${a.selten} ${hat ? "hat" : ""}"><div class="ld-bild">${bild}</div><b>${esc(a.name)}</b><small>${SEL[a.selten]}</small>
            ${hat ? (a.kat === "titel" ? '<span class="ld-hat">✓ Besitzt</span>' : `<button class="btn zweit klein" data-an="${a.kat}:${a.id}">Anziehen</button>`)
              : `<button class="btn klein" data-kauf="${a.kat}:${a.id}" ${konto >= a.preis ? "" : "disabled"}>${zahl(a.preis)}</button>`}</div>`;
        }).join("")}</div>`).join("")}</div>`;
      $("[data-zu]", d).onclick = () => d.close();
      $$("[data-kauf]", d).forEach((b) => (b.onclick = () => kaufen(...b.dataset.kauf.split(":"))));
      $$("[data-an]", d).forEach((b) => (b.onclick = () => { const [kat, id] = b.dataset.an.split(":"); Ton.klick(); GN.figurSpeichern({ ...(GN.eigeneFigur() || T.START[0]), [kat]: id }); GN.toast("✅ Angezogen"); }));
    };
    const kaufen = (kat, id) => {
      const t = setTimeout(() => { GN.socket.off("kaufErgebnis", antwort); GN.toast("Keine Antwort vom Server."); }, 7000);
      const antwort = (r) => {
        clearTimeout(t);
        if (!r.ok) { Ton.falsch?.(); if (r.inventar) GN.figurBesitzSetzen(r.inventar, GN.adventStand()); GN.toast(r.grund || "Das hat nicht geklappt."); return zeichnen(); }
        GN.ayris.plus(-r.preis); GN.figurBesitzSetzen(r.inventar, GN.adventStand()); GN.sichernSpaeter?.();
        Ton.gewinnChips?.() || Ton.chip?.(); GN.toast(`🛍️ ${r.name} gekauft`); zeichnen();
      };
      GN.socket.once("kaufErgebnis", antwort);
      GN.socket.emit("kaufen", { code: GN.spielstandCode?.(), kat, id, konto: GN.ayris.konto() });
    };
    zeichnen();
    if (!d.open) d.showModal();
  };
})();
