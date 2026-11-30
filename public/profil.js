// =============================================================
//  Profil mit Statistiken (pro Gerät, ohne Anmeldung)
//  Wird zentral bei jeder Siegerehrung erfasst (GN.podest ruft GN.profilErfassen auf).
//  Gespeichert in localStorage unter "profil": Spiele, Siege, Bestwerte, Erfolge, Level/XP,
//  Verlauf, Rivalen, Wochen-Aufgaben (Belohnung in Ayris). Sync-Code nimmt alles aufs neue Handy mit.
// =============================================================
(() => {
  const { $, $$, esc } = GN;
  const SCHLUESSEL = "profil";
  const leer = () => ({ seit: Date.now(), spiele: {}, gesamt: { gespielt: 0, siege: 0, podest: 0 }, serie: 0, besteSerie: 0, pechSerie: 0, erfolge: {}, letzte: [], xp: 0, rivalen: {}, woche: null, titel: null });
  function laden() {
    try { const p = JSON.parse(GN.speicher(SCHLUESSEL) || "null"); return p && p.spiele ? { ...leer(), ...p } : leer(); } catch { return leer(); }
  }
  const speichern = (p) => GN.speicher(SCHLUESSEL, JSON.stringify(p));
  const zahl = (n) => Number(n || 0).toLocaleString("de-DE");
  const QUIZ = ["duell", "millionen", "quizwand", "kreuz", "preis"];
  const istBot = (s) => s.bot || /^bot/.test(String(s.id));

  // ---------- Level ----------
  const xpFuer = (lv) => 100 + 50 * (lv - 1); // XP von Level lv zu lv+1
  function level(xp) {
    let lv = 1, rest = xp;
    while (rest >= xpFuer(lv)) { rest -= xpFuer(lv); lv++; }
    return { lv, rest, noetig: xpFuer(lv) };
  }
  const LEVEL_TITEL = [[1, "Neuling"], [3, "Mitspieler"], [5, "Stammgast"], [8, "Spieleprofi"], [12, "Meister"], [16, "Großmeister"], [20, "Legende"]];

  // ---------- Erfolge: [id, Symbol, Titel, Beschreibung, Bedingung(profil, ayris), Stufe, geheim, Titel-Freischaltung] ----------
  const S = (p, id) => p.spiele[id] || { gespielt: 0, siege: 0, bester: 0 };
  const ERFOLGE = [
    ["erstesSpiel", "🎮", "Erste Runde", "Dein erstes Spiel beendet", (p) => p.gesamt.gespielt >= 1, "bronze"],
    ["ersterSieg", "🥇", "Erster Sieg", "Ein Spiel gewonnen", (p) => p.gesamt.siege >= 1, "bronze"],
    ["zehnSpiele", "🔟", "Stammgast", "10 Spiele beendet", (p) => p.gesamt.gespielt >= 10, "bronze"],
    ["fuenfzigSpiele", "🏟️", "Dauerbrenner", "50 Spiele beendet", (p) => p.gesamt.gespielt >= 50, "silber"],
    ["zweihundertSpiele", "🗿", "Inventar", "200 Spiele beendet", (p) => p.gesamt.gespielt >= 200, "gold"],
    ["zehnSiege", "🏆", "Seriensieger", "10 Spiele gewonnen", (p) => p.gesamt.siege >= 10, "silber"],
    ["fuenfzigSiege", "👑", "Champion", "50 Spiele gewonnen", (p) => p.gesamt.siege >= 50, "gold", false, "Champion"],
    ["serie3", "🔥", "Heiße Serie", "3 Siege hintereinander", (p) => p.besteSerie >= 3, "silber"],
    ["serie5", "☄️", "Unaufhaltsam", "5 Siege hintereinander", (p) => p.besteSerie >= 5, "gold"],
    ["allrounder", "🧩", "Allrounder", "5 verschiedene Spiele gespielt", (p) => Object.keys(p.spiele).length >= 5, "bronze"],
    ["alleSpiele", "🌍", "Weltenbummler", "10 verschiedene Spiele gespielt", (p) => Object.keys(p.spiele).length >= 10, "silber"],
    ["millionaer", "💰", "Millionär", "Bei der Millionenfrage die Million geholt", (p) => S(p, "millionen").bester >= 1000000, "gold", false, "Millionär"],
    ["quizprofi", "🧠", "Quizprofi", "5 Wissensduelle gewonnen", (p) => S(p, "duell").siege >= 5, "silber", false, "Quizkönig"],
    ["quizwand", "🟦", "Wandbezwinger", "Eine Quizwand gewonnen", (p) => S(p, "quizwand").siege >= 1, "bronze"],
    ["kreuz", "⭕", "Kreuzritter", "Kreuz & Quiz gewonnen", (p) => S(p, "kreuz").siege >= 1, "bronze"],
    ["admiral", "⚓", "Admiral", "5× Schiffe versenken gewonnen", (p) => S(p, "schiffe").siege >= 5, "silber", false, "Admiral"],
    ["riesenschlange", "🐍", "Riesenschlange", "In der Schlangengrube 300 lang geworden", (p) => S(p, "schlange").bester >= 300, "silber"],
    ["baulowe", "🎩", "Immobilienhai", "Baulöwe mit über 5.000 € Vermögen beendet", (p) => S(p, "baulowe").bester >= 5000, "silber", false, "Immobilienhai"],
    ["freunde", "🤝", "Gesellig", "10 Partien mit Freunden gespielt", (p) => (p.mitFreunden || 0) >= 10, "bronze"],
    ["rivale", "⚔️", "Erzrivale", "20 Partien gegen dieselbe Person", (p) => Object.values(p.rivalen).some((r) => r.n >= 20), "silber"],
    ["level10", "⭐", "Aufsteiger", "Level 10 erreicht", (p) => level(p.xp).lv >= 10, "silber"],
    ["glueck", "🍀", "Glückspilz", "Im Casino 1.000 Д auf einen Schlag gewonnen", (p, a) => (a?.groesster || 0) >= 1000, "bronze"],
    ["reich", "💎", "Steinreich", "10.000 Д Guthaben erreicht", (p, a) => (a?.rekord || 0) >= 10000, "gold", false, "Krösus"],
    ["highroller", "🎰", "Stammgast im Casino", "100 Runden im Casino gespielt", (p, a) => (a?.runden || 0) >= 100, "silber"],
    ["pech", "🌧️", "Pechvogel", "5 Niederlagen am Stück – Kopf hoch!", (p) => (p.maxPech || 0) >= 5, "bronze", true],
    ["nachteule", "🦉", "Nachteule", "Eine Partie zwischen 2 und 5 Uhr beendet", (p) => !!p.nachts, "bronze", true],
  ];
  const ayrisDaten = () => { try { return GN.ayris?.rohdaten(); } catch { return null; } };

  // ---------- Wochen-Aufgaben ----------
  const AUFGABEN = {
    spiele5: { text: "Spiele 5 Partien", ziel: 5, lohn: 200 },
    siege2: { text: "Gewinne 2 Partien", ziel: 2, lohn: 250 },
    verschieden3: { text: "Spiele 3 verschiedene Spiele", ziel: 3, lohn: 200 },
    quiz: { text: "Gewinne eine Quizrunde", ziel: 1, lohn: 250 },
    freunde: { text: "Spiele 2 Partien mit Freunden", ziel: 2, lohn: 250 },
    podest3: { text: "Lande 3× auf dem Podest", ziel: 3, lohn: 200 },
    casino: { text: "Spiele 20 Runden im Casino", ziel: 20, lohn: 150 },
  };
  function wochenId(d = new Date()) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const tag = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - tag);
    const jahr = t.getUTCFullYear();
    return `${jahr}-${Math.ceil(((t - Date.UTC(jahr, 0, 1)) / 864e5 + 1) / 7)}`;
  }
  function woche(p) {
    const id = wochenId();
    if (p.woche?.id !== id) {
      const ids = Object.keys(AUFGABEN);
      let h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
      const wahl = [];
      while (wahl.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const k = ids[h % ids.length]; if (!wahl.includes(k)) wahl.push(k); }
      p.woche = { id, aufgaben: wahl, stand: {}, verschieden: [], abgeholt: [], casinoStart: ayrisDaten()?.runden || 0 };
    }
    if (p.woche.aufgaben.includes("casino")) p.woche.stand.casino = Math.max(0, (ayrisDaten()?.runden || 0) - p.woche.casinoStart);
    return p.woche;
  }

  // ---------- Ein beendetes Spiel erfassen. sortiert: Rangliste (höchste Punkte zuerst) ----------
  GN.profilErfassen = (z, sortiert, key) => {
    const ich = sortiert.find((s) => s.id === GN.ich);
    if (!ich || !z?.spiel) return;
    const p = laden();
    const marke = `${z.code}|${key}`;
    const jetzt = Date.now();
    if (p.letzte.some((l) => l.marke === marke && jetzt - l.t < 10 * 60 * 1000)) return;
    const platz = sortiert.filter((s) => s.punkte > ich.punkte).length + 1;
    const mehrere = sortiert.length > 1;
    const sieg = platz === 1 && mehrere;
    const menschen = sortiert.filter((s) => s.id !== GN.ich && !istBot(s));
    const s = (p.spiele[z.spiel] ||= { gespielt: 0, siege: 0, bester: 0 });
    s.gespielt++; if (sieg) s.siege++; s.bester = Math.max(s.bester, ich.punkte || 0); s.zuletzt = jetzt;
    p.gesamt.gespielt++; if (sieg) p.gesamt.siege++; if (platz <= 3 && mehrere) p.gesamt.podest++;
    p.serie = sieg ? p.serie + 1 : 0; p.besteSerie = Math.max(p.besteSerie, p.serie);
    p.pechSerie = mehrere && platz === sortiert.length ? (p.pechSerie || 0) + 1 : 0; p.maxPech = Math.max(p.maxPech || 0, p.pechSerie);
    if (menschen.length) p.mitFreunden = (p.mitFreunden || 0) + 1;
    const stunde = new Date().getHours(); if (stunde >= 2 && stunde < 5) p.nachts = true;
    // Rivalen: Bilanz gegen echte Mitspieler (nach Name)
    for (const m of menschen) {
      const r = (p.rivalen[m.name] ||= { n: 0, s: 0, u: 0, avatar: m.avatar });
      r.n++; r.avatar = m.avatar;
      if ((ich.punkte || 0) > (m.punkte || 0)) r.s++; else if ((ich.punkte || 0) < (m.punkte || 0)) r.u++;
    }
    // Verlauf
    p.letzte = [{ marke, t: jetzt, spiel: z.spiel, platz, von: sortiert.length, punkte: ich.punkte || 0, mit: sortiert.filter((x) => x.id !== GN.ich).slice(0, 6).map((x) => (istBot(x) ? "🤖 " : "") + x.name) }, ...p.letzte].slice(0, 60);
    // XP & Level
    const vorher = level(p.xp).lv;
    const xp = 25 + (sieg ? 40 : platz <= 3 && mehrere ? 15 : 0) + (menschen.length ? 10 : 0);
    p.xp += xp;
    const nachher = level(p.xp).lv;
    // Wochen-Aufgaben
    const w = woche(p);
    const plus = (k, n = 1) => { if (w.aufgaben.includes(k)) w.stand[k] = (w.stand[k] || 0) + n; };
    plus("spiele5"); if (sieg) plus("siege2"); if (platz <= 3 && mehrere) plus("podest3");
    if (sieg && QUIZ.includes(z.spiel)) plus("quiz");
    if (menschen.length) plus("freunde");
    if (!w.verschieden.includes(z.spiel)) { w.verschieden.push(z.spiel); plus("verschieden3"); }
    // Erfolge
    const a = ayrisDaten();
    const neu = ERFOLGE.filter(([id, , , , ok]) => !p.erfolge[id] && ok(p, a));
    for (const [id] of neu) p.erfolge[id] = jetzt;
    speichern(p);
    let t = 2500;
    GN.toast?.(`✨ +${xp} XP`);
    if (nachher > vorher) setTimeout(() => { GN.fx?.knall?.(`⭐ Level ${nachher}`, 2, titelVon(p)); Ton.auszeichnung?.(3); }, (t += 1800));
    neu.forEach(([, icon, titel]) => setTimeout(() => { GN.toast(`${icon} Erfolg freigeschaltet: ${titel}`); Ton.auszeichnung?.(2); }, (t += 2200)));
    const fertig = w.aufgaben.filter((k) => !w.abgeholt.includes(k) && (w.stand[k] || 0) >= AUFGABEN[k].ziel);
    if (fertig.length) setTimeout(() => GN.toast(`📅 Wochen-Aufgabe geschafft! Belohnung im Profil abholen.`), (t += 2200));
  };
  // Casino-Erfolge auch ohne Siegerehrung prüfen (beim Öffnen des Profils)
  function erfolgeNachziehen(p) {
    const a = ayrisDaten();
    let neu = false;
    for (const [id, , , , ok] of ERFOLGE) if (!p.erfolge[id] && ok(p, a)) { p.erfolge[id] = Date.now(); neu = true; }
    return neu;
  }
  function freieTitel(p) {
    const lv = level(p.xp).lv;
    const l = LEVEL_TITEL.filter(([ab]) => lv >= ab).map(([, t]) => t);
    for (const e of ERFOLGE) if (e[7] && p.erfolge[e[0]]) l.push(e[7]);
    return l;
  }
  function titelVon(p) {
    const frei = freieTitel(p);
    return p.titel && frei.includes(p.titel) ? p.titel : frei[frei.length - 1] || "Neuling";
  }
  GN.profilKurz = () => { const p = laden(); return { lv: level(p.xp).lv, titel: titelVon(p) }; };

  // ---------- Sync-Code ----------
  const kodieren = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const dekodieren = (c) => { try { return JSON.parse(decodeURIComponent(escape(atob(String(c).trim().replace(/-/g, "+").replace(/_/g, "/"))))); } catch { return null; } };
  function syncFenster() {
    let d = $("#syncFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "syncFenster"; d.className = "fenster"; document.body.appendChild(d); }
    const p = laden();
    const code = kodieren({ v: 1, name: GN.speicher("name") || "", profil: { ...p, letzte: p.letzte.slice(0, 20) }, ayris: ayrisDaten() });
    d.innerHTML = `<div class="fenster-kopf"><h2>📲 Profil mitnehmen</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fenster-inhalt">
        <p>Kopiere diesen Code und füge ihn auf dem neuen Gerät unter <b>Profil → Mitnehmen → Code einfügen</b> ein. Statistik, Level, Erfolge und Ayris kommen mit.</p>
        <textarea class="feld sync-code" readonly rows="4">${code}</textarea>
        <div class="kq-ed-knoepfe"><button class="btn" id="syncKopieren">📋 Code kopieren</button><button class="btn zweit" id="syncEinfuegen">📥 Code einfügen</button></div>
        <p class="leise klein-text">Der Code enthält nur Spielstände, keine persönlichen Daten außer deinem Namen.</p>
      </div>`;
    $("[data-zu]", d).onclick = () => d.close();
    $("#syncKopieren", d).onclick = () => navigator.clipboard?.writeText(code).then(() => GN.toast("📋 Code kopiert!"), () => { $(".sync-code", d).select(); });
    $("#syncEinfuegen", d).onclick = () => {
      const c = prompt("Sync-Code einfügen:");
      if (!c) return;
      const o = dekodieren(c);
      if (!o?.profil?.spiele) return GN.toast("Der Code passt nicht.");
      if (!confirm("Profil und Ayris auf diesem Gerät durch den Code ersetzen?")) return;
      speichern({ ...leer(), ...o.profil });
      if (o.ayris) GN.ayris?.uebernehmen(o.ayris);
      if (o.name) GN.speicher("name", o.name);
      GN.toast("✅ Profil übernommen!"); d.close(); fenster();
    };
    if (!d.open) d.showModal();
  }

  // ---------- Fenster ----------
  let filter = "alle";
  function fenster() {
    const p = laden();
    const w = woche(p);
    if (erfolgeNachziehen(p)) speichern(p); else speichern(p);
    const a = ayrisDaten();
    let d = $("#profilFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "profilFenster"; d.className = "fenster profil-fenster"; document.body.appendChild(d); d.addEventListener("click", (ev) => ev.target === d && d.close()); }
    const spiele = Object.entries(p.spiele).sort((x, y) => y[1].gespielt - x[1].gespielt);
    const quote = p.gesamt.gespielt ? Math.round((p.gesamt.siege / p.gesamt.gespielt) * 100) : 0;
    const liebling = spiele[0] ? GN.spiele[spiele[0][0]] : null;
    const name = GN.speicher("name") || "Du";
    const L = level(p.xp);
    const rivalen = Object.entries(p.rivalen).sort((x, y) => y[1].n - x[1].n).slice(0, 6);
    const angst = Object.entries(p.rivalen).filter(([, r]) => r.n >= 3 && r.u > r.s).sort((x, y) => (y[1].u - y[1].s) - (x[1].u - x[1].s))[0];
    const verlauf = p.letzte.filter((l) => filter === "alle" || l.spiel === filter);
    const erfolgeSichtbar = ERFOLGE.filter((e) => !e[6] || p.erfolge[e[0]]);
    const geheimOffen = ERFOLGE.filter((e) => e[6] && !p.erfolge[e[0]]).length;
    const titelListe = freieTitel(p);
    d.innerHTML = `
      <div class="fenster-kopf"><h2>👤 ${esc(name)}</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fenster-inhalt">
        <div class="profil-level">
          <div class="pl-abzeichen"><small>Level</small><b>${L.lv}</b></div>
          <div class="pl-mitte">
            <label class="pl-titel">Titel: <select id="profilTitel">${titelListe.map((t) => `<option ${t === titelVon(p) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
            <div class="pl-balken" role="progressbar" aria-valuenow="${L.rest}" aria-valuemax="${L.noetig}"><i style="width:${Math.round((L.rest / L.noetig) * 100)}%"></i></div>
            <small>${zahl(L.rest)} / ${zahl(L.noetig)} XP bis Level ${L.lv + 1}</small>
          </div>
        </div>
        <div class="profil-zahlen">
          <div><b>${zahl(p.gesamt.gespielt)}</b><small>Spiele</small></div>
          <div><b>${zahl(p.gesamt.siege)}</b><small>Siege</small></div>
          <div><b>${quote}%</b><small>Siegquote</small></div>
          <div><b>${zahl(p.besteSerie)}</b><small>Beste Serie</small></div>
        </div>
        ${liebling ? `<p class="profil-liebling">❤️ Lieblingsspiel: <b>${liebling.icon} ${esc(liebling.titel)}</b></p>` : '<p class="leise">Noch keine Spiele beendet. Los geht’s!</p>'}

        <h3>📅 Wochen-Aufgaben <small>neue jeden Montag</small></h3>
        <div class="profil-aufgaben">${w.aufgaben.map((k) => { const A = AUFGABEN[k], st = Math.min(A.ziel, w.stand[k] || 0), ab = w.abgeholt.includes(k), fertig = st >= A.ziel;
          return `<div class="pa ${ab ? "abgeholt" : fertig ? "fertig" : ""}"><b>${esc(A.text)}</b><div class="pl-balken"><i style="width:${(st / A.ziel) * 100}%"></i></div>
            <span>${st}/${A.ziel}</span>${ab ? `<em>✓ ${zahl(A.lohn)} Д</em>` : fertig ? `<button class="btn klein" data-abholen="${k}">🎁 ${zahl(A.lohn)} Д</button>` : `<em>${zahl(A.lohn)} Д</em>`}</div>`; }).join("")}</div>

        ${a ? `<h3>🎰 Casino <small>Spielgeld</small></h3>
        <div class="profil-ayris"><div><small>Guthaben</small><b data-ayris>${zahl(a.konto)} Д</b></div><div><small>Rekord</small><b>${zahl(a.rekord)} Д</b></div><div><small>Runden</small><b>${zahl(a.runden)}</b></div><div><small>Bilanz</small><b class="${a.zurueck - a.gesetzt < 0 ? "minus" : ""}">${a.zurueck - a.gesetzt >= 0 ? "+" : ""}${zahl(a.zurueck - a.gesetzt)} Д</b></div></div>` : ""}

        ${rivalen.length ? `<h3>⚔️ Rivalen</h3><div class="profil-rivalen">${rivalen.map(([n, r]) => `<div><span>${r.avatar || "🙂"}</span><b>${esc(n)}</b><em>${r.s} : ${r.u}</em><small>${r.n} Partien</small></div>`).join("")}</div>
          ${angst ? `<p class="leise klein-text">😱 Angstgegner: <b>${esc(angst[0])}</b> (${angst[1].s} : ${angst[1].u})</p>` : ""}` : ""}

        <h3>🏅 Erfolge <small>${Object.keys(p.erfolge).length}/${ERFOLGE.length}${geheimOffen ? ` · ${geheimOffen} geheim` : ""}</small></h3>
        <div class="profil-erfolge">${erfolgeSichtbar.map(([id, icon, titel, text, , stufe]) => `<div class="profil-erfolg ${p.erfolge[id] ? "frei" : ""} ${stufe || ""}" title="${esc(text)}"><span>${p.erfolge[id] ? icon : "🔒"}</span><b>${esc(titel)}</b><small>${esc(text)}</small></div>`).join("")}</div>

        ${spiele.length ? `<h3>🎲 Deine Spiele</h3>
        <div class="profil-spiele">${spiele.map(([id, s]) => { const g = GN.spiele[id]; const q = s.gespielt ? Math.round((s.siege / s.gespielt) * 100) : 0; return `<div class="profil-spiel"><span>${g?.icon || "🎮"}</span><b>${esc(g?.titel || id)}</b><em>${s.gespielt}× · ${s.siege} 🏆</em><small>Bestwert ${zahl(s.bester)} · Siegquote ${q}%</small><i class="ps-quote" style="--q:${q}%"></i></div>`; }).join("")}</div>` : ""}

        ${p.letzte.length ? `<h3>🕑 Verlauf <select id="profilFilter" class="profil-filter"><option value="alle">Alle Spiele</option>${spiele.map(([id]) => `<option value="${id}" ${filter === id ? "selected" : ""}>${esc(GN.spiele[id]?.titel || id)}</option>`).join("")}</select></h3>
        <div class="profil-letzte">${verlauf.slice(0, 25).map((l) => { const g = GN.spiele[l.spiel]; return `<details><summary>${g?.icon || "🎮"} ${esc(g?.titel || l.spiel)} <span>${l.platz === 1 && l.von > 1 ? "🥇" : `Platz ${l.platz}/${l.von}`}</span><small>${new Date(l.t).toLocaleDateString("de-DE")}</small></summary>
          <p>${zahl(l.punkte)} Punkte${l.mit?.length ? ` · mit ${l.mit.map(esc).join(", ")}` : " · allein"} · ${new Date(l.t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr</p></details>`; }).join("") || '<p class="leise">Keine Partien in diesem Spiel.</p>'}</div>` : ""}

        <div class="profil-fuss"><button class="btn zweit klein" id="profilSync">📲 Mitnehmen (Sync-Code)</button>
        <p class="leise klein-text">Gespeichert nur auf diesem Gerät. <button class="link-knopf" id="profilReset">Statistik zurücksetzen</button></p></div>
      </div>`;
    $("[data-zu]", d).onclick = () => d.close();
    $("#profilReset", d).onclick = () => { if (confirm("Deine ganze Statistik auf diesem Gerät löschen? (Ayris bleiben erhalten)")) { speichern(leer()); fenster(); } };
    $("#profilSync", d).onclick = () => syncFenster();
    $("#profilTitel", d)?.addEventListener("change", (ev) => { const q = laden(); q.titel = ev.target.value; speichern(q); });
    $("#profilFilter", d)?.addEventListener("change", (ev) => { filter = ev.target.value; fenster(); });
    $$("[data-abholen]", d).forEach((b) => (b.onclick = () => {
      const q = laden(), k = b.dataset.abholen, wq = woche(q);
      if (wq.abgeholt.includes(k) || (wq.stand[k] || 0) < AUFGABEN[k].ziel) return;
      wq.abgeholt.push(k); speichern(q);
      GN.ayris?.plus(AUFGABEN[k].lohn);
      Ton.fanfare?.(); GN.fx?.knall?.(`🎁 +${zahl(AUFGABEN[k].lohn)} Д`, 2, "Wochen-Aufgabe");
      fenster();
    }));
    if (!d.open) d.showModal();
  }
  const knopf = $("#profilBtn");
  if (knopf) knopf.onclick = () => { Ton.klick(); fenster(); };
  GN.profilOeffnen = fenster;
})();
