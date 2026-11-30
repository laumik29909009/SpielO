# Digitale Brettspiel-Umsetzungen: Brett, Würfel, Zustand, Regeln (Stand Ende 2026)

Hinweis zur Quellenlage: In dieser Sitzung waren nur Websuche-Snippets verfügbar; das Abrufen ganzer Seiten (smgstudio.freshdesk.com, hasbrorisk.com, doc.boardgamearena.com, forum.boardgamearena.com, toucharcade.com, pcgamer.com, gamedeveloper.com, blog.colonist.io) war durch die Netzwerkregeln blockiert. Alle Zitate stammen daher aus Such-Zusammenfassungen dieser Seiten; Details sollten bei Bedarf direkt nachgelesen werden. Viele Quellen sind Nutzerrezensionen/Foren (anekdotisch) oder älter (2015–2021) – jeweils markiert.

## 1. Layout: Brett, Spielerleisten, Hand, Log, Steuerung; Zugwechsel und erlaubte Züge sichtbar machen

### Takeaway
Erfolgreiche Umsetzungen setzen auf Regelautomatik (das Spiel kennt Zustand und Sieger) statt Physik-Sandbox, halten Truppenzahlen/Boni „vorne“ und markieren den aktiven Spieler deutlich; auf dem Handy wandern Spielerleisten nach oben, und kleine Log-/Chat-Knöpfe sind ein wiederkehrender Kritikpunkt.

### Cited Findings
- BGA-Entwicklerdoku: Auf Mobilgeräten zeigt das Framework die Spielerleisten oben statt in einer rechten Spalte; unter 490 px Breite stehen sie nicht mehr zweispaltig, Entwicklern wird geraten, nicht schmaler zu gehen; Option `game_interface_width` mit `autoscale` — [BGA Doc: Your game mobile version](https://fi.boardgamearena.com/doc/Your_game_mobile_version)
- BGA-Fehlermeldungen: Log- und Chat-Knöpfe auf dem Handy unten rechts, „barely usable“/„very small and basically unusable“; im Viewport-Modus werden Chat-Knopf und Leiste sehr klein — [BGA Bug #161309](https://fr.boardgamearena.com/bug?id=161309)
- BGA-Moderator: BGA wurde ursprünglich für Monitor+Maus gebaut; Mobil wurde anfangs nicht unterstützt („framework very much showing its age“ auf Mobil) — [BGA Forum](https://forum.boardgamearena.com/viewtopic.php?p=89592), [BGA Doc](https://ms.doc.boardgamearena.com/Your_game_mobile_version)
- BGA: Die Bedenkzeit steht rechts neben dem Spielernamen und, wenn man dran ist, zusätzlich oben auf der Seite — [BGA Game clock](https://be.doc.boardgamearena.com/Game_clock)
- BGA-Bug: „Timer zeigte, ein anderer Spieler sei dran, aber eigentlich war ich dran“ – Fehlanzeige des aktiven Spielers ist ein reales Problem — [BGA Bug #170338](https://it.boardgamearena.com/bug?id=170338)
- Tabletop Simulator: Physik-Sandbox ohne Regeln („no-rules design“), Spieler müssen sich gegenseitig vertrauen; PC Gamer: „Rules: Not enforced“, eher Physik-Engine als Brettspiel-Client. BGA dagegen: eingebaute Regelprüfung und Zugverwaltung, „the game knows who's winning“ — [Wikipedia TTS](https://www.Wikipedia.org/wiki/Tabletop_Simulator), [PC Gamer](https://www.pcgamer.com/the-best-ways-to-play-board-games-on-pc), [Meeple Mountain](https://www.meeplemountain.com/articles/board-game-soapbox-i-dont-want-a-physics-simulator-i-want-a-dang-board-game) (Quellen 2015–2021)
- Risk: Global Domination (SMG Studio): Interface als minimalistisch beschrieben, Truppenzahlen und Verstärkungsboni stehen im Vordergrund; UI skalierbar (Steam-Nutzer) — [Retro Replay](https://retro-replay.com/db/playstation-2/risk-global-domination), [Steam-Rezension](https://steamcommunity.com/id/JHGaming/recommended/1128810)
- Catan Universe 2.1.0 reagierte auf Kritik am 2.0-UI: abschaltbare Rohstoff-Hervorhebung auf Feldern, „fast resource distribution“, abschaltbarer „Place build effect“, **größerer Pfeil am Spielerrahmen als Anzeiger des aktiven Spielers**; außerdem Mobil-Fehler (UI-Überlappung iPhone 11 Pro Max, zu großes Berichtsfenster) — [SteamDB Patchnotes](https://steamdb.info/patchnotes/5838333)
- Catan Universe: Nutzer nennen das Interface „nicht sehr intuitiv“; Tauschdialog muss auf alle „Nein“ warten statt sofort abzubrechen, wenn niemand den Rohstoff hat — [App Store](https://apps.apple.com/ca/app/catan-universe/id1220346113) (anekdotisch). Steam-Wertung „Mixed“.
- Carcassonne – Tiles & Tactics: Nutzer: Legemöglichkeiten „made to be obvious“; Feature „Erkennung blockierter Orte nach dem Legen“; neuere Version in 3D — [App Store](https://apps.apple.com/app/id1199912736), [GOG](https://www.gog.com/en/game/carcassonne_tiles_tactics)
- Wingspan (Monster Couch): PC Gamer: Gute Adaption weiß, welche Elemente man ändern, streichen oder umordnen muss, damit das Spiel fließt; wird bei großer Kartenhand eng. Board Game Quest: UI-Probleme bei vielen Handkarten. TouchArcade: Steuerung aufs iPhone gut übertragen, Text für manche zu klein — [PC Gamer](https://www.pcgamer.com/wingspan-review/), [Board Game Quest](https://boardgamequest.com/wingspan-digital-review), [TouchArcade](https://toucharcade.com/2021/08/16/wingspan-review-iphone-ipad-ios-board-game-adaptation-monster-couch/) (2021)
- Ticket to Ride (Marmalade, 2023/24): App-Store-Nutzer lobt die Option „vereinfachte Karte“ als klare Verbesserung; neues adaptives KI-System, „refreshed look and feel“ — [App Store NL](https://apps.apple.com/nl/app/ticket-to-ride/id6463616555), [Marmalade](https://www.marmaladegamestudio.com/news/marmalade-game-studio-is-thrilled-to-announce-the-launch-of-ticket-to-ride-on-mobile-platforms-following-on-from-a-successful-launch-on-steam-in-november)
- Theresa Duringer (Temple Gates: Dominion, Race for the Galaxy): „board game apps are almost entirely UI“; ein Brettspiel ist schon ein Interface zu einem System, Digitalisierung zwingt dazu, es zu konfrontieren — [Think Like A Game Designer #100](https://justingarydesign.substack.com/p/theresa-duringer-ui-as-game-design) (2026)
- GDC-Vault: Tischgespräch und Haptik kaum reproduzierbar, aber digitale Umsetzungen bieten eigenes: Echtzeit-Buchführung, eingebettete Regelreferenz, kontextuelle Hinweise — [GDC Vault: A Study in Transparency](https://gdcvault.com/play/1020408/A-Study-in-Transparency-How)
- Martin Grider (GDC): „Usability Lessons from Mobile Board Game Conversions“ untersucht etablierte Touch-Paradigmen (Fallstudien u. a. Carcassonne, Ascension) — [GDC Vault](https://www.gdcvault.com/play/1021173/contactUs), [Slides](https://www.slideshare.net/slideshow/board-gameconversion/17469822) (älter, ca. 2013–2014)

### Inferences
- Für SpielO (PC zuerst): Brett mittig, Spielerleisten als feste Spalte rechts (PC) bzw. kompakte Leiste oben (Handy, analog BGA); aktiver Spieler doppelt markieren (Rahmen/Pfeil an der Leiste + Statuszeile „Du bist dran: …“), weil Fehlanzeigen sonst Frust erzeugen.
- Log/Chat auf dem Handy nicht als Mini-Knöpfe in der Ecke, sondern als ausreichend große (≥44 px) Schublade/Reiter.
- Regelautomatik ist SpielOs Stärke gegenüber Sandbox-Ansätzen: nur legale Felder anklickbar machen und hervorheben (Carcassonne-Prinzip „obvious placements“), alles andere gedimmt.
- Effekte (Bau-Effekt, Rohstoff-Glanz) abschaltbar machen – Catan Universe musste das nachliefern.
- Option „vereinfachte Karte“ (TtR) passt zu Feldzug auf dem Handy: weniger Deko, größere Zahlen.

### Gaps
- Keine Primärquelle zur genauen Hervorhebung legaler Züge bei BGA, Catan Universe oder Carcassonne (2024er Version) gefunden.
- Tabletopia-spezifische UI-Details nicht gefunden.
- Keine offiziellen Postmortems von Monster Couch (Wingspan) oder Twin Sails (Carcassonne).

## 2. Kleine Bildschirme: Zoom/Pan, einklappbare Leisten, Hoch-/Querformat, Lesbarkeit, Tippen vs. Hover

### Takeaway
Auf dem Handy sind Textgröße, Kartenhände und kleine Bedienknöpfe die meistkritisierten Punkte; Zoom (Mausrad/Pinch) für Gebietsnamen ist üblich, aber Kernzahlen müssen ohne Zoom lesbar sein.

### Cited Findings
- Risk GD: Wer Gebietsnamen nicht sieht, soll mit dem Mausrad hineinzoomen — [SteamAH Beginners' Guide](https://steamah.com/risk-global-domination-beginners-guide/)
- BGA: Mindestbreite ca. 490 px für zweispaltige Spielerleisten; `autoscale` skaliert das Interface — [BGA Doc](https://fi.boardgamearena.com/doc/Your_game_mobile_version)
- BGA: kein allgemeines Undo auf Mobil – „no UNDO option if you click the wrong square by accident“ (Fehltipps auf Touch) — [BGA Bug #58542](https://en.boardgamearena.com/bug?id=58542)
- Wingspan iPhone: Text für manche zu klein; große Handkarten werden eng — [TouchArcade](https://toucharcade.com/2021/08/16/wingspan-review-iphone-ipad-ios-board-game-adaptation-monster-couch/), [PC Gamer](https://www.pcgamer.com/wingspan-review/)
- Catan Universe: „A lot of work still needs to be put into this game in order for it to be mobile optimized“; UI-Überlappungen auf großen iPhones — [App Store](https://apps.apple.com/ca/app/catan-universe/id1220346113), [SteamDB](https://steamdb.info/patchnotes/5838333)

### Inferences
- Feldzug-Hexkarte: Truppenzahl als großer Kreis-Badge (kontrastreich, mind. ~14–16 px Schrift) direkt auf dem Gebiet, Gebietsname nur bei Zoom oder im Info-Panel nach Antippen.
- Hover gibt es auf Touch nicht: Tippen = auswählen + Info-Panel (Besitzer, Truppen, Kontinent/Region, Nachbarn), zweites Tippen/„Bestätigen“-Knopf = Aktion. Dient gleichzeitig als Fehltipp-Schutz.
- Querformat für Brettspiele auf dem Handy anbieten, Hochformat mit Brett oben + Aktionsleiste unten (Daumenzone) als Rückfall; Pinch-Zoom und „Auf Karte zentrieren“-Knopf.
- Spielerleisten auf dem Handy einklappbar (nur Farbe + Zahl + aktiver Pfeil), Details per Tippen.

### Gaps
- Keine belastbaren Quellen zu Hoch- vs. Querformat-Entscheidungen bestimmter Titel (Risk GD, TtR) gefunden.

## 3. Würfel: 3D-Physik vs. Sofortergebnis, Fairness-Wahrnehmung, Tempo, Angriffsergebnisse

### Takeaway
Risk GD löst Kämpfe per „Blitz“ (alle Runden auf einmal) als Standard und bietet wählbare Würfel-Algorithmen („Balanced“/„True Random“); Fairness-Debatten (Serien, „gezinkte“ Würfel) gibt es bei allen digitalen Würfelspielen, Colonist.io antwortet mit einem optionalen Karten-Deck-Würfel.

### Cited Findings
- Risk GD: Blitz ist standardmäßig an; beim Erstellen wählbar „Balanced“ oder „True Random“; Angriff steht automatisch auf Blitz und springt nach jedem Zug darauf zurück. FAQ: Blitz löst Würfelschlachten schnell statt mehrfach zu würfeln — [SMG Wiki: Attack Blitz Roll](https://smgstudio.freshdesk.com/support/solutions/articles/11000121588-wiki-attack-blitz-roll), [Hasbro Risk FAQ](https://hasbrorisk.com/faq)
- Risk GD FAQ: Würfelchancen werden in keiner Schwierigkeitsstufe zugunsten der KI verändert — [Hasbro Risk FAQ](https://hasbrorisk.com/faq)
- Spieler: Blitz spart Zeit, „aber manchmal sind die Würfe ungünstig und man verliert alle Truppen“ — [Level Winner Guide](https://www.levelwinner.com/risk-global-domination-guide-tips-tricks-strategies/)
- Risk GD: Kamera- und Phasenwechsel-Animationen sowie Phasenende-Bestätigung abschaltbar; laut Forum verdoppelt das Abschalten der Kamera-Animation das Angriffstempo; Enter bestätigt Angriffe schneller als Klicken — [Steam-Forum „Fast attacking“](https://steamcommunity.com/app/1128810/discussions/0/6861841362666044304/), [Steam-Rezension](https://steamcommunity.com/id/JHGaming/recommended/1128810)
- Colonist.io „Balanced Dice“: Deck aus allen 36 Zwei-Würfel-Kombinationen, neu gemischt bei 12 verbleibenden Karten, 30 % geringere Wahrscheinlichkeit, dieselbe Zahl zweimal in Folge zu würfeln; die Zufallsoption bleibt wählbar. Häufige Klage: Serien („4 mehrmals hintereinander“) — [Colonist Blog](https://blog.colonist.io/designing-balanced-dice) (Herstellerquelle)
- Debatten: BGA-Forum „dice used in catan is biased“ (Gegenargument: Serien sind kein Beleg); Steam-Spieler: 13 von 37 Würfen eine 5 — [BGA Forum](https://forum.boardgamearena.com/viewtopic.php?p=185187), [Steam Catan](https://steamcommunity.com/app/544730/discussions/0/3118172724619640570) (anekdotisch)
- Soren Johnson: Spieler glauben nach einer Serie, die Wiederholung sei unwahrscheinlich (Spielerfehlschluss) – Grund, warum echter Zufall als „streaky“ empfunden wird — [Game Developer](https://www.gamedeveloper.com/game-platforms/analysis-soren-johnson-on-playing-the-odds)
- Tabletop Simulator: Physik-Würfel und automatisches Würfeln vorhanden; Kritik, Physik lasse es weniger wie ein Spiel wirken — [Wikipedia TTS](https://www.Wikipedia.org/wiki/Tabletop_Simulator), [Meeple Mountain](https://www.meeplemountain.com/articles/board-game-soapbox-i-dont-want-a-physics-simulator-i-want-a-dang-board-game)

### Inferences
- Feldzug: Standard = „Blitz“ (Kampf bis Ende/Schwelle in einem Schritt) mit kompakter Ergebnis-Zusammenfassung („Angreifer −3, Verteidiger −5, erobert“) plus aufklappbarer Würfelfolge; Einzelwurf als Option für Spannung. Optional Haltepunkt („stoppe, wenn ich ≤ N Truppen habe“), weil Blitz-Totalverluste als frustrierend genannt werden.
- Würfel serverseitig würfeln (bei SpielO ohnehin), Ergebnis vor Animation feststehend; 3D-Würfel nur Darstellung, mit „Animation überspringen“ und globalem Tempo (passt zu `spiele/tempo.js`).
- Transparenz-Hinweis in den Regeln: „Bots würfeln mit denselben Chancen“ (Risk GD macht das ausdrücklich in der FAQ).
- Optionale „ausgeglichene Würfel“ (Deck-Prinzip) für Raus da!/Baulöwe/Knaben als Lobby-Einstellung erwägen; als eigene Umsetzung, nicht Kopie.
- Siegchance vor dem Angriff anzeigen (Prozent) – reduziert Gefühl von Unfairness. (Eigene Ableitung; keine Quelle zu Risk GD-Wahrscheinlichkeitsanzeige gefunden.)

### Gaps
- Genaue Funktionsweise von Risk GDs „Balanced“-Algorithmus nicht öffentlich auffindbar (Wiki-Seite nicht abrufbar).
- Keine unabhängigen Studien zur Fairness-Wahrnehmung digitaler Würfel gefunden.

## 4. Zugstruktur: Phasenanzeige, Undo/Bestätigen, Log, Zugtimer, „Du bist dran“

### Takeaway
Phasen (Verstärken/Angreifen/Befestigen) werden in Risk GD als klar getrennte Schritte mit optionaler Phasenende-Bestätigung geführt; Undo ist laut BGA-Entwicklern der fehleranfälligste Teil, aber auf Touch besonders vermisst; Zugtimer und Push-Benachrichtigungen sind Standard im Online-Spiel.

### Cited Findings
- Risk GD: Draft-Phase (Verstärkung inkl. Kontinentbonus), Angriff, Befestigen (Truppen zwischen verbundenen eigenen Gebieten verschieben); Phasenwechsel-Animation und Phasenende-Bestätigung in den Einstellungen abschaltbar — [Level Winner](https://www.levelwinner.com/risk-global-domination-guide-tips-tricks-strategies/), [Steam-Forum](https://steamcommunity.com/app/1128810/discussions/0/6861841362666044304/)
- Risk GD Online: Zugtimer bei Spielerstellung, 60 s bis 5 min; Streit, ob 60 s für große Züge reichen — [Hasbro Risk FAQ](https://hasbrorisk.com/faq), [Steam-Forum](https://steamcommunity.com/app/1128810/discussions/0/600769605204488520)
- BGA: Undo spielabhängig; Entwickler: „undo is the most complicated part of development and testing … very bug prone“; Vorschläge: „ab hier wiederholen“ aus dem Log, Undo pro Spieler wie in Teotihuacan — [BGA Bug #58542](https://en.boardgamearena.com/bug?id=58542), [BGA Forum](https://forum.boardgamearena.com/viewtopic.php?p=89592)
- BGA: Benachrichtigung per E-Mail oder Web-Push (auch mobil, ohne offenen Tisch); Bug: Benachrichtigungen kamen nicht, Spieler lief aus der Zeit — [BGA News 382](https://it.boardgamearena.com/news?id=382), [BGA Bug #11851](https://it.boardgamearena.com/bug?id=11851)
- BGA: Tempoprofile für Echtzeit und rundenbasiert, „Fast Turn Based“ mit 8/12/24 Zügen pro Tag; Spieler mit Zeit unter null können rausgeworfen werden — [BGA News 405](https://en.boardgamearena.com/news?id=405), [BGA Game clock](https://be.doc.boardgamearena.com/Game_clock)

### Inferences
- Feldzug: dauerhafte Phasenleiste („Verstärken → Angreifen → Verschieben“) mit aktivem Schritt hervorgehoben und einem großen „Weiter zu …“-Knopf; Kontinent-/Regionsbonus in der Verstärkungsphase aufschlüsseln („3 Gebiete + 2 Region Nord = 5“).
- Undo nur innerhalb nicht-zufälliger Schritte (Verstärkung platzieren, Verschieben vor Bestätigung) – nach einem Würfelwurf nicht. Einfacher als allgemeines Undo und deckt Fehltipps ab.
- Log: kurze, gefilterte Ereigniszeilen (Würfe, Eroberungen, Karten), Bot-Züge zusammengefasst; Klick auf Logzeile hebt betroffene Gebiete hervor.
- „Du bist dran“: Ton + Titelleisten-Hinweis (document.title) + Vibration (Handy); für SpielO reicht Echtzeit, Web-Push wäre optional.
- Optionaler Zugtimer in der Lobby (z. B. 60–300 s wie Risk GD), bei Ablauf übernimmt Bot den Zug (passt zu SpielOs 💤/Bot-Logik).

### Gaps
- Keine Quelle dazu, wie Risk GD die Phasen visuell darstellt (Screenshots/Doku nicht abrufbar).

## 5. Regeln im Spiel vermitteln: Tutorials, Kontexthinweise, Regelreferenz

### Takeaway
Gelobt werden geführte Tutorials (Wingspan) und eingebettete Regelreferenzen/kontextuelle Hinweise; Temple Gates betont „Onboarding ohne Reibung“.

### Cited Findings
- Wingspan digital: sauberes, reaktives Interface und Tutorial, das durch die Regeln führt; „easy to use tutorial“ als Stärke — [Gideon's Gaming](https://gideonsgaming.com/wingspan-digital-edition-european-expansion-review/), [Board Game Quest](https://boardgamequest.com/wingspan-digital-review)
- Digitale Vorteile: Echtzeit-Buchführung, eingebettete Regelreferenz, kontextuelle Hinweise — [GDC Vault](https://gdcvault.com/play/1020408/A-Study-in-Transparency-How)
- Duringer-Podcast (2026): Themen „UI as Game Design, Onboarding Without Friction“; 2020: Tutorial- und UI-Herausforderungen — [Think Like A Game Designer](https://justingarydesign.substack.com/p/theresa-duringer-ui-as-game-design), [Spelunky Showlike #47](https://thespelunkyshowlike.libsyn.com/episode-47)
- Jason Schklar (GDC 2019): wie Brett- und Figurendesign das Erlernen beeinflusst — [GDC Vault](https://gdcvault.com/play/1025684/Board-Game-Design-Day-Designing)
- Wissenschaftlicher Leitfaden 2026: G.A.M.E.-Guide zur Adaption moderner Brettspiele in digitale Umgebungen — [JIS/SBC](https://journals-sol.sbc.org.br/index.php/jis/article/download/7962/4032/40432) (Inhalt nicht geprüft)

### Inferences
- SpielO hat keinen Platz für lange Tutorials: stattdessen „Erster Zug“-Hinweise (einmalig, per `GN.speicher` gemerkt), Statuszeile mit Handlungsanweisung („Tippe ein eigenes Gebiet mit ≥2 Truppen an“) und Regel-Abschnitt in der Lobby (`id: "regeln"`) auch im Spiel per „?“ aufrufbar.
- Begriffs-Tooltips/Info-Panel für Sonderregeln (Karten tauschen, Missionen) direkt am Element.

### Gaps
- Keine konkreten Messdaten (Abschlussraten von Tutorials etc.) gefunden.

## 6. Bots/KI: Stufen, Tempo, nachvollziehbare Bot-Züge

### Takeaway
Risk GD bietet 5 KI-Stufen ohne Würfel-Schummelei; Spieler empfinden die KI teils als schwach oder Stufen als wirkungslos. Tempo der Bot-Züge wird über abschaltbare Animationen gesteuert.

### Cited Findings
- Risk GD: 5 KI-Schwierigkeitsstufen; Wahl im Setup; keine veränderten Würfelchancen für KI — [Steam Store](https://store.steampowered.com/app/1128810/RISK_Global_Domination/), [Hasbro Risk FAQ](https://hasbrorisk.com/faq)
- Spielerkritik: KI schwach, Stufe „ohne Effekt“; Entwickler: viele Spieler schlagen nicht einmal die leichte KI — [Steam-Forum](https://steamcommunity.com/app/1128810/discussions/0/1744521326160009019) (anekdotisch)
- Ticket to Ride (Marmalade): „brand new adaptive AI system“ — [Marmalade](https://www.marmaladegamestudio.com/news/marmalade-game-studio-is-thrilled-to-announce-the-launch-of-ticket-to-ride-on-mobile-platforms-following-on-from-a-successful-launch-on-steam-in-november)
- Temple Gates: heuristische KI für Ascension, neuronales Netz für Race for the Galaxy; Spieler verlangen starke KI und Async-Spiel, die das Originaldesign nicht vorsah — [GDC 2024 Session](https://schedule.gdconf.com/session/ai-summit-every-day-im-shufflin-neural-network-variations-for-digital-deck-builders/901947), [GDC Vault RftG](https://gdcvault.com/play/1024917/Board-Game-Design-Day-Race)
- Catan Universe: Nutzer bezweifelt, dass KI ihre Bauten mit den erhaltenen Rohstoffen bezahlen konnte (Misstrauen gegenüber KI) — [App Store](https://apps.apple.com/ca/app/catan-universe/id1220346113) (anekdotisch)

### Inferences
- Bot-Züge sichtbar, aber zügig: Kamera/Fokus springt nicht bei jedem Angriff (Risk-GD-Lehre), stattdessen Pfeil von Quelle zu Ziel + Zahlen-Pop; Gesamtzusammenfassung im Log („Bot Anna: 4 Angriffe, 2 Gebiete erobert“).
- Bots sollten für alle nachvollziehbar „ehrlich“ sein (gleiche Würfel, Ressourcen im Log sichtbar), um Misstrauen wie bei Catan zu vermeiden.
- Unterschiede der Stufen spürbar machen (einfach: zufälliger, mittel: Regionen sichern, schwer: Engpässe/Karten-Timing) – Kritik „Stufe ohne Effekt“ vermeiden.
- Bot-Tempo an globalen Tempo-Regler koppeln; Option „Bot-Züge vorspulen“.

### Gaps
- Keine Primärquelle, wie Risk GD Bot-Züge konkret visualisiert.

## 7. Risk: Global Domination speziell (Kartenlesbarkeit, Blitz, Kontinentboni, Spieldauer)

### Takeaway
Erfolgreich (Steam „Mostly Positive“, ca. 20.500 Rezensionen) durch schnellen Ablauf: Blitz-Standard, abschaltbare Animationen/Bestätigungen, Zugtimer, Fokus auf Truppen- und Bonuszahlen; Zoom für Gebietsnamen.

### Cited Findings
- Steam „Mostly Positive“ (20.568 Rezensionen, Zeitpunkt der Suche) — [Steam Store](https://store.steampowered.com/app/1128810/RISK_Global_Domination/)
- Blitz-Standard, Algorithmen Balanced/True Random, Reset auf Blitz nach jedem Zug — [SMG Wiki](https://smgstudio.freshdesk.com/support/solutions/articles/11000121588-wiki-attack-blitz-roll)
- Truppenzahlen und Verstärkungsboni im Vordergrund; minimalistisches Interface — [Retro Replay](https://retro-replay.com/db/playstation-2/risk-global-domination)
- Kontinent halten = Extra-Truppen in der Draft-Phase; Guides raten, früh einen Kontinent zu sichern; Befestigen an Engpässen — [Level Winner](https://www.levelwinner.com/risk-global-domination-guide-tips-tricks-strategies/), [SteamAH](https://steamah.com/risk-global-domination-beginners-guide/)
- Spieldauer: Zugtimer 60 s–5 min online; Animationen/Bestätigungen abschaltbar zur Beschleunigung; Ranked/Casual-Modi — [Hasbro Risk FAQ](https://hasbrorisk.com/faq), [Steam-Rezension](https://steamcommunity.com/id/JHGaming/recommended/1128810)

### Inferences
- Für Feldzug übernehmbar (als Prinzip, nicht Design): Blitz-Standard, Truppen-Badges groß, Regionsbonus-Legende sichtbar am Kartenrand (Region, Bonus, aktueller Besitzer/„umkämpft“), abschaltbare Animationen, Zugtimer, und Spieldauer-Regler (Kartengröße, Siegbedingung Missionen vs. Weltherrschaft, Rundenlimit).
- Regionsgrenzen farbig/umrandet hervorheben; bei Kontrolle einer Region Rahmen in Spielerfarbe – zeigt Bonus ohne Zahlen-Suche.

### Gaps
- Kein Zugriff auf offizielle Doku zu „Kontinentbonus-Anzeige“, Zombies-Modus oder Kartenlesbarkeit; Details zu Spieldauer-Optionen (z. B. Kapitulation/Missionen) nicht bestätigt.
- Hinweis: Hasbro-Risk-FAQ und SMG-Wiki konnten nicht direkt gelesen werden – Inhalte stammen aus Suchzusammenfassungen.
