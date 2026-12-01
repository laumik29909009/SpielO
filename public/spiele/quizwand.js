// =============================================================
//  Quizwand – Browser-Teil
//  Blaue Wand mit Kategorien und Punktwerten. Feld antippen → Karte klappt auf und füllt
//  den Bildschirm, Buzzer drücken, Antwort wählen (oder tippen). Doppelt-Felder mit Einsatz,
//  Finale mit Einsatz. Eigene Wände im Editor bauen, im Gerät speichern, per Code teilen.
// =============================================================
(() => {
  const { $, $$, esc } = GN;
  const app = GN.app;
  const M = () => GN.meta.spiele.quizwand || {};
  const B = ["A", "B", "C", "D"];
  let letzteFrage = null, letzteAufl = null;
  const person = (id) => GN.spieler(id);
  const zahl = (n) => Number(n || 0).toLocaleString("de-DE");

  const eigeneLaden = () => { try { return JSON.parse(GN.speicher("quizwaende") || "[]"); } catch { return []; } };
  const eigeneSpeichern = (l) => GN.speicher("quizwaende", JSON.stringify(l.slice(0, 20)));
  const kodieren = (r) => btoa(unescape(encodeURIComponent(JSON.stringify(r)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const dekodieren = (c) => { try { return JSON.parse(decodeURIComponent(escape(atob(String(c).trim().replace(/-/g, "+").replace(/_/g, "/"))))); } catch { return null; } };

  // ---------- Lobby ----------
  function abschnitte(z, host) {
    const e = z.einstellungen, dis = host ? "" : "disabled";
    const kats = (M().kategorien || []).filter((k) => e.ue18 !== false || !k.ue18);
    const an = (k, t) => `<div><div class="unter-titel">${t}</div><div class="segment"><button data-qw-an="${k}" data-wert="1" class="${e[k] !== false ? "aktiv" : ""}" ${dis}>An</button><button data-qw-an="${k}" data-wert="0" class="${e[k] === false ? "aktiv" : ""}" ${dis}>Aus</button></div></div>`;
    return [
      {
        id: "wand", wichtig: true, icon: "🟦", titel: "Wand", info: e.thema === "eigene" ? `✏️ ${esc(e.eigeneTitel || "Eigene Wand")}` : e.thema === "zufall" ? "🎲 6 zufällige Kategorien" : "Mit Lieblingsthema",
        html: `<p class="leise klein-text" style="margin-top:0">Sechs Kategorien mit je fünf Fragen, von 100 (leicht) bis 500 (schwer). Wähle ein Lieblingsthema, das sicher dabei ist, oder spiel eure eigene Wand.</p>
          <div class="qw-themen"><button data-qw-thema="zufall" class="${e.thema === "zufall" ? "aktiv" : ""}" ${dis}>🎲 Zufall</button>
          ${kats.map((k) => `<button data-qw-thema="${k.id}" class="${e.thema === k.id ? "aktiv" : ""}" ${dis}>${k.icon} ${esc(k.name)}</button>`).join("")}
          ${e.thema === "eigene" ? `<button class="aktiv" disabled>✏️ ${esc(e.eigeneTitel || "Eigene Wand")}</button>` : ""}</div>
          ${host ? `<div class="kq-eigen-knoepfe"><button class="btn zweit klein" id="qwEditor">✏️ Eigene Wand bauen</button><button class="btn zweit klein" id="qwMeine">📂 Meine Wände</button></div>` : ""}`,
      },
      {
        id: "regeln", wichtig: true, icon: "⚙️", titel: "Regeln", info: `${e.modus === "buzzer" ? "🔔 Buzzer" : "🔄 Reihum"} · ${e.bots ? e.bots + " Computer" : "ohne Computer"}${e.minus !== false ? " · Minuspunkte" : ""}${e.finale !== false ? " · Finale" : ""}`,
        html: `<div class="unter-titel">Spielweise</div>
        <div class="segment"><button data-qw-modus="reihum" class="${e.modus !== "buzzer" ? "aktiv" : ""}" ${dis}>🔄 Reihum</button><button data-qw-modus="buzzer" class="${e.modus === "buzzer" ? "aktiv" : ""}" ${dis}>🔔 Buzzer</button></div>
        <p class="leise klein-text" style="margin:6px 0 10px">${e.modus === "buzzer" ? "Alle sehen die Frage – wer zuerst buzzert, antwortet. Wer richtig liegt, wählt das nächste Feld." : "Wie am Spieltisch: Wer dran ist, wählt ein Feld und antwortet. Danach ist immer der Nächste dran – egal ob richtig oder falsch."}</p>
        <div class="einstellungs-zeile">
          <div><div class="unter-titel">Computer-Gegner</div><div class="segment">${[0, 1, 2, 3].map((n) => `<button data-qw-bots="${n}" class="${e.bots === n ? "aktiv" : ""}" ${dis}>${n || "Keine"}</button>`).join("")}</div></div>
          ${an("minus", "Minuspunkte bei falsch")}${an("doppelt", "Doppelt-Felder")}${an("finale", "Finale mit Einsatz")}${an("ue18", "🔞 Ü18-Fragen")}
        </div>`,
      },
    ];
  }
  function binde(el) {
    $$("[data-qw-thema]", el).forEach((b) => (b.onclick = () => GN.einstellungen({ thema: b.dataset.qwThema })));
    $$("[data-qw-modus]", el).forEach((b) => (b.onclick = () => GN.einstellungen({ modus: b.dataset.qwModus })));
    $$("[data-qw-bots]", el).forEach((b) => (b.onclick = () => GN.einstellungen({ bots: +b.dataset.qwBots })));
    $$("[data-qw-an]", el).forEach((b) => (b.onclick = () => GN.einstellungen({ [b.dataset.qwAn]: b.dataset.wert === "1" })));
    $("#qwEditor", el)?.addEventListener("click", () => { Ton.klick(); editor(); });
    $("#qwMeine", el)?.addEventListener("click", () => { Ton.klick(); meine(); });
  }

  // ---------- Editor ----------
  function editor(vorlage = null) {
    let d = $("#qwEditorFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "qwEditorFenster"; d.className = "fenster qw-editor"; document.body.appendChild(d); }
    const w = vorlage || { titel: "", spalten: [0, 1, 2, 3, 4].map(() => ({ name: "", fragen: [0, 1, 2, 3, 4].map(() => ({ text: "", richtig: "", falsch: [] })) })) };
    d.innerHTML = `<div class="fenster-kopf"><h2>✏️ Eigene Quizwand</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fenster-inhalt">
        <input class="feld" id="qwTitel" maxlength="50" placeholder="Titel, z. B. Unsere Clique" value="${esc(w.titel || "")}">
        <p class="leise klein-text">Mindestens 2 Kategorien mit je 5 Fragen (100 bis 500). Falsche Antworten sind optional: Mit 3 falschen gibt es Auswahl A–D, sonst wird die Antwort getippt und tippfehler-tolerant verglichen.</p>
        ${w.spalten.map((s, i) => `<details class="qw-ed-kat" ${i < 2 || innerWidth > 900 ? "open" : ""}><summary><input class="feld" data-kat="${i}" maxlength="30" placeholder="Kategorie ${i + 1}" value="${esc(s.name || "")}"></summary>
          ${s.fragen.map((f, j) => `<div class="qw-ed-frage"><b>${(j + 1) * 100}</b>
            <input class="feld" data-text="${i}-${j}" maxlength="200" placeholder="Frage" value="${esc(f.text || "")}">
            <input class="feld" data-richtig="${i}-${j}" maxlength="80" placeholder="Richtige Antwort" value="${esc(f.richtig || "")}">
            <input class="feld" data-falsch="${i}-${j}" maxlength="240" placeholder="3 falsche (mit Komma, optional)" value="${esc((f.falsch || []).join(", "))}"></div>`).join("")}</details>`).join("")}
        <div class="kq-ed-knoepfe"><button class="btn zweit klein" id="qwImport">📥 Code einfügen</button><button class="btn zweit klein" id="qwTeilen">🔗 Code kopieren</button><button class="btn" id="qwSpeichern">💾 Speichern & spielen</button></div>
      </div>`;
    const lesen = () => ({
      titel: $("#qwTitel", d).value.trim(),
      spalten: [0, 1, 2, 3, 4].map((i) => ({ name: $(`[data-kat="${i}"]`, d).value.trim(), fragen: [0, 1, 2, 3, 4].map((j) => ({ text: $(`[data-text="${i}-${j}"]`, d).value.trim(), richtig: $(`[data-richtig="${i}-${j}"]`, d).value.trim(), falsch: $(`[data-falsch="${i}-${j}"]`, d).value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 3) })) }))
        .filter((s) => s.name && s.fragen.every((f) => f.text && f.richtig)),
    });
    $("[data-zu]", d).onclick = () => d.close();
    $("#qwTeilen", d).onclick = () => { const w = lesen(); if (w.spalten.length < 2) return GN.toast("Mindestens 2 vollständige Kategorien nötig."); navigator.clipboard?.writeText(kodieren(w)).then(() => GN.toast("📋 Code kopiert!"), () => prompt("Code zum Teilen:", kodieren(w))); };
    $("#qwImport", d).onclick = () => { const c = prompt("Wand-Code einfügen:"); if (!c) return; const w = dekodieren(c); if (!w?.spalten) return GN.toast("Der Code passt nicht."); while (w.spalten.length < 5) w.spalten.push({ name: "", fragen: [0, 1, 2, 3, 4].map(() => ({ text: "", richtig: "", falsch: [] })) }); d.close(); editor(w); };
    $("#qwSpeichern", d).onclick = () => {
      const w = lesen();
      if (w.spalten.length < 2) return GN.toast("Mindestens 2 Kategorien mit je 5 Fragen ausfüllen.");
      w.titel ||= "Eigene Wand";
      eigeneSpeichern([w, ...eigeneLaden().filter((x) => x.titel !== w.titel)]);
      Ton.abgeben(); GN.einstellungen({ eigene: w }); d.close();
    };
    if (!d.open) d.showModal();
  }
  function meine() {
    const l = eigeneLaden();
    let d = $("#qwMeineFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "qwMeineFenster"; d.className = "fenster"; document.body.appendChild(d); }
    d.innerHTML = `<div class="fenster-kopf"><h2>📂 Meine Wände</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fenster-inhalt">${l.length ? l.map((w, i) => `<div class="kq-meine"><b>${esc(w.titel)}</b><small>${esc(w.spalten.map((s) => s.name).join(" · "))}</small>
        <span><button class="btn klein" data-spielen="${i}">▶ Spielen</button><button class="btn zweit klein" data-bearbeiten="${i}">✏️</button><button class="btn zweit klein" data-loeschen="${i}">🗑️</button></span></div>`).join("") : '<p class="leise">Noch keine eigenen Wände.</p>'}</div>`;
    $("[data-zu]", d).onclick = () => d.close();
    $$("[data-spielen]", d).forEach((b) => (b.onclick = () => { GN.einstellungen({ eigene: l[+b.dataset.spielen] }); d.close(); }));
    $$("[data-bearbeiten]", d).forEach((b) => (b.onclick = () => { d.close(); const w = l[+b.dataset.bearbeiten]; while (w.spalten.length < 5) w.spalten.push({ name: "", fragen: [0, 1, 2, 3, 4].map(() => ({ text: "", richtig: "", falsch: [] })) }); editor(w); }));
    $$("[data-loeschen]", d).forEach((b) => (b.onclick = () => { if (!confirm("Wand löschen?")) return; l.splice(+b.dataset.loeschen, 1); eigeneSpeichern(l); meine(); }));
    if (!d.open) d.showModal();
  }

  // ---------- Spiel ----------
  function zeige(z, vorher) {
    if (z.phase === "ende") {
      if (/podest/.test(GN.ansicht)) return;
      if (GN.ansicht !== "qw-ende") { GN.ansicht = "qw-ende"; setTimeout(() => GN.zustand?.phase === "ende" && GN.ansicht === "qw-ende" && GN.podest("qw-podest", { einheit: "Punkte" }), 600); }
      return;
    }
    if (GN.ansicht !== "qw-spiel" || !$(".qw-buehne")) aufbauen();
    wand(z);
    punkteLeiste(z);
    karte(z, vorher);
    const neu = !vorher || vorher.phase !== z.phase || vorher.antwortVon !== z.antwortVon;
    if (neu && z.restMs > 0 && ["wahl", "frage", "antwort", "einsatz", "finaleEinsatz", "finale"].includes(z.phase)) { $("#timer").style.visibility = "visible"; GN.starteTimer(z.restMs, z.restMs, { tickAb: 5000, tonAus: () => !["antwort", "einsatz", "finale"].includes(GN.zustand?.phase) }); }
    else if (neu) { GN.stoppeTimer(); $("#timer").style.visibility = "hidden"; }
  }
  function aufbauen() {
    GN.ansicht = "qw-spiel";
    letzteFrage = null; letzteAufl = null;
    app.innerHTML = `<div class="qw-buehne">
      <div class="timer" id="timer"><div class="timer-balken" id="timerBalken"></div></div><span class="timer-zahl versteckt" id="timerZahl"></span>
      <div class="qw-status" id="qwStatus"></div>
      <div class="qw-wand" id="qwWand"></div>
      <div class="qw-punkte" id="qwPunkte"></div>
      <div class="qw-karte" id="qwKarte" hidden></div>
    </div>`;
  }
  function punkteLeiste(z) {
    const leute = Object.keys(z.punkte).map((id) => ({ id, ...person(id), p: z.punkte[id] })).sort((a, b) => b.p - a.p);
    const html = leute.map((t) => `<span class="${t.id === z.waehler && ["wahl", "antwort", "einsatz"].includes(z.phase) && (z.modus === "reihum" || z.phase === "wahl") ? "waehlt" : ""} ${t.id === GN.ich ? "ich" : ""} ${t.id === z.antwortVon ? "antwortet" : ""} ${z.raus?.includes(t.id) ? "raus" : ""}"><small>${GN.av(t)} ${esc(t.id === GN.ich ? "Du" : t.name)}</small><em class="${t.p < 0 ? "minus" : ""}">${zahl(t.p)}</em></span>`).join("");
    const box = $("#qwPunkte");
    if (box.innerHTML !== html) box.innerHTML = html;
  }
  function wand(z) {
    const box = $("#qwWand");
    const ichWaehle = z.phase === "wahl" && z.waehler === GN.ich;
    const html = `<div class="qw-raster" style="--n:${z.wand.spalten.length}">
      ${z.wand.spalten.map((s) => `<div class="qw-kat" style="--k:${s.farbe}"><span>${s.icon}</span>${esc(s.name)}</div>`).join("")}
      ${z.werte.map((w, j) => z.wand.spalten.map((_, i) => { const weg = z.genommen.includes(`${i}-${j}`); return `<button class="qw-feld ${weg ? "weg" : ""}" data-i="${i}" data-j="${j}" ${ichWaehle && !weg ? "" : "disabled"}>${weg ? "" : w}</button>`; }).join("")).join("")}
    </div>`;
    if (box.dataset.html !== html) {
      box.dataset.html = html; box.innerHTML = html;
      $$(".qw-feld:not(:disabled)", box).forEach((b) => (b.onclick = () => { Ton.klick(); GN.aktion("feld", { i: +b.dataset.i, j: +b.dataset.j }); }));
    }
    const st = $("#qwStatus");
    const w = person(z.waehler);
    const t = z.phase === "wahl" ? (z.waehler === GN.ich ? `<b class="qw-du">👉 Du bist dran!</b> Wähle ein Feld${z.modus === "reihum" ? " – die Frage beantwortest du" : ""}.` : `${GN.av(w)} <b>${esc(w.name)}</b> wählt ein Feld${GN.wartePunkte()}`) : z.phase.startsWith("finale") ? "🏁 <b>Finale!</b>" : "";
    if (st.innerHTML !== t) st.innerHTML = t;
  }
  function karte(z, vorher) {
    const box = $("#qwKarte");
    const f = z.frage;
    const zeigen = f && !["wahl"].includes(z.phase) || z.phase === "finaleEinsatz";
    box.hidden = !zeigen;
    if (!zeigen) { letzteFrage = null; return; }
    const ich = GN.ich;
    const key = f ? `${f.i}-${f.j}-${f.text}` : "finale";
    if (key !== letzteFrage) {
      letzteFrage = key;
      box.classList.remove("auf"); void box.offsetWidth; box.classList.add("auf");
      if (f?.doppelt) { GN.fx?.knall("💥 DOPPELT!", 3, "Nur der Wähler antwortet – mit Einsatz"); Ton.fanfare(); }
      else Ton.wusch?.();
    }
    let html = "";
    if (z.phase === "finaleEinsatz") {
      const dabei = z.finale.dabei.includes(ich), gesetzt = z.finale.gesetzt.includes(ich);
      html = `<div class="qw-k-kopf">🏁 Finale</div><div class="qw-k-text">Wie viele deiner Punkte setzt du auf die letzte Frage?</div>
        ${dabei && !gesetzt ? `<div class="qw-einsatz"><input type="range" id="qwEinsatz" min="0" max="${Math.max(0, z.punkte[ich])}" step="50" value="${Math.floor(Math.max(0, z.punkte[ich]) / 2 / 50) * 50}"><b id="qwEinsatzWert"></b><button class="btn" id="qwSetzen">Setzen</button></div>`
          : `<div class="qw-k-info">${dabei ? "✓ Einsatz gesetzt" : "Nur wer Punkte hat, spielt im Finale mit."} (${z.finale.gesetzt.length}/${z.finale.dabei.length})</div>`}`;
    } else {
      const kat = f.finale ? f.kat : z.wand.spalten[f.i]?.name;
      const offen = ["aufloesung", "finaleAufloesung"].includes(z.phase);
      const darfAntworten = (z.phase === "antwort" && z.antwortVon === ich) || (z.phase === "finale" && z.finale.dabei.includes(ich) && !z.finale.geantwortet.includes(ich));
      const meineWahl = z.phase === "finale" ? null : null;
      const wer = z.antwortVon && ["antwort", "einsatz"].includes(z.phase) ? person(z.antwortVon) : null;
      const banner = wer ? (z.antwortVon === ich ? `<div class="qw-wer ich">👉 Du bist dran – antworte!</div>` : `<div class="qw-wer">${GN.av(wer)} <b>${esc(wer.name)}</b> ${z.phase === "einsatz" ? "setzt" : "antwortet"}${GN.wartePunkte()}</div>`) : "";
      html = `${banner}<div class="qw-k-kopf">${esc(kat || "")} · ${f.finale ? "Finale" : f.doppelt ? `💥 Doppelt${f.einsatz ? ` · Einsatz ${zahl(f.einsatz)}` : ""}` : zahl(f.wert)}</div>
        ${f.bild?.typ === "emoji" ? `<div class="qw-emoji">${esc(f.bild.wert)}</div>` : ""}
        <div class="qw-k-text">${esc(f.text)}</div>
        ${f.antworten ? `<div class="qw-antworten">${f.antworten.map((a, k) => `<button class="qw-antwort ${offen && k === f.richtigIdx ? "richtig" : ""} ${offen && f.versuche?.some((v) => v.wahl === k && !v.richtig) ? "falsch" : ""}" data-k="${k}" ${darfAntworten ? "" : "disabled"}><span>${B[k]}</span>${esc(a)}</button>`).join("")}</div>`
          : darfAntworten ? `<form class="qw-frei" id="qwFrei"><input class="feld" id="qwText" maxlength="80" autocomplete="off" placeholder="Antwort tippen …"><button class="btn">OK</button></form>` : offen ? `<div class="qw-loesung">✅ ${esc(f.richtig)}</div>` : ""}
        ${z.phase === "frage" ? (z.raus.includes(ich) ? `<div class="qw-k-info">Du hast schon geantwortet.</div>` : `<button class="qw-buzzer" id="qwBuzzer">🔔 BUZZER</button>`) : ""}
        ${z.phase === "einsatz" ? (z.antwortVon === ich ? `<div class="qw-einsatz"><input type="range" id="qwEinsatz" min="50" max="${f.maxEinsatz}" step="50" value="${f.wert}"><b id="qwEinsatzWert"></b><button class="btn" id="qwSetzen">Einsatz setzen</button></div>` : `<div class="qw-k-info">${GN.av(person(z.antwortVon))} ${esc(person(z.antwortVon).name)} setzt einen Einsatz${GN.wartePunkte()}</div>`) : ""}

        ${z.phase === "finale" && !darfAntworten ? `<div class="qw-k-info">${z.finale.dabei.includes(ich) ? "✓ Antwort abgegeben" : "Du schaust zu"} (${z.finale.geantwortet.length}/${z.finale.dabei.length})</div>` : ""}
        ${z.phase === "finaleAufloesung" ? `<div class="qw-finale-erg">${z.finale.dabei.map((id) => { const ok = z.finale.antworten[id] === f.richtigIdx; return `<span class="${ok ? "ok" : "nok"}">${GN.av(person(id))} ${esc(person(id).name)}: ${ok ? "+" : "−"}${zahl(z.finale.einsatz[id])}</span>`; }).join("")}</div>` : ""}`;
    }
    if (box.dataset.html !== html) {
      box.dataset.html = html; box.innerHTML = html;
      $("#qwBuzzer")?.addEventListener("click", () => { Ton.alarm?.(); navigator.vibrate?.(60); GN.aktion("buzzer"); });
      $$(".qw-antwort:not(:disabled)").forEach((b) => (b.onclick = () => { Ton.abgeben(); GN.aktion(z.phase === "finale" ? "finaleAntwort" : "antwort", +b.dataset.k); }));
      $("#qwFrei")?.addEventListener("submit", (ev) => { ev.preventDefault(); Ton.abgeben(); GN.aktion("antwort", $("#qwText").value); });
      const r = $("#qwEinsatz");
      if (r) { const w = () => ($("#qwEinsatzWert").textContent = zahl(r.value)); r.oninput = w; w(); $("#qwSetzen").onclick = () => { Ton.abgeben(); GN.aktion(z.phase === "finaleEinsatz" ? "finaleEinsatz" : "einsatz", +r.value); }; }
      if ($("#qwText")) setTimeout(() => $("#qwText")?.focus(), 50);
    }
    // Auflösung: Ton und Ansage
    if (z.phase === "aufloesung" && z.ergebnis && letzteAufl !== key) {
      letzteAufl = key;
      const e = z.ergebnis;
      if (e.richtig) { GN.fx?.knall(`✅ +${zahl(e.wert)}`, 2, `${esc(person(e.id).name)} · ${esc(f.richtig)}`); Ton.richtig(); }
      else { GN.ansage?.(`❌ Richtig wäre: ${f.richtig}`); Ton.falsch(); }
    }
  }

  GN.spiele.quizwand = {
    icon: "🟦",
    titel: "Quizwand",
    kurz: "Sechs Kategorien, Punktwerte von 100 bis 500 – reihum oder per Buzzer.",
    beschreibung: "Eine Wand aus sechs Kategorien mit Fragen von 100 bis 500 Punkten. Reihum wählt jeder ein Feld und beantwortet seine Frage – oder ihr spielt mit Buzzer: Wer zuerst drückt, darf antworten. Vorsicht, falsche Antworten kosten. Mit Doppelt-Feldern, Finale mit Einsatz und eigenen Wänden für eure Clique.",
    tags: ["🧠 Quiz", "🔄 Reihum oder Buzzer", "👥 1–10 Spieler"],
    abschnitte,
    binde,
    zeige,
  };
})();
