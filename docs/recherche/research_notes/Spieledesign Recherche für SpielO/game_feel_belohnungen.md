# Game Feel, „Juice“ und faire Belohnungen für SpielO (Stand Nov. 2026)

> Methodischer Hinweis: In dieser Sitzung waren fast alle Primärquellen-Server gesperrt (dl.acm.org, arxiv.org, core.ac.uk, usk.de, pcgamer.com, pinsentmasons.com, people.csail.mit.edu, spiral.imperial.ac.uk). Die Belege unten stammen deshalb aus Suchergebnis-Auszügen; Primärtexte konnten nicht gegengelesen werden. Wo das die Aussage schwächt, steht es dabei. Für eine Nachprüfung müssten diese Hosts in den Netzwerkeinstellungen freigegeben werden.

## 1. Game Feel / Juice: Kerntechniken, Schlüsselquellen und Belege, wann Juice hilft oder schadet

### Takeaway
„Juice“ (übertriebenes, redundantes Feedback wie Partikel, Bildschirmwackeln, Ton, Squash & Stretch) verbessert das Spielerlebnis nachweislich, aber nach einer **umgekehrten U-Kurve**: mittlere bis hohe Dosis ist am besten, „extreme“ Dosis schneidet in Kaos großer Studie sogar schlechter ab als gar kein Juice. Juice wirkt vor allem über das Gefühl von Kompetenz und Wirksamkeit („effectance“), also dann, wenn es eine Spieleraktion klar bestätigt.

### Cited Findings
- „Juice it or lose it“: Martin „Grapefrukt“ Jonasson und Petri Purho, Nordic Game Jam, Mai 2012. Sie nehmen ein schlichtes Breakout-Spiel und fügen Schritt für Schritt Partikel, Screenshake, Sound und Animationen hinzu; die Demo ist als Open-Source-Projekt „juicy-breakout“ verfügbar — [gamejuice.pages.dev](https://gamejuice.pages.dev/articles/juice-it-or-lose-it-lessons); [Quinnipiac-Kursseite](https://mywebspace.quinnipiac.edu/jbwarren/archive/2018-410/class-04.html)
- „The Art of Screenshake“ (Jan Willem Nijman, Vlambeer, 2013): Laut Zusammenfassungen Dritter u. a. Grundanimation und Ton, weniger Gegner-HP, höhere Feuerrate, Mündungsfeuer, geringere Treffergenauigkeit für mehr Dynamik, größere Explosionen, „Permanenz“ (Rauch, Hülsen bleiben liegen), Bedeutung (Game-Over-Bildschirm), Zeitlupe. Reihenfolge nicht vom Original bestätigt — [DK Liao, Nachbau-Devlog](https://dkliao.itch.io/the-art-of-screenshake-recreation/devlog/451576/quick-breakdown-of-all-the-effects); [Uni Bayreuth, GxD 10 Game Feel (Folien)](https://medienwissenschaft.uni-bayreuth.de/wp-content/uploads/GxD-10-Game-Feel.pdf)
- Hicks, Gerling, Dickinson, Vanden Abeele (CHI PLAY 2019) „Juicy Game Design: Understanding the Impact of Visual Embellishments on Player Experience“: definiert „Visual Embellishments“ als Gestaltungselemente, die Information unterstützen, die bereits auf anderem Weg vermittelt wird (also Redundanz = Kern von Juice); Nutzerstudie mit 40 Teilnehmenden. Detailergebnisse konnten nicht eingesehen werden — [bibtex CHI PLAY 2019](https://bibtex.github.io/CHI-PLAY-2019-HicksGDA.html); [AMiner](https://www.aminer.org/pub/5daed34e3a55ac02c96451d3/juicy-game-design-understanding-the-impact-of-visual-embellishments-on-player-experience)
- Hicks, Dickinson, Holopainen, Gerling (DiGRA 2018) „Good Game Feel: An Empirically Grounded Framework for Juicy Design“: Rahmenmodell aus einer Befragung von Spieldesignern, anschließend in Nutzerstudien angewendet — [DiGRA Digital Library](https://dl.digra.org/index.php/dl/article/view/936)
- Kao (2020) „The effects of juiciness in an action RPG“, Entertainment Computing 34, 100359: Juiciness beeinflusste Kompetenz, Autonomie, Präsenz/Immersion, Interesse/Spaß, Spielzeit und Leistung signifikant; **mittlere und hohe Juiciness schlugen niedrige und extreme**; extreme Juiciness lag unter „gar kein Juice“ (p < 0,05). Große Online-Stichprobe (n ≈ 3.018 laut zitierender Arbeit; nicht am Original geprüft) — [Semantic Scholar](https://www.semanticscholar.org/paper/The-effects-of-juiciness-in-an-action-RPG-Kao/e6e992740cb02b99555722cbfdd235c35c35e746); [ResearchGate](https://www.researchgate.net/publication/339467686_The_Effects_of_Juiciness_in_an_Action_RPG)
- Kao et al. (CHI 2024) „How does Juicy Game Feedback Motivate? Testing Curiosity, Competence, and Effectance“: prüft, über welche Motive Juice wirkt (Neugier, Kompetenz, Wirksamkeit/Effectance). Vorarbeit: Ballou et al. 2021 zu Effectance. Detailergebnisse nicht abrufbar — [ACM DOI 10.1145/3613904.3642656](https://dx.doi.org/10.1145/3613904.3642656); [Ballou 2021 PDF](https://people.csail.mit.edu/dkao/pdf/ballou2021effectance.pdf)
- Hicks, Rogers, Gerling, Nacke (CHI PLAY 2024, PACM HCI 8, Art. 319) „Juicy Audio“: Prinzipien des Juicy Design gelten auch für Audio/Sounddesign — [ACM 10.1145/3677084](https://dl.acm.org/doi/abs/10.1145/3677084); [Staffordshire eprint](https://eprints.staffs.ac.uk/8527/1/3677084.pdf)
- Meiners, Reich, Hicks, Alexandrovsky, Gerling (FDG 2025) „Lushness in Game Design“: untersucht nicht-interaktive Verzierungen (dekorative Hintergründe, Objekte ohne Interaktion) als eigene, weniger verstandene Kategorie — [ACM 10.1145/3723498.3723720](https://dl.acm.org/doi/abs/10.1145/3723498.3723720)
- Singhal & Schneider (2021) „Juicy Haptic Design“: Vibrationsfeedback, ob „wenig“ oder „viel“ Juice, verbesserte Messwerte des Spielerlebnisses — [Uni Waterloo Haptic Experience Lab](https://uwaterloo.ca/haptic-experience-lab/projects/juicy-haptic-design-vibrotactile-embellishments-can-improve)
- Zu viel Juice wird von Spielern als desorientierend beschrieben (Anekdote aus Game-Jam-Feedback) — [itch.io-Post](https://itch.io/post/6252406)
- Auch außerhalb von Spielen untersucht: „Juicy Interactive Visualization“ (2026) über übermäßiges Feedback in Visualisierungen, und „Juicy or Dry?“ (2025) als Vergleichsstudie — [arXiv 2610.08681](https://arxiv.org/html/2610.08681); [arXiv 2506.17011](https://arxiv.org/pdf/2506.17011)

### Inferences
- Für SpielO bedeutet die U-Kurve: Ein globaler „Effekte“-Regler (aus / dezent / normal) ist sinnvoller als „immer mehr“. Die Voreinstellung sollte bei „mittel“ liegen, nicht bei „maximal“.
- Weil Juice über Kompetenz/Wirksamkeit wirkt, gehört der stärkste Effekt an die **eigene Aktion des Spielers** (Antwort eingeloggt, Karte gespielt, Schlange frisst), nicht an Hintergrunddeko oder an fremde Züge.
- Kernwerkzeugkasten (allgemeines Fachwissen, aus den Talks oben abgeleitet): Easing statt linearer Bewegung, Squash & Stretch bei Knöpfen/Karten, kurze Partikelstöße, Hit-Stop/Freeze-Frames (30–100 ms) bei Treffern, kleines, schnell abklingendes Screenshake nur bei echten Höhepunkten, Ton exakt synchron zum visuellen Ereignis, „Permanenz“ (Spuren bleiben kurz liegen).
- Steve Swinks Buch „Game Feel: A Game Designer's Guide to Virtual Sensation“ (2008) ist die klassische Grundlage (Echtzeit-Steuerung, simulierter Raum, Politur), behandelt aber vor allem Echtzeit-Steuerung, weniger rundenbasierte Spiele. Nicht in dieser Sitzung belegt.

### Gaps
- Konkrete Ergebnisse von Hicks 2019 und Kao 2024 (welches Motiv am stärksten wirkt) konnten nicht gelesen werden (ACM/arXiv gesperrt).
- Keine Studie gefunden, die Juice speziell in Quiz-, Karten- oder Partyspielen misst; die Belege stammen aus Action-Spielen (Breakout, Action-RPG, Shooter).
- Swinks Buch und die GDC-Vault-Talks konnten nicht direkt geprüft werden.

## 2. Juice in rundenbasierten, Quiz- und Kartenspielen; wie viel ist zu viel; Barrierefreiheit

### Takeaway
In ruhigen Spielen sollte Juice Ergebnisse bestätigen (richtig/falsch, Punkte, Serien, Auflösung), statt ständig zu wackeln. Bewegungseffekte brauchen einen Schalter und sollten `prefers-reduced-motion` respektieren; Blitzen darf nie öfter als 3-mal pro Sekunde auftreten, und zwar unabhängig von Einstellungen.

### Cited Findings
- Xbox Accessibility Guideline 117: Kamerawackeln, Kamerawippen und Bewegungsunschärfe vermeiden **oder** abschaltbar machen; Beispiel Halo Infinite mit 0–100-%-Reglern für Screenshake und Radial-Blur. Microsoft ordnet Screenshake als Auslöser für Reisekrankheit/Motion Sickness ein — [Microsoft Learn, XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117)
- WCAG 2.1/2.2, Erfolgskriterium 2.3.1 (Stufe A): Inhalte dürfen nicht öfter als dreimal pro Sekunde blitzen (außer unter allgemeinen und Rotblitz-Schwellen); 2.3.2 (AAA) verbietet mehr als drei Blitze pro Sekunde ganz — [W3C Understanding 2.3.1](https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold); [W3C Understanding 2.3.2](https://www.w3.org/WAI/WCAG21/Understanding/three-flashes.html)
- `prefers-reduced-motion` liest die Betriebssystem-Einstellung und ist in CSS und JS nutzbar; „reduzierte Bewegung“ heißt nicht „keine Bewegung“: vor allem dekoratives Skalieren, Drehen, Wellen entfernen. Blitzen ist das höchste Risiko und darf sich nicht allein auf diese Einstellung verlassen — [web.dev Learn Accessibility: Motion](https://web.dev/learn/accessibility/motion?hl=en-us); [specification.website, Reduced motion](https://specification.website/spec/accessibility/reduced-motion/)
- Für Kombos/Serien: Tonhöhe bei aufeinanderfolgenden Treffern schrittweise anheben, ein Halbton als natürliche Schrittweite — [Game Developer, „The power of pitch shifting“](https://gamedeveloper.com/audio/the-power-of-pitch-shifting)

### Inferences
- Muster für Quiz (Wissensduell, Millionenfrage, Quizwand): Auswahl leicht eindrücken (Squash), kurze Spannungspause (200–600 ms) vor der Auflösung, dann richtig = grünes Aufleuchten + kleiner Partikelstoß + aufsteigender Ton; falsch = kurzes horizontales Zittern **nur des Antwortfelds** (nicht des Bildschirms) + gedämpfter, nicht strafender Ton; richtige Antwort immer zusätzlich hervorheben (lernfreundlich).
- Punkte hochzählen statt springen lassen (Count-up mit Ease-out, 400–1000 ms, Ton-„Ticks“ mit leicht steigender Tonhöhe); bei vielen Spielern gleichzeitig nur den eigenen Wert ausführlich animieren.
- Serien/Combos: Effekt stufenweise steigern (z. B. 3er-, 5er-, 10er-Serie) mit Halbton-Schritten; nach einem Fehler leise zurücksetzen, ohne „Verlust“-Inszenierung.
- Ergebnis-Enthüllung (Podest): von hinten nach vorne aufdecken, Spannung durch Pausen, Konfetti nur für Platz 1 bzw. für den eigenen Sieg; Animationen überspringbar (Tipp/Klick), damit Mehrspieler-Runden nicht ausgebremst werden.
- „Zu viel“-Warnsignale: Effekte bei fremden Zügen genauso stark wie bei eigenen; Screenshake bei Routineaktionen; Animationen, die die nächste Eingabe blockieren; Effekte, die bei 320 px die Information verdecken.
- Einstellungen: ein Schalter „Bewegung reduzieren“ (Standard = Systemwert), ein Schalter „Bildschirmwackeln“, getrennte Lautstärken für Effekte/Musik, Vibration (Handy) abschaltbar.

### Gaps
- Keine empirische Studie zu Juice speziell bei Quiz-Feedback (richtig/falsch) gefunden.
- Ob die Game Accessibility Guidelines (gameaccessibilityguidelines.com) einen eigenen Punkt zu Screenshake haben, blieb ungeprüft.

## 3. Sounddesign für UI und Casual Games: Schichtung, Variation, Lautstärke, Ermüdung

### Takeaway
Wenige Varianten pro Geräusch plus leichte, eng begrenzte Zufalls-Tonhöhe verhindern Ermüdung; manche Signale (z. B. „richtig“) sollen aber bewusst gleich klingen, damit sie wiedererkannt werden. Häufige UI-Töne brauchen ein Stimmenlimit.

### Cited Findings
- Abhilfe gegen eintönige UI-Töne: einige Varianten zufällig wählen oder schon eine leichte Zufalls-Tonhöhe — [Audiokinetic, „Approaching UI Audio from a UI Design Perspective – Part 2“](https://www.audiokinetic.com/en/approaching-ui-audio-ui-design-perspective-2)
- Üblich: 4+ Varianten aufnehmen und zufällig abspielen — [Packt, „Randomizing audio“](https://subscription.packtpub.com/book/game-development/9781787286450/2/02lvl1sec17/randomizing-audio)
- Zufallsbereich für Tonhöhe/Lautstärke klein halten, sonst klingt es albern; starkes Pitch-Shifting erzeugt einen „Chipmunk“-Effekt, und Tonhöhen-/Lautstärkevariation allein wirkt nicht wirklich natürlich — [itch.io-Post](https://itch.io/post/2759387); [US-Patent 10453434 (Hintergrundteil)](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10453434)
- Nicht alles randomisieren: Manche Töne brauchen Wiederholung als „Sicherheit der Wiedererkennung“; Designer führen einen „Nervfaktor“ je Ton, weil Wiederholung Hörermüdung und Monotonie Langeweile erzeugt — [A Sound Effect, Game Audio Immersion](https://asoundeffect.com/game-audio-immersion/)
- Steigende Tonhöhe für verkettete Aktionen, Halbton als Schrittweite — [Game Developer](https://gamedeveloper.com/audio/the-power-of-pitch-shifting)
- Stimmenlimit pro Tontyp bei schnell ausgelösten UI-Tönen (z. B. Hover), damit Kanäle nicht verstopfen — [PremiumBeat, „Keeping Out the Clutter“](https://www.premiumbeat.com/blog/?p=3944)
- Juicy-Design-Prinzipien lassen sich auf Audio übertragen (Hicks et al. 2024) — [ACM 10.1145/3677084](https://dl.acm.org/doi/abs/10.1145/3677084)

### Inferences
- Für SpielO (Web Audio): pro Effekt 2–4 Samples, `playbackRate` zufällig in ca. ±3–5 % (≈ ±1 Halbton), Lautstärke ±1–2 dB; Bestätigungs-/Fehler-Signale fest lassen.
- Schichtung: Ein Effekt aus Transient (Klick/Anschlag) + Körper (Ton) + optional Schweif (Glitzern) — nur Höhepunkte bekommen alle drei Schichten.
- Hover-Töne auf dem Handy entfallen; auf Desktop sparsam und mit Mindestabstand (z. B. 60–80 ms) bzw. max. 1–2 gleichzeitige Stimmen.
- Lautstärke-Hierarchie: Spielinformation (Zug, Timer-Warnung) > Belohnung > UI-Klicks > Musik; Musik bei Ansagen kurz absenken („Ducking“).
- Ermüdung in langen Spielabenden: Timer-Tickgeräusche nur in den letzten Sekunden, nicht dauerhaft.

### Gaps
- Keine Quelle speziell zu Casual-/Browser-Partyspielen gefunden; die Belege stammen aus allgemeiner Spiel- und UI-Audio-Praxis.
- Keine belastbaren Zahlenwerte (dB-Abstände, Pitch-Spannen) aus Studien; die Zahlen oben sind Erfahrungswerte.

## 4. Faire Progression und Belohnungen: Login-Belohnungen vs. Serien-Druck, XP/Level, Erfolge, Wochenaufgaben; Dark Patterns

### Takeaway
Serien (Streaks) mit eskalierenden Belohnungen gelten in Forschung und Verbraucherschutz als stärkstes Druckmittel („playing by appointment“, Verlustaversion). Fair ist: Belohnung für Spielen statt fürs Einloggen, kein Verlust bei Pause, Wochen- statt Tagesrhythmus, Transparenz über Werte und Wahrscheinlichkeiten.

### Cited Findings
- Zagal, Björk, Lewis (FDG 2013) „Dark Patterns in the Design of Games“: Dark Patterns = vom Entwickler bewusst eingesetzte Muster, die negative Erfahrungen für Spieler verursachen; drei Gruppen: zeitlich (z. B. Grinding, Termin-Spielen), monetär (z. B. Pay-to-Skip), sozial (z. B. soziale Pyramidensysteme). Anzahl der Typen schwankt in Sekundärquellen — [Chalmers Research](https://research.chalmers.se/en/publication/177148); [deceptive.design](https://deceptive.design/articles/dark-patterns-in-the-design-of-games)
- Gegenposition: Deterding, Stenros, Montola (DiGRA 2020) „Against ‚Dark Game Design Patterns‘“ halten das Konzept für keinen produktiven Ausgangspunkt ethischer Analyse — [White Rose eprint](https://eprints.whiterose.ac.uk/156460/1/DiGRA_2020_paper_189.pdf)
- Studie über 1.496 Mobilspiele (Dez. 2024): Dark Patterns sind auch in Spielen verbreitet, die als harmlos gelten; „playing by appointment“ = tägliches Zurückkommen für Quests — [arXiv 2412.05039](https://arxiv.org/abs/2412.05039)
- Top-Grossing-F2P-Studie 2025: tägliche Belohnungen, undurchsichtige Spielwährungen, Lootboxen und soziale Anreize laufen zusammen; mehrere Taktiken ähneln Glücksspieldynamiken — [deceptive.design, Taxonomie in GaaS-Spielen](https://deceptive.design/articles/designing-for-monetization-a-taxonomy-of-dark-patterns-in-top-grossing-gaas-video-games)
- Chris Wilson (Mitgründer Path of Exile): Login-Serien mit eskalierenden Belohnungen, die einen einzigen verpassten Tag bestrafen, sind das extremste Beispiel; selbst leichte Tagesaufgaben erzeugen Pflichtgefühl, „damit die einfachen Belohnungen nicht verfallen“ — [GamesRadar](https://www.gamesradar.com/games/when-i-was-growing-up-games-were-designed-to-be-fun-not-manipulative-path-of-exile-co-creator-shines-a-blacklight-on-the-bulls-t-design-tricks-infesting-all-my-live-service-games)
- vzbv (Verbraucherzentrale Bundesverband), März 2025: Katalog manipulativer Designs in Online-Spielen, u. a. „Aufforderung zum täglichen Spielen“; § 4a UWG (aggressive Geschäftspraktiken) sei zu eng gefasst — [vzbv PDF](https://www.vzbv.de/sites/default/files/2025-04/25-03-11_Additional_information_vzbv_manipulative_design_online-games.pdf)
- Bournemouth-Studie 2026 zur Spielerwahrnehmung: Bewusstsein und Transparenz allein reichen nicht, konkrete Gestaltungs- und Politikmaßnahmen (Geldtransparenz, Wertklarheit in der UI) sind nötig — [Bournemouth eprint](https://eprints.bournemouth.ac.uk/42451/1/PACMHCIv10i7-4290.pdf)
- Praxisempfehlung: „verzeihende“ Serien und zeitlich begrenzte Belohnungen nur maßvoll; Serien verstärken FOMO — [LogRocket Blog](https://blog.logrocket.com/?p=188977)
- Duolingo (Eigenangaben, korrelativ): Verlustaversion als Motor; „Streak Freeze“ soll Flexibilität geben, Verweis auf Penn/UCLA-Studie, dass etwas „Spielraum“ motivierender ist als starre Regeln; bis zu zwei Freezes gleichzeitig → +0,38 % tägliche Nutzer — [Duolingo Blog, Streak](https://blog.duolingo.com/how-duolingo-streak-builds-habit); [Duolingo Streak Research](https://blog.duolingo.com/duolingo-streak-research/)
- Kritik: Ein verlorener Streak wird zum bequemen Ausstiegspunkt gerade für die treuesten Nutzer — [UX Collective](https://uxdesign.cc/3-reframing-streaks-on-duolingo-5-ideas-for-a-more-healthy-and-flexible-approach-to-language-8fd89545771e); [Mobbin, Analyse von 859 Streak-Designs](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs)
- EU Digital Fairness Act (Kommissionsvorschlag, ca. 10./11. Nov. 2026, Datum in Quellen uneinheitlich): Realgeldwert von Spielwährungskäufen muss klar angezeigt werden; Art. 15 regelt **bezahlte** Zufallsbelohnungen (Lootboxen, Glücksräder, Kartenpacks); bezahlte Lootboxen für unter 18-Jährige verboten, Abschaltoption für Erwachsene; Begleitvorschlag „EU KIDS Act“. Impact Assessment: Lootboxen in 46 % der geprüften Spiele, davon 78 % mit Spielwährungen. Noch nicht in Kraft; Parlament und Rat müssen zustimmen; Branchenverbände protestieren — [Game Developer](https://www.gamedeveloper.com/business/european-union-proposes-digital-fairness-act-which-could-have-major-effects-on-game-development); [Freshfields](https://technologyquotient.freshfields.com/post/102ltio/the-eus-proposed-digital-fairness-act-a-game-developers-guide-to-potential-imp); [God is a Geek](https://godisageek.com/2026/11/eu-loot-box-pay-to-win-ban-minors/); [gaming.net](https://www.gaming.net/european-commission-proposes-loot-box-and-virtual-currency-rules/)
- In der Fachliteratur wird zunehmend „deceptive design“ statt „dark patterns“ verwendet — [deceptive.design](https://deceptive.design/articles/dark-patterns-in-the-design-of-games)

### Inferences
- SpielO-Leitlinien (abgeleitet):
  - Belohnungen fürs **Spielen** (XP pro Partie, Wochenaufgaben), nicht fürs bloße Einloggen; keine eskalierende Tagesserie.
  - Wochenaufgaben statt Tagesaufgaben; ungenutzte Aufgaben verfallen ohne Strafe, keine Countdown-Uhren in Rot; keine Push-/Toast-Erinnerungen „Deine Serie läuft ab“.
  - Falls Serien gezeigt werden: als positive Statistik („beste Serie“), nie als drohender Verlust; automatischer Schutz (z. B. 1–2 freie Tage pro Woche).
  - XP-Kurve so, dass Level auch für Gelegenheitsspieler erreichbar sind; Level schalten Kosmetik/Titel frei, keinen spielerischen Vorteil gegenüber anderen Spielern (Partyspiele sollen fair bleiben).
  - Erfolge: Mischung aus Lern-/Entdeckungszielen („jedes Spiel einmal gespielt“) und Können; keine Erfolge, die exzessive Spielzeit belohnen („100 Stunden gespielt“) oder Glücksspiel-Volumen („1 Mio. Д gesetzt“).
  - Keine zufälligen Belohnungskisten (variable Quote) als Belohnung für Aufgaben; feste, vorher angezeigte Belohnungen.
- Da bei SpielO nichts kaufbar ist, greifen DFA-Regeln zu bezahlten Zufallsmechaniken und Währungstransparenz voraussichtlich nicht direkt — die Grundsätze (Transparenz, Abschaltbarkeit, Minderjährigenschutz) eignen sich aber als freiwilliger Standard.

### Gaps
- Keine unabhängige, begutachtete Studie zu „Streak-Angst“ gefunden; Belege zu Streaks stammen überwiegend aus Duolingo-Eigenangaben und Kommentaren.
- Endgültiger DFA-Text und Zeitplan nicht verifiziert (Kommissionsseite nicht abgerufen); unklar, ob nicht-monetäre Mechaniken (Tagesbelohnungen ohne Kauf) vom Entwurf erfasst werden.
- Primärtexte (vzbv-PDF, Bournemouth, arXiv-Studien) nur über Suchauszüge, nicht im Volltext geprüft.

## 5. Spielgeld-Casino: rechtlicher und ethischer Rahmen in Deutschland/EU

### Takeaway
Simuliertes Glücksspiel ohne Echtgeld ist in Deutschland kein Glücksspiel im Sinne des GlüStV (sofern es keinen Einsatz mit Geldwert gibt), wird aber im Jugendschutz als Risiko bewertet: Die USK hat „Glücksspiel“ seit 2020 als Wirkungsaspekt in den Leitkriterien, standardisiert wurden simulierte Formen in Online-Games mit „ab 16“ eingestuft; PEGI vergibt für Casino-Simulation „18“, seit 2025 aber „12“ für bloße Glücksspiel-Themen (Balatro). SpielO sollte das Casino daher klar als Spielgeld kennzeichnen und ggf. hinter eine Altersabfrage legen.

### Cited Findings
- USK: 2019 war simuliertes Glücksspiel nicht Teil der Leitkriterien (Beispiel NBA 2K20 ab 0) — [heise](https://www.heise.de/news/Simuliertes-Gluecksspiel-Warum-die-USK-Spiele-wie-NBA-2k20-fuer-Kinder-freigibt-4521508.html); [ComputerBase](https://www.computerbase.de/news/gaming/usk-simuliertes-gluecksspiel-videospiel.69053/)
- USK-Beirat nahm im August 2020 „Glücksspiel“ als eigenen Aspekt der Wirkungsmacht in die Leitkriterien auf; gemeint sind Elemente, die die Einstellung zur Teilnahme an Glücksspielen beeinflussen können; Lootboxen/In-Game-Käufe damals nicht Teil der inhaltlichen Einstufung — [USK, „USK erweitert ihre Leitkriterien“](https://usk.de/usk-erweitert-ihre-leitkriterien/); [USK, „Simuliertes Glücksspiel und Jugendschutz“](https://usk.de/simuliertes-gluecksspiel-und-jugendschutz/); [ComputerBase 2020](https://www.computerbase.de/2020-08/usk-gluecksspiel-bewertung/)
- Seit 1. Jan. 2023 neue Leitkriterien auf Basis der JuSchG-Novelle 2021 (Nutzungsrisiken wie In-Game-Käufe, Chats, Lootboxen; Zusatzhinweise auf Kennzeichen) — [PC-Welt](https://www.pcwelt.de/article/1435318/usk-ab-2023-neue-logos-und-hinweise-auf-spiele-verpackungen.html); [winfuture](https://winfuture.de/news,133526.html)
- Erweiterung der Leitkriterien zum 1. Jan. 2025 um „glücksspielähnliche Mechanismen“ (Lootboxen, Chat-/Kauffunktionen, exzessive Nutzung) — [GamesWirtschaft](https://www.gameswirtschaft.de/politik/usk-altersfreigaben-leitkriterien-lootboxen-161224/)
- BzKJ-Papier „Altersbewertung von Online-Games mit (simuliertem) Online-Glücksspiel“: für simulierte Formen wurde als standardisiertes IARC/USK-Verhalten „ab 16 Jahren“ angesetzt (Datierung vermutlich 2023, nicht eindeutig) — [BzKJ PDF](https://www.bzkj.de/resource/blob/221582/72133e158b21b408edd99fa379723ad6/20231-altersbewertung-data.pdf)
- PEGI: seit 2020 erhalten Spiele, die Glücksspiel „lehren oder fördern“, PEGI 18 (vorher 12/16 möglich) — [AskAboutGames](https://www.askaboutgames.com/news/pegi-rating-for-gambling-is-now-always-18); [PEGI, Labels](https://www.pegi.info/what-do-the-labels-mean)
- PEGI 2025: Balatro und Luck Be A Landlord von 18 auf 12 herabgestuft; 18 bleibt für Spiele, die typische Casino-/Wetthallen-Glücksspiele simulieren — [PC Gamer](https://www.pcgamer.com/games/roguelike/pegi-digs-its-heels-in-over-balatros-18-rating-according-to-its-disappointed-dev-blaming-eu-laws-blaming-storefronts-waiting-for-the-future); [Reed Smith zu PEGI-Risikokategorien](https://www.reedsmith.com/articles/pegi-launches-interactive-risk-categories-overhauls-age-ratings-for-loot-boxes-in-game-spending-and-communication-features/)
- GlüStV 2021: Werbung für virtuelle Automatenspiele/Online-Casino im Internet zwischen 6 und 21 Uhr verboten; Werbung darf Ergebnisse nicht als beeinflussbar darstellen; „Casino“ als Begriff bei virtuellen Automatenspielen nur eingeschränkt (§ 22a Abs. 11) — [ISA-Guide](https://www.isa-guide.de/isa-law/articles/275878.html); [GlüStV 2021, Text](https://gluecksspiel-behoerde.de/images/pdf/201029_Gluecksspielstaatsvertrag_2021.pdf); [casino.de FAQ](https://www.casino.de/gluecksspielstaatsvertrag/)
- Spiele-Branche zum GlüStV 2021 — [GamesWirtschaft](https://www.gameswirtschaft.de/politik/gluecksspielstaatsvertrag-games-branche/)
- DFA-Entwurf (s. Abschnitt 4) zielt auf **bezahlte** Zufallsmechaniken — [Game Developer](https://www.gamedeveloper.com/business/european-union-proposes-digital-fairness-act-which-could-have-major-effects-on-game-development)

### Inferences
- Rechtlich (keine Rechtsberatung): Glücksspiel nach § 3 GlüStV setzt ein Entgelt für eine Gewinnchance voraus; ohne Kauf, Auszahlung oder handelbaren Wert der „Ayris“ dürfte das SpielO-Casino kein Glücksspiel im Rechtssinn sein. Das hängt daran, dass Ayris weder kaufbar noch übertragbar noch in Echtwert tauschbar sind; das sollte so bleiben (auch keine Tauschbörse zwischen Spielern).
- Jugendschutz: Da USK/PEGI simulierte Casino-Spiele mit 16 bzw. 18 einstufen, ist eine freiwillige Maßnahme sinnvoll: Casino-Bereich mit Hinweis „Spielgeld, ab 16/18 empfohlen“, Altersbestätigung beim ersten Öffnen, Abschaltmöglichkeit (z. B. über `config.json`/Spieleabend), kein Casino-Teaser auf der Startseite für alle.
- Verantwortungsvolles Design auch ohne Echtgeld: echte, angezeigte Quoten (keine manipulierten „Beinahe-Gewinne“), keine Verlust-als-Gewinn-Inszenierung (kleiner Gewinn unter Einsatz darf nicht wie ein Sieg gefeiert werden), Ayris-Nachschub ohne Druck (fester Grundbetrag statt „nur heute“-Boni), Bestenliste nicht nach Gesamteinsatz, sondern z. B. nach Kontostand, Pausenhinweis nach längerer Sitzung, kein Begriff, der Echtgeld-Casinos bewirbt oder verlinkt.
- Kein Werbeverbot-Risiko solange keine Verbindung zu echten Anbietern besteht; Links/Werbung für Echtgeld-Casinos wären problematisch (GlüStV-Werberegeln).

### Gaps
- Aktueller Wortlaut der USK-Leitkriterien zu simuliertem Glücksspiel (Fassung 2025) nicht eingesehen (usk.de gesperrt); Einstufung „ab 16“ stammt aus einem BzKJ-Papier mit unklarer Datierung.
- Aktueller PEGI-Kriterientext (nach Balatro-Änderung 2025) nicht direkt auf pegi.info geprüft.
- Keine Quelle gefunden, die explizit klärt, ob Gratis-„Social Casinos“ ohne Kaufoption unter den GlüStV oder den JMStV fallen; dazu Kommentarliteratur/Rechtsprechung prüfen.
- Unklar, ob SpielO als nicht gekennzeichnetes Telemedienangebot unter JMStV-Pflichten (z. B. Jugendschutzprogramm-Kennzeichnung) fällt.
