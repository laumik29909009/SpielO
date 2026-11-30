# Web-Animationen und Motion Design für SpielO (Stand Ende 2026)

> Hinweis zur Methode: In dieser Sitzung waren direkte Seitenabrufe (WebFetch) für nngroup.com, web.dev, developer.chrome.com und emilkowal.ski gesperrt (Netzwerk-Allowlist). Alle Belege stammen daher aus Suchergebnis-Auszügen der genannten Primärseiten; wo nur Sekundärquellen vorlagen, ist das markiert. Zahlen bitte vor der Übernahme in Code gegen die Originalseiten prüfen.

## 1. Dauern und Easing-Kurven (Micro-Interactions, Ansichtswechsel, Eintritte, Ergebnis-Enthüllung)

### Takeaway
Experten sind sich einig: die meisten UI-Animationen gehören in 100–400 ms (NN/g), Mikro-Feedback um 100 ms, Dialoge/Ansichtswechsel 200–300 ms, nur große Bewegungen oder federnde Kurven bis ~500 ms. Standard-Easing für Eintritte ist „ease-out“ (schnell starten, weich landen); ease-in nur für Austritte. Längere, inszenierte Momente (Podest, Siegerehrung) sind die bewusste Ausnahme, nicht die Regel.

### Cited Findings
- NN/g: Die meisten Animationen sollten 100–500 ms dauern, abhängig von Komplexität und Bewegungsstrecke; Ziel ist die kürzeste Dauer, die nicht ruckartig wirkt. Einfaches Feedback (Checkbox, Schalter) ~100 ms („fühlt sich sofort an“), größere Bildschirmwechsel wie ein Modal 200–300 ms. Ab 500 ms „fühlen sich Animationen wie ein echter Hemmschuh an“; in den meisten Fällen sind 100–400 ms angemessen. — [NN/g: Animation Duration](https://nngroup.com/articles/animation-duration)
- Val Head: 200–500 ms als Startbereich für Interface-Animationen; kleine Elemente/kleine Änderungen am unteren Ende (200–300 ms), große Bewegungen oder komplexes Bounce-/Elastic-Easing bei 400–500 ms. Wichtiger als exakte Zahlen sei, dass es sich richtig anfühlt. — [Val Head: How fast should your UI animations be?](https://valhead.com/?p=2978)
- Emil Kowalski (Design Engineer, u. a. Sonner/Vaul): bestes Easing für UI ist ease-out (startet schnell, bremst am Ende); UI-Animationen sollten in der Regel unter 300 ms bleiben; per Tastatur ausgelöste Aktionen nicht animieren, weil sie hundertfach am Tag wiederholt werden und dadurch langsam wirken. — [emilkowal.ski: Great animations](https://emilkowal.ski/ui/great-animations)
- Kowalskis Standards-Datei (eigenes GitHub-Repo, aber als „Skill“-Datei formuliert): Modals/Drawer 200–500 ms, Dropdowns/Selects 150–250 ms; Häufigkeitstabelle: 100+ Mal am Tag (Shortcuts, Befehlspalette) = nie animieren; seltenere Dinge (Modal, Toast) = Standardanimation. — [emilkowalski/skills STANDARDS.md](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md) (Sekundärcharakter: Zusammenfassung, nicht Artikel)
- Material Design 3 (über Android-/Flutter-Implementierungen belegt, Originalseite nicht abrufbar): Dauer-Tokens von Short1 = 50 ms bis ExtraLong4 = 1000 ms; „emphasized decelerate“ `cubic-bezier(0.05, 0.7, 0.1, 1)` für Elemente, die den Bildschirm betreten; „emphasized accelerate“ `cubic-bezier(0.3, 0, 0.8, 0.15)` für Elemente, die ihn verlassen. — [material-components-android Motion.md](https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md?ref=androidweekly.io); [Compose Easing Tokens (Sekundär)](https://skill-wiki.github.io/atom/android-compose/rule-motion-easing-tokens); [Flutter motion_template.dart](https://flutter.googlesource.com/mirrors/flutter/+/HEAD/dev/tools/gen_defaults/lib/motion_template.dart)
- Konflikt: Eine Bevy-Implementierung gibt das Basis-„emphasized“-Easing als `cubic-bezier(0.2, 0, 0, 1)` an; das ist nicht identisch mit der decelerate-Variante. — [bevy_material_ui motion.rs](https://docs.rs/crate/bevy_material_ui/latest/source/src/motion.rs)
- Ältere (Material-2-)Anleitung: Standard-Easing mit 300 ms, emphasized mit 650 ms. — [material.io customization (M2, veraltet)](https://material.io/design/motion/customization.html)
- Asymmetrisches Timing (Eintritt ≠ Austritt) ist ein eigenes web.dev-Thema (Paul Lewis): Austritte dürfen schneller sein als Eintritte. — [web.dev: Asymmetric animation timing](https://web.dev/asymmetric-animation-timing/) (Inhalt nur per Titel/Snippet belegt; ältere Anleitung, ca. 2014–2016)
- Apple HIG (über Zitate): „Füge Bewegung nicht um der Bewegung willen hinzu“; häufige Interaktionen eher nicht animieren; kurze, präzise Feedback-Animationen wirken leichter und informativer als auffällige. — [Apple HIG Motion (JSON)](https://developer.apple.com/tutorials/data/design/human-interface-guidelines/motion.json); [Apple HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)

### Inferences
- Vorschlag für SpielO-Tokens (aus obigen Quellen abgeleitet, nicht selbst zitierbar): `--t-mikro: 100ms` (Knopf-Druck, Häkchen), `--t-klein: 180–200ms` (Tooltip, Dropdown, Karten-Hover), `--t-mittel: 280–320ms` (Dialog, Ansichtswechsel Startseite→Lobby), `--t-gross: 450–500ms` (Spielschachtel aus dem Regal ziehen), inszenierte Ergebnis-Momente 1,5–4 s gesamt, aber gestaffelt aus kurzen Einzelbewegungen.
- Easing: Eintritt `cubic-bezier(0.05, 0.7, 0.1, 1)` (M3 emphasized decelerate), Austritt `cubic-bezier(0.3, 0, 0.8, 0.15)`, Positionswechsel auf dem Bildschirm `cubic-bezier(0.2, 0, 0, 1)`. Austritte ca. 2/3 der Eintrittsdauer.
- Für „Karton & Druckfarbe“: Pappe hat Masse und wenig Elastizität → kaum Überschwingen bei Schachteln (kein Gummi-Bounce), aber ein kurzes, gedämpftes Aufsetzen (kleiner Überschwinger von 2–4 %, z. B. per `linear()`-Feder) passt zu „Schachtel landet auf dem Tisch“.
- Häufige Aktionen im Spiel (Karte ausspielen, Würfeln zum 50. Mal) kurz halten bzw. über den Tempo-Regler (`spiele/tempo.js`) skalierbar machen; das deckt sich mit Kowalskis Häufigkeitsregel.

### Gaps
- Offizielle M3-Werte für emphasized-Dauern (Medium/Long-Tokens in ms) konnten nicht direkt von m3.material.io gelesen werden.
- Rachel Nabors' konkrete Zahlen wurden nicht gefunden.
- Apple-HIG-Volltext nicht abrufbar; Zitate stammen aus Auszügen/Drittseiten.

## 2. Was „hochwertig“ von „billig“ unterscheidet (Choreografie, Inszenierung, Federn) und wahrgenommene Wartezeit

### Takeaway
Premium-Motion ist zweckgebunden, kurz und bewusst gesetzt: wenige, choreografierte Momente mit klarer Pointe statt verstreuter Effekte überall. Duolingo formuliert das als „getting to the point“ und „be intentional“; Apple warnt vor überflüssiger Bewegung. Für Wartezeiten belegen Studien, dass animierte Lade-/Fortschrittsanzeigen die gefühlte Dauer verkürzen.

### Cited Findings
- Duolingo-Designteam: fünf Motion-Prinzipien: Gefühle auslösen, einen Rhythmus finden (auch ohne Ton), mit Erwartungen spielen, absichtsvoll sein, schnell zur Pointe kommen; keine Dekoration um ihrer selbst willen. — [LinkedIn: Inside Design Studio (Duolingo)](https://co.linkedin.com/in/felipe-quintero-a3487b167) (Sekundär: LinkedIn-Post des Teams)
- Duolingo baut Figuren-Animationen aus wiederverwendbaren Rive-Teilen (Augen, Brauen, Mund, Körper, Ruhebewegung) und einer State-Machine, statt tausende Einzelanimationen zu bauen. — [Duolingo Blog: World character visemes](https://blog.duolingo.com/world-character-visemes); [Rive Blog: Duolingo Lily](https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life)
- Ein Entwicklerartikel kritisiert, dass Teams zu viel Zeit in Feier-Animationen stecken und Ruhezustände (Idle) vernachlässigen. — [dev.to: Duolingo-style animation](https://dev.to/uianimation/duolingo-style-animation-in-mobile-apps-how-it-works-and-what-a-rive-animator-brings-to-developers-3n38) (Meinung, Sekundär)
- Apple HIG: Übermäßige Animation kann ablenken und körperliches Unbehagen auslösen; Bewegung durch Ton und Haptik ergänzen, damit sie nicht das einzige Signal ist. — [Apple HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Wahrgenommene Wartezeit: Harrison et al. (CHI 2010) „Faster Progress Bars“: visuelle Zusätze verändern die gefühlte Dauer; Balken, die langsam starten und am Ende schneller werden, werden bevorzugt; rückwärts laufende Rippen-Muster auf einem vorwärts laufenden Balken verringern die gefühlte Wartezeit. — [Chris Harrison: Faster Progress Bars](https://www.chrisharrison.net/index.php/Research/ProgressBars2)
- Drexel-Masterarbeit (2024): „Endlosschleifen-Animation + Skeleton Screen“ verkürzt die gefühlte Wartezeit am stärksten. — [Drexel Research Discovery](https://researchdiscovery.drexel.edu/esploro/outputs/graduate/Investigating-the-effects-of-different-feedback/991021889414404721)
- Studienlage zu Fortschrittsbalken-Profilen ist uneinheitlich (konstant/beschleunigend vs. linear bevorzugt). — [Applied Sciences 13:865 (PDF)](https://www.bib.irb.hr:8443/1248776/download/1248776.applsci-13-00865-v2.pdf); [uxdesign.cc: Performance Design](https://uxdesign.cc/performance-design-designing-for-the-illusion-of-speed-576110e9e558)

### Inferences
- Für SpielO: Ein „orchestrierter Moment“ pro Ansicht. Startseite: das Regal baut sich einmal gestaffelt auf (Schachteln 30–50 ms versetzt), danach Ruhe. Lobby: die gewählte Schachtel ist der Held (Deckel hebt sich), Buchrücken der zuletzt gespielten Spiele bleiben statisch bzw. reagieren nur auf Hover. Siegerehrung: das eine große Ereignis mit Ton.
- Choreografie-Regeln (Fachkonsens, hier nicht einzeln belegt): eine Hauptbewegung pro Moment, Nebenelemente folgen versetzt, alles mit gemeinsamer Richtung/Ursprung; Bewegung beginnt dort, wo sie ausgelöst wurde (Schachtel wächst aus ihrer Regalposition, nicht aus der Bildschirmmitte).
- Render-Kaltstart (Free-Plan, Server schläft): beim Aufwachen statt Spinner eine thematische Schleife („Kartons werden ausgepackt“) + Skeleton des Regals; das stützt sich auf die Drexel-/Harrison-Befunde.
- Ton ist Teil der Premium-Wirkung (Apple: Bewegung + Audio); `ton.js` mit den Schlüsselmomenten synchronisieren (Deckel-Plopp, Stempel-Druck).

### Gaps
- Keine kontrollierte Studie gefunden, die „Premium“-Wahrnehmung direkt an Motion-Parametern (Dauer, Feder) misst.
- Keine Primärquelle zu Federn (Spring-Physik) im Web mit konkreten Steifigkeits-/Dämpfungswerten gefunden.

## 3. View Transitions API (same-document und cross-document): Stand 2026

### Takeaway
Same-document View Transitions (`document.startViewTransition`) sind seit Firefox 144 (Oktober 2025) Baseline und damit für SpielO (Single-Page-Wechsel Startseite → Lobby → Spiel) einsetzbar; `view-transition-class` ebenfalls ab Firefox 144, Transition-Types ab Firefox 147 (Januar 2026). Cross-document-Transitions sind in Firefox nur teilweise unterstützt und noch nicht Baseline. Für SpielO irrelevant, da alles in einer Seite läuft.

### Cited Findings
- Same-document View Transitions wurden mit Firefox 144 Baseline „Newly available“ (web.dev, 16. Oktober 2025). — [web.dev: Same-document view transitions are now Baseline](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available)
- Cross-document: Web-Features-Explorer listet Firefox als nicht unterstützt, Baseline seit Dezember 2024 durch Firefox blockiert; caniuse zeigt Firefox ab 144 als „teilweise“. Tracking in Mozilla-Bug 1860854. — [Web Features Explorer: cross-document view transitions](https://web-platform-dx.github.io/web-features-explorer/features/cross-document-view-transitions); [caniuse](https://caniuse.com/cross-document-view-transitions); [Bugzilla 2001878](https://bugzilla.mozilla.org/show_bug.cgi?id=2001878)
- `view-transition-class`: Firefox ab 144. — [caniuse: view-transition-class](https://caniuse.com/mdn-css_properties_view-transition-class)
- Firefox 147 (13. Januar 2026) unterstützt View-Transition-Types nur für Single-Page-Apps, plus `:active-view-transition-type()`. — [MDN: Firefox 147 release notes](https://developer.mozilla.org/en-US/Firefox/Releases/147)
- Firefox unterstützt auch `view-transition-name: match-element` (automatischer Name). — [Web Features Explorer: Firefox](https://web-platform-dx.github.io/web-features-explorer/browsers/firefox) (laut Suchauszug)
- Chrome-Übersicht zu Neuerungen 2025 existiert (u. a. Types, Klassen, verschachtelte Gruppen). — [Chrome Developers: View transitions in 2025](https://developer.chrome.com/blog/view-transitions-in-2025) (nicht abrufbar, nur Existenz belegt)

### Inferences
- Einsatz in SpielO: `kern.js`-Ansichtswechsel in `document.startViewTransition(() => zeigeAnsicht())` hüllen, mit Feature-Check (`if (!document.startViewTransition) zeigeAnsicht()`). Die angeklickte Spielschachtel bekommt `view-transition-name: spiel-schachtel`, die Lobby-Schachtel denselben Namen → „Schachtel fliegt aus dem Regal in die Lobby“ ohne eigenen FLIP-Code. Typen (`types: ['vor']`/`['zurueck']`) für Richtungen.
- Fallstricke (Fachwissen, nicht hier belegt; vor Umsetzung prüfen): `view-transition-name` muss pro Zeitpunkt eindeutig sein; während der Transition ist die Seite nicht klickbar (Snapshots); Zustandsupdates von Socket.IO während einer laufenden Transition können übersprungen bzw. abgebrochen werden (`skipTransition`) → Socket-`zustand`-Renders nicht jedes Mal in eine Transition packen, nur echte Ansichtswechsel. Lange Transitions blockieren Eingaben, daher ≤ 300–400 ms.
- Three.js-Canvas in Snapshots: WebGL-Inhalte werden als Bild eingefroren; 3D-Ansichten besser nach der Transition einblenden.

### Gaps
- Safari-Version für Types/Klassen und genaue Unterstützung von verschachtelten Gruppen / element-scoped Transitions in allen Engines nicht verifiziert.
- Kein Primärtext zu Performance-Pitfalls der View Transitions abrufbar.

## 4. Scroll-driven Animations, @starting-style, linear(), Web Animations API, FLIP

### Takeaway
Alle vier modernen Werkzeuge sind 2026 nutzbar: `@starting-style` (Baseline seit August 2024), `linear()`-Easing (Baseline seit Dezember 2023, „widely available“ ab ca. Juni 2026) und Scroll-driven Animations (Baseline seit Firefox 159, Oktober 2026, also noch frisch → mit `@supports` absichern). WAAPI und FLIP sind langjährig stabil.

### Cited Findings
- `@starting-style` wurde am 6. August 2024 mit Firefox 129 Baseline (Chrome/Edge 117, Safari 17.4/17.5 je nach Quelle); ermöglicht Eintritts-Animationen für Elemente, die neu ins DOM kommen oder von `display:none` wechseln. — [web.dev: Now in Baseline: animating entry effects](https://web.dev/blog/baseline-entry-animations)
- `linear()`-Easing: Baseline Newly available seit Dezember 2023 (Chrome 113), voraussichtlich Widely available ab Juni 2026; Firefox 112+, Safari 17.2+. — [Web Features Explorer: linear() easing](https://web-platform-dx.github.io/web-features-explorer/features/linear-easing); [MDN: linear()](https://developer.mozilla.org/en-US/docs/Web/CSS/easing-function/linear); [caniuse](https://caniuse.com/wf-linear-easing)
- Chrome-Artikel von Bramus zu `linear()` mit Generator, der Feder-/Bounce-Kurven in `linear()`-Stützpunkte umwandelt. — [Chrome Developers: CSS linear() easing](https://developer.chrome.com/docs/css-ui/css-linear-easing-function)
- Scroll-driven Animations: Firefox 159 aktiviert sie standardmäßig → Baseline Newly available (web.dev, Oktober 2026); Safari 26, Chrome/Edge 115. `animation-timeline` muss nach der `animation`-Kurzschreibweise stehen. — [web.dev: New to the web platform in October 2026](https://web.dev/blog/web-platform-10-2026); [WebKit: Guide to scroll-driven animations](https://www.webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/)
- Ältere Quellen (Anfang 2026) führten Firefox noch hinter Flag. — [camoa dev-guides (Sekundär)](https://camoa.github.io/dev-guides/css/modern-css/scroll-driven-animations)
- FLIP ist laut Paul Lewis der Weg, teure Layout-Animationen auf transform/opacity umzumappen. — [web.dev: Stick to compositor-only properties](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count)

### Inferences
- `@starting-style` + `transition` für Toasts, Dialoge, neu beitretende Spieler-Chips in der Lobby (rein CSS, kein JS-Timer nötig); mit `transition-behavior: allow-discrete` für Ausblenden auf `display:none` (Detail nicht hier belegt, auf MDN prüfen).
- `linear()` für „Pappe landet“-Federn und Würfel-Abpraller ohne JS-Physik; als Fallback vorher eine `cubic-bezier` deklarieren (alte Browser ignorieren die zweite Zeile).
- WAAPI (`el.animate(keyframes, {duration, easing, delay})`, `.finished`-Promise) eignet sich für Choreografien in Siegerehrung/Podest, da Sequenzen per `await` verkettbar und abbrechbar sind (`.cancel()`), passend zum Tempo-Regler (Dauer × `tf`). Hinweis: WAAPI-Details hier aus Fachwissen, nicht durch Abruf belegt.
- FLIP für Neuordnungen ohne View Transitions: Punktestand-Rangliste umsortieren (First/Last messen, mit `transform` invertieren, auf 0 animieren).
- Scroll-driven Animations haben bei SpielO wenig Nutzen (keine langen Scrollseiten); höchstens Regal-Parallaxe auf der Startseite, dann nur in `@supports (animation-timeline: scroll())` und reduced-motion-geschützt.

### Gaps
- Keine Primärbelege zu WAAPI-Support-Details (z. B. `composite`, `commitStyles`) abgerufen.

## 5. prefers-reduced-motion und WCAG 2.3.3 (vestibuläre Störungen)

### Takeaway
WCAG 2.3.3 (AAA) verlangt, dass durch Interaktion ausgelöste, nicht-essentielle Bewegung abschaltbar ist; empfohlene Technik C39 schreibt Bewegung nur innerhalb von `@media (prefers-reduced-motion: no-preference)`. Best Practice ist „reduzieren statt entfernen“: Positions-/Zoom-/Parallax-Bewegung durch Überblendungen ersetzen, Bedeutung (Zustandswechsel) erhalten, zusätzlich einen eigenen Schalter anbieten.

### Cited Findings
- SC 2.3.3 Animation from Interactions (AAA): Nutzer sollen durch Interaktion ausgelöste Bewegungsanimation abschalten können, außer sie ist für Funktion/Information essentiell; Auslöser können Übelkeit, Migräne bis hin zu Bettruhe sein. Automatisch startende Animationen fallen unter 2.2.2 (Pause, Stop, Hide). — [W3C: Understanding SC 2.3.3](https://w3.org/WAI/WCAG21/Understanding/animation-from-interactions)
- Technik C39: Bewegungsstile in `@media (prefers-reduced-motion: no-preference)` einschließen (Bewegung nur, wenn der Nutzer nichts anderes eingestellt hat); SCR40 deckt JS-Animationen ab. — [W3C Technik C39](https://w3c.github.io/wcag/techniques/css/C39); [W3C Technik SCR40](https://w3c.github.io/wcag/techniques/client-side-script/SCR40)
- Silktide: Systemeinstellung respektieren, eigenen Schalter anbieten, wo die Einstellung nicht verfügbar ist, mit an/aus testen. — [Silktide](https://silktide.com/?p=39935)
- Apple: bei aktivem „Bewegung reduzieren“ Animationen minimieren oder entfernen; eigene Animationen muss die App selbst abschalten oder ersetzen. — [Apple HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Praxisbeispiel Kahoot: ein Nutzer meldete, Rangliste-Animationen seien verschwunden; Ursache war die Windows-Einstellung „Animationen anzeigen“ = aus, da Kahoot die meisten Animationen dann abschaltet. Lehrermodus „Lecture mode“ reduziert Animationen ebenfalls. — [Kahoot Community: leaderboard animation](https://support.kahoot.com/hc/en-us/community/posts/27419135249299-leaderboard-animation); [Kahoot Support](https://support.kahoot.com/hc/en-us/articles/42383149107091)

### Inferences
- Kahoot-Beispiel zeigt den Fallstrick „alles aus“: Nutzer verstehen nicht, warum Spannung/Punkteanimation fehlt. Für SpielO: bei reduced motion Punkte-Hochzählen und gestaffelte Podest-Enthüllung behalten (Spannung ist Spielinhalt, ~„essentiell“), aber als Überblendung/Zahlenwechsel statt fliegender/zoomender Elemente; Konfetti, Parallaxe, Kamerafahrten (Three.js) und Bildschirm-Wackeln abschalten.
- Eigener Schalter im Profil (`GN.speicher`), der die Systemeinstellung überstimmen kann („Bewegung: normal / reduziert“), gesetzt als `data-bewegung` auf `<html>`; CSS-Variablen für Dauern auf ~0–150 ms Überblendung setzen statt `animation: none` global (sonst brechen `animationend`-Abhängigkeiten).
- Three.js-Ansichten: bei reduziert Kamera-Schwenks durch Schnitte ersetzen.

### Gaps
- Keine Primärquelle mit konkreten Grenzwerten (z. B. maximale Verschiebung in px oder Zoom-Faktor), ab denen Bewegung vestibulär problematisch wird.

## 6. Wie bekannte Spiel-/Party-Seiten Spielauswahl, Lobby-Beitritt, Ergebnisse und Podest animieren

### Takeaway
Öffentlich dokumentierte Motion-Specs von Jackbox, Kahoot, BGA oder Wordle wurden nicht gefunden. Belegbar ist: Kahoot inszeniert das Podest der Top 3 (Nutzer vermissen ausdrücklich die frühere gestaffelte Einzel-Enthüllung mit Pause zwischen den Plätzen), animiert Punkte-Zuwächse mit Ton und nutzt Enthüllungs-Mechaniken für Spannung; Jackbox setzt auf minimale Reibung beim Beitritt (großer Raumcode, Spieler erscheinen auf dem Hauptbildschirm).

### Cited Findings
- Kahoot-Community: Wunsch, das alte Podest zurückzubringen, das jeden der Top 3 einzeln mit ~10 s Abstand enthüllte; aktuell zeigt Auto-Play das Podest 5 s. — [Kahoot Community: Podium Celebration](https://support.kahoot.com/hc/en-us/community/posts/40636423376147-Podium-Celebration)
- Kahoot-Rangliste animierte früher Punktezuwächse mit Soundeffekten; Nutzer empfinden die statische Version als Verlust. — [Kahoot Community: leaderboard animation](https://support.kahoot.com/hc/en-us/community/posts/27419135249299-leaderboard-animation)
- Kahoot: Podest belohnt Top 3; im „Professional“-Modus wird es manuell enthüllt. — [Kahoot Support](https://support.kahoot.com/hc/en-us/articles/42321615442707)
- Kahoot Marble Race (Oktober 2026): das Rennen selbst erzeugt Spannung „bis ganz zum Schluss“; Bilder können „Stück für Stück enthüllt“ werden. — [Kahoot Blog: Marble Race](https://kahoot.com/blog/2026/10/20/kahoot-marble-race/)
- Jackbox: Designphilosophie „The Jack Principles“ mit dem Ziel möglichst geringer Reibung; Handy als Controller, geteilte Infos auf dem gemeinsamen Bildschirm; Beitritt über jackbox.tv + Raumcode. — [Built In: Jackbox design principles](https://builtin.com/articles/jackbox-games-design-party-pack); [Jackbox: How to play](https://www.jackboxgames.com/how-to-play)
- Jackbox-Art-Team: Layouts sollen „organisch und nicht zu erdrückend“ wirken. — [Jackbox Blog: Behind the scenes of PP10 art](https://www-origin.jackboxgames.com/blog/behind-the-scenes-of-pp10-art)
- Lobby-Screen-Kritik (Indie-Gamedev): Beitritts-Anleitung ist das Wichtigste, daher groß und zentral. — [gamedev.net: Multiplayer Join Screen](https://gamedev.net/blogs/entry/2269652-uiux-artist-multiplayer-join-screen)

### Inferences
- Podest-Choreografie für SpielO (abgeleitet aus Kahoot-Feedback): Platz 3 → Platz 2 → kurze Pause/Trommelwirbel → Platz 1, jeweils Sockel wächst (transform: scaleY von unten, 400–500 ms, ease-out), Name als „Etikett wird aufgeklebt“ (kleine Rotation + Stempel-Skalierung 1.15→1, 150 ms), danach Konfetti in Druckfarben (Kobalt/Zinnober). Gesamt 3–5 s, mit Tempo-Regler und Überspringen-Knopf für den Host.
- Punktezuwachs: Zahl hochzählen (300–800 ms je nach Betrag) + Rangliste per FLIP umsortieren; Ton synchron.
- Lobby-Beitritt: neuer Spieler-Chip mit `@starting-style` (Fade + 8–12 px Hochrutschen, 200–250 ms) und kurzer Ton; Raumcode groß, ruhig, nicht animiert.
- Spielauswahl: Schachtel aus dem Regal ziehen (View Transition oder FLIP, 400–500 ms), Buchrücken-Hover = leichtes Herausziehen (translateX/translateZ-Illusion 4–6 px, 150 ms).

### Gaps
- Keine Primärquellen zu Board Game Arena, Wordle-Ergebnis/Teilen oder Duolingos Lektionsabschluss-Timing gefunden (nur inoffizielle Rive-Nachbauten).
- Jackbox-Lobby-Animationen sind nicht dokumentiert.

## 7. Performance: welche Eigenschaften animieren, will-change, Compositing, Frame-Budget

### Takeaway
Nur `transform` und `opacity` sind reine Compositor-Eigenschaften und damit ohne Layout/Paint animierbar; `will-change` sparsam und gezielt einsetzen, da jede Ebene Speicher kostet, besonders auf schwachen Geräten.

### Cited Findings
- Paul Lewis (web.dev): „Heute gibt es nur zwei Eigenschaften, für die das gilt: transforms und opacity.“ Jede Ebene braucht Speicher und Verwaltung; auf Geräten mit wenig Speicher kann der Schaden den Nutzen übersteigen; `will-change` nicht übermäßig einsetzen, pauschales Hochstufen aller Elemente ist ein Anti-Pattern; FLIP als Ausweg. — [web.dev: Stick to compositor-only properties and manage layer count](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count)
- Paint-Komplexität und Paint-Flächen reduzieren (z. B. teure Schatten/Filter). — [web.dev: Simplify paint complexity](https://web.dev/simplify-paint-complexity-and-reduce-paint-areas/)
- Browser deckeln die Ebenengröße bei Transform-Animationen, um Speicher zu sparen. — [Bugzilla 1288216](https://bugzilla.mozilla.org/show_bug.cgi?id=1288216)
- Übersicht „Animations and performance“. — [web.dev: Animations and performance](https://web.dev/articles/animations-and-performance)

### Inferences
- Frame-Budget (Fachwissen, hier nicht einzeln belegt): 60 Hz → 16,7 ms pro Frame, davon realistisch ~10 ms für eigene Arbeit; 120-Hz-Tablets/-Handys → 8,3 ms. Daher keine Layout-Eigenschaften (`top`, `width`, `height`, `box-shadow`-Größe) animieren; Schatten als vorgerendertes Pseudo-Element mit `opacity` überblenden; Pappe-Texturen als statisches Hintergrundbild, nicht animiert.
- `will-change: transform` nur kurz vor/während einer Animation setzen (z. B. bei `pointerenter` auf die Schachtel) und danach entfernen, nicht auf alle Regal-Schachteln dauerhaft.
- Mit Three.js-Ansichten: DOM-Animationen über einem laufenden WebGL-Canvas konkurrieren um die GPU; während großer DOM-Übergänge den Render-Loop pausieren oder auf niedrigere Qualität stellen.
- `filter: blur()` und `backdrop-filter` auf großen Flächen vermeiden (Paint-Kosten), besonders auf Handys.

### Gaps
- Keine aktuelle (2025–2026) Primärquelle zu 120-Hz-Frame-Budgets oder zu Interaction to Next Paint (INP) im Zusammenhang mit Animationen abgerufen.
- FLIP-Originalartikel (Paul Lewis, aerotwist.com) nicht abrufbar.
