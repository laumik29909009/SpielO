# Qualitäts-Checkliste für jedes Spiel (Stand 01.12.2026)

Gilt vor jeder Freigabe eines neuen oder überarbeiteten Spiels. Grundlage: Recherche
(`docs/recherche/`) und die Leitlinien zu Feedback, Barrierefreiheit, 3D und Spiellogik vom 01.12.2026.

## Checkliste

| Bereich | Regel | Stand in SpielO |
|---|---|---|
| **Kern-Spielschleife** | Macht die Mechanik auch ohne Grafik ein paar Minuten Spaß? Nächste Runde ohne Umwege („Nochmal spielen“) | ✅ Podest → Nochmal/Anderes Spiel |
| **Bildschirmgrößen** | Handy hoch (320 px), Tablet, PC; Größenänderung per `ResizeObserver`, Spielstand geht nie verloren | ✅ `rundgang.js` prüft seitliches Scrollen; 3D-Ansichten mit `ResizeObserver` |
| **Zeiger & Touch** | `touch-action` auf Spielflächen, abgebrochene Gesten (`pointercancel`) abfangen, Tippflächen ≥ 44–48 px | 🟡 meist erfüllt; bei neuen Spielen prüfen |
| **Ton** | `AudioContext` erst bei der ersten Geste (+ lautloser Puffer für iOS), wiederholte Töne ±4 % variieren, Begrenzung gleichzeitiger Töne, Musik bei wichtigen Signalen absenken (Ducking), Ton-/Musikschalter immer erreichbar | ✅ seit 01.12.2026 (`ton.js`, `musik.js`) |
| **Vibration** | nur per Feature-Abfrage, nur direkt nach einer Eingabe, eigener Schalter (iOS/Safari und Firefox vibrieren nicht) | ✅ zentraler Schalter in `fx.js` (Einstellungen → 📳) |
| **Bewegung** | `prefers-reduced-motion` in CSS **und** JS; Schalter „Animationen“; Wackeln/Blitze abschaltbar; nie öfter als 3× pro Sekunde blitzen; statt Kamerafahrten ruhige Überblendungen; Spannung bleibt (Hochzählen, gestaffelte Enthüllung) | ✅ `fx.js` (`wenigBewegung`), 3D-Module (`ruhig()`) |
| **Treffer-Gefühl** | Hit-Stop, Wackeln, Partikel, Aufblitzen nur dosiert (mittlere Stärke), starke Effekte nur bei eigenen Aktionen; bei 30 und 120 fps prüfen | 🟡 `GN.fx.knall` gestuft; bei neuen Effekten prüfen |
| **Farbe** | nie nur Farbe: Formen/Symbole/Muster dazu (Teams, Spielsteine, Gefahren) | ✅ Farbsicht-Modus (Feldzug-Zeichen, Karten-Symbole) |
| **Bedienung & Kontrast** | Menüs, Anleitungen, Bestenlisten per Tastatur und mit ARIA; Kontrast ≥ 4,5:1 (großer Text 3:1) | 🟡 Kontrast-Modus vorhanden; bei neuen Seiten prüfen |
| **3D: Texturen** | max. 1024–2048 px; besser keine Texturen (Farben in den Ecken wie bei Feldzug) oder KTX2 | ✅ Feldzug ohne Texturen (eingebackene Farben) |
| **3D: Zeichenaufträge** | Handy < 200, PC < 500 Draw Calls; Wiederholtes (Bäume, Figuren, Münzen) über `InstancedMesh`, Gleiches zusammenführen | 🟡 Feldzug-Schmuck noch Einzel-Meshes → bei der Weltkarte instanziieren |
| **3D: Modelle** | eine `.glb` oder eigenes Kompaktformat; Meshopt statt Draco für animierte Figuren; Decoder am Loader anhängen | ✅ Feldzug: eigenes Kompaktformat (271 KB) |
| **3D: Figuren** | 15–28 Knochen, ≤ 4 (oft 2) Einflüsse pro Ecke, Y-oben beachten | ⏳ bei Avataren/Truppenfiguren |
| **3D: Aufräumen** | beim Verlassen alle Geometrien, Materialien, Texturen `.dispose()`; kurzlebige Objekte (Geschosse, Partikel) wiederverwenden | ✅ `entsorgen()` in allen 3D-Modulen; 🟡 Geschosse in Feldzug noch neu erzeugt |
| **Spiellogik** | Server entscheidet alles (Clients schicken nur Eingaben); Abläufe als klare Zustände/Phasen statt vieler Schalter; feste Zeitschritte für Echtzeit-Physik | ✅ Server-Module mit `phase`; Schlangengrube mit festem Takt |
| **Zufall** | Mischen auf dem Server mit `crypto`; für teilbare Tages-Rätsel einen Seed-Zufall (z. B. sfc32) statt `Math.random()` | ✅ Feldzug `crypto.randomInt`; ⏳ Seed-Zufall für ein künftiges Tagesduell |
| **Computer-Gegner** | Minimax (+ Alpha-Beta) für kleine Brettspiele, sonst Heuristik/Simulation; Stufen spürbar unterschiedlich und ehrlich | ✅ Kreuz & Quiz Minimax; Stufen in allen Spielen |
| **Test** | Simulation (hunderte Bot-Partien, kein Hänger, Invarianten) + Playwright auf Handy und PC, Bildschirmfotos ansehen | ✅ Standard seit Nov. 2026 |
