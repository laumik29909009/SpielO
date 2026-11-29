// =============================================================
//  Kreuz & Quiz – Browser-Teil
//  Kreidetafel mit 3×3-Raster, Bedingungen an Zeilen und Spalten. Feld antippen, Antwort tippen
//  (mit Vorschlägen), dann prüft der Server: Liste → Wikidata → Abstimmung.
//  Eigene Raster: Editor im Browser, gespeichert im Gerät, teilbar per Code.
// =============================================================
(() => {
  const { $, $$, esc } = GN;
  const app = GN.app;
  const M = () => GN.meta.spiele.kreuz || {};
  const ZEICHEN = ["✖", "◯"];
  let gewaehltesFeld = null, letzteMeldung = null, letzteLinie = null;
  const person = (id) => GN.spieler(id);

  // ---------- Eigene Raster (Gerät) ----------
  const eigeneLaden = () => { try { return JSON.parse(GN.speicher("kreuzRaster") || "[]"); } catch { return []; } };
  const eigeneSpeichern = (l) => GN.speicher("kreuzRaster", JSON.stringify(l.slice(0, 30)));
  const kodieren = (r) => btoa(unescape(encodeURIComponent(JSON.stringify(r)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const dekodieren = (c) => { try { return JSON.parse(decodeURIComponent(escape(atob(String(c).trim().replace(/-/g, "+").replace(/_/g, "/"))))); } catch { return null; } };

  // ---------- Lobby ----------
  function abschnitte(z, host) {
    const e = z.einstellungen, dis = host ? "" : "disabled";
    const liste = M().raster || [];
    const themen = [...new Set(liste.map((r) => r.thema))];
    const TN = { fussball: "⚽ Fußball", laender: "🌍 Länder", staedte: "🏙️ Städte" };
    return [
      {
        id: "modus", wichtig: true, icon: "✖", titel: "Spielart", info: e.modus === "normal" ? "Klassisch" : "Mit Kategorien",
        html: `<div class="segment breit"><button data-kq-modus="raster" class="${e.modus !== "normal" ? "aktiv" : ""}" ${dis}>🧠 Mit Kategorien</button><button data-kq-modus="normal" class="${e.modus === "normal" ? "aktiv" : ""}" ${dis}>✖◯ Klassisch</button></div>
          ${e.modus !== "normal" ? `
          <div class="unter-titel" style="margin-top:10px">Raster</div>
          <div class="kq-wahl">
            <button data-kq-raster="zufall" class="${e.raster === "zufall" ? "aktiv" : ""}" ${dis}>🎲 Zufall</button>
            ${themen.map((t) => `<button data-kq-raster="thema:${t}" class="${e.raster === "thema:" + t ? "aktiv" : ""}" ${dis}>${TN[t] || t}</button>`).join("")}
            ${liste.map((r) => `<button data-kq-raster="${r.id}" class="${e.raster === r.id ? "aktiv" : ""}" ${dis}>${esc(r.titel)}</button>`).join("")}
            ${e.raster === "eigenes" ? `<button class="aktiv" disabled>✏️ ${esc(e.eigenesTitel || "Eigenes Raster")}</button>` : ""}
          </div>
          ${host ? `<div class="kq-eigen-knoepfe"><button class="btn zweit klein" id="kqEditor">✏️ Eigenes Raster bauen</button><button class="btn zweit klein" id="kqMeine">📂 Meine Raster</button></div>` : ""}
          <div class="einstellungs-zeile" style="margin-top:10px">
            <div><div class="unter-titel">Zeit pro Zug</div><div class="segment">${[30, 45, 60, 0].map((n) => `<button data-kq-sek="${n}" class="${e.sekunden === n ? "aktiv" : ""}" ${dis}>${n ? n + " s" : "∞"}</button>`).join("")}</div></div>
            <div><div class="unter-titel">Klauen</div><div class="segment"><button data-kq-klauen="0" class="${!e.klauen ? "aktiv" : ""}" ${dis}>Aus</button><button data-kq-klauen="1" class="${e.klauen ? "aktiv" : ""}" ${dis}>An</button></div></div>
          </div>` : ""}`,
      },
      {
        id: "regeln", icon: "📖", titel: "So geht's", info: "Drei in einer Reihe",
        html: `<ol class="q-regeln">
          <li>Zwei Seiten: <b>✖</b> und <b>◯</b>. Allein spielst du gegen den Computer, mit mehreren in Teams.</li>
          <li>Mit Kategorien: Tippe ein Feld an und nenne etwas, das <b>zur Zeile und zur Spalte</b> passt (z. B. FC Bayern × Frankreich → Ribéry).</li>
          <li>Geprüft wird mit der Antwortliste, bei Fußballern zusätzlich über <b>Wikidata</b>. Ist es unklar, stimmen die Mitspieler ab.</li>
          <li>Jede Antwort gibt es nur einmal. Falsch oder zu spät: Der Zug ist weg.</li>
          <li>Drei in einer Reihe gewinnt. Ist das Feld voll, gewinnt, wer mehr Felder hat.</li>
          ${e.klauen ? "<li><b>Klauen:</b> Mit einer anderen richtigen Antwort darfst du ein gegnerisches Feld übernehmen.</li>" : ""}</ol>`,
      },
    ];
  }
  function binde(el, z) {
    $$("[data-kq-modus]", el).forEach((b) => (b.onclick = () => GN.einstellungen({ modus: b.dataset.kqModus })));
    $$("[data-kq-raster]", el).forEach((b) => (b.onclick = () => GN.einstellungen({ raster: b.dataset.kqRaster })));
    $$("[data-kq-sek]", el).forEach((b) => (b.onclick = () => GN.einstellungen({ sekunden: +b.dataset.kqSek })));
    $$("[data-kq-klauen]", el).forEach((b) => (b.onclick = () => GN.einstellungen({ klauen: b.dataset.kqKlauen === "1" })));
    $("#kqEditor", el)?.addEventListener("click", () => { Ton.klick(); editor(); });
    $("#kqMeine", el)?.addEventListener("click", () => { Ton.klick(); meineRaster(); });
  }

  // ---------- Editor ----------
  function editor(vorlage = null) {
    let d = $("#kqEditorFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "kqEditorFenster"; d.className = "fenster kq-editor"; document.body.appendChild(d); }
    const r = vorlage || { titel: "", zeilen: ["", "", ""], spalten: ["", "", ""], felder: [[[], [], []], [[], [], []], [[], [], []]] };
    const wert = (x) => esc(typeof x === "object" ? x?.t || "" : x || "");
    d.innerHTML = `<div class="fenster-kopf"><h2>✏️ Eigenes Raster</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fenster-inhalt">
        <input class="feld" id="kqTitel" maxlength="50" placeholder="Titel, z. B. Unsere Clique" value="${esc(r.titel || "")}">
        <p class="leise klein-text">Oben die 3 Spalten, links die 3 Zeilen. In jedes Feld kannst du richtige Antworten schreiben (mit Komma getrennt). Ohne Antworten stimmen die Mitspieler ab.</p>
        <div class="kq-ed-raster">
          <span></span>${[0, 1, 2].map((j) => `<input class="feld" data-sp="${j}" maxlength="40" placeholder="Spalte ${j + 1}" value="${wert(r.spalten[j])}">`).join("")}
          ${[0, 1, 2].map((i) => `<input class="feld" data-ze="${i}" maxlength="40" placeholder="Zeile ${i + 1}" value="${wert(r.zeilen[i])}">${[0, 1, 2].map((j) => `<textarea class="feld" data-f="${i}-${j}" rows="2" placeholder="Antworten …">${esc((r.felder?.[i]?.[j] || []).join(", "))}</textarea>`).join("")}`).join("")}
        </div>
        <div class="kq-ed-knoepfe">
          <button class="btn zweit klein" id="kqImport">📥 Code einfügen</button>
          <button class="btn zweit klein" id="kqTeilen">🔗 Code kopieren</button>
          <button class="btn" id="kqSpeichern">💾 Speichern & spielen</button>
        </div>
      </div>`;
    const lesen = () => ({
      titel: $("#kqTitel", d).value.trim(),
      spalten: $$("[data-sp]", d).map((x) => x.value.trim()),
      zeilen: $$("[data-ze]", d).map((x) => x.value.trim()),
      felder: [0, 1, 2].map((i) => [0, 1, 2].map((j) => $(`[data-f="${i}-${j}"]`, d).value.split(",").map((a) => a.trim()).filter(Boolean))),
    });
    const ok = (r) => r.spalten.every(Boolean) && r.zeilen.every(Boolean);
    $("[data-zu]", d).onclick = () => d.close();
    $("#kqTeilen", d).onclick = () => { const r = lesen(); if (!ok(r)) return GN.toast("Bitte alle 6 Bedingungen ausfüllen."); navigator.clipboard?.writeText(kodieren(r)).then(() => GN.toast("📋 Code kopiert – schick ihn deinen Freunden!"), () => prompt("Code zum Teilen:", kodieren(r))); };
    $("#kqImport", d).onclick = () => { const c = prompt("Raster-Code einfügen:"); if (!c) return; const r = dekodieren(c); if (!r?.zeilen) return GN.toast("Der Code passt nicht."); d.close(); editor(r); };
    $("#kqSpeichern", d).onclick = () => {
      const r = lesen();
      if (!ok(r)) return GN.toast("Bitte alle 6 Bedingungen ausfüllen.");
      r.titel ||= "Eigenes Raster";
      const l = eigeneLaden().filter((x) => x.titel !== r.titel);
      eigeneSpeichern([r, ...l]);
      Ton.abgeben();
      GN.einstellungen({ eigenes: r, modus: "raster" });
      d.close();
    };
    if (!d.open) d.showModal();
  }
  function meineRaster() {
    const l = eigeneLaden();
    let d = $("#kqMeineFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "kqMeineFenster"; d.className = "fenster"; document.body.appendChild(d); }
    d.innerHTML = `<div class="fenster-kopf"><h2>📂 Meine Raster</h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="fenster-inhalt">${l.length ? l.map((r, i) => `<div class="kq-meine"><b>${esc(r.titel)}</b><small>${esc(r.zeilen.join(" · "))}</small>
        <span><button class="btn klein" data-spielen="${i}">▶ Spielen</button><button class="btn zweit klein" data-bearbeiten="${i}">✏️</button><button class="btn zweit klein" data-loeschen="${i}">🗑️</button></span></div>`).join("") : '<p class="leise">Noch keine eigenen Raster. Bau eins mit „✏️ Eigenes Raster bauen“.</p>'}</div>`;
    $("[data-zu]", d).onclick = () => d.close();
    $$("[data-spielen]", d).forEach((b) => (b.onclick = () => { GN.einstellungen({ eigenes: l[+b.dataset.spielen], modus: "raster" }); d.close(); }));
    $$("[data-bearbeiten]", d).forEach((b) => (b.onclick = () => { d.close(); editor(l[+b.dataset.bearbeiten]); }));
    $$("[data-loeschen]", d).forEach((b) => (b.onclick = () => { if (!confirm("Raster löschen?")) return; l.splice(+b.dataset.loeschen, 1); eigeneSpeichern(l); meineRaster(); }));
    if (!d.open) d.showModal();
  }

  // ---------- Spiel ----------
  function zeige(z, vorher) {
    if (z.phase === "ende") {
      if (/podest/.test(GN.ansicht)) return;
      if (GN.ansicht !== "kq-ende") {
        if (GN.ansicht !== "kq-spiel") aufbauen(z);
        GN.ansicht = "kq-ende";
        zeichnen(z, vorher);
        setTimeout(() => GN.zustand?.phase === "ende" && GN.ansicht === "kq-ende" && GN.podest("kq-podest", { einheit: "Punkte" }), GN.ms ? GN.ms(4200) : 4200);
      }
      return;
    }
    if (GN.ansicht !== "kq-spiel" || !$(".kq-buehne")) aufbauen(z);
    zeichnen(z, vorher);
  }
  function aufbauen(z) {
    GN.ansicht = "kq-spiel";
    gewaehltesFeld = null; letzteMeldung = null; letzteLinie = null;
    app.innerHTML = `
      <div class="kq-buehne ${z.modus === "normal" ? "normal" : ""}">
        <div class="kq-kopf">
          <div class="kq-seite" data-s="0"></div>
          <div class="kq-mitte"><div class="kq-titel">${esc(z.raster?.titel || "Tic-Tac-Toe")}</div><div class="timer" id="timer"><div class="timer-balken" id="timerBalken"></div></div><span class="timer-zahl versteckt" id="timerZahl"></span></div>
          <div class="kq-seite" data-s="1"></div>
        </div>
        <div class="kq-status" id="kqStatus" aria-live="polite"></div>
        <div class="kq-tafel"><div class="kq-raster" id="kqRaster"></div><svg class="kq-linie" id="kqLinie" viewBox="0 0 300 300" aria-hidden="true"><line x1="0" y1="0" x2="0" y2="0"/></svg></div>
        <div class="kq-eingabe" id="kqEingabe"></div>
      </div>`;
  }
  function seiteHtml(z, s) {
    const seite = z.seiten[s];
    const felder = z.brett.filter((f) => f?.s === s).length;
    return `<span class="kq-zeichen z${s}">${ZEICHEN[s]}</span><span class="kq-leute">${seite.spieler.map((id) => `<span title="${esc(person(id).name)}">${person(id).avatar}</span>`).join("")}</span><b>${felder}</b>`;
  }
  function zeichnen(z, vorher) {
    const ich = GN.ich;
    const meineSeite = z.seiten.findIndex((s) => s.spieler.includes(ich));
    $$(".kq-seite").forEach((el) => { const s = +el.dataset.s; el.innerHTML = seiteHtml(z, s); el.classList.toggle("dran", z.dran === s && z.phase !== "ende"); el.classList.toggle("ich", meineSeite === s); });
    // Raster
    const r = z.raster;
    const zelle = (i) => {
      const f = z.brett[i];
      const pruef = z.pruefung?.feld === i;
      const waehlbar = z.phase === "zug" && z.wer === ich && (!f || (z.klauen && f.s !== z.dran));
      const loes = z.phase === "ende" && r?.loesungen && !f ? r.loesungen[Math.floor(i / 3)][i % 3] : null;
      return `<button class="kq-feld ${f ? "belegt s" + f.s : ""} ${pruef ? "pruefen" : ""} ${gewaehltesFeld === i ? "gewaehlt" : ""} ${z.linie?.includes(i) ? "sieg" : ""}" data-feld="${i}" ${waehlbar ? "" : "disabled"}>
        ${f ? `<span class="kq-mark z${f.s} ${vorher?.brett?.[i]?.s === f.s ? "" : "neu"}">${ZEICHEN[f.s]}</span>${f.antwort ? `<small>${esc(f.antwort)}</small>` : ""}` : pruef ? `<span class="kq-pruef">🔎</span><small>${esc(z.pruefung.antwort || "")}</small>` : loes?.length ? `<small class="kq-loes">z. B. ${esc(loes.slice(0, 2).join(", "))}</small>` : ""}
      </button>`;
    };
    let html = "";
    if (r) {
      html += `<div class="kq-ecke"></div>${r.spalten.map((t) => `<div class="kq-kopfzelle spalte">${esc(t)}</div>`).join("")}`;
      for (let i = 0; i < 3; i++) html += `<div class="kq-kopfzelle zeile">${esc(r.zeilen[i])}</div>${[0, 1, 2].map((j) => zelle(i * 3 + j)).join("")}`;
    } else html = [...Array(9).keys()].map(zelle).join("");
    const box = $("#kqRaster");
    box.classList.toggle("mit-koepfen", !!r);
    box.innerHTML = html;
    $$(".kq-feld:not(:disabled)", box).forEach((b) => (b.onclick = () => feldWaehlen(+b.dataset.feld)));
    // Gewinnlinie
    const lin = $("#kqLinie line");
    if (z.linie && letzteLinie !== z.linie.join()) {
      letzteLinie = z.linie.join();
      requestAnimationFrame(() => {
        const a = $(`.kq-feld[data-feld="${z.linie[0]}"]`), c = $(`.kq-feld[data-feld="${z.linie[2]}"]`), t = $(".kq-tafel");
        if (!a || !c) return;
        const rt = t.getBoundingClientRect(), ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect();
        const sx = 300 / rt.width, sy = 300 / rt.height;
        lin.setAttribute("x1", (ra.left + ra.width / 2 - rt.left) * sx); lin.setAttribute("y1", (ra.top + ra.height / 2 - rt.top) * sy);
        lin.setAttribute("x2", (rc.left + rc.width / 2 - rt.left) * sx); lin.setAttribute("y2", (rc.top + rc.height / 2 - rt.top) * sy);
        $("#kqLinie").classList.add("an");
      });
    }
    // Status & Ergebnis
    const st = $("#kqStatus");
    const wer = z.wer ? person(z.wer) : null;
    let text = "";
    if (z.phase === "zug") text = z.wer === ich ? `<b class="kq-du">👉 Du bist dran!</b> ${r ? "Tippe ein Feld an und nenne etwas, das zu beiden passt." : "Setze dein Zeichen."}` : `${wer.avatar} <b>${esc(wer.name)}</b> überlegt${GN.wartePunkte()}`;
    if (z.phase === "pruefen") text = `🔎 <b>${esc(z.pruefung.antwort)}</b> wird geprüft${z.pruefung.schritt === "wikidata" ? " (Wikidata)" : ""}${GN.wartePunkte()}`;
    if (z.phase === "abstimmung") text = `🗳️ Stimmt ab: Passt <b>${esc(z.pruefung.antwort)}</b>?`;
    if (z.phase === "ende") text = z.sieger === null ? "🤝 Unentschieden!" : `🏆 ${ZEICHEN[z.sieger]} gewinnt${z.linie ? " mit drei in einer Reihe" : " nach Feldern"}!`;
    if (st.innerHTML !== text) st.innerHTML = text;
    // Meldung zur letzten Antwort
    const l = z.letzte;
    const lk = l ? JSON.stringify(l) + z.zuege : null;
    if (l && lk !== letzteMeldung && vorher) {
      letzteMeldung = lk;
      const name = person(l.von).name;
      if (l.richtig && l.antwort) { GN.fx?.knall(`✅ ${esc(l.antwort)}`, 2, `${esc(name)} · ${esc(l.grund || "")}`); Ton.richtig(); }
      else if (l.richtig) Ton.klick();
      else if (l.grund === "passt") { GN.ansage?.(`${name} passt`); Ton.wusch?.(); }
      else { GN.fx?.knall(`❌ ${esc(l.antwort || "Zeit um")}`, 1, `${esc(name)} · ${esc(l.grund || "")}`); Ton.falsch(); }
      if (z.linie) setTimeout(() => { Ton.fanfare(); GN.konfetti?.(120); }, 600);
    }
    eingabe(z);
    // Timer
    if (z.phase === "zug" && z.restMs > 0 && (!vorher || vorher.phase !== "zug" || vorher.zuege !== z.zuege)) { $("#timer").style.visibility = "visible"; GN.starteTimer(z.restMs, z.sekunden * 1000, { tickAb: 5000, tonAus: () => GN.zustand?.wer !== GN.ich }); }
    else if (z.phase !== "zug") { GN.stoppeTimer(); $("#timer").style.visibility = z.phase === "abstimmung" ? "hidden" : "hidden"; }
  }
  function feldWaehlen(i) {
    const z = GN.zustand;
    Ton.klick();
    if (z.modus === "normal") return GN.aktion("setzen", { feld: i });
    gewaehltesFeld = i;
    zeichnen(z, z);
    setTimeout(() => $("#kqText")?.focus(), 50);
  }
  function eingabe(z) {
    const box = $("#kqEingabe");
    const ich = GN.ich;
    let html = "";
    if (z.phase === "abstimmung" && z.pruefung.waehler.includes(ich)) {
      const schon = z.pruefung.abgestimmt.includes(ich);
      html = `<div class="kq-abstimmung">${schon ? "✓ Abgestimmt" : `<b>Passt „${esc(z.pruefung.antwort)}“ zu Zeile und Spalte?</b><div><button class="btn" data-stimme="1">👍 Ja</button><button class="btn zweit" data-stimme="0">👎 Nein</button></div>`}</div>`;
    } else if (z.phase === "zug" && z.wer === ich && z.raster) {
      const r = z.raster;
      const zeile = gewaehltesFeld != null ? r.zeilen[Math.floor(gewaehltesFeld / 3)] : null, spalte = gewaehltesFeld != null ? r.spalten[gewaehltesFeld % 3] : null;
      html = gewaehltesFeld == null ? `<div class="kq-hinweis">Wähle ein Feld · oder <button class="btn link" id="kqPassen">passen</button></div>`
        : `<form class="kq-form" id="kqForm"><div class="kq-frage"><span>${esc(zeile)}</span> × <span>${esc(spalte)}</span></div>
          <div class="kq-eingabe-zeile"><input class="feld" id="kqText" autocomplete="off" maxlength="60" placeholder="Antwort tippen …" list="kqVorschlaege"><button class="btn">OK</button></div>
          <datalist id="kqVorschlaege">${(M().pools?.[r.pool] || []).filter((n) => !z.benutzt.includes(n)).map((n) => `<option value="${esc(n)}">`).join("")}</datalist>
          <button type="button" class="btn link" id="kqPassen">Passen</button></form>`;
    }
    if (box.dataset.html === html) return;
    box.dataset.html = html; box.innerHTML = html;
    $("#kqForm")?.addEventListener("submit", (ev) => { ev.preventDefault(); const t = $("#kqText").value.trim(); if (!t) return; Ton.abgeben(); GN.aktion("antwort", { feld: gewaehltesFeld, text: t }); gewaehltesFeld = null; });
    $("#kqPassen")?.addEventListener("click", () => { Ton.klick(); gewaehltesFeld = null; GN.aktion("passen"); });
    $$("[data-stimme]", box).forEach((b) => (b.onclick = () => { Ton.klick(); GN.aktion("stimme", b.dataset.stimme === "1"); }));
  }

  GN.spiele.kreuz = {
    icon: "✖️",
    titel: "Kreuz & Quiz",
    kurz: "Tic-Tac-Toe mit Kategorien: nenne etwas, das zu Zeile UND Spalte passt.",
    beschreibung: "Tic-Tac-Toe mit Köpfchen: Über jeder Spalte und neben jeder Zeile steht eine Bedingung, etwa ein Verein und ein Land. Wer etwas nennt, das zu beiden passt, holt sich das Feld. Fertige Raster zu Fußball, Ländern und Städten, eigene Raster für eure Clique, dazu klassisches Tic-Tac-Toe.",
    tags: ["🧠 Quiz", "✖◯ Taktik", "👥 1–10 Spieler"],
    abschnitte,
    binde,
    zeige,
  };
})();
