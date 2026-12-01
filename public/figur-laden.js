// =============================================================
//  SpielO-Laden – ein Reiter im Figürle-Editor (links die 3D-Figur, rechts der Laden):
//  Teil antippen = sofort anprobieren, dann kaufen. Oben das Tagesangebot (3 Teile −20 %, täglich neu).
//  Katalog + Preise: figur-teile.js (T.LADEN, T.angebote); Preis, Abbuchung und Besitz rechnet nur der Server („kaufen“).
// =============================================================
(() => {
  const { $$, esc } = GN, F = GN.figur, T = F.T;
  const SEL = { gewoehnlich: "Gewöhnlich", selten: "Selten", episch: "Episch", legendaer: "Legendär" };
  const KAT = [["heute", "🔥 Heute"], ["hut", "🎩 Hüte"], ["brille", "👓 Brillen"], ["extra", "✨ Extras"], ["oberteil", "👕 Oberteile"], ["schuhe", "👟 Schuhe"], ["titel", "🏷️ Titel"]];
  const KOPFTEIL = (a) => a.kat === "hut" || a.kat === "brille" || ["kopfhoerer", "heiligenschein"].includes(a.id);
  const zahl = (n) => GN.ayris.zeichen(n);
  const bisMorgen = () => { const j = new Date(), b = new Date(j.toLocaleString("en-US", { timeZone: "Europe/Berlin" })); return Math.max(1, 24 - b.getHours()); };

  const karte = (a, { f, besitz, anprobe }) => {
    const hat = besitz.has(a.kat + ":" + a.id), probe = a.kat !== "titel" && f[a.kat] === a.id && !hat;
    const bild = a.kat === "titel" ? `<div class="ld-titel">„${esc(a.name)}“</div>` : F.html({ ...f, [a.kat]: a.id }, { art: KOPFTEIL(a) ? "kopf" : "ganz", px: KOPFTEIL(a) ? 76 : 60 });
    return `<div class="ld-karte ${a.selten} ${hat ? "hat" : ""} ${probe ? "probe" : ""}" data-probe="${a.kat}:${a.id}" role="button" tabindex="0" title="${a.kat === "titel" ? "" : "Antippen zum Anprobieren"}">
      ${a.alt ? '<i class="ld-rabatt">−20 %</i>' : ""}<div class="ld-bild">${bild}</div><b>${esc(a.name)}</b><small class="ld-sel">${SEL[a.selten]}</small>
      ${hat ? '<span class="ld-hat">✓ Im Besitz</span>' : `<button class="btn klein ld-kauf" data-kauf="${a.kat}:${a.id}" ${GN.ayris.konto() >= a.preis ? "" : "disabled"}>${a.alt ? `<s>${zahl(a.alt)}</s> ` : ""}${zahl(a.preis)}</button>`}
      ${probe ? '<em class="ld-probe">Anprobiert</em>' : ""}</div>`;
  };

  GN.laden = {
    // Kopfzeile + Reiter des Ladens (im Editor anstelle der Kategorien)
    kopf(box, ladenKat, wechseln) {
      const besitz = GN.figurBesitz(), hab = T.LADEN.filter((a) => besitz.has(a.kat + ":" + a.id)).length;
      box.innerHTML = `<div class="ld-kopf"><b data-ayris>${zahl(GN.ayris.konto())}</b><span>Gesammelt ${hab} / ${T.LADEN.length}</span></div>
        <div class="ld-reiter">${KAT.map(([id, t]) => `<button data-lk="${id}" class="${id === ladenKat ? "aktiv" : ""}">${t}</button>`).join("")}</div>`;
      $$("[data-lk]", box).forEach((b) => (b.onclick = () => { Ton.klick(); GN.speicher("ladenKat", b.dataset.lk); wechseln(b.dataset.lk); }));
    },
    // Raster (oder Tagesangebot) zeichnen; anprobe(kat, id) zieht das Teil im Editor an
    raster(box, ladenKat, { f, anprobe, gekauft }) {
      const besitz = GN.figurBesitz(), heute = T.angebote(T.berlinTag(), besitz);
      box.className = "fe-kacheln ld";
      const ctx = { f, besitz };
      if (ladenKat === "heute") {
        box.innerHTML = `<div class="ld-held"><div class="ld-held-kopf"><b>🔥 Tagesangebot</b><small>Neue Teile in ${bisMorgen()} Std.</small></div>
          ${heute.length ? `<div class="ld-raster gross">${heute.map((a) => karte(a, ctx)).join("")}</div>` : '<p class="leise">Du hast schon alles aus dem Angebot – stark!</p>'}</div>
          <p class="leise klein-text">Nur Spielgeld: Ayris verdienst du mit Partien, dem Tagesbonus und Wochen-Aufgaben. Feste Preise, keine Zufallskisten.</p>`;
      } else {
        const preis = new Map(heute.map((a) => [a.kat + ":" + a.id, a]));
        box.innerHTML = `<div class="ld-raster">${T.LADEN.filter((a) => a.kat === ladenKat).map((a) => karte(preis.get(a.kat + ":" + a.id) || a, ctx)).join("")}</div>`;
      }
      $$("[data-probe]", box).forEach((k) => (k.onclick = (ev) => {
        if (ev.target.closest("[data-kauf]")) return;
        const [kat, id] = k.dataset.probe.split(":");
        if (kat === "titel") return GN.toast("🏷️ Titel trägst du im Profil neben deinem Namen.");
        Ton.klick(); anprobe(kat, id);
      }));
      $$("[data-kauf]", box).forEach((b) => (b.onclick = () => { b.disabled = true; GN.laden.kaufen(...b.dataset.kauf.split(":")).then((r) => r && gekauft(r)); }));
    },
    kaufen(kat, id) {
      return new Promise((ok) => {
        const t = setTimeout(() => { GN.socket.off("kaufErgebnis", antwort); GN.toast("Keine Antwort vom Server."); ok(null); }, 7000);
        const antwort = (r) => {
          clearTimeout(t);
          if (r.ayris) GN.ayris.uebernehmen(r.ayris);
          if (r.inventar) GN.figurBesitzSetzen(r.inventar, GN.adventStand());
          if (!r.ok) { Ton.falsch?.(); GN.toast(r.grund || "Das hat nicht geklappt."); return ok(null); }
          Ton.gewinnChips?.() || Ton.chip?.(); GN.toast(`🛍️ ${r.name} gehört jetzt dir!`, "ok"); GN.sichernSpaeter?.();
          ok(r);
        };
        GN.socket.once("kaufErgebnis", antwort);
        GN.socket.emit("kaufen", { code: GN.spielstandCode?.(), kat, id });
      });
    },
  };
  // Einstieg von außen (Profil, Startseite, gesperrte Kacheln): Editor direkt im Laden öffnen
  GN.ladenFenster = () => { GN.ayris.holen(); return GN.figurEditor({ laden: true }); };
})();
