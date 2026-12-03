// =============================================================
//  Profil = Spielstand (ohne Anmeldung, optional mit Google-Konto)
//  Wird zentral bei jeder Siegerehrung erfasst (GN.podest ruft GN.profilErfassen auf).
//  Gespeichert im Gerät (localStorage "profil") und – über einen Spielstand-Code – auf dem Server,
//  damit man ihn auf jedem Gerät weiterspielen kann. Rangpfad, Erfolge, Statistiken, Wochen-Aufgaben.
// =============================================================
(() => {
  const { $, $$, esc } = GN;
  const SCHLUESSEL = "profil";
  const leer = () => ({ seit: Date.now(), spiele: {}, gesamt: { gespielt: 0, siege: 0, podest: 0 }, serie: 0, besteSerie: 0, pechSerie: 0, erfolge: {}, letzte: [], xp: 0, rivalen: {},
    woche: null, titel: null, tage: {}, zeit: 0, laengste: 0, stunden: Array(24).fill(0), wochentage: Array(7).fill(0), maxMenschen: 0, gegenComputer: 0, spezial: {} });
  function laden() {
    try { const p = JSON.parse(GN.speicher(SCHLUESSEL) || "null"); return p && p.spiele ? { ...leer(), ...p } : leer(); } catch { return leer(); }
  }
  const speichern = (p) => { GN.speicher(SCHLUESSEL, JSON.stringify(p)); sichernSpaeter(); };
  const zahl = (n) => Number(n || 0).toLocaleString("de-DE");
  const QUIZ = ["duell", "millionen", "quizwand", "kreuz", "preis"];
  const istBot = (s) => s.bot || /^bot/.test(String(s.id));
  const heute = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dauerText = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };

  // ---------- Level und Rangpfad ----------
  const xpFuer = (lv) => 100 + 50 * (lv - 1); // XP von Level lv zu lv+1
  function level(xp) {
    let lv = 1, rest = xp;
    while (rest >= xpFuer(lv)) { rest -= xpFuer(lv); lv++; }
    return { lv, rest, noetig: xpFuer(lv) };
  }
  const RAENGE = [[1, "Neuling", "🐣"], [3, "Mitspieler", "🎲"], [5, "Stammgast", "🏠"], [8, "Spieleprofi", "🎯"], [12, "Taktiker", "♟️"], [16, "Meister", "🏅"], [20, "Großmeister", "👑"], [25, "Legende", "🌟"], [32, "Titan", "⚡"], [40, "SpielO-Ikone", "💫"]];
  const rangVon = (lv) => [...RAENGE].reverse().find(([ab]) => lv >= ab);

  // ---------- Spieltage: Tagesserie ----------
  function tagesSerie(p) {
    const tage = new Set(Object.keys(p.tage || {}));
    let beste = 0, jetzt = 0;
    const sortiert = [...tage].sort();
    let vorher = null;
    for (const t of sortiert) {
      const d = new Date(t + "T12:00:00");
      jetzt = vorher && (d - vorher) / 864e5 < 1.5 ? jetzt + 1 : 1;
      beste = Math.max(beste, jetzt); vorher = d;
    }
    // aktuelle Serie nur, wenn heute oder gestern gespielt
    const letzte = sortiert.at(-1);
    const aktuell = letzte && (new Date(heute() + "T12:00:00") - new Date(letzte + "T12:00:00")) / 864e5 < 1.5 ? jetzt : 0;
    return { beste, aktuell, tage: tage.size };
  }

  // ---------- Erfolge: [id, Symbol, Titel, Beschreibung, Bedingung(profil, ayris), Stufe, geheim, Titel-Freischaltung, Kategorie] ----------
  const S = (p, id) => p.spiele[id] || { gespielt: 0, siege: 0, bester: 0, podest: 0 };
  const sp = (p, k) => p.spezial?.[k] || 0;
  const GRUNDERFOLGE = [
    // Allgemein
    ["erstesSpiel", "🎮", "Erste Runde", "Dein erstes Spiel beendet", (p) => p.gesamt.gespielt >= 1, "bronze", false, null, "allgemein"],
    ["ersterSieg", "🥇", "Erster Sieg", "Ein Spiel gewonnen", (p) => p.gesamt.siege >= 1, "bronze", false, null, "allgemein"],
    ["zehnSpiele", "🔟", "Stammgast", "10 Spiele beendet", (p) => p.gesamt.gespielt >= 10, "bronze", false, null, "allgemein"],
    ["fuenfzigSpiele", "🏟️", "Dauerbrenner", "50 Spiele beendet", (p) => p.gesamt.gespielt >= 50, "silber", false, null, "allgemein"],
    ["hundertSpiele", "💯", "Hundertschaft", "100 Spiele beendet", (p) => p.gesamt.gespielt >= 100, "silber", false, null, "allgemein"],
    ["zweihundertSpiele", "🗿", "Inventar", "200 Spiele beendet", (p) => p.gesamt.gespielt >= 200, "gold", false, null, "allgemein"],
    ["fuenfhundertSpiele", "🏛️", "Denkmal", "500 Spiele beendet", (p) => p.gesamt.gespielt >= 500, "gold", false, "Spieltisch-Legende", "allgemein"],
    ["zehnSiege", "🏆", "Seriensieger", "10 Spiele gewonnen", (p) => p.gesamt.siege >= 10, "silber", false, null, "allgemein"],
    ["fuenfundzwanzigSiege", "🎖️", "Siegertyp", "25 Spiele gewonnen", (p) => p.gesamt.siege >= 25, "silber", false, "Siegertyp", "allgemein"],
    ["fuenfzigSiege", "👑", "Champion", "50 Spiele gewonnen", (p) => p.gesamt.siege >= 50, "gold", false, "Champion", "allgemein"],
    ["hundertSiege", "🏰", "Unbesiegbar", "100 Spiele gewonnen", (p) => p.gesamt.siege >= 100, "gold", false, "Unbesiegbar", "allgemein"],
    ["podest10", "🥉", "Treppchen", "10× auf dem Podest", (p) => p.gesamt.podest >= 10, "bronze", false, null, "allgemein"],
    ["podest50", "🥈", "Dauergast auf dem Podest", "50× auf dem Podest", (p) => p.gesamt.podest >= 50, "silber", false, null, "allgemein"],
    ["serie3", "🔥", "Heiße Serie", "3 Siege hintereinander", (p) => p.besteSerie >= 3, "silber", false, null, "allgemein"],
    ["serie5", "☄️", "Unaufhaltsam", "5 Siege hintereinander", (p) => p.besteSerie >= 5, "gold", false, null, "allgemein"],
    ["serie10", "🌋", "Naturgewalt", "10 Siege hintereinander", (p) => p.besteSerie >= 10, "gold", true, "Naturgewalt", "allgemein"],
    ["level10", "⭐", "Aufsteiger", "Level 10 erreicht", (p) => level(p.xp).lv >= 10, "silber", false, null, "allgemein"],
    ["level20", "🌟", "Großer Name", "Level 20 erreicht", (p) => level(p.xp).lv >= 20, "gold", false, null, "allgemein"],
    ["level40", "💫", "Ikone", "Level 40 erreicht", (p) => level(p.xp).lv >= 40, "gold", true, null, "allgemein"],
    // Vielfalt und Treue
    ["allrounder", "🧩", "Allrounder", "5 verschiedene Spiele gespielt", (p) => Object.keys(p.spiele).length >= 5, "bronze", false, null, "treue"],
    ["alleSpiele", "🌍", "Weltenbummler", "10 verschiedene Spiele gespielt", (p) => Object.keys(p.spiele).length >= 10, "silber", false, null, "treue"],
    ["sammler", "📚", "Sammler", "Jedes Spiel mindestens einmal gespielt", (p) => alleSpielIds().every((id) => p.spiele[id]), "gold", false, "Sammler", "treue"],
    ["spieltage7", "📆", "Treue Seele", "An 7 Tagen hintereinander gespielt", (p) => tagesSerie(p).beste >= 7, "silber", false, null, "treue"],
    ["spieltage30", "🗓️", "Fester Termin", "An 30 verschiedenen Tagen gespielt", (p) => tagesSerie(p).tage >= 30, "gold", false, null, "treue"],
    ["marathon", "🏃", "Marathon", "10 Partien an einem Tag", (p) => Math.max(0, ...Object.values(p.tage || {})) >= 10, "silber", false, null, "treue"],
    ["zeit10", "⏳", "Zeitvergessen", "10 Stunden gespielt", (p) => (p.zeit || 0) >= 10 * 3600e3, "silber", false, null, "treue"],
    ["zeit50", "⌛", "Lebenswerk", "50 Stunden gespielt", (p) => (p.zeit || 0) >= 50 * 3600e3, "gold", false, null, "treue"],
    ["wochenende", "🍿", "Wochenend-Held", "20 Partien am Wochenende", (p) => (p.wochentage?.[0] || 0) + (p.wochentage?.[6] || 0) >= 20, "silber", false, null, "treue"],
    // Gesellig
    ["freunde", "🤝", "Gesellig", "10 Partien mit Freunden gespielt", (p) => (p.mitFreunden || 0) >= 10, "bronze", false, null, "gesellig"],
    ["freunde50", "🫂", "Gastgeber", "50 Partien mit Freunden gespielt", (p) => (p.mitFreunden || 0) >= 50, "silber", false, null, "gesellig"],
    ["grosseRunde", "🎉", "Partylöwe", "Eine Partie mit 6 oder mehr Menschen", (p) => (p.maxMenschen || 0) >= 5, "silber", false, "Partylöwe", "gesellig"],
    ["rivale", "⚔️", "Erzrivale", "20 Partien gegen dieselbe Person", (p) => Object.values(p.rivalen).some((r) => r.n >= 20), "silber", false, null, "gesellig"],
    ["rivalen5", "🤼", "Viele Gegner", "Gegen 5 verschiedene Menschen gespielt", (p) => Object.keys(p.rivalen).length >= 5, "bronze", false, null, "gesellig"],
    ["computer", "🤖", "Maschinenstürmer", "25 Partien gegen den Computer", (p) => (p.gegenComputer || 0) >= 25, "bronze", false, null, "gesellig"],
    // Besondere Leistungen in Spielen
    ["millionaer", "💰", "Millionär", "Bei der Millionenfrage die Million geholt", (p) => S(p, "millionen").bester >= 1000000, "gold", false, "Millionär", "spiele"],
    ["halbeMillion", "💵", "Halbe Million", "Bei der Millionenfrage 500.000 erreicht", (p) => S(p, "millionen").bester >= 500000, "silber", false, null, "spiele"],
    ["quizprofi", "🧠", "Quizprofi", "5 Wissensduelle gewonnen", (p) => S(p, "duell").siege >= 5, "silber", false, "Quizkönig", "spiele"],
    ["quizAlle", "🎓", "Universalgelehrt", "Jedes Quizspiel mindestens einmal gewonnen", (p) => QUIZ.every((id) => S(p, id).siege >= 1), "gold", false, "Universalgelehrt", "spiele"],
    ["admiral", "⚓", "Admiral", "5× Schiffe versenken gewonnen", (p) => S(p, "schiffe").siege >= 5, "silber", false, "Admiral", "spiele"],
    ["riesenschlange", "🐍", "Riesenschlange", "In der Schlangengrube 300 lang geworden", (p) => S(p, "schlange").bester >= 300, "silber", false, null, "spiele"],
    ["anakonda", "🐉", "Anakonda", "In der Schlangengrube 600 lang geworden", (p) => S(p, "schlange").bester >= 600, "gold", true, null, "spiele"],
    ["baulowe", "🎩", "Immobilienhai", "Baulöwe mit über 5.000 € Vermögen beendet", (p) => S(p, "baulowe").bester >= 5000, "silber", false, "Immobilienhai", "spiele"],
    ["weltherrscher", "🌐", "Weltherrscher", "Feldzug durch Eroberung der ganzen Karte gewonnen", (p) => sp(p, "feldzugWelt") >= 1, "gold", false, "Weltherrscher", "spiele"],
    ["geheimagent", "🎯", "Auftrag erfüllt", "Feldzug mit geheimer Mission gewonnen", (p) => sp(p, "feldzugMission") >= 1, "silber", false, null, "spiele"],
    ["stratege", "♟️", "Stratege", "Feldzug, Schiffe versenken und Baulöwe je gewonnen", (p) => ["feldzug", "schiffe", "baulowe"].every((id) => S(p, id).siege >= 1), "gold", false, "Stratege", "spiele"],
    ["kartenhai", "🦈", "Kartenhai", "Jonkler, GoonO und Quartett je gewonnen", (p) => ["skat", "farbrausch", "quartett"].every((id) => S(p, id).siege >= 1), "gold", false, "Kartenhai", "spiele"],
    ["wuerfelglueck", "🎲", "Würfelglück", "Raus da!, Würfelpoker und Knaben je gewonnen", (p) => ["ludo", "wuerfel", "schechingen"].every((id) => S(p, id).siege >= 1), "gold", false, null, "spiele"],
    // Casino (Spielgeld)
    ["glueck", "🍀", "Glückspilz", "Im Casino 1.000 Д auf einen Schlag gewonnen", (p, a) => (a?.groesster || 0) >= 1000, "bronze", false, null, "casino"],
    ["glueck10k", "🎆", "Jackpot", "Im Casino 10.000 Д auf einen Schlag gewonnen", (p, a) => (a?.groesster || 0) >= 10000, "gold", false, null, "casino"],
    ["reich", "💎", "Steinreich", "10.000 Д Guthaben erreicht", (p, a) => (a?.rekord || 0) >= 10000, "gold", false, "Krösus", "casino"],
    ["tycoon", "🏦", "Tycoon", "100.000 Д Guthaben erreicht", (p, a) => (a?.rekord || 0) >= 100000, "gold", false, "Tycoon", "casino"],
    ["ayrisMillion", "🤑", "Ayris-Millionär", "1.000.000 Д Guthaben erreicht", (p, a) => (a?.rekord || 0) >= 1000000, "gold", true, "Ayris-Millionär", "casino"],
    ["highroller", "🎰", "Stammgast im Casino", "100 Runden im Casino gespielt", (p, a) => (a?.runden || 0) >= 100, "silber", false, null, "casino"],
    ["casino1000", "🃏", "Croupiers Liebling", "1.000 Runden im Casino gespielt", (p, a) => (a?.runden || 0) >= 1000, "gold", false, null, "casino"],
    // Geheim und lustig
    ["pech", "🌧️", "Pechvogel", "5 Niederlagen am Stück – Kopf hoch!", (p) => (p.maxPech || 0) >= 5, "bronze", true, null, "geheim"],
    ["nachteule", "🦉", "Nachteule", "Eine Partie zwischen 2 und 5 Uhr beendet", (p) => !!p.nachts, "bronze", true, null, "geheim"],
    ["fruehaufsteher", "🐓", "Frühaufsteher", "Eine Partie zwischen 5 und 7 Uhr beendet", (p) => !!p.frueh, "bronze", true, null, "geheim"],
    ["marathonPartie", "🕰️", "Sitzfleisch", "Eine Partie, die über eine Stunde gedauert hat", (p) => (p.laengste || 0) >= 3600e3, "silber", true, null, "geheim"],
    ["sammlerErfolge", "🏅", "Trophäenschrank", "25 Erfolge freigeschaltet", (p) => Object.keys(p.erfolge).length >= 25, "silber", false, null, "allgemein"],
    ["sammlerErfolge50", "🎖️", "Vitrine voll", "50 Erfolge freigeschaltet", (p) => Object.keys(p.erfolge).length >= 50, "gold", false, "Trophäenjäger", "allgemein"],
  ];
  // Für jedes Spiel: erster Sieg und Profi (10 Siege)
  const alleSpielIds = () => Object.entries(GN.spiele || {}).filter(([id, s]) => !s.versteckt && !(GN.meta?.imAufbau || []).includes(id)).map(([id]) => id);
  function alleErfolge() {
    const proSpiel = alleSpielIds().flatMap((id) => {
      const g = GN.spiele[id];
      return [
        [`sieg_${id}`, g.icon, `${g.titel}: erster Sieg`, `Eine Partie ${g.titel} gewonnen`, (p) => S(p, id).siege >= 1, "bronze", false, null, "proSpiel"],
        [`profi_${id}`, g.icon, `${g.titel}-Profi`, `10 Partien ${g.titel} gewonnen`, (p) => S(p, id).siege >= 10, "gold", false, `${g.titel}-Profi`, "proSpiel"],
      ];
    });
    return [...GRUNDERFOLGE, ...proSpiel];
  }
  const KATEGORIEN = { allgemein: "⭐ Allgemein", treue: "📆 Treue & Vielfalt", gesellig: "🤝 Gesellig", spiele: "🎯 Besondere Leistungen", proSpiel: "🎲 Pro Spiel", casino: "🎰 Casino", geheim: "🔮 Geheim" };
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

  // ---------- Spieldauer: Beginn merken, sobald ein Spiel läuft ----------
  let spielBeginn = 0, letztePhase = "lobby";
  GN.socket.on("zustand", (z) => {
    const imSpiel = z?.phase && z.phase !== "lobby";
    if (imSpiel && letztePhase === "lobby") spielBeginn = Date.now();
    letztePhase = imSpiel ? z.phase : "lobby";
  });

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
    const computer = sortiert.filter((s) => istBot(s)).length;
    const dauer = spielBeginn && jetzt - spielBeginn < 6 * 3600e3 ? jetzt - spielBeginn : 0;
    const s = (p.spiele[z.spiel] ||= { gespielt: 0, siege: 0, bester: 0 });
    s.gespielt++; if (sieg) s.siege++; s.bester = Math.max(s.bester, ich.punkte || 0); s.zuletzt = jetzt;
    if (platz <= 3 && mehrere) s.podest = (s.podest || 0) + 1;
    s.zeit = (s.zeit || 0) + dauer;
    p.gesamt.gespielt++; if (sieg) p.gesamt.siege++; if (platz <= 3 && mehrere) p.gesamt.podest++;
    p.serie = sieg ? p.serie + 1 : 0; p.besteSerie = Math.max(p.besteSerie, p.serie);
    p.pechSerie = mehrere && platz === sortiert.length ? (p.pechSerie || 0) + 1 : 0; p.maxPech = Math.max(p.maxPech || 0, p.pechSerie);
    if (menschen.length) p.mitFreunden = (p.mitFreunden || 0) + 1;
    if (computer) p.gegenComputer = (p.gegenComputer || 0) + 1;
    p.maxMenschen = Math.max(p.maxMenschen || 0, menschen.length);
    // Zeit und Gewohnheiten
    p.zeit = (p.zeit || 0) + dauer; p.laengste = Math.max(p.laengste || 0, dauer);
    const d = new Date(), stunde = d.getHours();
    (p.stunden ||= Array(24).fill(0))[stunde]++;
    (p.wochentage ||= Array(7).fill(0))[d.getDay()]++;
    p.tage = p.tage || {}; p.tage[heute(d)] = (p.tage[heute(d)] || 0) + 1;
    const tageKeys = Object.keys(p.tage).sort(); if (tageKeys.length > 400) for (const t of tageKeys.slice(0, tageKeys.length - 400)) delete p.tage[t];
    if (stunde >= 2 && stunde < 5) p.nachts = true;
    if (stunde >= 5 && stunde < 7) p.frueh = true;
    // Besonderes aus einzelnen Spielen
    p.spezial = p.spezial || {};
    if (z.spiel === "feldzug" && sieg && z.grund === "welt") p.spezial.feldzugWelt = sp(p, "feldzugWelt") + 1;
    if (z.spiel === "feldzug" && sieg && z.grund === "mission") p.spezial.feldzugMission = sp(p, "feldzugMission") + 1;
    // Rivalen: Bilanz gegen echte Mitspieler (nach Name)
    for (const m of menschen) {
      const r = (p.rivalen[m.name] ||= { n: 0, s: 0, u: 0, avatar: m.avatar });
      r.n++; r.avatar = m.avatar;
      if ((ich.punkte || 0) > (m.punkte || 0)) r.s++; else if ((ich.punkte || 0) < (m.punkte || 0)) r.u++;
    }
    // Verlauf
    p.letzte = [{ marke, t: jetzt, spiel: z.spiel, platz, von: sortiert.length, punkte: ich.punkte || 0, dauer, mit: sortiert.filter((x) => x.id !== GN.ich).slice(0, 6).map((x) => (istBot(x) ? "🤖 " : "") + x.name) }, ...p.letzte].slice(0, 60);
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
    // Erfolge (zweimal prüfen: Erfolge, die von der Erfolgszahl abhängen)
    const a = ayrisDaten();
    const neu = [];
    for (let i = 0; i < 2; i++) for (const e of alleErfolge()) if (!p.erfolge[e[0]] && e[4](p, a)) { p.erfolge[e[0]] = jetzt; neu.push(e); }
    speichern(p);
    let t = 2500;
    GN.toast?.(`✨ +${xp} XP`);
    if (nachher > vorher) {
      const rv = rangVon(vorher), rn = rangVon(nachher);
      setTimeout(() => { GN.fx?.knall?.(rn !== rv ? `${rn[2]} Neuer Rang: ${rn[1]}` : `⭐ Level ${nachher}`, rn !== rv ? 3 : 2, rn !== rv ? `Level ${nachher}` : titelVon(p)); Ton.auszeichnung?.(3); }, (t += 1800));
    }
    neu.forEach(([, icon, titel]) => setTimeout(() => { GN.toast(`${icon} Erfolg freigeschaltet: ${titel}`); Ton.auszeichnung?.(2); }, (t += 2200)));
    const fertig = w.aufgaben.filter((k) => !w.abgeholt.includes(k) && (w.stand[k] || 0) >= AUFGABEN[k].ziel);
    if (fertig.length) setTimeout(() => GN.toast(`📅 Wochen-Aufgabe geschafft! Belohnung im Profil abholen.`), (t += 2200));
  };
  // Casino-Erfolge auch ohne Siegerehrung prüfen (beim Öffnen des Profils)
  function erfolgeNachziehen(p) {
    const a = ayrisDaten();
    let neu = false;
    for (let i = 0; i < 2; i++) for (const [id, , , , ok] of alleErfolge()) if (!p.erfolge[id] && ok(p, a)) { p.erfolge[id] = Date.now(); neu = true; }
    return neu;
  }
  function freieTitel(p) {
    const lv = level(p.xp).lv;
    const l = RAENGE.filter(([ab]) => lv >= ab).map(([, t]) => t);
    for (const e of alleErfolge()) if (e[7] && p.erfolge[e[0]]) l.push(e[7]);
    l.push(...(GN.adventTitel?.() || [])); // Titel aus dem Adventskalender
    return l;
  }
  function titelVon(p) {
    const frei = freieTitel(p);
    return p.titel && frei.includes(p.titel) ? p.titel : rangVon(level(p.xp).lv)[1];
  }
  GN.profilKurz = () => { const p = laden(); const lv = level(p.xp).lv; return { lv, titel: titelVon(p), rang: rangVon(lv) }; };

  // ---------- Spielstand auf dem Server (Code wie K7QM-4TZP-9XWD) ----------
  const ZEICHEN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codeNeu = () => { const a = new Uint32Array(12); crypto.getRandomValues(a); return [...a].map((x) => ZEICHEN[x % ZEICHEN.length]).join(""); };
  const codeLesbar = (c) => (c || "").replace(/(.{4})(?=.)/g, "$1-");
  const codeSauber = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  function spielstandCode() {
    let c = GN.speicher("spielstandCode");
    if (!/^[A-Z2-9]{12}$/.test(c || "")) { c = codeNeu(); GN.speicher("spielstandCode", c); }
    return c;
  }
  const paket = () => { const p = laden(); return { v: 2, reset: GN.meta?.profilReset || null, name: GN.speicher("name") || "", profil: { ...p, letzte: p.letzte.slice(0, 40) }, ayris: ayrisDaten(), figur: GN.eigeneFigur?.() || null }; };
  let sicherTimer = null, gesichertUm = +(GN.speicher("spielstandGesichert") || 0), sicherStatus = "";
  function sichernSpaeter() { clearTimeout(sicherTimer); sicherTimer = setTimeout(sichern, 2500); }
  function sichern() {
    if (!GN.socket?.connected || GN.speicher("spielstandAus") === "1") return;
    GN.socket.emit("spielstandSpeichern", { code: spielstandCode(), daten: paket() });
  }
  GN.socket.on("spielstand", (r) => {
    if (r?.ok && r.inventar) GN.figurBesitzSetzen?.(r.inventar, r.advent);
    if (r?.ok) { gesichertUm = Date.now(); GN.speicher("spielstandGesichert", String(gesichertUm)); sicherStatus = ""; }
    else if (r?.veraltet) sicherStatus = "veraltet";
    else if (r?.grund === "zu schnell") { clearTimeout(sicherTimer); sicherTimer = setTimeout(sichern, 4500); } // gleich nochmal
    else if (r?.grund !== "alt" && r?.grund !== "zu groß") { sicherStatus = "fehler"; clearTimeout(sicherTimer); sicherTimer = setTimeout(sichern, 30000); } // Server/Datenbank hat nicht gespeichert
    const st = $("#ssStatus"); if (st) st.innerHTML = statusText();
  });
  const statusText = () => sicherStatus === "fehler" ? "⚠️ Gerade nicht gesichert – neuer Versuch in 30 Sekunden." : sicherStatus === "veraltet"
    ? "⚠️ Auf dem Server liegt ein neuerer Stand (von einem anderen Gerät). Lade ihn, um weiterzuspielen."
    : gesichertUm ? `✅ Gesichert ${new Date(gesichertUm).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} Uhr` : "⏳ Noch nicht gesichert";
  // Ayris-Änderungen sichern (Casino)
  setInterval(() => { const a = ayrisDaten(); const k = a ? `${a.konto}|${a.runden}` : ""; if (k && k !== sichernSpaeter.letzt) { sichernSpaeter.letzt = k; if (gesichertUm) sichernSpaeter(); } }, 30000);
  GN.socket.on("connect", () => { if (!gesichertUm && laden().gesamt.gespielt) sichernSpaeter(); });
  GN.profilZurueckgesetzt = () => { gesichertUm = 0; sicherStatus = ""; };
  const ausAlterZeit = (o) => !!GN.meta?.profilReset && o?.reset !== GN.meta.profilReset;
  function spielstandUebernehmen(o) {
    if (!o?.profil?.spiele) return false;
    if (ausAlterZeit(o)) { GN.toast("Dieser Spielstand ist von vor dem Neustart aller Profile und gilt nicht mehr."); return null; }
    GN.speicher(SCHLUESSEL, JSON.stringify({ ...leer(), ...o.profil }));
    if (o.ayris) GN.ayris?.uebernehmen(o.ayris);
    if (o.figur) { GN.speicher("figur", JSON.stringify(o.figur)); GN.figurGeaendert?.(); }
    if (o.inventar) GN.figurBesitzSetzen?.(o.inventar, o.advent);
    if (o.name) GN.speicher("name", o.name);
    return true;
  }
  function codeLaden(eingabe, fertig) {
    const c = codeSauber(eingabe);
    if (c.length !== 12) return GN.toast("Der Code hat 12 Zeichen, z. B. K7QM-4TZP-9XWD.");
    GN.socket.once("spielstandGeladen", (r) => {
      if (!r?.ok) return GN.toast(r?.grund || "Laden hat nicht geklappt.");
      if (!confirm("Spielstand auf diesem Gerät durch den geladenen ersetzen?")) return;
      const ok = spielstandUebernehmen(r.daten);
      if (ok === null) return;
      if (!ok) return GN.toast("Der Spielstand ist beschädigt.");
      GN.speicher("spielstandCode", c); sicherStatus = ""; gesichertUm = Date.now(); GN.speicher("spielstandGesichert", String(gesichertUm));
      GN.toast("✅ Spielstand geladen!"); fertig?.();
    });
    GN.socket.emit("spielstandLaden", { code: c });
  }

  // ---------- Mit Google anmelden ----------
  // Das Google-Konto ist mit genau einem Spielstand-Code verknüpft. Nach der Anmeldung
  // nutzt das Gerät diesen Code – damit läuft alles Speichern/Laden wie gewohnt.
  const konto = () => { try { return JSON.parse(GN.speicher("konto") || "null"); } catch { return null; } };
  let gsiLaden = null;
  function googleKnopf(el) {
    const id = GN.meta?.google;
    if (!id || !el) return;
    gsiLaden ||= new Promise((ok, fehler) => {
      const sc = document.createElement("script");
      sc.src = "https://accounts.google.com/gsi/client"; sc.async = true;
      sc.onload = ok; sc.onerror = () => { gsiLaden = null; fehler(); };
      document.head.appendChild(sc);
    });
    gsiLaden.then(() => {
      if (!el.isConnected) return;
      google.accounts.id.initialize({ client_id: id, callback: (r) => { GN.toast("⏳ Anmelden …"); GN.socket.emit("googleAnmelden", { token: r.credential, code: spielstandCode() }); }, ux_mode: "popup", itp_support: true });
      el.innerHTML = "";
      google.accounts.id.renderButton(el, { theme: "filled_black", size: "large", text: "signin_with", shape: "pill", locale: "de", width: Math.min(320, el.clientWidth || 280) });
    }, () => { el.innerHTML = `<p class="leise klein-text">Google-Anmeldung konnte nicht geladen werden (Werbeblocker?).</p>`; });
  }
  function angemeldet(r, code) {
    GN.speicher("spielstandCode", code);
    GN.speicher("konto", JSON.stringify({ art: "google", name: r.name || "", seit: Date.now() }));
    sicherStatus = "";
    GN.ayris?.holen?.(); // neuer Code = neues Konto: Guthaben, Laden und Casino sofort auf das Google-Konto umstellen
    GN.toast(`✅ Angemeldet${r.name ? ` als ${r.name}` : ""} – dein Spielstand ist jetzt mit deinem Google-Konto verbunden.`);
    if ($("#profilFenster")?.open) fenster();
  }
  GN.socket.on("googleAngemeldet", (r) => {
    if (!r?.ok) return GN.toast(r?.grund || "Anmeldung hat nicht geklappt.");
    if (r.neu || r.code === spielstandCode()) { angemeldet(r, r.code); return sichern(); }
    // Konto hat schon einen Spielstand: laden und mit dem Gerät vergleichen
    GN.socket.once("spielstandGeladen", (s) => {
      const hier = laden(), dort = s?.ok ? s.daten : null;
      if (dort && !ausAlterZeit(dort) && dort.profil?.spiele) {
        const lvHier = level(hier.xp).lv, lvDort = level(dort.profil.xp || 0).lv;
        if ((hier.xp || 0) > (dort.profil.xp || 0) && confirm(`Auf diesem Gerät hast du mehr Fortschritt (Level ${lvHier}) als in deinem Konto (Level ${lvDort}).\n\nOK = Gerätestand ins Konto übernehmen\nAbbrechen = Konto-Stand auf dieses Gerät laden`)) {
          angemeldet(r, r.code); return sichern();
        }
        spielstandUebernehmen(dort); gesichertUm = Date.now(); GN.speicher("spielstandGesichert", String(gesichertUm));
        return angemeldet(r, r.code);
      }
      angemeldet(r, r.code); sichern(); // Konto noch leer (z. B. nach dem Neustart): Gerätestand hochladen
    });
    GN.socket.emit("spielstandLaden", { code: r.code });
  });
  function abmelden() {
    if (!confirm("Abmelden? Dein Spielstand bleibt in deinem Google-Konto gesichert. Auf diesem Gerät beginnt danach ein neuer, leerer Spielstand.")) return;
    sichern();
    GN.speicher("konto", null);
    GN.speicher("spielstandCode", codeNeu()); GN.speicher("spielstandGesichert", null); gesichertUm = 0;
    GN.speicher(SCHLUESSEL, JSON.stringify(leer()));
    try { google.accounts.id.disableAutoSelect(); } catch {}
    GN.toast("👋 Abgemeldet"); fenster();
  }

  // Alter Mitnehm-Code (vor Dezember 2026) bleibt lesbar
  const dekodieren = (c) => { try { return JSON.parse(decodeURIComponent(escape(atob(String(c).trim().replace(/-/g, "+").replace(/_/g, "/"))))); } catch { return null; } };

  // ---------- Fenster ----------
  let reiter = "uebersicht", filter = "alle";
  function fenster() {
    const p = laden();
    const w = woche(p);
    erfolgeNachziehen(p); GN.speicher(SCHLUESSEL, JSON.stringify(p));
    const a = ayrisDaten();
    let d = $("#profilFenster");
    if (!d) { d = document.createElement("dialog"); d.id = "profilFenster"; d.className = "fenster profil-fenster"; document.body.appendChild(d); d.addEventListener("click", (ev) => ev.target === d && d.close()); }
    const spiele = Object.entries(p.spiele).sort((x, y) => y[1].gespielt - x[1].gespielt);
    const quote = (s, g) => (g ? Math.round((s / g) * 100) : 0);
    const name = GN.speicher("name") || "Du";
    const L = level(p.xp), rang = rangVon(L.lv), naechster = RAENGE.find(([ab]) => ab > L.lv);
    const ERF = alleErfolge();
    const frei = ERF.filter((e) => p.erfolge[e[0]]).length;
    const tabs = [["uebersicht", "🏠 Übersicht"], ["statistik", "📊 Statistik"], ["erfolge", `🏅 Erfolge ${frei}/${ERF.length}`], ["spielstand", "💾 Spielstand"]];
    if (GN.figurAn?.()) tabs.splice(1, 0, ["figur", "🧍 Figürle"]);
    let inhalt = "";
    if (reiter === "uebersicht") {
      const rivalen = Object.entries(p.rivalen).sort((x, y) => y[1].n - x[1].n).slice(0, 6);
      const angst = Object.entries(p.rivalen).filter(([, r]) => r.n >= 3 && r.u > r.s).sort((x, y) => (y[1].u - y[1].s) - (x[1].u - x[1].s))[0];
      const titelListe = freieTitel(p);
      inhalt = `
        <div class="rang-pfad" aria-label="Rangpfad">${RAENGE.map(([ab, t, icon], i) => `<div class="rp-stufe ${L.lv >= ab ? "erreicht" : ""} ${rang[0] === ab ? "jetzt" : ""}" title="${esc(t)} ab Level ${ab}"><span>${icon}</span><b>${esc(t)}</b><small>Lv ${ab}</small></div>${i < RAENGE.length - 1 ? `<i class="rp-weg ${L.lv >= RAENGE[i + 1][0] ? "erreicht" : ""}"></i>` : ""}`).join("")}</div>
        <div class="profil-level">
          <div class="pl-abzeichen"><small>Level</small><b>${L.lv}</b></div>
          <div class="pl-mitte">
            <div class="pl-rang">${rang[2]} <b>${esc(rang[1])}</b>${naechster ? `<small> · nächster Rang: ${naechster[2]} ${esc(naechster[1])} ab Level ${naechster[0]}</small>` : ""}</div>
            <label class="pl-titel">Titel: <select id="profilTitel">${titelListe.map((t) => `<option ${t === titelVon(p) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
            <div class="pl-balken" role="progressbar" aria-valuenow="${L.rest}" aria-valuemax="${L.noetig}"><i style="width:${Math.round((L.rest / L.noetig) * 100)}%"></i></div>
            <small>${zahl(L.rest)} / ${zahl(L.noetig)} XP bis Level ${L.lv + 1}</small>
          </div>
        </div>
        <div class="profil-zahlen">
          <div><b>${zahl(p.gesamt.gespielt)}</b><small>Spiele</small></div>
          <div><b>${zahl(p.gesamt.siege)}</b><small>Siege</small></div>
          <div><b>${quote(p.gesamt.siege, p.gesamt.gespielt)}%</b><small>Siegquote</small></div>
          <div><b>${frei}</b><small>Erfolge</small></div>
        </div>
        <h3>📅 Wochen-Aufgaben <small>neue jeden Montag</small></h3>
        <div class="profil-aufgaben">${w.aufgaben.map((k) => { const A = AUFGABEN[k], st = Math.min(A.ziel, w.stand[k] || 0), ab = w.abgeholt.includes(k), fertig = st >= A.ziel;
          return `<div class="pa ${ab ? "abgeholt" : fertig ? "fertig" : ""}"><b>${esc(A.text)}</b><div class="pl-balken"><i style="width:${(st / A.ziel) * 100}%"></i></div>
            <span>${st}/${A.ziel}</span>${ab ? `<em>✓ ${zahl(A.lohn)} Д</em>` : fertig ? `<button class="btn klein" data-abholen="${k}">🎁 ${zahl(A.lohn)} Д</button>` : `<em>${zahl(A.lohn)} Д</em>`}</div>`; }).join("")}</div>
        ${rivalen.length ? `<h3>⚔️ Rivalen</h3><div class="profil-rivalen">${rivalen.map(([n, r]) => `<div><span>${r.avatar || "🙂"}</span><b>${esc(n)}</b><em>${r.s} : ${r.u}</em><small>${r.n} Partien</small></div>`).join("")}</div>
          ${angst ? `<p class="leise klein-text">😱 Angstgegner: <b>${esc(angst[0])}</b> (${angst[1].s} : ${angst[1].u})</p>` : ""}` : ""}
        ${p.letzte.length ? `<h3>🕑 Verlauf <select id="profilFilter" class="profil-filter"><option value="alle">Alle Spiele</option>${spiele.map(([id]) => `<option value="${id}" ${filter === id ? "selected" : ""}>${esc(GN.spiele[id]?.titel || id)}</option>`).join("")}</select></h3>
        <div class="profil-letzte">${p.letzte.filter((l) => filter === "alle" || l.spiel === filter).slice(0, 25).map((l) => { const g = GN.spiele[l.spiel]; return `<details><summary>${g?.icon || "🎮"} ${esc(g?.titel || l.spiel)} <span>${l.platz === 1 && l.von > 1 ? "🥇" : `Platz ${l.platz}/${l.von}`}</span><small>${new Date(l.t).toLocaleDateString("de-DE")}</small></summary>
          <p>${zahl(l.punkte)} Punkte${l.dauer ? ` · ${dauerText(l.dauer)}` : ""}${l.mit?.length ? ` · mit ${l.mit.map(esc).join(", ")}` : " · allein"} · ${new Date(l.t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr</p></details>`; }).join("") || '<p class="leise">Keine Partien in diesem Spiel.</p>'}</div>` : '<p class="leise">Noch keine Spiele beendet. Los geht’s!</p>'}`;
    } else if (reiter === "statistik") {
      const ts = tagesSerie(p);
      const lieb = spiele[0];
      const staerkstes = spiele.filter(([, s]) => s.gespielt >= 3).sort((x, y) => quote(y[1].siege, y[1].gespielt) - quote(x[1].siege, x[1].gespielt))[0];
      const zeitStd = (p.stunden || []).indexOf(Math.max(...(p.stunden || [0])));
      const tageszeit = !p.gesamt.gespielt ? "–" : zeitStd < 5 ? "🌙 nachts" : zeitStd < 11 ? "🌅 morgens" : zeitStd < 14 ? "☀️ mittags" : zeitStd < 18 ? "🌤️ nachmittags" : "🌆 abends";
      const WT = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
      const wt = (p.wochentage || []).indexOf(Math.max(...(p.wochentage || [0])));
      const kachel = (wert, text) => `<div><b>${wert}</b><small>${text}</small></div>`;
      const bester = Object.entries(p.rivalen).filter(([, r]) => r.n >= 3).sort((x, y) => (y[1].s - y[1].u) - (x[1].s - x[1].u))[0];
      inhalt = `
        <h3>🎮 Allgemein</h3>
        <div class="profil-kacheln">
          ${kachel(zahl(p.gesamt.gespielt), "Partien")}${kachel(zahl(p.gesamt.siege), "Siege")}${kachel(quote(p.gesamt.siege, p.gesamt.gespielt) + "%", "Siegquote")}
          ${kachel(zahl(p.gesamt.podest), "Podestplätze")}${kachel(quote(p.gesamt.podest, p.gesamt.gespielt) + "%", "Podestquote")}${kachel(zahl(p.besteSerie), "Beste Siegesserie")}
          ${kachel(zahl(p.serie), "Aktuelle Serie")}${kachel(zahl(p.xp), "XP gesamt")}${kachel(zahl(Object.keys(p.spiele).length), "Verschiedene Spiele")}
        </div>
        <h3>⏱️ Zeit & Gewohnheiten</h3>
        <div class="profil-kacheln">
          ${kachel(p.zeit ? dauerText(p.zeit) : "–", "Spielzeit")}${kachel(p.laengste ? dauerText(p.laengste) : "–", "Längste Partie")}${kachel(p.gesamt.gespielt && p.zeit ? dauerText(p.zeit / p.gesamt.gespielt) : "–", "Ø pro Partie")}
          ${kachel(zahl(ts.tage), "Spieltage")}${kachel(zahl(ts.aktuell), "Tage in Folge")}${kachel(zahl(ts.beste), "Längste Tagesserie")}
          ${kachel(tageszeit, "Lieblingszeit")}${kachel(p.gesamt.gespielt ? WT[wt] : "–", "Lieblingstag")}${kachel(new Date(p.seit).toLocaleDateString("de-DE"), "Dabei seit")}
        </div>
        <h3>🤝 Mitspieler</h3>
        <div class="profil-kacheln">
          ${kachel(zahl(p.mitFreunden || 0), "Mit Freunden")}${kachel(zahl(p.gegenComputer || 0), "Gegen Computer")}${kachel(zahl((p.maxMenschen || 0) + 1), "Größte Runde")}
          ${kachel(zahl(Object.keys(p.rivalen).length), "Verschiedene Gegner")}${kachel(bester ? `${esc(bester[0])}` : "–", "Lieblingsgegner")}${kachel(lieb ? `${GN.spiele[lieb[0]]?.icon || ""} ${esc(GN.spiele[lieb[0]]?.titel || lieb[0])}` : "–", "Lieblingsspiel")}
        </div>
        ${staerkstes ? `<p class="profil-liebling">💪 Stärkstes Spiel: <b>${GN.spiele[staerkstes[0]]?.icon || ""} ${esc(GN.spiele[staerkstes[0]]?.titel || staerkstes[0])}</b> (${quote(staerkstes[1].siege, staerkstes[1].gespielt)}% Siege)</p>` : ""}
        ${a ? `<h3>🎰 Casino <small>Spielgeld</small></h3>
        <div class="profil-kacheln">${kachel(zahl(a.konto) + " Д", "Guthaben")}${kachel(zahl(a.rekord) + " Д", "Rekord")}${kachel(zahl(a.runden), "Runden")}
          ${kachel(zahl(a.groesster || 0) + " Д", "Größter Gewinn")}${kachel(`${a.zurueck - a.gesetzt >= 0 ? "+" : ""}${zahl(a.zurueck - a.gesetzt)} Д`, "Bilanz")}${kachel(zahl(a.gesetzt) + " Д", "Insgesamt gesetzt")}</div>` : ""}
        ${spiele.length ? `<h3>🎲 Pro Spiel</h3>
        <div class="profil-tabelle" role="table">
          <div class="pt-kopf" role="row"><span>Spiel</span><span>Partien</span><span>Siege</span><span>Quote</span><span>Bestwert</span><span>Zeit</span></div>
          ${spiele.map(([id, s]) => { const g = GN.spiele[id]; return `<div role="row"><span>${g?.icon || "🎮"} ${esc(g?.titel || id)}</span><span>${zahl(s.gespielt)}</span><span>${zahl(s.siege)}</span><span>${quote(s.siege, s.gespielt)}%</span><span>${zahl(s.bester)}</span><span>${s.zeit ? dauerText(s.zeit) : "–"}</span></div>`; }).join("")}
        </div>` : ""}`;
    } else if (reiter === "erfolge") {
      inhalt = Object.entries(KATEGORIEN).map(([k, titel]) => {
        const liste = ERF.filter((e) => e[8] === k);
        const sichtbar = liste.filter((e) => !e[6] || p.erfolge[e[0]]);
        const geheim = liste.length - sichtbar.length;
        if (!liste.length) return "";
        return `<h3>${titel} <small>${liste.filter((e) => p.erfolge[e[0]]).length}/${liste.length}${geheim ? ` · ${geheim} geheim` : ""}</small></h3>
          <div class="profil-erfolge">${sichtbar.map(([id, icon, t, text, , stufe, , titelFrei]) => `<div class="profil-erfolg ${p.erfolge[id] ? "frei" : ""} ${stufe || ""}" title="${esc(text)}${titelFrei ? ` · schaltet den Titel „${esc(titelFrei)}“ frei` : ""}"><span>${p.erfolge[id] ? icon : "🔒"}</span><b>${esc(t)}</b><small>${esc(text)}${p.erfolge[id] ? ` · ${new Date(p.erfolge[id]).toLocaleDateString("de-DE")}` : ""}</small></div>`).join("")}${geheim ? `<div class="profil-erfolg geheim"><span>❔</span><b>${geheim} geheime${geheim > 1 ? "" : "r"} Erfolg${geheim > 1 ? "e" : ""}</b><small>Spiel weiter, um sie zu entdecken</small></div>` : ""}</div>`;
      }).join("");
    } else if (reiter === "figur") {
      inhalt = GN.figurTabHtml?.() || "";
    } else {
      const code = spielstandCode(), k = konto();
      const googleTeil = k
        ? `<div class="ss-konto an"><span aria-hidden="true">✅</span><div><b>Angemeldet mit Google${k.name ? ` als ${esc(k.name)}` : ""}</b><small>Melde dich auf jedem Gerät mit demselben Google-Konto an – dein Spielstand kommt mit.</small></div><button class="link-knopf" id="ssAbmelden">Abmelden</button></div>`
        : GN.meta?.google
          ? `<div class="ss-konto"><div><b>🔑 Konto auf allen Geräten</b><small>Mit Google anmelden – dann ist dein Spielstand auf Handy, Tablet und PC derselbe. Wir speichern keine E-Mail, nur eine verschlüsselte Konto-Nummer.</small></div><div class="ss-google" id="ssGoogle"><p class="leise klein-text">Wird geladen …</p></div></div>`
          : "";
      inhalt = `${googleTeil}
        <div class="ss-karte">
          <p>Dein <b>Spielstand</b> (Level, Erfolge, Statistik, Ayris) wird automatisch gesichert. Mit diesem Code spielst du auf jedem Gerät weiter:</p>
          <div class="ss-code" id="ssCode">${codeLesbar(code)}</div>
          <div class="kq-ed-knoepfe"><button class="btn" id="ssKopieren">📋 Code kopieren</button><button class="btn zweit" id="ssJetzt">💾 Jetzt sichern</button></div>
          <p class="ss-status" id="ssStatus">${statusText()}</p>
          <p class="leise klein-text">🔐 Wer den Code kennt, kann deinen Spielstand laden – gib ihn nur weiter, wenn du willst. Gespeichert werden nur Spielstände und dein Name, keine weiteren Daten.</p>
        </div>
        ${k ? "" : `<h3>📥 Spielstand von einem anderen Gerät laden</h3>
        <div class="ss-laden"><input class="feld" id="ssEingabe" maxlength="40" placeholder="z. B. K7QM-4TZP-9XWD" autocomplete="off" autocapitalize="characters"><button class="btn" id="ssLaden">Laden</button></div>
        <p class="leise klein-text">Ersetzt den Spielstand auf diesem Gerät. Auch der alte lange Mitnehm-Code funktioniert hier noch.</p>`}
        <div class="profil-fuss"><button class="link-knopf" id="profilReset">Statistik zurücksetzen</button></div>`;
    }
    d.innerHTML = `
      <div class="fenster-kopf"><h2>${rang[2]} ${esc(name)} <small class="pf-level">Lv ${L.lv}</small></h2><button class="icon-btn klein" data-zu aria-label="Schließen">✕</button></div>
      <div class="profil-reiter" role="tablist">${tabs.map(([k, t]) => `<button role="tab" data-reiter="${k}" aria-selected="${reiter === k}" class="${reiter === k ? "aktiv" : ""}">${t}</button>`).join("")}</div>
      <div class="fenster-inhalt">${inhalt}</div>`;
    $("[data-zu]", d).onclick = () => d.close();
    if (reiter === "figur") GN.figurTabBinden?.(d);
    $$("[data-reiter]", d).forEach((b) => (b.onclick = () => { Ton.klick(); reiter = b.dataset.reiter; fenster(); }));
    $("#profilReset", d)?.addEventListener("click", () => { if (confirm("Deine ganze Statistik löschen? (Ayris bleiben erhalten)")) { speichern(leer()); fenster(); } });
    $("#profilTitel", d)?.addEventListener("change", (ev) => { const q = laden(); q.titel = ev.target.value; speichern(q); });
    $("#profilFilter", d)?.addEventListener("change", (ev) => { filter = ev.target.value; fenster(); });
    $("#ssKopieren", d)?.addEventListener("click", () => navigator.clipboard?.writeText(codeLesbar(spielstandCode())).then(() => GN.toast("📋 Code kopiert!"), () => GN.toast(codeLesbar(spielstandCode()))));
    $("#ssJetzt", d)?.addEventListener("click", () => { sichern(); GN.toast("💾 Wird gesichert …"); });
    $("#ssAbmelden", d)?.addEventListener("click", abmelden);
    googleKnopf($("#ssGoogle", d));
    $("#ssLaden", d)?.addEventListener("click", () => {
      const roh = $("#ssEingabe", d).value.trim();
      if (roh.length > 40) { // alter langer Code
        const o = dekodieren(roh);
        if (!o?.profil?.spiele) return GN.toast("Der Code passt nicht.");
        if (!confirm("Profil und Ayris auf diesem Gerät durch den Code ersetzen?")) return;
        if (!spielstandUebernehmen(o)) return;
        GN.toast("✅ Profil übernommen!"); sichern(); return fenster();
      }
      codeLaden(roh, () => fenster());
    });
    $("#ssEingabe", d)?.addEventListener("input", (ev) => { if (ev.target.value.length > 40) ev.target.removeAttribute("maxlength"); });
    $$("[data-abholen]", d).forEach((b) => (b.onclick = () => {
      const q = laden(), k = b.dataset.abholen, wq = woche(q);
      if (wq.abgeholt.includes(k) || (wq.stand[k] || 0) < AUFGABEN[k].ziel) return;
      wq.abgeholt.push(k); speichern(q);
      GN.ayris?.aufgabeLohn(wq.id, k).then((lohn) => { if (lohn) { Ton.fanfare?.(); GN.fx?.knall?.(`🎁 +${zahl(lohn)} Д`, 2, "Wochen-Aufgabe"); } fenster(); });
    }));
    if (!d.open) d.showModal();
  }
  const knopf = $("#profilBtn");
  if (knopf) knopf.onclick = () => { Ton.klick(); fenster(); };
  GN.profilOeffnen = fenster;
  GN.spielstandCode = spielstandCode;
  GN.sichernSpaeter = sichernSpaeter;
  // God-Mode (nur Admin): Level setzen, Erfolge freischalten
  GN.godProfil = {
    level(lv) { const p = laden(); let xp = 0; for (let i = 1; i < lv; i++) xp += xpFuer(i); p.xp = xp; speichern(p); },
    alleErfolge() { const p = laden(); for (const e of alleErfolge()) p.erfolge[e[0]] ||= Date.now(); speichern(p); },
    leeren() { speichern(leer()); },
  };
})();
