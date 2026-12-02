// =============================================================
//  Figürle: Editor, Besitz, Abgleich mit dem Raum, Profil-Reiter, Startseiten-Hinweis
//  - Editor: große drehbare 3D-Figur + Kacheln mit echten Vorschaubildern (Kopf oder ganze Figur mit der jeweiligen Option)
//  - Besitz (Adventskalender usw.) liegt auf dem Server; hier nur eine Kopie zum Anzeigen (GN.speicher "figurBesitz")
//  - Die gespeicherte Figur steht im Spielstand (GN.speicher "figur") und wird im Raum an alle geschickt (Server prüft)
// =============================================================
(() => {
  const F = GN.figur, T = F.T, { $, $$, esc } = GN;
  const TITEL = T.TITEL;
  const ICON = { hut: "🎅", extra: "🧣", oberteil: "🧥", brille: "👓", schuhe: "🥾", bart: "🎅", augen: "⭐", geste: "🎬", titel: "🏷️" };
  GN.figurIcon = ICON;

  // ---------- Besitz ----------
  const besitzLesen = () => { try { return JSON.parse(GN.speicher("figurBesitz") || "{}") || {}; } catch { return {}; } };
  GN.figurBesitz = () => new Set(GN.gott ? T.ADVENT.map((a) => a.kat + ":" + a.id) : besitzLesen().inventar || []);
  GN.figurBesitzSetzen = (inventar, advent) => { GN.speicher("figurBesitz", JSON.stringify({ inventar: Array.isArray(inventar) ? inventar : [], advent: advent && typeof advent === "object" ? advent : {} })); };
  GN.adventStand = () => besitzLesen().advent || {};
  GN.adventTitel = () => (besitzLesen().inventar || []).filter((k) => k.startsWith("titel:")).map((k) => TITEL[k.slice(6)]).filter(Boolean);
  GN.eigeneFigur = () => { try { const f = JSON.parse(GN.speicher("figur") || "null"); return f ? T.pruefen(f, GN.figurBesitz()) : null; } catch { return null; } };

  // ---------- Abgleich mit dem Raum ----------
  GN.figurSenden = () => { if (GN.figurAn?.()) GN.socket.emit("figurSetzen", { code: GN.spielstandCode?.(), figur: GN.eigeneFigur() }); };
  GN.socket.on("beigetreten", () => setTimeout(GN.figurSenden, 150));
  GN.figurGeaendert = () => { GN.figurSenden(); GN.sichernSpaeter?.(); };
  GN.socket.on("connect", () => { const c = GN.spielstandCode?.(); if (c && GN.figurAn?.()) GN.socket.emit("adventStand", { code: c }); });
  GN.socket.on("adventStand", (r) => { if (r) GN.figurBesitzSetzen(r.inventar, r.advent); });
  GN.figurSpeichern = (f) => { GN.speicher("figur", JSON.stringify(T.pruefen(f, GN.figurBesitz()))); GN.figurGeaendert(); };

  // ---------- Editor ----------
  const GRUPPE_ANSICHT = { koerper: "ganz", gesicht: "kopf", haar: "kopf", kleidung: "ganz", extras: "ganz" };
  const KAT_ART = { kopf: "kopf", statur: "ganz", augen: "kopf", brauen: "kopf", nase: "kopf", mund: "kopf", frisur: "kopf", bart: "kopf", brille: "kopf", hut: "kopf", extra: "ganz", oberteil: "ganz", hose: "ganz", schuhe: "ganz" };
  const KAT_FOKUS = { haut: "ganz", kopf: "kopf", statur: "ganz", augen: "kopf", augenfarbe: "kopf", brauen: "kopf", nase: "kopf", mund: "kopf", frisur: "kopf", haarfarbe: "kopf", bart: "kopf", brille: "kopf", hut: "kopf", hutfarbe: "kopf" };

  GN.figurEditor = async (opt = {}) => {
    if (!F.webglDa()) return GN.toast("Dein Gerät kann die 3D-Figur leider nicht zeigen.");
    let d = $("#figurFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "figurFenster"; d.className = "fenster figur-fenster"; document.body.appendChild(d); }
    let besitz = GN.figurBesitz();
    let f = GN.eigeneFigur() || T.zufall(besitz);
    const verlauf = [];
    let gruppe = opt.laden ? "laden" : "koerper", kat = "haut", ctl = null, ladenKat = GN.speicher("ladenKat") || "heute";
    d.innerHTML = `
      <div class="fenster-kopf"><h2>🧍 Dein Figürle</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fe-inhalt">
        <div class="fe-links">
          <div class="fe-buehne" id="feBuehne"><span class="leise">Lädt …</span></div>
          <div class="fe-aktionen"><button class="btn zweit klein" id="feZufall">🎲 Zufall</button><button class="btn zweit klein" id="feZurueck">↩️ Zurück</button><button class="btn zweit klein" id="feDrehen">🔄 Drehen</button></div>
          <div class="fe-gesten" id="feGesten"></div>
        </div>
        <div class="fe-rechts">
          <details class="fe-start"><summary>🎁 Startfiguren</summary><div class="fe-startreihe" id="feStart"></div></details>
          <div class="fe-gruppen" id="feGruppen" role="tablist"></div>
          <div class="fe-kategorien" id="feKategorien"></div>
          <div class="fe-kacheln" id="feKacheln"></div>
        </div>
      </div>
      <div class="fe-fuss"><button class="btn" id="feFertig">✅ Fertig</button><button class="btn zweit" id="feAbbruch">Abbrechen</button></div>`;
    const aendern = (k, id) => { verlauf.push(JSON.stringify(f)); if (verlauf.length > 40) verlauf.shift(); f = { ...f, [k]: id }; ctl?.setze(f); ctl?.fokus(KAT_FOKUS[k] || "ganz"); kacheln(); };
    function gruppenZeichnen() {
      $("#feGruppen", d).innerHTML = [...T.GRUPPEN, ["laden", "🛍️ Laden"]].map(([id, t]) => `<button role="tab" data-g="${id}" aria-selected="${id === gruppe}" class="${id === gruppe ? "aktiv" : ""}">${t}</button>`).join("");
      $$("[data-g]", d).forEach((b) => (b.onclick = () => { Ton.klick(); gruppe = b.dataset.g; kat = T.KATEGORIEN.find((k) => k.gruppe === gruppe)?.id || kat; ctl?.fokus(gruppe === "laden" ? "ganz" : KAT_FOKUS[kat] || "ganz"); gruppenZeichnen(); kacheln(); }));
      if (gruppe === "laden") return GN.laden.kopf($("#feKategorien", d), ladenKat, (lk) => { ladenKat = lk; gruppenZeichnen(); kacheln(); });
      $("#feKategorien", d).innerHTML = T.KATEGORIEN.filter((k) => k.gruppe === gruppe).map((k) => `<button data-k="${k.id}" class="${k.id === kat ? "aktiv" : ""}">${k.icon} ${k.titel}</button>`).join("");
      $$("[data-k]", d).forEach((b) => (b.onclick = () => { Ton.klick(); kat = b.dataset.k; ctl?.fokus(KAT_FOKUS[kat] || "ganz"); gruppenZeichnen(); kacheln(); }));
    }
    function kacheln() {
      if (gruppe === "laden") return GN.laden.raster($("#feKacheln", d), ladenKat, {
        f, anprobe: (k, id) => { aendern(k, id); ctl?.fokus(["hut", "brille"].includes(k) ? "kopf" : "ganz"); ctl?.geste("winken"); },
        gekauft: () => { besitz = GN.figurBesitz(); ctl?.geste("jubeln"); gruppenZeichnen(); kacheln(); },
      });
      const k = T.KATEGORIEN.find((x) => x.id === kat), box = $("#feKacheln", d);
      if (k.typ === "farbe") {
        box.className = "fe-kacheln farben";
        box.innerHTML = T.FARBEN[k.farben].map(([name, hex], i) => `<button class="fe-farbe ${f[k.id] === String(i) ? "aktiv" : ""}" data-id="${i}" title="${esc(name)}" aria-label="${esc(name)}" style="--c:${hex}"></button>`).join("");
      } else {
        box.className = "fe-kacheln";
        const art = KAT_ART[k.id] || "kopf", px = art === "kopf" ? 62 : 52;
        box.innerHTML = T.TEILE[k.id].filter((t) => !t.advent || T.frei(k.id, t, besitz)).map((t) => { // ungeöffnete Kalender-Teile bleiben unsichtbar
          const frei = T.frei(k.id, t, besitz);
          return `<button class="fe-kachel ${f[k.id] === t.id ? "aktiv" : ""} ${frei ? "" : "gesperrt"}" data-id="${esc(t.id)}" ${frei ? "" : t.laden ? 'data-laden="1"' : `data-tuer="${t.advent || 0}"`}>
            ${F.html({ ...f, [k.id]: frei ? t.id : T.STANDARD[k.id] }, { art, px, klasse: frei ? "" : "grau" })}<span>${esc(t.name)}</span>${frei ? "" : t.laden ? '<i class="fe-schloss">🛍️ Laden</i>' : `<i class="fe-schloss">🔒 Tür ${t.advent || "?"}</i>`}${t.selten === "legendaer" ? '<b class="fe-legende">Legendär</b>' : ""}</button>`;
        }).join("");
      }
      $$("[data-id]", box).forEach((b) => (b.onclick = () => {
        if (b.dataset.laden) { Ton.klick(); gruppe = "laden"; ladenKat = k.id; gruppenZeichnen(); return kacheln(); }
        if (b.dataset.tuer !== undefined) { Ton.falsch?.(); return GN.toast(`🎄 Das gibt es nur im Adventskalender (Tür ${b.dataset.tuer})`); }
        Ton.klick(); aendern(k.id, b.dataset.id);
      }));
    }
    function gestenZeichnen() {
      $("#feGesten", d).innerHTML = F.GESTEN.filter(([id]) => !T.ADVENT.some((a) => a.kat === "geste" && a.id === id) || besitz.has("geste:" + id)).map(([id, name]) => {
        const adv = T.ADVENT.find((a) => a.kat === "geste" && a.id === id), frei = !adv || besitz.has("geste:" + id);
        return `<button class="${frei ? "" : "gesperrt"}" data-geste="${id}" ${frei ? "" : "disabled"} title="${frei ? "" : "Aus dem Adventskalender"}">${esc(name)}${frei ? "" : " 🔒"}</button>`;
      }).join("");
      $$("[data-geste]", d).forEach((b) => (b.onclick = () => { Ton.klick(); ctl?.geste(b.dataset.geste); }));
    }
    function startfiguren() {
      $("#feStart", d).innerHTML = T.START.map((s, i) => `<button data-s="${i}" aria-label="Startfigur ${i + 1}">${F.html(s, { art: "kopf", px: 48 })}</button>`).join("");
      $$("[data-s]", d).forEach((b) => (b.onclick = () => { Ton.klick(); verlauf.push(JSON.stringify(f)); f = { ...T.START[+b.dataset.s] }; ctl?.setze(f); kacheln(); }));
    }
    gruppenZeichnen(); kacheln(); gestenZeichnen(); startfiguren();
    $("#feZufall", d).onclick = () => { Ton.klick(); verlauf.push(JSON.stringify(f)); f = T.zufall(besitz); ctl?.setze(f); ctl?.geste("jubeln"); kacheln(); };
    $("#feZurueck", d).onclick = () => { const v = verlauf.pop(); if (!v) return GN.toast("Nichts mehr rückgängig zu machen."); Ton.klick(); f = JSON.parse(v); ctl?.setze(f); kacheln(); };
    $("#feDrehen", d).onclick = () => { Ton.klick(); ctl?.geste("tanzen", { fertig: null }); setTimeout(() => ctl?.geste("stehen"), 1800); };
    $("[data-zu]", d).onclick = () => d.close();
    $("#feAbbruch", d).onclick = () => d.close();
    $("#feFertig", d).onclick = () => {
      if (T.schluessel(T.pruefen(f, besitz)) !== T.schluessel(T.pruefen(f, { has: () => true }))) GN.toast("Nur Anprobiertes: nicht gekaufte Teile werden nicht übernommen.");
      GN.figurSpeichern(f); Ton.fanfare?.(); GN.fx?.funken?.($("#feFertig", d), { anzahl: 14 }); GN.toast("✅ Dein Figürle ist gespeichert!"); d.close(); if ($("#profilFenster")?.open) GN.profilOeffnen?.(); GN.startSeiteNeu?.(); };
    d.addEventListener("close", () => { ctl?.entsorgen(); ctl = null; }, { once: true });
    d.showModal();
    ctl = await F.ansicht($("#feBuehne", d), { figur: f, ausschnitt: KAT_FOKUS[kat] || "ganz" });
    $("#feBuehne .leise", d)?.remove();
    ctl.geste("winken");
  };

  // ---------- Profil-Reiter ----------
  GN.figurTabHtml = () => {
    const f = GN.eigeneFigur(), inv = (besitzLesen().inventar || []).map((k) => k.split(":")), geoeffnet = Object.keys(besitzLesen().advent || {}).length;
    const sammlung = inv.length ? inv.map(([kat, id]) => { const a = T.ADVENT.find((x) => x.kat === kat && x.id === id); return a ? `<span class="ft-stueck ${a.selten === "legendaer" ? "legendaer" : ""}">${ICON[kat] || "🎁"} ${esc(a.name)}</span>` : ""; }).join("") : '<span class="leise">Noch nichts gesammelt – schau in den Adventskalender!</span>';
    return `<div class="ft-karte">
        <div class="ft-bild">${f ? F.html(f, { art: "ganz", px: 150 }) : '<span class="ft-leer">🧍</span>'}</div>
        <div class="ft-text"><h3>Dein Figürle</h3>
          <p>${f ? "So sehen dich deine Mitspieler in den Lobbys." : "Du hast noch kein Figürle. Gestalte dein eigenes oder nimm eine Startfigur."}</p>
          <div class="ft-knoepfe"><button class="btn" id="ftEditor">✏️ ${f ? "Bearbeiten" : "Gestalten"}</button><button class="btn zweit" id="ftAdvent">🎄 Adventskalender</button><button class="btn zweit" id="ftLaden">🛍️ Laden</button></div></div></div>
      <h3>🎒 Sammlung <small>${geoeffnet} von 24 Türchen geöffnet</small></h3><div class="ft-sammlung">${sammlung}</div>
      <h3>🎁 Startfiguren</h3><div class="ft-startreihe">${T.START.map((s, i) => `<button data-ftstart="${i}" aria-label="Startfigur ${i + 1}">${F.html(s, { art: "kopf", px: 52 })}</button>`).join("")}</div>
      <p class="leise klein-text">Dein Figürle wird mit deinem Spielstand gesichert.</p>`;
  };
  GN.figurTabBinden = (d) => {
    $("#ftEditor", d)?.addEventListener("click", () => { Ton.klick(); d.close(); GN.figurEditor(); });
    $("#ftAdvent", d)?.addEventListener("click", () => { Ton.klick(); d.close(); GN.adventFenster?.(); });
    $("#ftLaden", d)?.addEventListener("click", () => { Ton.klick(); d.close(); GN.ladenFenster?.(); });
    $$("[data-ftstart]", d).forEach((b) => (b.onclick = () => { Ton.klick(); GN.figurSpeichern(T.START[+b.dataset.ftstart]); GN.toast("✅ Startfigur übernommen"); GN.profilOeffnen?.(); }));
  };
  // ---------- Lobby-Bühne: alle Figuren im Raum in EINEM 3D-Fenster (bleibt beim Neuzeichnen der Lobby erhalten) ----------
  let wirt = null, ctl = null, laedt = false, liste = [];
  const GESTEN_KNOEPFE = [["winken", "👋"], ["jubeln", "🎉"], ["nachdenken", "🤔"], ["daumen", "👍"], ["tanzen", "💃"], ["schlafen", "😴"]];
  const GESTEN_ADVENT = [["schneeball", "❄️"], ["auspacken", "🎁"], ["zittern", "🥶"], ["weihnachtstanz", "🎄"]];
  GN.figurBuehneZeigen = async (z) => {
    const platz = document.getElementById("figBuehnePlatz"); if (!platz) return;
    liste = GN.figurAn?.() && GN.figur.webglDa() ? z.spieler.map((s) => ({ id: s.id, figur: s.figur || GN.tierFigur(s) })).filter((x) => x.figur) : [];
    platz.hidden = !liste.length;
    if (!liste.length) return;
    if (!wirt) {
      wirt = document.createElement("div"); wirt.className = "fig-buehne";
      wirt.innerHTML = `<div class="fig-buehne-bild"></div><div class="fig-gesten"></div>`;
    }
    const knoepfe = [...GESTEN_KNOEPFE, ...GESTEN_ADVENT.filter(([n]) => GN.figurBesitz().has("geste:" + n))]; // Kalender-Gesten nur mit Besitz
    const gk = knoepfe.map(([n]) => n).join();
    if (wirt.dataset.gk !== gk) {
      wirt.dataset.gk = gk;
      wirt.querySelector(".fig-gesten").innerHTML = knoepfe.map(([n, e]) => `<button data-fgeste="${n}" aria-label="${n}" title="${n}">${e}</button>`).join("");
      wirt.querySelectorAll("[data-fgeste]").forEach((b) => (b.onclick = () => { Ton.klick?.(); GN.socket.emit("figurGeste", { name: b.dataset.fgeste, code: GN.spielstandCode?.() }); }));
    }
    platz.appendChild(wirt);
    wirt.querySelector(".fig-gesten").hidden = !z.spieler.some((s) => s.id === GN.ich && s.figur);
    if (!ctl && !laedt) {
      laedt = true;
      const mein = wirt;
      try {
        const c = await GN.figur.buehne(mein.querySelector(".fig-buehne-bild"));
        const weg = c.entsorgen; c.entsorgen = () => { weg(); if (ctl === c) { ctl = null; wirt = null; } };
        ctl = c;
      } catch { /* ohne WebGL bleibt es bei den Vorschaubildern */ }
      laedt = false;
    }
    ctl?.setze(liste);
  };
  GN.socket.on("figurGeste", (x) => ctl?.geste(x.id, x.name));
})();
