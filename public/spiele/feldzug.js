// =============================================================
//  Feldzug – Browser-Teil (2D-Karte aus Sechsecken)
//  Antippen: Verstärken = eigenes Gebiet antippen · Angriff = eigenes Gebiet, dann Nachbar ·
//  Verschieben = eigenes Gebiet, dann verbundenes eigenes Gebiet.
// =============================================================
(() => {
  const { $, $$, esc } = GN;
  const app = GN.app;
  const M = () => GN.meta.spiele.feldzug || {};
  const R = 10, W = Math.sqrt(3) * R;
  const geo = {}; // Karten-Geometrie (einmal pro Karte berechnet)
  let sel = null, ziel = null, menge = 1, zoom = 1, mission = null, kampfNr = 0, meldNr = 0, letzteZugNr = 0;
  let zeitEnde = 0, phaseSeit = 0, phaseKey = ""; // Zeitbalken nur bei neuer Frist neu starten · Schutz vor Doppelklick beim Phasenwechsel
  let karte3d = null, mit3d = false; // 3D-Diorama (feldzug-3d.js), Rückfall: 2D-Karte
  GN.feldzugKarte3d = () => karte3d; // für Tests

  // ---------- Siegchance: exakt aus allen Würfelausgängen (wie der Server würfelt) ----------
  const AUSGANG = {};
  function ausgang(na, nv) {
    const key = na + "," + nv;
    if (AUSGANG[key]) return AUSGANG[key];
    const zaehler = {}, n = na + nv, gesamt = 6 ** n;
    for (let i = 0; i < gesamt; i++) {
      const w = []; let x = i;
      for (let j = 0; j < n; j++) { w.push((x % 6) + 1); x = Math.floor(x / 6); }
      const a = w.slice(0, na).sort((p, q) => q - p), v = w.slice(na).sort((p, q) => q - p);
      let la = 0, lv = 0;
      for (let j = 0; j < Math.min(na, nv); j++) a[j] > v[j] ? lv++ : la++;
      zaehler[la + "," + lv] = (zaehler[la + "," + lv] || 0) + 1;
    }
    return (AUSGANG[key] = Object.entries(zaehler).map(([k, c]) => { const [la, lv] = k.split(",").map(Number); return { la, lv, p: c / gesamt }; }));
  }
  const chanceMemo = new Map();
  // A = Truppen im Angriffsgebiet, V = Verteidiger; Blitz hört bei „halt“ Truppen auf
  function siegChance(A, V, halt = 1) {
    if (V <= 0) return 1;
    if (A <= Math.max(1, halt)) return 0;
    if (A > 160 || V > 160) return A - 1 > V * 1.3 ? 0.99 : A - 1 < V * 0.7 ? 0.01 : 0.5; // sehr große Heere: grobe Schätzung
    const key = A + "," + V + "," + halt;
    if (chanceMemo.has(key)) return chanceMemo.get(key);
    let p = 0;
    for (const o of ausgang(Math.min(3, A - 1), Math.min(2, V))) p += o.p * siegChance(A - o.la, V - o.lv, halt);
    chanceMemo.set(key, p);
    return p;
  }
  GN.feldzugChance = siegChance;
  const prozent = (p) => (p > 0.995 ? "> 99 %" : p < 0.005 ? "< 1 %" : Math.round(p * 100) + " %");
  const chanceKlasse = (p) => (p >= 0.7 ? "gut" : p >= 0.4 ? "mittel" : "schlecht");

  // Eigene Handkarten (geheim, kommen nur an mich)
  let meineKarten = [];
  GN.socket.on("feldzug:karten", (k) => { meineKarten = Array.isArray(k?.hand) ? k.hand : []; if (GN.zustand?.spiel === "feldzug" && $("#fzLeiste")) leiste(GN.zustand); });
  // Umriss-Karten (Weltkarte) werden bei Bedarf geladen und dann eingetragen
  const UMRISS = {};
  function umrissLaden(id) {
    if (UMRISS[id]) return UMRISS[id];
    return (UMRISS[id] = fetch(`/feldzug/${id}.json`).then((r) => r.json()).then((j) => {
      const k = (M().karten || []).find((x) => x.id === id);
      const m = Object.fromEntries(j.gebiete.map((g) => [g.id, g.umriss]));
      for (const g of k.gebiete) g.umriss = m[g.id];
      delete geo[id];
      // Vorschaubild in der Lobby nachtragen, Spiel neu aufbauen
      $$(`.fz-kartenwahl [data-wert="${id}"]`).forEach((b) => { if (!$("svg", b)) b.insertAdjacentHTML("afterbegin", kartenSvg(id, true)); });
      if (GN.zustand?.spiel === "feldzug" && GN.zustand.karte === id && /^fz-/.test(GN.ansicht || "")) { GN.ansicht = null; zeige(GN.zustand, null); }
      return k;
    }).catch(() => { delete UMRISS[id]; }));
  }

  GN.socket.on("feldzug:mission", (m) => { mission = m; const b = $("#fzMission"); if (b) b.classList.toggle("erfuellt", !!m?.erfuellt); });

  // ---------- Geometrie ----------
  const mitte = (r, c) => [W * (c + 0.5 * (r & 1)) + W / 2, 1.5 * R * r + R];
  const ecke = (x, y, i) => { const a = ((60 * i - 30) * Math.PI) / 180; return [x + R * Math.cos(a), y + R * Math.sin(a)]; };
  const RICHTUNG = { gerade: [[0, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0]], ungerade: [[0, 1], [1, 1], [1, 0], [0, -1], [-1, 0], [-1, 1]] };
  const f2 = (n) => n.toFixed(1);
  function geometrie(id) {
    if (geo[id]) return geo[id];
    const k = (M().karten || []).find((x) => x.id === id);
    if (!k) return null;
    if (k.form === "umriss") return umrissGeometrie(k);
    const zelle = {};
    for (const g of k.gebiete) for (const [r, c] of g.felder) zelle[`${r},${c}`] = g;
    const pfade = {}, grenzen = [], kontGrenzen = [], kueste = [];
    for (const g of k.gebiete) {
      let d = "";
      for (const [r, c] of g.felder) {
        const [x, y] = mitte(r, c);
        d += "M" + [0, 1, 2, 3, 4, 5].map((i) => ecke(x, y, i).map(f2).join(" ")).join("L") + "Z";
        RICHTUNG[r & 1 ? "ungerade" : "gerade"].forEach(([dr, dc], i) => {
          const n = zelle[`${r + dr},${c + dc}`];
          const [a, b] = [ecke(x, y, i), ecke(x, y, (i + 1) % 6)];
          const seg = `M${f2(a[0])} ${f2(a[1])}L${f2(b[0])} ${f2(b[1])}`;
          if (!n) kueste.push(seg);
          else if (n.id !== g.id && n.id > g.id) (n.kontinent !== g.kontinent ? kontGrenzen : grenzen).push(seg);
        });
      }
      pfade[g.id] = d;
    }
    const zentren = Object.fromEntries(k.gebiete.map((g) => { const [cx, ry] = g.mitte; return [g.id, [W * cx + W / 2, 1.5 * R * ry + R]]; }));
    const seewege = k.seewege.map(([a, b]) => {
      const [x1, y1] = zentren[a], [x2, y2] = zentren[b];
      const mx = (x1 + x2) / 2 + (y2 - y1) * 0.15, my = (y1 + y2) / 2 - (x2 - x1) * 0.15;
      return `M${f2(x1)} ${f2(y1)}Q${f2(mx)} ${f2(my)} ${f2(x2)} ${f2(y2)}`;
    });
    return (geo[id] = { k, pfade, grenzen: grenzen.join(""), kontGrenzen: kontGrenzen.join(""), kueste: kueste.join(""), zentren, seewege, breite: W * (k.breite + 0.5) + 4, hoehe: 1.5 * R * (k.hoehe - 1) + 2 * R + 4, byId: Object.fromEntries(k.gebiete.map((g) => [g.id, g])) });
  }
  // Weltkarte: echte Umrisse (Karten-Einheiten, 100 breit), Seewege über den Kartenrand hinweg
  function umrissGeometrie(k) {
    if (!k.gebiete[0]?.umriss) { umrissLaden(k.id); return null; }
    const pfade = Object.fromEntries(k.gebiete.map((g) => [g.id, g.umriss.map((r) => "M" + r.map((p) => p[0] + " " + p[1]).join("L") + "Z").join("")]));
    const zentren = Object.fromEntries(k.gebiete.map((g) => [g.id, g.mitte]));
    const seewege = k.seewege.map(([a, b]) => {
      let [x1, y1] = zentren[a], [x2, y2] = zentren[b];
      if (Math.abs(x1 - x2) > k.breite / 2) { // über den Rand (Alaska ↔ Fernost)
        if (x1 > x2) [x1, y1, x2, y2] = [x2, y2, x1, y1];
        const ym = (y1 + y2) / 2;
        return `M${f2(x1)} ${f2(y1)}L${f2(-1.5)} ${f2(ym)}M${f2(x2)} ${f2(y2)}L${f2(k.breite + 1.5)} ${f2(ym)}`;
      }
      const mx = (x1 + x2) / 2 + (y2 - y1) * 0.12, my = (y1 + y2) / 2 - (x2 - x1) * 0.12;
      return `M${f2(x1)} ${f2(y1)}Q${f2(mx)} ${f2(my)} ${f2(x2)} ${f2(y2)}`;
    });
    return (geo[k.id] = { k, umriss: true, skala: 0.25, pfade, grenzen: "", kontGrenzen: "", kueste: "", zentren, seewege, breite: k.breite + 4, hoehe: k.hoehe + 4, byId: Object.fromEntries(k.gebiete.map((g) => [g.id, g])) });
  }
  function kartenSvg(id, klein = false) {
    const g = geometrie(id);
    if (!g) return klein ? "" : `<div class="fz-laedt">Karte wird geladen …</div>`;
    const sk = g.skala || 1;
    return `<svg viewBox="-2 -2 ${f2(g.breite)} ${f2(g.hoehe)}" class="fz-svg ${klein ? "klein" : ""} ${g.umriss ? "umriss" : ""}" preserveAspectRatio="xMidYMid meet">
      <defs><pattern id="fzWellen${g.umriss ? "U" : ""}" width="${16 * sk}" height="${8 * sk}" patternUnits="userSpaceOnUse"><path d="M0 ${4 * sk} Q${4 * sk} ${sk} ${8 * sk} ${4 * sk} T${16 * sk} ${4 * sk}" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="${0.8 * sk}"/></pattern>
      <filter id="fzSchatten" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="1.4" stdDeviation="1.2" flood-color="#00131f" flood-opacity=".55"/></filter></defs>
      <rect x="-2" y="-2" width="${f2(g.breite)}" height="${f2(g.hoehe)}" fill="url(#fzWellen${g.umriss ? "U" : ""})"/>
      ${g.seewege.map((d) => `<path d="${d}" class="fz-seeweg"/>`).join("")}
      <g filter="url(#fzSchatten)">${Object.entries(g.pfade).map(([gid, d]) => `<path d="${d}" class="fz-gebiet" data-g="${gid}" data-kont="${g.byId[gid].kontinent}" style="--kont:${g.k.kontinente[g.byId[gid].kontinent].farbe}"/>`).join("")}</g>
      <path d="${g.grenzen}" class="fz-grenze"/><path d="${g.kontGrenzen}" class="fz-kontgrenze"/><path d="${g.kueste}" class="fz-kueste"/>
      ${klein ? "" : `<g class="fz-pfeile"></g>
      ${Object.entries(g.zentren).map(([gid, [x, y]]) => `<g class="fz-marke" data-m="${gid}" transform="translate(${f2(x)} ${f2(y)})${sk !== 1 ? ` scale(${sk})` : ""}"><text class="fz-name" y="-9">${esc(g.byId[gid].name)}</text><circle r="6.6"/><text class="fz-zahl" dy="2.4">0</text><text class="fz-sym" x="6" y="-4"></text></g>`).join("")}`}
    </svg>`;
  }

  // ---------- Lobby ----------
  function abschnitte(z, host) {
    const e = z.einstellungen, dis = host ? "" : "disabled";
    const k = (M().karten || []).find((x) => x.id === e.karte);
    const seg = (key, werte) => `<div class="segment">${werte.map(([w, t]) => `<button data-fz="${key}" data-wert="${w}" class="${String(e[key]) === String(w) ? "aktiv" : ""}" ${dis}>${t}</button>`).join("")}</div>`;
    return [
      {
        id: "karte", wichtig: true, breit: true, icon: "🗺️", titel: "Karte", info: k ? `${k.name} · ${k.gebiete.length} Gebiete` : "",
        html: `<div class="fz-kartenwahl">${(M().karten || []).map((x) => `<button data-fz="karte" data-wert="${x.id}" class="${x.id === e.karte ? "aktiv" : ""}" ${dis}>${kartenSvg(x.id, true)}<b>${esc(x.name)}</b><small>${esc(x.text)}</small></button>`).join("")}</div>${k?.quelle ? `<p class="leise klein-text">${esc(k.quelle)}</p>` : ""}`,
      },
      {
        id: "regeln", wichtig: true, icon: "⚔️", titel: "Regeln", info: `${{ welt: "🌍 Welteroberung", mission: "🎯 Geheime Mission", runden: `⏳ ${e.runden} Runden` }[e.ziel]} · ${e.bots ? e.bots + " Computer" : "ohne Computer"}`,
        html: `<div class="einstellungs-zeile">
          <div><div class="unter-titel">Siegziel</div>${seg("ziel", [["welt", "🌍 Alles erobern"], ["mission", "🎯 Mission"], ["runden", "⏳ Runden"]])}</div>
          ${e.ziel === "runden" ? `<div><div class="unter-titel">Runden</div>${seg("runden", [[6, "6"], [8, "8"], [12, "12"], [16, "16"], [20, "20"]])}</div>` : ""}
          <div><div class="unter-titel">Computer-Gegner</div>${seg("bots", [[0, "Keine"], [1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]])}</div>
          <div><div class="unter-titel">Startaufstellung</div>${seg("aufstellung", [["reihum", "🔄 Reihum (Original)"], ["frei", "✋ Alle gleichzeitig"], ["zufall", "🎲 Zufällig"]])}</div>
          <div><div class="unter-titel">Karten-Bonus</div>${seg("kartenBonus", [["steigend", "📈 Steigend"], ["fest", "📌 Fest"]])}</div>
          <div><div class="unter-titel">Zu zweit: neutrale Armee</div>${seg("neutral", [["true", "An"], ["false", "Aus"]])}</div>
          <div><div class="unter-titel">Zeit pro Zug</div>${seg("sekunden", [[60, "1 min"], [120, "2 min"], [180, "3 min"], [0, "∞"]])}</div>
        </div>
        <p class="leise klein-text">Wie im klassischen Brettspiel: Die Gebiete werden verteilt, dann setzt jeder reihum seine Starttruppen (zu zweit: 40, zu dritt 35, zu viert 30, zu fünft 25, zu sechst 20). Zug: Verstärken (Gebiete ÷ 3, mindestens 3, plus Bonus für ganze Kontinente, Karten tauschen) → Angreifen (bis 3 gegen 2 Würfel, Gleichstand hält der Verteidiger) → einmal Truppen verschieben. Wer erobert, zieht eine Gebietskarte; 3 gleiche oder 3 verschiedene bringen Truppen, +2 auf ein eigenes Gebiet der Karten. Ab 5 Karten musst du tauschen. Wer jemanden auslöscht, bekommt dessen Karten.</p>`,
      },
    ];
  }
  function binde(el) {
    // Weltkarte vorladen (für das Vorschaubild)
    for (const k of M().karten || []) if (k.form === "umriss") umrissLaden(k.id);
    $$("[data-fz]", el).forEach((b) => (b.onclick = () => {
      const k = b.dataset.fz, w = b.dataset.wert;
      GN.einstellungen({ [k]: ["bots", "runden", "sekunden"].includes(k) ? +w : k === "neutral" ? w === "true" : w });
    }));
  }

  // ---------- Spiel ----------
  const meins = (z, gid) => z.gebiete[gid]?.b === GN.ich;
  const farbe = (z, id) => z.farben?.[id] || "#888";
  // Farbsicht-Hilfe: jedes Reich hat zusätzlich ein eigenes Zeichen
  const ZEICHEN = ["●", "▲", "■", "◆", "★", "✚"];
  const zeichen = (z, id) => ZEICHEN[z.reihenfolge.indexOf(id)] || "";
  function zeige(z, vorher) {
    if (z.phase === "ende") {
      if (/podest/.test(GN.ansicht)) return;
      if (GN.ansicht !== "fz-ende") {
        if (GN.ansicht !== "fz-spiel" || !$(".fz-buehne")) aufbauen(z);
        if (GN.ansicht !== "fz-spiel") return;
        GN.ansicht = "fz-ende";
        karteAktualisieren(z);
        const s = GN.spieler(z.sieger);
        GN.fx?.knall?.(`🏆 ${esc(z.sieger === GN.ich ? "Du hast" : s.name + " hat")} gewonnen!`, 3, { welt: "Die ganze Karte erobert", mission: "Mission erfüllt", runden: "Die meisten Punkte nach dem Rundenlimit", limit: "Die meisten Punkte" }[z.grund] || "");
        if (z.missionenOffen) GN.ansage?.("🎯 " + Object.entries(z.missionenOffen).map(([id, t]) => `${esc(GN.spieler(id).name)}: ${esc(t)}`).join(" · "));
        setTimeout(() => GN.zustand?.phase === "ende" && GN.ansicht === "fz-ende" && GN.podest("fz-podest", { einheit: "Punkte" }), GN.ms ? GN.ms(4500) : 4500);
      }
      return;
    }
    if (GN.ansicht !== "fz-spiel" || !$(".fz-buehne")) aufbauen(z);
    if (GN.ansicht !== "fz-spiel") return; // Karte lädt noch
    if (z.dran !== vorher?.dran || z.phase !== vorher?.phase) { if (!(vorher && z.phase === "angriff" && vorher.phase === "nachruecken")) { sel = null; ziel = null; } }
    if (z.phase === "angriff" && sel && (!meins(z, sel) || z.gebiete[sel].t < 2)) { sel = null; ziel = null; }
    if (z.phase === "angriff" && ziel && meins(z, ziel)) ziel = null;
    karteAktualisieren(z);
    seite(z);
    leiste(z);
    effekte(z, vorher);
    const pk = z.phase + "|" + z.dran;
    if (pk !== phaseKey) { phaseKey = pk; phaseSeit = Date.now(); if (z.phase === "angriff" && z.dran === GN.ich && vorher?.phase === "verstaerken") GN.ansage?.("⚔️ <b>Angriffsphase</b> – tippe ein eigenes Gebiet, dann das Ziel"); }
    if (z.restMs > 0) {
      const ende = Date.now() + z.restMs;
      if (Math.abs(ende - zeitEnde) > 1500) { zeitEnde = ende; $("#timer").style.visibility = "visible"; GN.starteTimer(z.restMs, z.restMs, { tickAb: 10000, tonAus: () => GN.zustand?.dran !== GN.ich }); }
    } else { zeitEnde = 0; GN.stoppeTimer(); $("#timer").style.visibility = "hidden"; }
  }
  function aufbauen(z) {
    GN.ansicht = "fz-spiel";
    sel = ziel = null; kampfNr = z.kampf?.nr || 0; meldNr = z.meldung?.nr || 0;
    karte3d?.entsorgen(); karte3d = null;
    const kann3d = !!window.Feldzug3D?.moeglich();
    mit3d = kann3d && GN.speicher("fzAnsicht") !== "2d";
    const gm = geometrie(z.karte);
    if (!gm) { app.innerHTML = `<div class="fz-buehne"><div class="fz-laedt" style="min-height:50vh">🗺️ Karte wird geladen …</div></div>`; GN.ansicht = "fz-laden"; return; }
    app.innerHTML = `<div class="fz-buehne ${gm.umriss ? "welt" : ""}">
      <div class="timer" id="timer"><div class="timer-balken" id="timerBalken"></div></div><span class="timer-zahl versteckt" id="timerZahl"></span>
      <div class="fz-haupt">
        <div class="fz-karte-box ${mit3d ? "drei" : ""}"><div class="fz-karte" id="fzKarte" style="--zoom:${zoom}">${kartenSvg(z.karte)}</div>
          ${mit3d ? `<div class="fz-3d" id="fz3d" style="aspect-ratio:${(gm.breite / gm.hoehe).toFixed(3)}"><div class="fz-laedt">Karte wird aufgebaut …</div></div>` : ""}
          <div class="fz-zoom"><button class="icon-btn klein" id="fzPlus" aria-label="Vergrößern">＋</button><button class="icon-btn klein" id="fzMinus" aria-label="Verkleinern">－</button>
            ${kann3d ? `<button class="icon-btn klein fz-ansicht" id="fzAnsicht" title="${mit3d ? "Flache Karte (2D)" : "3D-Karte"}" aria-label="${mit3d ? "Flache Karte zeigen" : "3D-Karte zeigen"}">${mit3d ? "2D" : "3D"}</button>` : ""}</div>
          <div class="fz-wuerfel" id="fzWuerfel" hidden></div></div>
        <aside class="fz-seite" id="fzSeite"></aside>
      </div>
      <div class="fz-leiste" id="fzLeiste"></div>
    </div>`;
    $$(".fz-gebiet", app).forEach((p) => (p.onclick = () => tippen(p.dataset.g)));
    $$(".fz-marke", app).forEach((p) => (p.onclick = () => tippen(p.dataset.m)));
    $("#fzPlus").onclick = () => { if (karte3d) return karte3d.zoomen(1.3); zoom = Math.min(3, zoom + 0.5); $("#fzKarte").style.setProperty("--zoom", zoom); };
    $("#fzMinus").onclick = () => { if (karte3d) return karte3d.zoomen(1 / 1.3); zoom = Math.max(1, zoom - 0.5); $("#fzKarte").style.setProperty("--zoom", zoom); };
    $("#fzAnsicht")?.addEventListener("click", () => { Ton.klick(); GN.speicher("fzAnsicht", mit3d ? "2d" : "3d"); aufbauen(GN.zustand); zeige(GN.zustand, null); });
    if (mit3d) {
      Feldzug3D.einhaengen($("#fz3d"), gm.k, { tippen }).then((k) => {
        if (!$("#fz3d")) return k.entsorgen();
        $(".fz-laedt", $("#fz3d"))?.remove();
        karte3d = k;
        karteAktualisieren(GN.zustand);
      }).catch((err) => {
        console.warn("Feldzug 3D nicht verfügbar:", err);
        mit3d = false; $(".fz-karte-box")?.classList.remove("drei"); $("#fz3d")?.remove();
      });
    }
    if (z.ziel === "mission") GN.aktion("mission");
    GN.aktion("karten");
  }
  function erreichbarVon(z, von) {
    const g = geometrie(z.karte), offen = [von], gesehen = new Set([von]), l = new Set();
    while (offen.length) { const x = offen.pop(); for (const n of g.byId[x].nachbarn) if (!gesehen.has(n) && meins(z, n)) { gesehen.add(n); offen.push(n); l.add(n); } }
    return l;
  }
  function karteAktualisieren(z) {
    const g = geometrie(z.karte);
    const ich = GN.ich, dran = z.dran === ich;
    const angreifbar = new Set(), erreichbar = new Set();
    if (dran && sel && z.phase === "angriff" && z.gebiete[sel].t >= 2) for (const n of g.byId[sel].nachbarn) if (!meins(z, n)) angreifbar.add(n);
    if (dran && sel && (z.phase === "verschieben" || z.phase === "angriff")) for (const n of erreichbarVon(z, sel)) erreichbar.add(n);
    const waehlbar = new Set();
    for (const p of $$(".fz-gebiet", app)) {
      const gid = p.dataset.g, x = z.gebiete[gid];
      p.style.setProperty("--besitzer", farbe(z, x.b));
      p.classList.toggle("sel", gid === sel);
      p.classList.toggle("ziel", gid === ziel);
      p.classList.toggle("angreifbar", angreifbar.has(gid));
      p.classList.toggle("erreichbar", z.phase === "verschieben" && erreichbar.has(gid));
      p.classList.toggle("meins", x.b === ich);
      const auf = z.phase === "aufstellen" && x.b === ich && (z.aufstellung?.offen?.[ich] || 0) > 0 && (z.aufstellung.art === "frei" || dran);
      const w = auf || dran && ((z.phase === "verstaerken" && x.b === ich) || (z.phase === "angriff" && x.b === ich && x.t >= 2) || (z.phase === "verschieben" && x.b === ich && x.t >= 2));
      p.classList.toggle("waehlbar", w);
      if (w) waehlbar.add(gid);
    }
    karte3d?.aktualisieren(z, { sel, ziel, angreifbar, erreichbar: z.phase === "verschieben" ? erreichbar : new Set(), waehlbar, farben: z.farben || {},
      dimmen: dran && !sel && (z.phase === "angriff" || z.phase === "verschieben" || z.phase === "verstaerken") });
    for (const m of $$(".fz-marke", app)) {
      const gid = m.dataset.m, x = z.gebiete[gid];
      const zahl = $(".fz-zahl", m);
      if (zahl.textContent !== String(x.t)) {
        zahl.textContent = x.t; m.classList.remove("zuck"); void m.getBBox; requestAnimationFrame(() => m.classList.add("zuck"));
        const stellen = String(x.t).length;
        $("circle", m).setAttribute("r", stellen >= 3 ? 8.4 : 6.6);
        zahl.style.fontSize = stellen >= 3 ? "6px" : "";
      }
      $("circle", m).style.fill = farbe(z, x.b);
      const sym = $(".fz-sym", m);
      if (sym.textContent !== zeichen(z, x.b)) sym.textContent = zeichen(z, x.b);
      m.classList.toggle("sel", gid === sel || gid === ziel);
    }
  }
  function seite(z) {
    const ich = GN.ich;
    const reihen = z.reihenfolge.map((id) => {
      const s = GN.spieler(id), raus = z.raus.includes(id);
      const gebiete = Object.values(z.gebiete).filter((x) => x.b === id).length;
      return `<div class="fz-sp ${id === z.dran ? "dran" : ""} ${raus ? "raus" : ""} ${id === ich ? "ich" : ""}" style="--f:${farbe(z, id)}">
        <i></i><span><em class="fz-sp-sym">${zeichen(z, id)}</em>${GN.av(s)} ${esc(id === ich ? "Du" : s.name)}${z.vertreten?.includes(id) ? " 🤖" : ""}</span>
        <small>${raus ? "💀 ausgeschieden" : `🗺️ ${gebiete} · 🪖 ${z.truppen[id]} · 🃏 ${z.kartenAnzahl[id]} · +${z.verstaerkung[id]}`}</small></div>`;
    }).join("");
    const k = geometrie(z.karte).k;
    const konts = Object.entries(k.kontinente).map(([kid, kk]) => {
      const alle = k.gebiete.filter((g) => g.kontinent === kid);
      const besitzer = z.gebiete[alle[0].id].b;
      const komplett = alle.every((g) => z.gebiete[g.id].b === besitzer);
      return `<span style="--kont:${kk.farbe}" class="${komplett ? "komplett" : ""}" title="${komplett ? esc(GN.spieler(besitzer).name) : ""}"><i></i>${esc(kk.name)} <b>+${kk.bonus}</b>${komplett ? ` <em style="color:${farbe(z, besitzer)}">●</em>` : ""}</span>`;
    }).join("");
    const html = `<div class="fz-runde">Runde ${z.runde}${z.maxRunden ? ` / ${z.maxRunden}` : ""} ${z.ziel === "mission" ? `<button class="btn zweit klein" id="fzMission">🎯 Mission</button>` : ""}</div>
      <div class="fz-spieler">${reihen}</div>
      <div class="fz-konts">${konts}</div>`;
    const box = $("#fzSeite");
    if (box.dataset.html !== html) {
      box.dataset.html = html; box.innerHTML = html;
      $("#fzMission")?.addEventListener("click", () => { if (mission) GN.toast(`🎯 ${mission.text}${mission.erfuellt ? " ✓" : ""}`); else GN.aktion("mission"); });
      if (mission?.erfuellt) $("#fzMission")?.classList.add("erfuellt");
    }
  }
  function leiste(z) {
    const ich = GN.ich, dran = z.dran === ich;
    const g = geometrie(z.karte);
    const n = (id) => esc(g.byId[id]?.name || "");
    let html = "";
    const hand = meineKarten;
    if (z.phase === "aufstellen") {
      const a = z.aufstellung || {}, rest = a.offen?.[ich] || 0;
      const ichSetze = rest > 0 && (a.art === "frei" || dran);
      const wer = GN.spieler(z.dran);
      html = ichSetze
        ? `<div class="fz-info"><b class="fz-du">Startaufstellung:</b> Setze ${a.art === "frei" ? `deine Truppen (noch <b>${rest}</b>)` : `<b>1</b> Truppe (noch ${rest})`} – tippe auf deine Gebiete.</div>
           ${a.art === "frei" ? `<div class="fz-knoepfe"><div class="segment klein">${[[1, "+1"], [3, "+3"], [99, "Alle"]].map(([w, t]) => `<button data-menge="${w}" class="${menge === w ? "aktiv" : ""}">${t}</button>`).join("")}</div></div>` : ""}`
        : `<div class="fz-info">🏰 Startaufstellung${a.art === "frei" ? ` – warte auf die anderen${GN.wartePunkte()}` : `: ${GN.av(wer)} <b>${esc(wer.name)}</b> setzt${GN.wartePunkte()}`}${rest ? ` · du hast noch ${rest}` : ""}</div>`;
    } else if (!dran) {
      const s = GN.spieler(z.dran);
      const was = { verstaerken: "verstärkt", angriff: "greift an", nachruecken: "rückt nach", verschieben: "verschiebt Truppen" }[z.phase] || "ist dran";
      html = `<div class="fz-info"><span class="fz-punkt" style="background:${farbe(z, z.dran)}"></span>${GN.av(s)} <b>${esc(s.name)}</b> ${was}${GN.wartePunkte()}</div>`;
    } else if (z.phase === "verstaerken") {
      const muss = hand.length >= 5;
      html = `<div class="fz-info">${muss ? `<b class="fz-du">🃏 Du hast ${hand.length} Karten – tausch zuerst ein Set!</b>` : `<b class="fz-du">${z.pflichtTausch ? "Gegner ausgelöscht!" : "Du bist dran:"}</b> Setze <b>${z.reserve}</b> ${z.reserve === 1 ? "Truppe" : "Truppen"} – tippe auf deine Gebiete.`}</div>
        <div class="fz-knoepfe"><div class="segment klein">${[[1, "+1"], [3, "+3"], [99, "Alle"]].map(([w, t]) => `<button data-menge="${w}" class="${menge === w ? "aktiv" : ""}">${t}</button>`).join("")}</div>
        ${hand.length ? `<button class="btn ${hand.length >= 5 ? "" : "zweit"} klein" id="fzKarten">🃏 Karten (${hand.length})${hand.length >= 5 ? " – tauschen!" : ""}</button>` : ""}
        ${z.rueckgaengig ? '<button class="btn zweit klein" id="fzZurueck">↩ Rückgängig</button>' : ""}</div>`;
    } else if (z.phase === "angriff") {
      if (sel && ziel) {
        const a = z.gebiete[sel].t;
        const v = z.gebiete[ziel].t;
        const pAlle = siegChance(a, v), halb = Math.ceil(a / 2), pHalb = siegChance(a, v, halb);
        html = `<div class="fz-info">⚔️ <b>${n(sel)}</b> (${a}) greift <b>${n(ziel)}</b> (${v}) an
            <span class="fz-chance ${chanceKlasse(pAlle)}" title="Chance, das Gebiet mit Blitz zu erobern">Siegchance ${prozent(pAlle)}</span>
            <button class="fz-x" id="fzAbbruch" aria-label="Auswahl aufheben" title="Auswahl aufheben">✕</button></div>
          <div class="fz-knoepfe"><button class="btn" id="fzAngriff">🎲 <span class="lang">Einmal </span>würfeln<span class="lang"> (${Math.min(3, a - 1)} gegen ${Math.min(2, v)})</span></button>
            <button class="btn zweit" id="fzBlitz" title="Würfelt, bis erobert ist oder nur noch 1 Truppe steht">⚡ Blitz</button>
            ${a >= 4 ? `<button class="btn zweit" id="fzBlitzHalb" title="Hört auf, wenn nur noch ${halb} Truppen stehen (Chance ${prozent(pHalb)})">⚡ Bis ${halb}<span class="lang"> übrig</span></button>` : ""}</div>`;
      } else {
        html = `<div class="fz-info">${sel ? `Ziel wählen: ein rot markiertes Nachbargebiet von <b>${n(sel)}</b>.` : "Angreifen: Tippe auf ein eigenes Gebiet mit mindestens 2 Truppen."}</div>
          <div class="fz-knoepfe">${z.rueckgaengig ? '<button class="btn zweit klein" id="fzZurueck">↩ Rückgängig</button>' : ""}<button class="btn zweit" id="fzWeiter">➡️ Weiter zum Verschieben</button></div>`;
      }
    } else if (z.phase === "nachruecken") {
      const nr = z.nachruecken;
      html = `<div class="fz-info">🚩 <b>${n(nr.nach)}</b> erobert! Wie viele Truppen rücken nach?</div>
        <div class="fz-knoepfe"><input type="range" id="fzNach" min="${nr.min}" max="${nr.max}" value="${nr.max}"><b id="fzNachWert">${nr.max}</b><button class="btn" id="fzNachOk">Nachrücken</button></div>`;
    } else if (z.phase === "verschieben") {
      if (sel && ziel) {
        const max = z.gebiete[sel].t - 1;
        html = `<div class="fz-info">🚚 Von <b>${n(sel)}</b> nach <b>${n(ziel)}</b></div>
          <div class="fz-knoepfe"><input type="range" id="fzVerMenge" min="1" max="${max}" value="${max}"><b id="fzVerWert">${max}</b><button class="btn" id="fzVerOk">Verschieben & Ende</button><button class="btn zweit klein" id="fzAbbruch">✕</button></div>`;
      } else {
        html = `<div class="fz-info">${sel ? `Wohin? Tippe auf ein verbundenes eigenes Gebiet.` : "Einmal Truppen verschieben (optional): eigenes Gebiet antippen."}</div>
          <div class="fz-knoepfe"><button class="btn" id="fzEnde">✅ Zug beenden</button></div>`;
      }
    }
    // Feste Phasenleiste: immer sichtbar, wo der Zug gerade steht
    const schritt = { verstaerken: 0, angriff: 1, nachruecken: 1, verschieben: 2 }[z.phase] ?? -1;
    if (z.phase === "aufstellen") html = `<ol class="fz-phasen" aria-label="Zugphasen"><li class="jetzt" style="--f:${farbe(z, z.dran)}"><span>🏰</span>Startaufstellung</li></ol>` + html;
    else {
      const wer = dran ? "Du" : esc(GN.spieler(z.dran).name);
      html = `<ol class="fz-phasen" style="--f:${farbe(z, z.dran)}" aria-label="Zugphasen">${["Verstärken", "Angreifen", "Verschieben"].map((t, i) => `<li class="${i === schritt ? "jetzt" : i < schritt ? "fertig" : ""}" ${i === schritt ? 'aria-current="step"' : ""}><span>${i + 1}</span>${t}</li>`).join("")}<li class="fz-phasen-wer">${wer}</li></ol>` + html;
    }
    const box = $("#fzLeiste");
    if (box.dataset.html === html) return;
    box.dataset.html = html; box.innerHTML = html;
    document.body.style.setProperty("--fz-leiste-h", box.offsetHeight + "px");
    $$("[data-menge]", box).forEach((b) => (b.onclick = () => { menge = +b.dataset.menge; Ton.klick(); leiste(GN.zustand); }));
    $("#fzKarten")?.addEventListener("click", () => kartenFenster(GN.zustand));
    if (z.phase === "verstaerken" && dran && hand.length >= 5 && !$("#fzKartenFenster")?.open) setTimeout(() => GN.zustand?.dran === GN.ich && meineKarten.length >= 5 && kartenFenster(GN.zustand), 400);
    $("#fzAngriff")?.addEventListener("click", () => { Ton.wuerfeln?.() || Ton.abgeben?.(); GN.aktion("angriff", { von: sel, nach: ziel }); });
    $("#fzBlitz")?.addEventListener("click", () => { Ton.wuerfeln?.() || Ton.abgeben?.(); GN.aktion("angriff", { von: sel, nach: ziel, blitz: true }); });
    $("#fzBlitzHalb")?.addEventListener("click", () => { Ton.wuerfeln?.() || Ton.abgeben?.(); GN.aktion("angriff", { von: sel, nach: ziel, blitz: true, halt: Math.ceil(GN.zustand.gebiete[sel].t / 2) }); });
    $("#fzZurueck")?.addEventListener("click", () => { Ton.klick(); sel = ziel = null; GN.aktion("zurueck"); });
    $("#fzAbbruch")?.addEventListener("click", () => { sel = ziel = null; karteAktualisieren(GN.zustand); leiste(GN.zustand); });
    const frisch = () => Date.now() - phaseSeit < 700; // ein zu schneller zweiter Klick überspringt sonst die nächste Phase
    $("#fzWeiter")?.addEventListener("click", () => { if (frisch()) return; sel = ziel = null; GN.aktion("weiter"); });
    $("#fzEnde")?.addEventListener("click", () => { if (frisch()) return; sel = ziel = null; Ton.abgeben?.(); GN.aktion("weiter"); });
    const schieber = (id, wert) => { const r = $(id); if (r) { r.oninput = () => ($(wert).textContent = r.value); } };
    schieber("#fzNach", "#fzNachWert"); schieber("#fzVerMenge", "#fzVerWert");
    $("#fzNachOk")?.addEventListener("click", () => GN.aktion("nachruecken", +$("#fzNach").value));
    $("#fzVerOk")?.addEventListener("click", () => { GN.aktion("verschieben", { von: sel, nach: ziel, n: +$("#fzVerMenge").value }); sel = ziel = null; });
  }
  function tippen(gid) {
    const z = GN.zustand;
    if (z?.phase === "aufstellen") {
      const a = z.aufstellung || {}, rest = a.offen?.[GN.ich] || 0;
      if (!rest || (a.art !== "frei" && z.dran !== GN.ich) || !meins(z, gid)) return infoGebiet(z, gid);
      Ton.klick(); navigator.vibrate?.(10);
      return GN.aktion("setzen", { g: gid, n: a.art === "frei" ? Math.min(menge, rest) : 1 });
    }
    if (!z || z.dran !== GN.ich) { infoGebiet(z, gid); return; }
    const g = geometrie(z.karte);
    if (z.phase === "verstaerken") {
      if (!meins(z, gid)) return infoGebiet(z, gid);
      Ton.klick(); navigator.vibrate?.(10);
      return GN.aktion("setzen", { g: gid, n: Math.min(menge, z.reserve) });
    }
    if (z.phase === "angriff") {
      if (meins(z, gid)) { if (z.gebiete[gid].t < 2) return GN.toast("Zum Angreifen brauchst du mindestens 2 Truppen."); sel = gid; ziel = null; Ton.klick(); }
      else if (sel && g.byId[sel].nachbarn.includes(gid)) { ziel = gid; Ton.klick(); }
      else return infoGebiet(z, gid);
    } else if (z.phase === "verschieben") {
      if (!meins(z, gid)) return infoGebiet(z, gid);
      if (!sel || gid === sel) { if (z.gebiete[gid].t < 2) return GN.toast("Hier steht nur eine Truppe."); sel = gid; ziel = null; }
      else if (erreichbarVon(z, sel).has(gid)) { ziel = gid; }
      else if (z.gebiete[gid].t >= 2) { sel = gid; ziel = null; }
      else return GN.toast("Dieses Gebiet ist nicht über eigenes Land verbunden.");
      Ton.klick();
    } else return;
    karteAktualisieren(z); leiste(z);
  }
  function infoGebiet(z, gid) {
    if (!z) return;
    const g = geometrie(z.karte), x = z.gebiete[gid], s = GN.spieler(x.b);
    GN.toast(`${g.byId[gid].name} (${g.k.kontinente[g.byId[gid].kontinent].name}) · ${s.avatar} ${s.name} · ${x.t} Truppen`);
  }
  function kartenFenster(z) {
    const ich = GN.ich, hand = meineKarten;
    const sym = M().symbole || ["⚔️", "🐎", "💣", "⭐"];
    const g = geometrie(z.karte);
    let d = $("#fzKartenFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "fzKartenFenster"; d.className = "fenster"; document.body.appendChild(d); }
    const wahl = new Set();
    d.innerHTML = `<div class="fenster-kopf"><h2>🃏 Deine Karten</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fenster-inhalt"><p class="leise">Wähle 3 gleiche oder 3 verschiedene (⭐ passt zu allem). Nächster Tausch bringt <b>${z.naechsterTausch}</b> Truppen${hand.length >= 5 ? " – ab 5 Karten musst du tauschen" : ""}. <b>+2</b>: Gehört dir ein Gebiet auf einer der Karten, kommen 2 Truppen direkt dorthin.</p>
      <div class="fz-hand">${hand.map((k, i) => { const eigen = k.g && z.gebiete[k.g]?.b === ich; return `<button class="fz-kartenblatt ${eigen ? "eigen" : ""}" data-i="${i}"><span>${sym[k.s]}</span><b>${k.g ? esc(g?.byId[k.g]?.name || k.g) : "Joker"}</b><small>${k.g ? ["Soldat", "Reiter", "Kanone"][k.s] : "passt zu allem"}${eigen ? " · +2" : ""}</small></button>`; }).join("")}</div>
      <button class="btn voll" id="fzTausch" disabled>Eintauschen</button></div>`;
    $("[data-zu]", d).onclick = () => d.close();
    $$("[data-i]", d).forEach((b) => (b.onclick = () => { const i = +b.dataset.i; wahl.has(i) ? wahl.delete(i) : wahl.size < 3 && wahl.add(i); b.classList.toggle("gewaehlt", wahl.has(i)); $("#fzTausch", d).disabled = wahl.size !== 3; }));
    $("#fzTausch", d).onclick = () => { GN.aktion("tauschen", [...wahl]); d.close(); };
    if (!d.open) d.showModal();
  }

  // ---------- Effekte: Kampf, Verstärkung, Zugwechsel ----------
  function effekte(z, vorher) {
    const g = geometrie(z.karte);
    const n = (id) => g.byId[id]?.name || "";
    if (z.meldung && z.meldung.nr !== meldNr) {
      const m = z.meldung; meldNr = m.nr;
      const s = GN.spieler(m.id);
      if (m.typ === "zug" && m.nr !== letzteZugNr) {
        letzteZugNr = m.nr;
        if (m.id === GN.ich) { GN.fx?.knall?.("⚔️ Dein Zug!", 1, `+${m.reserve} Truppen${m.kontinente?.length ? " (mit Regionsbonus)" : ""}`); Ton.dran?.() || Ton.klick?.(); navigator.vibrate?.(80); }
        else GN.ansage?.(`${GN.av(s)} ${esc(s.name)} ist am Zug (+${m.reserve})`);
      }
      if (m.typ === "tausch") { GN.ansage?.(`🃏 ${esc(s.name)} tauscht Karten: +${m.wert} Truppen${m.bonusGebiet ? ` und +2 auf ${esc(n(m.bonusGebiet))}` : ""}`); if (m.bonusGebiet) puls(m.bonusGebiet, "+2"); }
      if (m.typ === "zurueck") puls(m.g, `−${m.n}`);
      if (m.typ === "setzen" && m.id !== GN.ich) { puls(m.g, `+${m.n}`); }
      if (m.typ === "setzen" && m.id === GN.ich) puls(m.g, `+${m.n}`);
      if (m.typ === "verschieben") { pfeil(m.von, m.nach, "verschieben"); karte3d?.marsch(m.von, m.nach, farbe(z, m.id)); GN.ansage?.(`🚚 ${esc(s.name)} verschiebt ${m.n} nach ${esc(n(m.nach))}`); }
    }
    if (z.kampf && z.kampf.nr !== kampfNr) {
      const k = z.kampf; kampfNr = k.nr;
      const a = GN.spieler(k.angreifer), v = GN.spieler(k.verteidiger);
      pfeil(k.von, k.nach, "angriff");
      karte3d?.kampf(k.von, k.nach, farbe(z, k.angreifer), k.runden[k.runden.length - 1]?.wa.length || 1, k.erobert);
      wuerfelZeigen(k, z);
      GN.ansage?.(`${GN.av(a)} ${esc(a.name)} greift ${esc(n(k.nach))} an${k.blitz ? " (Blitz)" : ""}: −${k.verlusteA} / −${k.verlusteV}${k.erobert ? " · 🚩 erobert!" : ""}`);
      if (k.erobert) { Ton.richtig?.(); puls(k.nach, "🚩"); }
      if (k.gestoppt && k.angreifer === GN.ich) GN.toast(`⚡ Blitz angehalten: In ${n(k.von)} stehen noch ${z.gebiete[k.von].t} Truppen.`);
      if (k.vernichtet) { GN.fx?.knall?.(`💀 ${esc(GN.spieler(k.vernichtet).name)} ist raus!`, 2, `ausgelöscht von ${esc(a.name)}`); }
      // Region komplett?
      if (k.erobert) {
        const kont = g.byId[k.nach].kontinent;
        const alle = g.k.gebiete.filter((x) => x.kontinent === kont);
        if (alle.every((x) => z.gebiete[x.id].b === k.angreifer)) GN.ansage?.(`👑 ${esc(a.name)} hält ganz ${esc(g.k.kontinente[kont].name)} (+${g.k.kontinente[kont].bonus})`);
      }
    }
  }
  function puls(gid, text) {
    karte3d?.puls(gid, text);
    const m = $(`.fz-marke[data-m="${gid}"]`);
    if (!m) return;
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("class", "fz-puls"); t.setAttribute("y", "-4"); t.textContent = text;
    m.appendChild(t);
    setTimeout(() => t.remove(), 1600);
  }
  function pfeil(von, nach, art) {
    const g = geometrie(GN.zustand.karte), box = $(".fz-pfeile");
    if (!box || !g.zentren[von] || !g.zentren[nach]) return;
    const [x1, y1] = g.zentren[von], [x2, y2] = g.zentren[nach];
    const mx = (x1 + x2) / 2 + (y2 - y1) * 0.2, my = (y1 + y2) / 2 - (x2 - x1) * 0.2;
    box.innerHTML = `<path class="fz-pfeil ${art}" d="M${f2(x1)} ${f2(y1)}Q${f2(mx)} ${f2(my)} ${f2(x2)} ${f2(y2)}"/>`;
    clearTimeout(pfeil.t); pfeil.t = setTimeout(() => { if (box) box.innerHTML = ""; }, (GN.ms ? GN.ms(2600) : 2600));
  }
  function wuerfelZeigen(k, z) {
    const box = $("#fzWuerfel");
    if (!box) return;
    const r = k.runden[k.runden.length - 1];
    const a = GN.spieler(k.angreifer), v = GN.spieler(k.verteidiger);
    box.innerHTML = `<div class="fz-w-reihe angreifer" style="--f:${farbe(z, k.angreifer)}"><span>${GN.av(a)}</span>${r.wa.map((w, i) => `<b class="${i < r.wv.length ? (w > r.wv[i] ? "sieg" : "nied") : ""}">${GN.wuerfel3d(w)}</b>`).join("")}<em>−${k.verlusteA}</em></div>
      <div class="fz-w-reihe verteidiger" style="--f:${farbe(z, k.verteidiger)}"><span>${GN.av(v)}</span>${r.wv.map((w, i) => `<b class="${w >= r.wa[i] ? "sieg" : "nied"}">${GN.wuerfel3d(w)}</b>`).join("")}<em>−${k.verlusteV}</em></div>
      ${k.runden.length > 1 ? `<small>⚡ ${k.runden.length} Würfe</small>` : ""}${k.erobert ? `<div class="fz-w-erobert">🚩 Erobert!</div>` : ""}`;
    box.hidden = false;
    box.classList.remove("rein"); void box.offsetWidth; box.classList.add("rein");
    GN.wuerfelRollen(box);
    Ton.wuerfel?.();
    clearTimeout(wuerfelZeigen.t);
    wuerfelZeigen.t = setTimeout(() => (box.hidden = true), GN.ms ? GN.ms(2600) : 2600);
  }

  GN.spiele.feldzug = {
    icon: "🏰",
    titel: "Feldzug",
    kurz: "Gebiete erobern, Truppen verteilen, mit Würfeln angreifen.",
    beschreibung: "Das Strategiespiel für lange Abende: Verstärke deine Gebiete, greif mit Würfeln an, halte ganze Regionen für Bonus-Truppen und lösch deine Gegner aus – oder erfülle deine geheime Mission. Auf Deutschland, einer kleinen Inselgruppe oder im Fantasiereich.",
    tags: ["🎲 Würfel", "🗺️ Strategie", "👥 2–6 Spieler"],
    abschnitte,
    binde,
    zeige,
  };
})();
