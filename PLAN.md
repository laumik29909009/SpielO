# Merkzettel: geplante Arbeiten

## 0q. Plan 01.12.2026: God-Mode 2.0 (Admin-Werkzeuge) – eigenes Update, NICHT Teil von „Figürle“, noch NICHTS umsetzen
Problem heute: God-Mode läuft im eigenen Profil → Level/Ayris-Änderungen landen im eigenen (Google-verknüpften) Spielstand; Eingriffe gehen nur im eigenen Raum
und nur allgemein (Zustand sehen, beenden, Turbo); Spielstände anderer kann man nur ansehen/löschen (Bearbeiten würde vom Gerät überschrieben).

### 1. Getrenntes Admin-Ich
- Umschalter „🛠 Als Admin spielen / 👤 Als ich spielen“. Im Admin-Modus nutzt das Gerät ein **eigenes Test-Profil** (eigener Speicherbereich `admin:` für Profil, Ayris, später Figur/Inventar),
  **keine Synchronisierung** mit Spielstand/Google, keine Einträge in Bestenlisten/Beliebtheit/Erfolgsstatistik. Zurückschalten = eigenes echtes Profil unverändert.
- Test-Profil frei einstellbar (Level, Ayris, Erfolge, später Figur/Inventar) und mit einem Knopf zurücksetzbar.

### 2. Jeden Raum steuern (auch ohne mitzuspielen)
- Admin-Seite → Live-Räume → **„Beobachten“**: unsichtbar als Zuschauer beitreten (zählt nicht als Spieler), Spielansicht wie ein Spieler + God-Leiste.
- **Allgemeine Befehle (alle Spiele):** Pause/Weiter, Timer stoppen/verlängern, Zug überspringen, beliebigen Spieler an den Zug setzen, Punkte setzen,
  Spiel mit gewähltem Sieger beenden, Bot hinzufügen/entfernen, Spieler entfernen/stummschalten, Tempo (inkl. Turbo), Zustand ansehen (alles, auch Geheimes).
- **Spiel-eigene Befehle** über eine neue Modul-Schnittstelle `god(raum, befehl, daten, ctx)` (je Spiel nur, was sinnvoll ist), z. B.:
  Würfel festlegen (Kiffel, Raus da!, Baulöwe, Knaben, Feldzug), nächste Karte bestimmen (Blackjack, Jonkler, GoonO), Roulette-Zahl/Walzen festlegen,
  Feldzug: Truppen/Besitzer eines Gebiets ändern, Quiz: richtige Antwort zeigen/Frage tauschen, Casino: Guthaben eines Spielers setzen.
- **Experten-Feld:** Zustand als JSON bearbeiten (nur Admin, mit Prüfung + Rückgängig-Schnappschuss vor jeder Änderung).

### 3. Konten anderer bearbeiten (Fehler beheben)
- Admin-Seite → Konto öffnen → **Bearbeiten**: Name, Level/XP, Ayris, Erfolge an/aus, Wochen-Aufgaben, später Figur und Inventar; Teile zurücksetzen; Konto sperren/entsperren.
- Damit das Gerät die Änderung nicht überschreibt: Server setzt `adminStand` (Zeitstempel) im Spielstand; das Gerät fragt beim Verbinden den Stand ab
  und übernimmt einen neueren Admin-Stand (Hinweis an den Spieler: „Dein Profil wurde vom Support angepasst“).
- Live im Raum: Figur/Name eines Spielers sofort korrigieren (z. B. anstößiger Name).

### 4. Protokoll und Sicherheit
- Jede God-Aktion wird protokolliert (Zeit, Raum/Konto, Befehl, vorher/nachher) → Admin-Seite „📜 Protokoll“, dauerhaft in Supabase.
- God-Schlüssel pro Gerät mit Ablauf (z. B. 30 Tage) und Liste „angemeldete Admin-Geräte“ zum Abmelden; Befehle serverseitig geprüft, begrenzt.

### 5. Test-Werkzeuge
- **Testraum per Knopf:** Spiel wählen, Anzahl Bots, Turbo → Raum startet sofort (eigenes Admin-Ich).
- **Test-Mitspieler:** simulierte „Menschen“ (Bots, die sich wie echte Spieler verhalten: Abwesenheit, Verbindung trennen/wiederkommen, Zuschauer) – zum Testen von Mehrspieler-Fällen allein am PC.
- Szenarien speichern/laden (Zustand eines Spiels merken und später genau dort weitertesten).

### Reihenfolge (Vorschlag)
1 getrenntes Admin-Ich → 2 Beobachten + allgemeine Befehle + Protokoll → 3 Konten bearbeiten (mit `adminStand`) → 4 Spiel-eigene Befehle Spiel für Spiel → 5 Test-Werkzeuge.

### Entschieden (01.12.)
- Admin-Eingriffe und beobachtende Admins bleiben für Mitspieler **unsichtbar** (nur im Protokoll).
- Konto sperren: Admin gibt einen **Grund** an, der gesperrte Spieler sieht ihn beim Versuch zu spielen.

## 0r. Qualitäts-Update mit echten Materialien (abgestimmt 01.12.2026, Grill-Runde Q1–Q14)
**Schon gebaut (01.12.):** Stil-Grundlage = echte Materialien + Studio-Licht (`public/material3d.js`, Texturen ambientCG Filz/Holz/Leder, HDRI Poly Haven „studio_small_09“ → `public/material/`, Skript `scripts/material-import.py`; Handy 512er ≈ 0,5 MB, „Sehr hoch“ 1024er ≈ 1 MB), angewendet auf Kartentisch (Holz + Filz-Struktur), Roulette-Kessel und Figürle-Licht; Grund-Palette in `style.css` (`--erfolg/--fehler/--warnung/--hinweis`, `--grau-1…5`, `--sel-*`, `--muenze`), Spiel-Farbwelten bleiben.
**Noch offen (in dieser Reihenfolge):**
1. **Kartentisch** (Quartett, GoonO, Jonkler): Figuren **sitzen auf Stühlen** am Tisch und halten die Karten; Stuhl-/Tisch-Formen im verspielten Stil (Quaternius/KayKit oder selbst gebaut), Leder-Polster.
2. **Casino-Tische** (Roulette-Tisch mit Filz, Blackjack-Tisch, Automat).
3. **Millionenfrage-Studio** (Materialien, Licht, Publikum).
4. **Baulöwe, Raus da!, Feldzug** (Bretter, Spielfiguren, Würfel).
5. **Startseite + Lobby-Bühne** (Hintergrund, Licht).
- **Ladezeit-Grenze:** pro Szene am Handy ≤ 1 MB extra, PC bei „Sehr hoch“ ≤ 4 MB; erst beim Spielstart laden.
- **Geräusche:** UI-Klicks (eigener Schalter „Klick-Geräusche“, Standard an, leise), kurze Jingles (Sieg, Podest, Level-up, Laden-Kauf, Adventstür), 3–4 Varianten beim Kartenlegen; Vorhandenes bleibt. Quelle: OpenGameArt CC0 (s. unten).
- Keine Quellen-Angabe in den Einstellungen (Nutzer-Entscheidung).

## 0s. Blender-Umbau der Figürle (nur geplant, NICHT ohne Startsignal bauen)
- **Ziel:** modellierte Grundfigur (weicher Körper, echte Hände mit Fingern, Gesicht mit leichter Wangen-/Nasenform) + modulare Teile (Frisuren, Kleidung, Hüte, Brillen, Schuhe) – verspielter Stil bleibt, wirkt „wie aus einem gekauften Spiel“.
- **Gleiche Namen** wie heute (`hut:krone` …): gespeicherte Figuren, Inventar, Laden-Käufe bleiben gültig.
- **Weg:** Blender-Python-Skript in der Cloud (Blender ≈ 300 MB einmalig), erzeugt alle Modelle reproduzierbar und exportiert eine kompakte Datei (wie `feldzug3d/`); neue Laden-Teile = Skript erweitern. Keine Handarbeit nötig.
- **Tiere:** die 16 Tier-Figürle der Computer-Gegner werden im selben Projekt mitgebaut.
- **Zeitpunkt:** später, vom Nutzer festgelegt (vorgesehen: nach dem neuen Kartentisch, damit die sitzenden Figuren gleich die neuen Modelle sind).

## Quellen für 3D, Farben, Geräusche (geprüft 01.12.2026, aus der Cloud-Umgebung erreichbar, alles CC0 oder frei)
- **3D:** Poly Haven (522 Modelle, glTF bis 8k, z. B. chess_set, dartboard, WoodenTable, Stühle, Lampen, Pflanzen; 302 Innen-HDRIs für Licht/Spiegelung), Quaternius (Low-Poly-Packs), KayKit (itch.io, schon für Feldzug), Khronos glTF-Beispiele. Kenney/Poly Pizza/GitHub-Seiten sind gesperrt (403), Kenney-Dateien nur über den Nutzer.
- **Texturen:** ambientCG (Stoff/Filz, Holz, Leder, Metall; 1k–8k).
- **Farben:** npm `open-color`, `@radix-ui/colors` (abgestimmte Skalen mit Hell/Dunkel), Lospec-Paletten.
- **Geräusche:** OpenGameArt CC0 („54 Casino Sound Effects – Cards, Dice, Chips“ = Kenney Casino, schon eingebaut: Ton.karte/austeilen/mischen/chip/wuerfel; „Playing card sounds“, „Card game sounds“, „Interface sounds“, „50 RPG sound effects“, „85 short music jingles“). Freesound braucht einen API-Schlüssel; Pixabay/Sonniss gesperrt.

## Google-Anmeldung: Konto hing am leeren Stand (03.12.2026)
Befund (Admin-Liste): Das Google-Konto „Laurin“ war mit einem leeren Stand (0 XP) verknüpft, der echte PC-Stand (465 XP, 8 Spiele) hing an einem anderen Code. Wahrscheinliche Ursache: Früher hielt `rohLaden` einen Datenbank-Fehler für „kein Eintrag“, ein Google-Login in dem Moment verknüpfte das Konto neu mit dem Code des Geräts. Seit `konto.js` (02.12.) bricht der Login bei Datenbank-Fehlern ab, statt neu zu verknüpfen. Dazu: Nach dem Anmelden holt das Gerät jetzt sofort Ayris/Laden des neuen Codes, und der Admin kann einen Stand in ein anderes Konto kopieren (📥 im Konto-Fenster).

## Audit 02.12.2026: Funde 1–11 behoben
Wochen-Aufgaben (Woche vom Server, 3 pro Woche), Casino/Laden-Abgleich (Konto im Speicher ist die Wahrheit), Datenbank-Last (Schreiben gebündelt, Datei nur ohne Datenbank), Fehler im Log statt still, IP-Bremsen (Raum-Codes, Räume, neue Konten), Tests (`npm test`), `konto.js` ausgelagert, God-Mode-Reste entfernt, Kalender-Regel nur noch in `figur-teile.js`. Ein Tages-Limit von 400 Д für Aufgaben gibt es nicht: Server-Woche + 3 Aufgaben (≤ 750 Д/Woche) schützen genug, ein Tageslimit würde ehrliche Spieler bestrafen.
**Offen:** Statistik (Aufgaben „Spiele 5 Partien“ …) auf den Server verlegen, damit auch die Erfüllung geprüft wird; `public/god.js` (löscht alte Schlüssel) nach einigen Wochen streichen.

## 0p-Stand 02.12.2026: Laden gestartet (19 Teile statt 250), God-Mode abgeschaltet
Gebaut: Laden-Fenster (Profil → Figürle → 🛍️ Laden, Startseite, gesperrte Kacheln im Editor), 13 Figürle-Teile (Hüte, Brillen, Extras, Ringelshirt, goldene Sneaker) + 6 Titel, Preise 800/3.000/12.000 Д, Sammelstand „x von 19“, Anziehen nach Kauf, Server schreibt Besitz.
**Noch offen aus 0p:** Legendäre Teile, Sets + Belohnungen, Sammelalbum mit Silhouetten, Kartenrücken/Würfel/Filz, Geschenke, Casino-Chancen (Automat 94 %), mehr Teile. (Erledigt 01.12. abends: Ayris auf dem Server, Verdienst aus Partien, Tagesangebot, Laden im Editor mit Anprobe, Notfall-Ayris weg, alle Konten zurückgesetzt.) Wochen-Aufgaben prüft noch das Gerät (Lohn gedeckelt). God-Mode (0q) ist aus.

## 0p. Plan 01.12.2026 (überarbeitet): „SpielO-Laden“, Sammeln, Geschenke, Adventskalender – nur Plan, NICHTS umsetzen
**Reihenfolge-Regel vom Nutzer: Der Laden kommt erst, wenn die SpielO-Figur (0o) vollständig fertig ist.**
Grundsätze bleiben: nur Spielgeld (Ayris nie für Echtgeld, nie auszahlbar), **keine Zufallskisten**, feste Preise, nur Kosmetik.

### Großer Laden zum Sammeln
- **Start mit ~250 Gegenständen**, danach regelmäßig neue (Monats-Kollektion). Kategorien wie gehabt: Figur (Frisuren, Hüte, Brillen, Oberteile, Hosen, Schuhe, Accessoires),
  Kartenrücken, Würfel, Tischfilz, Spielfiguren-Skins je Spiel, Sieges-Effekte/-Posen, Reaktionen, Namensschilder.
- **Sets** (z. B. „Pirat“, „Weltraum“, „Schwäbische Alb“, „Casino Royal“): wer ein Set komplett hat, bekommt eine Set-Belohnung (eigene Siegerpose, Titel).
- **Sammelalbum** im Profil: alle Gegenstände als Silhouetten, gesammelte farbig, Fortschritt pro Kategorie/Set, Sammel-Erfolge.
- **Seltenheit:** Gewöhnlich · Selten · Episch · **Legendär**. Legendäre Teile sind wenige (zum Start ~12), **animiert** (Glanz, Funken, Spur),
  haben einen eigenen Auftritt (Einblendung, wenn der Besitzer einen Raum betritt) und teils **Seriennummern** („#17 von allen Spielern“).
  Manche Legendären gibt es nie im Laden, nur über Rang „SpielO-Ikone“, Adventskalender oder Sets.

### Wirtschaft: langsam verdienen, Legendäres bleibt besonders
| Quelle | Ayris | Grenze |
|---|---|---|
| Partie gespielt / Podest / Sieg | 10 / 15 / 25 | aus Partien höchstens 150 Д pro Tag |
| Tagesbonus | 100 + 20 pro Serientag | bis 250 Д |
| Wochen-Aufgaben | 3 Aufgaben je 100–200 | pro Woche |
| Level-Aufstieg | 50 × Level/5 | – |
| Erfolge | Bronze 50 · Silber 150 · Gold 500 | einmalig |
→ wer täglich ~5 Partien spielt, verdient ca. 400–600 Д am Tag.

| Seltenheit | Preis | ≈ Spielzeit |
|---|---|---|
| Gewöhnlich | 800 Д | 1–2 Tage |
| Selten | 3.000 Д | ~1 Woche |
| Episch | 12.000 Д | ~1 Monat |
| Legendär | 60.000–150.000 Д | 3–8 Monate |
- Tagesangebot: 3 Teile, 20 % günstiger (nie Legendäres). Rückgabe 10 Min. nach Kauf.
- Casino als Abkürzung ist bewusst teuer (siehe unten): auf lange Sicht verliert man dort leicht.

### Casino-Chancen: fair, aber leicht auf Seite der Bank (wie echt) – Ist-Stand und Plan
| Tisch | heute | Plan | Vorteil Bank |
|---|---|---|---|
| Roulette | europäisch (eine 0) | bleibt so | 2,7 % |
| Blackjack | 6 Decks, BJ 3:2, Dealer steht ab 17 | **bleibt so** (Nutzer: „bei 17 ist Schluss“) | ≈ 0,4 % bei perfektem Spiel, im Alltag 1–2 % |
| Spielautomat | rund 97 % Auszahlung (gerechnet: 97,0 %) | **94 %** (Kirsche/Zitrone etwas weniger) | 6 % |
- Auszahlungsquoten offen in den Regeln anzeigen. Tischlimits bleiben, Nachschub nur bei fast leerem Konto (wie heute).
- Prüfung per Simulation (1 Mio. Runden je Tisch), bevor es live geht.

### Geschenke
- Ayris oder Gegenstände an Mitspieler schenken: im selben Raum (Spielerliste → „🎁 Schenken“) oder später über eine Freundesliste (Google-Konto).
- Geschenkpaket mit kurzer Nachricht (60 Zeichen), Auspack-Animation beim Empfänger.
- Missbrauchsschutz: erst ab Level 5, höchstens 2.000 Д pro Tag verschenken, ein Gegenstand pro Empfänger und Tag,
  Legendäres nur verschenkbar, wenn gekauft (nicht freigeschaltet); alles läuft über den Server (fälschungssicher, Voraussetzung wie unten).

### Adventskalender
- 1.–24. Dezember (deutsche Zeit, Server entscheidet), 24 Türchen auf der Startseite/im Profil; jedes Türchen öffnet sich am eigenen Tag, verpasste bis 3 Tage nachholbar.
- Inhalt: Mischung aus Ayris (100–500 Д), Titeln („Wichtel“, „Lebkuchen-Profi“), **Advents-Exklusiven** (gibt es nur hier, mit Jahreszahl: Weihnachtsmütze, Schneekugel-Würfel, Lebkuchen-Kartenrücken …)
  und am **24.: ein legendäres Teil** (z. B. „Christkind-Flügel“ mit Glitzerspur).
- Tür-Animation (Papier reißt, Inhalt fliegt raus, Glöckchen-Ton), Fortschrittsleiste „17 von 24“.
- Gespeichert im Spielstand auf dem Server (ein Gerät/Konto = ein Kalender).

### Technik (gleich wie zuvor)
- Katalog `daten/laden.js` (Server), Besitz/Ausrüstung im Spielstand, **Ayris-Kontostand + Inventar auf dem Server** (fälschungssicher; behebt nebenbei die fälschbare Casino-Bestenliste).
- Andere sehen deine Sachen: `spieler[].kosmetik` (nur geprüfte IDs), Baustein `GN.kosmetik(spielerId, art)`.
- Admin/God-Mode: Gegenstände/Ayris schenken, Verkaufszahlen, Legendär-Seriennummern einsehen.

### Reihenfolge
1. 0o fertig (Figur 2D + 3D in allen Spielen, Dealer).
2. Ayris + Inventar auf den Server, neue Verdienst-Regeln, Casino-Chancen anpassen (mit Simulation).
3. Laden + Sammelalbum + Sets (erst ~250 Teile), Legendäres.
4. Geschenke. (Der Adventskalender kommt schon mit dem Figürle-Update, siehe 0o; ab dem Laden zusätzlich Ayris im Kalender.)

### Entschieden
- Adventskalender kommt **mit dem Figürle-Update** (0o) als Avatar-Event, Inhalt: Weihnachts-Teile fürs Figürle.

## 0o-Stand 01.12.2026 (abends): Phase 1 gebaut (hinter `config.json "figur": "vorschau"`), noch nicht freigegeben
Gebaut: Teile-Katalog (21 Kategorien, 12 Startfiguren), 3D-Figur aus Grundformen (statt Blender-Skript – schneller prüfbar, kein 300-MB-Paket), 19 Gesten, Gefühle, Editor, Profil-Reiter,
Server-Prüfung + Spielstand + Raum-Abgleich, Adventskalender (24 Türchen, nur Server schreibt Besitz), Anzeige in Lobby/Rangliste/Podest.
**02.12. nachgezogen:** Körper neu nach Vorlagebild (schlank, lange Beine, Hals, Ellbogen, Finger, Socken/Sneaker, offene Jacke, Shorts mit Umschlag, Kopf ≈ 38 %), Lobby-Bühne (ein Canvas für alle, Gesten-Knöpfe 👋🎉🤔👍💃😴 → alle sehen sie), Grafikstufe „Sehr hoch“ (Einstellungen).
**02.12. (später):** Phase 2–4 + Kalender gebaut: Tier-Figürle für Computer (16 Tiere, Weihnachtsmützen im Dezember), kleine Köpfe in allen 2D-Spielen (`GN.av`), Quartett-/Farbrausch-/Jonkler-Tisch mit Figürle, Millionenfrage-Schild mit Kopf, sichtbares Augenweiß, Kalender-Gesten für alle sichtbar, Winter-Schnee, Admin „Teile schenken“. Ludo/Baulöwe/Feldzug-3D haben nur Spielsteine (kein Avatar) → nichts zu tun. Phase 5 (Casino 3D + Croupiers) wartet.
**Noch offen:** weitere Haar-Details, Test auf echtem iPhone/iPad, Tier-Figürle genauer ansehen (Ohren unter Weihnachtsmütze versteckt). Dann Freigabe durch den Nutzer (`"figur": "an"`), danach Phase 2 (3D-Spiele).

## 0o. Projekt „Figürle“ – eigene 3D-Sammelfiguren in allen Spielen (Plan abgestimmt 01.12.2026, Grill-Runden F1–F22) – NICHT ohne Startsignal bauen
Ziel: hochwertige, neutrale Sammelfiguren im Knet-/Vinyl-Look (Vorlage: Schlüsselanhänger-Figur des Nutzers) für alle echten Spieler,
Tiere im gleichen Stil für Computer-Gegner, 5 Croupiers im Casino. Qualität vor Tempo. Erst danach Laden/Geschenke/Advent (0p).

### Entscheidungen
| # | Thema | Entscheidung |
|---|---|---|
| F1 | Stil | Knet/Vinyl-Sammelfigur, Kopf ≈ 45 % der Höhe, große glänzende Augen, kleiner runder Körper, Kleidung/Hut als eigene Teile |
| F13/F14 | Eigenständigkeit | **neutraler** Avatar ohne eigene „Erkennungszeichen“; nur nichts typisch Mii/Funko (kein Pillenkörper ohne Hals, keine schwarzen Knopfaugen ohne Mund) |
| F2 | Name | „Figürle“ |
| F3 | Körper | immer ganzer Körper; kleine Listen: Kopf+Schultern |
| F4 | Gestaltung | frei, keine Geschlechterwahl; 12 fertige Startfiguren |
| F5 | Teile zum Start (kostenlos) | Haut 10, Augen 10, Brauen 8, Mund 10, Frisuren 14 × 16 Haarfarben, Bart 5, **wenig Kleidung**: Oberteile 4, Hosen/Röcke 3, Schuhe 3, Brillen 2, Kopfbedeckungen 2 (Rest später im Laden) |
| F6/F16 | Gesten (15) | Stehen/Atmen, Winken, Jubeln, Enttäuscht, Nachdenken, Klatschen, Daumen hoch, Achselzucken, Facepalm, Erschrecken, Tanzen, Schlafen (💤), Zeigen, Wütend stampfen, Siegessprung – je mit Gesicht; automatisch bei Ereignissen + über den Reaktions-Knopf |
| F7/F18 | Computer-Gegner | 8 Tiere im gleichen Stil (Fuchs, Panda, Frosch, Löwe, Oktopus, Einhorn, Affe, Tiger), gleiche Gesten, ohne Kleidung |
| F8/F17 | Casino | 5 Croupiers im Figürle-Stil mit **ausgearbeiteten Händen mit Fingern** (Carlo, Mia, Opa Heinz, Lena, Glitzer-Dealer), zufällig pro Tisch/Runde, Sprechblasen („Rien ne va plus!“) – kein realistischer Mensch (passt nicht zum Stil, kein freies Modell, zu schwer fürs Handy) |
| F9 | Einführung | 1 Editor + Lobby/Profil/Podest → 2 3D-Spiele → 3 Kopfbilder in 2D-Spielen → 4 Tiere → 5 Casino-3D + Dealer |
| F10/F15 | Lebendig in Listen | Lobby: **eine gemeinsame 3D-Fläche** zeichnet alle Figuren lebendig (nie eine WebGL-Ansicht pro Spieler – iOS-Absturzgefahr); im laufenden Spiel ruhende Bilder in den Leisten, die bei Ereignissen kurz aufleben |
| F11 | Speichern | im Spielstand (geräteübergreifend, Google); Neue: zufällige Startfigur + Hinweis „Gestalte dein Figürle“ |
| F12 | Sichtbarkeit | alle sehen die Figur der anderen; Server prüft erlaubte Teile |
| F19 | Editor | großes Fenster; PC: Figur links drehbar, Kacheln rechts; Handy: Figur oben, Reiter + Kacheln unten; Zufall, Rückgängig, „Spiegel“ (Figur posiert) |
| F20 | Grafik | Stufen **Sehr hoch** (neu: echte weiche Schatten, Lack-Glanz Augen/Vinyl, feinere Modelle, alle Figuren voll animiert) · Hoch · Mittel · Niedrig · Auto (Sehr hoch nur auf starken Rechnern) |
| F21 | Freigabe | jede Phase erst über `/?vorschau=1` + God-Mode, Test PC/iPad/iPhone + Checkliste, Nutzer gibt frei |

### Technik
- **Bausatz selbst bauen** per Skript in Blender (`pip install bpy` 5.3 in der Sandbox): `scripts/figuerle-bauen.py` erzeugt Körper, Köpfe, Frisuren, Kleidung,
  Tiere, Dealer-Hände als glTF/kompaktes Format nach `public/figuerle/`. Gerüst + Bewegungsablauf nach Vorbild KayKit (CC0); keine fremden Figuren übernehmen.
- **Ein Gerüst** (Humanoid, ~20 Knochen; Dealer-Hände zusätzlich Finger), Teile als SkinnedMesh am gemeinsamen Gerüst; Hut/Haare/Brille am Kopf-Knochen.
- **Gesicht** als Textur-Atlas (Augen, Brauen, Mund, je Gefühl) auf einer Gesichtsfläche, Wechsel über UV-Versatz; Blinzeln per Morph oder Atlas.
- **Material:** MeshStandardMaterial (Ton ~0,6 Rauheit, Vinyl ~0,3) + Umgebungsspiegelung (RoomEnvironment/PMREM); Clearcoat nur Augen; Farben über Palette (Vertex-Farben), kaum Texturen.
- **Budget pro Figur:** ≤ 5 Draw-Calls, ≈ 3.000 Dreiecke (Sehr hoch ≈ 6.000); Blob-Schatten als Textur (echte Schatten nur „Sehr hoch“).
- **Bilder:** ein versteckter Renderer rendert Kopf-Bilder (128 px) einmal → im Gerät zwischenspeichern (Schlüssel = Hash der Figur) → `<img>` in Listen.
- **iOS:** ein WebGL-Kontext je Ansicht, Texturen ≤ 512 px, `dispose()` konsequent.
- **Baustein `public/figur.js`:** `GN.figur.bild(code)`, `GN.figur.drei(THREE, code)` → Gruppe mit `.geste(name)`, `.gesicht(gefuehl)`; Lobby-Bühne `GN.figur.buehne(el, spieler)`.
- **Server:** `figur` im Spielstand + bei `raumErstellen/raumBeitreten` mitschicken, Prüfung gegen erlaubte Teile, `spieler[].figur` im Zustand (Spieler-IDs bleiben geheim wie gehabt).

### Phasen und Abnahme
1. Bausatz (Blender-Skript) + `figur.js` + Editor im Profil + Lobby-Bühne + Podest. 2. Quartett-Tisch, Millionen-Studio, Feldzug (Siegerehrung), Raus da!/Baulöwe (Figur/Kopf).
3. Kopfbilder in allen 2D-Spielen (Leisten, Ticker, Raumliste). 4. Tiere für Computer. 5. Casino in 3D: Tisch, 5 Croupiers mit Fingern (Karten ziehen/schieben/aufdecken, Chips, Kugel).
Je Phase: Vorschau-Modus, Rundgang, Screenshots PC/iPad/iPhone (320 px), Leistung messen (Draw-Calls, FPS am Handy), Checkliste, dann Freigabe durch den Nutzer.

### Event: Figürle-Adventskalender (gehört zu diesem großen Update, startet mit Phase 1)
- **Zeitraum:** 1.–24. Dezember (deutsche Zeit, Server entscheidet), danach bis 6. Januar als Rückblick sichtbar.
  Startet das Update erst mitten im Dezember 2026, sind **alle Türchen bis zum Starttag sofort zu öffnen** (niemand verpasst etwas); später: verpasste Türchen bis 3 Tage nachholbar.
- **Inhalt: Weihnachts-Teile fürs Figürle** (nur hier erhältlich, mit Jahreszahl „Advent 2026“), z. B.: Weihnachtsmütze, Strickschal, Rentier-Geweih, Elfen-Ohren,
  Lebkuchen-Pulli, Ohrenschützer, Fäustlinge, Schneemann-Kostüm, Zuckerstangen-Brille, Glöckchen-Halsband, Wichtel-Schuhe, Christbaumkugel-Ohrringe,
  Weihnachtsgesten (Schneeball werfen, Geschenk auspacken, Frieren/Zittern, Weihnachtstanz), Titel („Wichtel“, „Lebkuchen-Profi“, „Christkind-Helfer“),
  Weihnachts-Gesichtsausdruck (Sternenaugen); **24.: ein legendäres Teil** (z. B. „Christkind-Flügel“ mit Glitzerspur). Keine Ayris (Wirtschaft erst mit dem Laden, 0p).
- **Oberfläche:** Kalender-Fenster mit 24 Türchen (verschneites Haus/Adventskranz), Tür reißt auf, Teil fliegt heraus, Figürle probiert es sofort an
  („Anziehen“ / „Später“), Glöckchen-Ton, Fortschritt „17 von 24“; Hinweis-Punkt auf der Startseite, wenn ein Türchen offen ist.
- **Winter-Stimmung im Dezember:** leichter Schneefall auf der Startseite, Computer-Tiere tragen Weihnachtsmützen, Lobby-Bühne mit Schnee (abschaltbar über „Animationen aus“).
- **Technik:** Server hat den Kalender (`daten/advent.js`: Tag → Teil-ID). Öffnen = Server prüft Datum + ob schon geöffnet und trägt das Teil im Spielstand ein (`inventar`, `advent`) –
  dieses Feld schreibt **nur der Server** (Geräte-Uploads können keine Teile hinzufügen) → Grundstein für das spätere Inventar des Ladens (0p).
- Admin/God-Mode: Kalender-Datum simulieren (Testen aller Türchen), Teil an Spieler vergeben.

### Danach
0p: Laden (≥ 250 Teile, Sets, Sammelalbum, Legendäres), langsame Wirtschaft, Geschenke – erst wenn Figürle fertig ist (der Adventskalender kommt schon mit Figürle, siehe oben).

## 0n. Qualität vor Quantität (Auftrag 01.12.2026) – ✅ umgesetzt (1–6), lokal committet
Offen daraus / neu gefunden:
- ✅ (01.12.) **Sicherheit: Spieler-IDs gehen an den ganzen Raum** – behoben mit geheimem Schlüssel pro Gerät beim Wiederbeitreten. (seit jeher, `sendeZustand` → `spieler[].id`, `hostId`, Spiel-Ansichten).
  Wer die ID eines Mitspielers kennt, könnte beim Wiederbeitreten dessen Platz übernehmen. Lösung: öffentliche Kennung pro Raum
  im Zustand, geheime ID nur auf dem Server; zentral in `sendeZustand`/`ctx.privat` ersetzen, eingehende Aktionen zurückübersetzen.
- Supabase: Tabellen aus `daten/supabase.sql` im SQL-Editor anlegen – die Admin-Seite zeigt jetzt oben, ob eine fehlt.
- ✅ (01.12.) Feldzug: Soldaten-Figuren in 3D, Umriss-Karten Europa, Deutschland (ersetzt Sechseck-Karte) und Heimatkarte „Ländle“ (BW-Kreise).
  Ideen für weitere: Ostalbkreis mit Gemeinden (braucht Gemeindegrenzen, z. B. BKG VG250), Fantasia als Umrisskarte.
- ✅ (01.12.) **Spieler-Meldung (Feldzug, PC 1180×688):** „Beim Truppen Verteilen wird der Zeit-Balken resettet, dabei wirkt das alles verbuggt.“
  → In der Aufstell-/Verstärkungsphase startet der Zug-Timer bei jeder gesetzten Truppe neu. Prüfen: Timer nur bei Spielerwechsel neu starten.
- **Casino-Bestenliste fälschbar** (Prüfbericht 01.12., Punkt 6): Das Gerät meldet sein Startguthaben selbst (`spiele/casino.js`, Aktion `konto`, bis 1e9) –
  wer `ayris` im Browser hochsetzt, steht auf Platz 1. Lösung: Guthaben nur noch serverseitig führen (aus dem Server-Spielstand) oder die Liste nach am Tisch gewonnenem Geld (`bilanz`) sortieren.
- **Arena endgültig löschen?** (Prüfbericht 01.12., Punkt 8): Arena ist durch das Wissensduell ersetzt und nur ausgeblendet; ~1.850 Zeilen
  (`spiele/arena.js`, `spiele/arena-pruefer.js`, `daten/arena*.js`, `public/spiele/arena*.js`, `public/arena.css`, Handler `arenaTag` in `server.js`). Nur auf Wunsch löschen (Deckname bleibt).
Erst die drei Beta-Spiele fertig, dann Casino, Profil, Raumliste. Neue Spiele erst danach.

| # | Was | Details |
|---|---|---|
| 1 | **Quizwand: Regeln wie im Original** | Standard: reihum – wer dran ist, wählt ein Feld und antwortet; danach ist immer der Nächste dran (auch bei richtiger Antwort). Option: Buzzer-Modus (wie bisher). Look wie Vorlage: 6 Kategorien, goldene Ränder, Punkteleiste unten |
| 2 | **Kreuz & Quiz: richtige Antworten werden falsch gewertet** | Ursachen prüfen (Listen zu klein, Wikidata nur bei 2 Bedingungen, allein keine Abstimmung), Listen deutlich vergrößern, Prüfung toleranter |
| 3 | **Feldzug: wie das Original-Brettspiel** | Regeln vollständig (Startaufstellung reihum, Gebietskarten mit Symbol, +2 für eigenes Gebiet auf Karte, Pflichttausch ab 5, Verteidiger wählt Würfel, Karten des Ausgelöschten, Missionen, 2 Spieler mit neutraler Armee). **Eigene Weltkarte** (~42 Gebiete, 6 Kontinente) aus freien Landesgrenzen (Natural Earth, gemeinfrei) – eigene Einteilung, kein Nachbau des geschützten Spielbretts. 3D wie Vorlage: echte Länderformen, dicke Grenzen, Truppen-Scheiben, gestrichelte Seewege. Weitere Karten später |
| 4 | **Casino** | Austeil-/Chip-/Kugel-Animationen, 3D-Tisch; Blackjack: Hand und Werte klar anzeigen; Mitspieler können auch während einer Runde einsteigen (Einsatz für die nächste Runde) |
| 5 | **Profil = Spielstand** | dauerhaft gespeichert (Supabase), Rangpfad von Neuling aufwärts, viele Errungenschaften, viele Statistiken pro Spiel |
| 6 | **Raumliste** | offene Räume auf der Startseite (Spiel, Spieler, läuft/wartet) zum Beitreten; Host kann den Raum verstecken |

## ✅ Stand 30.11.2026: Abschnitte 0b–0j umgesetzt (lokal committet, noch nicht gepusht)
- 0b Tempo-Regler · 0c Ansage-Ticker/GoonO · 0d Lobby · 0e Wunschliste · 0i Website-Check (inkl. 7 Spielrahmen ❓, 8 Steuerungshinweis)
- 0j Quiz-Ausbau + **Kreuz & Quiz** · **Quizwand** · 0f **Casino** (Roulette, Blackjack, Spielautomat) + **Profil-Ausbau**
- 0g **Feldzug** in 2D (Insel, Deutschland, Fantasia) · 0h Feinschliff (Grafikstufen, Textgröße, Kontrast, Farbsicht, Lautstärken)
**Noch offen / nächste Ausbaustufe:** Casino-Pokertisch (Texas Hold'em), Feldzug-3D-Ansicht + weitere Karten (Welt, Europa, Schechingen),
Hausregeln Feldzug (Nebel des Krieges, neutrale Armeen). **Freunde-Quartett bleibt in Planung (nicht umsetzen).**

## 0m. Großer Plan Dezember: PC-first-Layout, Lobby 2.0, Bibliothek, Avatare, Feldzug 3D, Daten (Stand 30.11.2026) – nur Plan, noch NICHTS umsetzen
Grundlage: Rundgang + Bildschirmfotos auf PC (1440 px), iPad quer/hoch, iPhone; Design-Kritik (Skill design-critique);
Recherche (Quellen unten); Skills: frontend-design, threejs-* (loaders, asset-pipeline, animation, performance), design:accessibility-review.
**Priorität: PC zuerst, dann Tablet, zuletzt Handy.**

### Entscheidungen vom 30.11.2026 (gelten für die Umsetzung)
- **Reihenfolge:** Sicherheitsupdate ✅ → Tiefen-Recherche (Ergebnisse dauerhaft in `docs/recherche/`) → schnelle Fixes + Beta-Schilder →
  Lobby PC-first + Bibliothek → Karton-Rahmen in Spielen + Preis-Schätzer-Bühne → Geräusche → Wikidata-Listen →
  **Feldzug: erst Spiel richtig fertig (Regeln, Bedienung, Fehler), dann Animationen/3D** → **Avatare in 3D** → am Ende Beta-Spiele testen + Bericht.
- **Nicht machen:** TV-Modus, Impressum/Datenschutz (vorerst), Render-Schlafmodus (später).
- **Nur planen, nicht umsetzen:** Fehlermeldungen aus den Browsern automatisch sammeln (über Supabase, Anzeige im Admin-Bereich,
  mit Spiel, Gerät, Zeit; ohne persönliche Daten; Begrenzung gegen Flut).

### 0. Vorab: Tiefen-Recherche (Skill `/anthropic-skills:deep-research`) – vor dem ersten Code
Ziel: Bevor gebaut wird, belegte Antworten aus vielen Quellen (Studien, Entwickler-Blogs, GDC-Vorträge, Doku), damit jede
Umsetzung dem aktuellen Stand der besten Spieleseiten und Spiele entspricht. Ergebnis: ein Bericht `docs/recherche-2026-12.md`
mit Quellen, pro Thema 3–5 konkrete Empfehlungen für SpielO und was wir bewusst NICHT machen.

| Thema | Forschungsfragen | wofür im Plan |
|---|---|---|
| **Animationen auf Webseiten** | Welche Bewegungen wirken hochwertig statt billig (Dauer, Kurven, Choreografie)? Was sagen Studien zu Wahrnehmung/Geduld? View Transitions API, Scroll-Animationen, Reduced Motion. Wie animieren erfolgreiche Spieleseiten Spielauswahl und Ergebnisse? | B, C, D, F2 |
| **Minigames im Browser** | Was macht kurze Partyspiele fesselnd (Rundenlänge, Feedback, Wiederspielen)? Beispiele: Jackbox, Gartic Phone, skribbl, Kahoot, Wordle. Ein-Tipp-Bedienung auf Handy vs. Maus/Tastatur am PC. | E, F, neue Spiele |
| **Designs (UI/UX für Spiele)** | Lobby- und Beitritts-Muster („Wie trete ich bei?“), Spieler als Avatare, Ergebnis- und Siegeranzeigen, Tablet-Layouts, Barrierefreiheit in Spielen (Game Accessibility Guidelines). | B, D, C |
| **3D-Modelle** | Stil-Konsistenz (Low-Poly/Toon), freie Quellen (Kenney, Quaternius, Poly Pizza – Lizenzen prüfen), Dateigröße/Ladezeit im Browser (glTF, Draco/Meshopt, KTX2), Charakter-Baukästen für Avatare, Animation mit wenig Aufwand. | H, I |
| **Videospiele** | „Game Feel“/„Juice“: Treffer-Feedback, Kamera, Partikel, Sound-Timing – was davon passt zu Partyspielen ohne zu nerven? Belohnungen und Fortschritt ohne Druckmechaniken (fair, keine Lootboxen). | C, F, G |
| **Brettspiele** | Wie übertragen gute Digital-Umsetzungen (z. B. Board Game Arena, Tabletopia, Catan Universe) Brett, Würfel, Zug-Übersicht und Regeln? Lesbarkeit des Spielstands auf kleinem Bildschirm, Zug-Hinweise, Undo. | H (Feldzug), Baulöwe, Raus da!, Knaben |
| **Kartenspiele** | Karten-Animationen (Austeilen, Ziehen, Ausspielen), Handkarten am Handy (Fächer, Zoom), Lesbarkeit, Sound (Kenney Casino Audio), Fairness bei Mischen/Zufall, bekannte Spiele ohne Markennachbau. | G, Jonkler, GoonO, Quartett, Casino |

Vorgehen: Recherche-Agenten pro Thema (Skill koordiniert sie), Ergebnisse zusammenführen, mit dem Plan abgleichen
(was ändert sich an A–L?), dann Bericht + kurze Zusammenfassung zur Freigabe. **Erst danach** wird gecodet.

### 0b. Ergebnis der Tiefen-Recherche (30.11.2026) → `docs/recherche/reports/Spieledesign Recherche für SpielO.md`
Rohnotizen der 7 Recherche-Themen: `docs/recherche/research_notes/`. Was sich dadurch am Plan ändert:
- **Bewegung:** Dauer-Tokens (100/200/300/450 ms, ease-out), View Transitions nur für echte Ansichtswechsel, ein großer Moment pro Ansicht.
  Schalter „Bewegung: normal/reduziert“ – reduziert behält die Spannung (Hochzählen, gestaffelte Siegerehrung), nur Konfetti/Wackeln/Kamerafahrten aus.
- **Effekte („Juice“):** mittlere Stärke als Standard (umgekehrte U-Kurve), starke Effekte nur bei eigenen Aktionen.
- **Lobby 2.0 / Bibliothek:** großer Code + QR mit vorausgefülltem Code, nur Name eingeben; Filter-Chips, unpassende Spiele gedimmt mit Grund statt versteckt;
  Zeitlimit-Schalter (normal/lang/aus); Breakpoints 600/840/1200 px.
- **Feldzug:** Blitz-Kampf mit Haltepunkt, feste Phasenleiste, große Truppenzahlen, Siegchance vor dem Angriff, Rückgängig nur vor dem Würfeln;
  3D später mit KayKit Medieval Hexagon / Kenney Castle Kit (CC0), InstancedMesh, Meshopt.
- **Avatare:** selbst aus Grundformen bauen, kurzes versioniertes JSON im Profil, vom Server geprüft; nie kaufbar, Beitritt nie blockieren. Kein fremder Avatar-Dienst.
- **Karten:** antippen = anheben, nochmal = ausspielen; Farben immer mit Symbol; Mischen auf dem Server per Fisher-Yates mit `crypto.randomInt`.
- **Casino:** Quoten sichtbar, Hinweis „Spielgeld, ab 16 empfohlen“; Kenney-Sounds mit Varianten + leichter Tonhöhen-Schwankung.
- **Nicht machen:** tägliche Login-Serien, Zufallskisten, heimlich verbogene Quoten, Bildschirmwackeln bei Routine, öffentliche Lobbys mit Fremden,
  Physik-Würfel als Ergebnisquelle.

### A. Befund Lobby (Design-Kritik)
- 🔴 **PC ist nur eine breite Handyseite:** eine Spalte mit max. 980 px, links/rechts leerer Raum, alles untereinander → viel Scrollen.
- 🔴 **Startleiste klebt mitten über den Einstellungen** (PC + iPad): verdeckt Inhalt, wirkt wie ein Fehler.
- 🟡 Raum-Code klein in der Ecke – beim Spieleabend sitzen alle vor einem Bildschirm, der Code (und ein QR) gehört groß sichtbar (Prinzip von Jackbox & Co.: „Wie trete ich bei?“ ist das Wichtigste).
- 🟡 Spieler nur als kleine Chips in einer Zeile; bei 6–10 Leuten unübersichtlich, kein Platz für Avatare.
- 🟡 Einstellungs-Karten alle gleich groß (Spielmodus-Karten, Kategorien) → keine Hierarchie; „Kategorien“ ist sehr lang.
- 🟢 **Bug aus dem Bild:** Das eigene Avatar-Emoji sitzt 2,5 px neben der Mitte, weil es ein Knopf mit Browser-Innenabstand ist (`button.avatar` → `padding:0`). Der ✕-Knopf zum Entfernen ist kleiner als 24 px (Tippziel zu klein).
- 🟢 Kontrast: fast alles AA (Text 12,9:1, Nebentext 8,5:1, Knöpfe 5,65:1). **Weiß auf Zinnober nur 4,08:1** → Zinnober etwas dunkler (#c63a24).
- ✅ Gut: Schachtel + Buchrücken sind eigenständig und wiedererkennbar, Karton-Look ruhig, Wechsel per Regal schlüssig.
**Fazit:** Die Bausteine sind richtig, die **Anordnung** ist es nicht. Lösung = Layout nach Gerät, nicht neue Optik.

### B. Lobby 2.0 – „Spieltisch“ (PC-first)
```
PC (≥1200 px)                                   Tablet quer (900–1199)        Tablet hoch / Handy
┌──────────────┬──────────────────────────────┐ ┌──────────┬───────────────┐  ┌───────────────────┐
│ RAUM  WZRG   │ [Schachtel] Preis-Schätzer   │ │ RAUM+QR  │ Schachtel+Text│  │ Code · Einladen   │
│ ▣ QR-Code    │ Satz · [Anderes Spiel] ▌▌▌▌  │ │ Spieler  │ Einstellungen │  │ Spieler (Reihe)   │
│ Spieler (8)  ├──────────────────────────────┤ │ (Liste)  │ (2 Spalten)   │  │ Schachtel + Rücken│
│ 🦊 Adrian 👑 │ Einstellungen in 2–3 Spalten │ │          │               │  │ Einstellungen     │
│ 🐝 Jules  ✕  │ (wichtige oben, Extras in    │ │ [START]  │               │  │ [START] unten fix │
│ + Bots       │  aufklappbaren Gruppen)      │ └──────────┴───────────────┘  └───────────────────┘
│ [▶ STARTEN]  │                              │
└──────────────┴──────────────────────────────┘
```
- Linke Spalte **„Raum“** (klebt beim Scrollen): großer Code + QR + „Link kopieren“, Spielerliste senkrecht (Avatar groß, Name, Krone, Bot-Kennzeichen, ✕ mit 32 px Tippziel), darunter **Start-Knopf** – damit klebt nichts mehr über dem Inhalt.
- Rechte Fläche: Spielkiste (Schachtel, Titel, ein Satz, Buchrücken) + Einstellungen als **Raster in 2–3 Spalten**; wichtige Abschnitte offen, Extras (Tempo, Hausregeln, Kategorien) als ruhige Gruppen.
- Tablet quer = PC-Aufbau schmaler, Tablet hoch = einspaltig, Spieler als Reihe; Handy wie heute, nur aufgeräumt.
- Technik: Breakpoints nach Inhalt (ca. 600 / 900 / 1200 px), **Container-Queries** für Bausteine (Schachtel, Spielkiste, Einstellungs-Karte), eigene Regeln für Hoch-/Querformat; Tippziele ≥ 44 px auf Touch, Hover-Effekte nur mit `@media (hover:hover)`.
- Testgeräte (Playwright): PC 1440/1920, iPad Pro 11 quer + hoch, iPad Mini hoch, iPhone 13 / SE. `scripts/rundgang.js` um Tablet erweitern.

### C. Karton-Stil „bedingt“ in die Spiele ziehen
Spielfelder behalten ihre Welt (Filz, Studio, Meer …). Einheitlich im Karton-Stil wird nur der **Rahmen**:
Kopfleiste, Knöpfe außerhalb des Spielfelds (Form: 6 px Radius + gedruckter Schatten, Farbe = Akzent des Spiels), Fenster/Dialoge,
Ansage-Zeile, Timer-Balken, Spielerleisten, Siegerehrung/Podest (Karton-Sockel, Papier-Etiketten), Schriften Archivo/Atkinson.
Umsetzung über **Rahmen-Tokens** (`--rahmen-*`), die jedes Spiel mit seiner Akzentfarbe füllt – keine Einzelanpassung pro Spiel nötig.

### D. Spielbibliothek (Startseite) neu
- PC: **5–6 Schachteln pro Brett**, größer; oben Brett „Zuletzt gespielt“ + „Passt zu eurer Gruppe“ (nach Spielerzahl im Raum/zuletzt).
- **Filter-Leiste über dem Regal:** Spielerzahl (1 / 2 / 3–4 / 5+), Dauer (kurz / mittel / Abend), Art (Karten, Quiz, Würfel, Strategie, Action), Suchfeld.
- Schachtel-Hover (PC): Deckel hebt sich leicht, Rückseite zeigt Spielerzahl, Dauer, Schwierigkeit. Antippen = Schublade wie heute, aber mit **echtem Vorschaubild** (Bildschirmfoto aus dem Rundgang) und „Mit Freunden“ / „Allein gegen Computer“.
- Aufkleber: **🧪 Beta**, 🆕 Neu, 🔥 Beliebt. Hero oben kleiner, damit das Regal schon „above the fold“ beginnt.

### E. Beta-Kennzeichnung + „Demnächst“ erneuern
- `config.json` → `"beta": ["kreuz", "quizwand", "feldzug"]`: Aufkleber „🧪 Beta“ auf Schachtel, in der Lobby und klein oben im Spiel; dort Knopf **„Fehler melden“** (nutzt das vorhandene Melde-System, landet im Admin).
- Verlauf: alle drei am 29./30.11. in je einem Tag gebaut, nur mit Bots simuliert → echte Runden mit Menschen fehlen.
- Neuer Kasten „Demnächst“ (veraltet: Casino ist längst da): 🧑‍🎨 **Eigene Avatare – auch in 3D**, 🏰 **Feldzug in 3D**, 🏆 **Bestenlisten, die bleiben**, ♠️ **Poker-Tisch im Casino**, 🕵️ Deckname kommt zurück, 🏎️ Mehr Cars.

### F. Fehler & Wünsche in den Spielen
1. **Kreuz & Quiz verrät Lösungen:** Das Eingabefeld schlägt die ganze Namensliste vor (z. B. alle Länder bei „Land mit N“). → Vorschlagsliste entfernen; Tippfehler werden weiter beim Prüfen toleriert. Optional Einstellung „Hilfe für Kinder“ (Vorschläge erst ab 3 Buchstaben, max. 3).
2. **Preis-Schätzer: große Auflösung:** Statt kleiner Marken auf der Zahlenleiste eine **Bühne**: alle Tipps als Karten mit Avatar, nacheinander aufgedeckt (vom weitesten zum nächsten), Abstand in € und %, Gewinner hebt sich, danach die Zahlenleiste als Zusammenfassung. PC: alle Karten nebeneinander, Handy: Liste.
3. Beta-Spiele: 20 echte Testrunden mit 2–4 Menschen (Desktop + Handy), Fehlerliste abarbeiten, dann Beta-Schild weg.

### G. Geräusche (Chips, Karten, Würfel)
- Quelle: **Kenney „Casino Audio“** – 54 Geräusche (23 Karten, 19 Chips, 12 Würfel), **CC0** (keine Namensnennung nötig, „Kenney.nl“ als Dank im Impressum).
- Einsatz: Casino (Chip setzen/stapeln, Karten geben, Roulette-Kugel), Jonkler/GoonO/Quartett (Austeilen, Ablegen, Mischen), Raus da!/Baulöwe/Kiffel/Feldzug (Würfeln), Quizwand (Feld umdrehen).
- Technik: OGG → zusätzlich **MP3** wandeln (iPhone), als kleines Audio-Sprite, erst bei Bedarf laden, über den vorhandenen Effekte-Regler, 2–3 Varianten pro Geräusch zufällig, damit es nicht maschinell klingt. Erzeugte Töne bleiben für Knöpfe.

### H. Feldzug in 3D
- Modelle: **Kenney „Castle Kit“** (CC0, glTF, ~75 Teile, ~2 MB: Türme, Mauern, Tore, Fahnen, Belagerungsgeräte) + **Quaternius „Animated Knight“** (CC0, FBX → glTF umwandeln; Laufen/Angriff/Sterben).
- Szene: Sechseck-Felder als Reliefplatte (Region = Höhe/Farbton), Burg/Turm je nach Truppenstärke, Fahne in Spielerfarbe, Ritter marschieren beim Verschieben, Angriff = Ritter laufen über die Grenze + 3D-Würfel, Eroberung = Fahne wird getauscht.
- Mit 2D/3D-Umschalter wie Baulöwe; Grafikstufen aus dem Feinschliff; Modelle mit gltf-transform verkleinern (Skill threejs-asset-pipeline), Instancing für viele Figuren (threejs-performance).

### I. Eigene Avatare (2D + 3D, im Profil gespeichert)
- **Baukasten** im Profil: Körperform, Haut/Fell-Farbe, Augen, Mund, Frisur/Hut, Accessoire (Brille, Krone, Kopfhörer), Outfit-Farbe – alles als kleiner Code (~12 Felder), keine Fotos.
- Darstellung: **2D als SVG** (Lobby, Chips, Podest, Ticker) und **3D aus Grundformen in Three.js** – baut auf den Toon-Figuren aus Quartett-3D auf (`avatar-3d.js` als gemeinsamer Baustein) für Quartett-Tisch, Millionen-Studio, Casino-Stühle, Feldzug-Feldherr, Raus da!-Figurenkopf.
- Fertige Avatar-Dienste sind keine Option: Ready Player Me wurde Anfang 2026 eingestellt; Character Studio (MIT) ist schwer und passt nicht zum Stil.
- Speicher: Profil im Gerät + Sync-Code, mit Supabase (J) dauerhaft am Konto. Server prüft den Avatar-Code (nur erlaubte Werte).

### J. Supabase (dauerhafte Daten) – ✅ Code fertig (30.11.), wartet auf geheimen Schlüssel + Tabellen
Stand: `datenbank.js` + `daten/supabase.sql`; Beliebtheit, Meldungen, Casino-Bestenliste (🏆 im Casino). Gegen eine lokale Attrappe getestet,
noch nicht gegen das echte Projekt (oxfldnqxbgdzbuazmxek). Profile/Avatare folgen mit Punkt I.
Tabellen: `beliebtheit`, `meldungen`, `bestenliste` (Casino reichste, Wochen-Bestenliste), `profile` (Avatar, Level, Erfolge – über Sync-Schlüssel, keine E-Mail nötig).
Zugriff nur vom **Server** mit dem geheimen Schlüssel über `fetch` (kein neues Paket), Zeilen-Schutz (RLS) an, Browser bekommt keinen Schlüssel.
Hinweis: kostenlose Projekte pausieren nach längerer Inaktivität – Render-Server pingt die Datenbank einmal täglich.

### K. Wikidata-Listen für Stadt Land Puss (deutlich größer)
Heute: z. B. Städte ≈ 880, Flüsse 141, Tiere ≈ 380, Berufe ≈ 360, Länder 207. Ziel (einmal per Skript `scripts/wikidata-listen.js` holen, als Datei mitliefern, nur auf dem Server):
| Kategorie | Quelle (Wikidata, CC0) | Ziel |
|---|---|---|
| Stadt | alle Gemeinden DE/AT/CH + Städte weltweit ab 50.000 Einw. (deutscher Name) | ~20.000 |
| Land | Staaten + abhängige Gebiete + historische Staaten | ~400 |
| Fluss | Flüsse mit deutschem Namen (Europa vollständig, weltweit > 200 km) | ~8.000 |
| Tier | Tierarten/-gattungen mit deutschem Namen + Wikipedia-Artikel | ~15.000 |
| Pflanze | Pflanzen mit deutschem Namen + Artikel | ~8.000 |
| Beruf | Berufe mit deutschem Namen | ~6.000 |
| Vorname | Vornamen (männlich/weiblich) mit deutschem Label | ~25.000 |
| Gebirge/Berg, Insel, Instrument, Sportart, Marke, Krankheit, Gericht | je passende Klasse | 1.000–10.000 |
Danach: Umlaute/Schreibweisen normalisieren, Mehrdeutiges (z. B. „Paris“ als Vorname) erlaubt, Größe ~1–2 MB (nur Server). Wikipedia-Prüfung bleibt als Rückfall.

### L. Reihenfolge (Vorschlag)
0. **Tiefen-Recherche** (Abschnitt 0) und Plan danach anpassen.
1. **Schnelle Fixes** (½ Tag): Avatar-Zentrierung, ✕-Tippziel, Zinnober-Kontrast, Kreuz-Vorschläge weg, Beta-Schilder + „Fehler melden“, Demnächst neu.
2. **Layout PC → Tablet → Handy** für Startseite + Lobby 2.0 + Spielbibliothek (B, D) – mit Bildschirmfotos auf allen Geräten.
3. **Rahmen-Stil in den Spielen** (C) + Preis-Schätzer-Bühne (F2).
4. **Geräusche** (G).
5. **Wikidata-Listen** (K).
6. **Supabase** (J) – sobald Projekt + Schlüssel da sind.
7. **Avatare 2D/3D** (I) – nutzt Supabase fürs Speichern.
8. **Feldzug 3D** (H), danach Beta-Testrunden (F3).

**Quellen der Recherche:** Kenney Casino Audio (kenney.nl/assets/casino-audio), Kenney Castle Kit (kenney.nl/assets/castle-kit),
Quaternius Animated Knight (quaternius.itch.io/lowpoly-animated-knight), Express 5 (expressjs.com/2025/03/31/v5-1-latest-release),
Supabase API-Schlüssel (supabase.com/docs/guides/getting-started/api-keys), Breakpoints/Container-Queries (web.dev/articles/responsive-web-design-basics),
Ready-Player-Me-Ende (dev.to/usman_awan/…), Jackbox-Designprinzipien (builtin.com/articles/jackbox-games-design-party-pack).

## 0l. Prüfung mit den empfohlenen Werkzeugen (Stand 30.11.2026)
**Ergebnis Rundgang (Playwright, iPhone 13):** alle 17 Spiele starten, keine Fehler, keine fehlenden Dateien, kein seitliches
Scrollen in Lobby und Spiel. Neu im Projekt: `node scripts/rundgang.js` macht diesen Test mit einem Befehl.

| Werkzeug | Stand bei SpielO | Empfehlung |
|---|---|---|
| Socket.IO | ✅ 4.8.4, aktuellste Version (per Context7 geprüft). Eigene Wiederverbindung über Spieler-ID funktioniert. | Nichts zu tun. |
| Express | 4.22 läuft. Express 5 ist da; unsere Routen nutzen keine der geänderten Pfad-Muster (`*`, `?`, Regex). | Später in Ruhe umstellen (klein), nicht dringend. |
| Playwright | ✅ genutzt für alle Tests, jetzt auch als `scripts/rundgang.js`. | Vor jedem Push laufen lassen. |
| Context7 | ✅ verbunden und funktioniert (Doku zu Socket.IO, Express abgefragt). | Bei Three.js-Arbeiten nutzen (wir haben r170, Skills beschreiben r186). |
| Wikidata | ✅ Kreuz & Quiz prüft Spieler live (Kontaktadresse jetzt spielo.onrender.com). Stadt Land Puss prüft über Wikipedia. | **Stadt Land Puss stärken:** einmalig per Skript Listen von Wikidata holen (Länder, Hauptstädte, deutsche Städte ab 5.000 Einw., Flüsse in Europa, Tiere, Berufe) und als Datei mitliefern → schneller, funktioniert auch, wenn Wikipedia hakt. |
| GeoNames | nicht genutzt | Optional für Städte weltweit (Datei „cities15000“, ca. 30.000 Städte, frei mit Namensnennung CC BY 4.0). Wikidata reicht meist und ist CC0. |
| Supabase / Firebase | ❌ **fehlt – größte Lücke.** Beliebtheit, gemeldete Fragen und Lerndaten liegen im Temp-Ordner und **gehen bei jedem Render-Neustart verloren**. Profil und Ayris liegen nur im Gerät. | **Supabase (Gratis-Plan)** über einfache Web-Anfragen vom Server, ohne neues Paket: Beliebtheit + Meldungen dauerhaft, Bestenliste „reichste Spieler“ fürs Casino, Wochen-Bestenlisten, später Profil-Sync ohne Code. Braucht ein Supabase-Konto und einen Schlüssel (sicher als Geheimnis hinterlegen, nie im Code). |
| Kenney.nl / Quaternius | nicht genutzt (Figuren und Tische bauen wir aus Grundformen, Töne werden erzeugt) | **CC0, ohne Namensnennung nutzbar.** Kandidaten: Kenney „Casino Audio“ (Chips, Karten, Roulette) fürs Casino, Kenney „Board Game Pack“ (Würfel, Spielfiguren, Karten als Grafik), Quaternius-Modelle (Ritter, Burgen) für eine Feldzug-3D-Ansicht. Als glTF laden, mit gltf-transform verkleinern (Skill threejs-asset-pipeline). |

**Vorschlag Reihenfolge:** 1. Supabase für dauerhafte Daten (sobald Konto + Schlüssel da sind) → 2. Wikidata-Listen für Stadt Land Puss →
3. Kenney-Casino-Sounds → 4. Feldzug in 3D mit Quaternius-Modellen → 5. Express 5.

## 0k. Großes Design-Update: neue Farbwelt + Spielauswahl in der Lobby (Stand 30.11.2026) – ✅ umgesetzt mit Richtung B + Buchrücken

**Auslöser:** Die Spielauswahl in der Lobby sieht schlecht aus (Screenshot 30.11.): bunte Pillen der Schnellwahl wirken wie
zufällige Tags, „Ihr spielt“ als Überschrift, zu viele Mini-Tags, der goldene „Spiel wechseln“-Knopf ist schwer und das
Wechsel-Fenster ist ein anderes Kachelgitter als das neue Regal auf der Startseite. Dazu soll die ganze Seite eine eigene,
weniger austauschbare Farbwelt bekommen (bisher: Lila-Verlauf + Pink + Gold, Schrift Outfit).

**Idee, die alles verbindet: das Spieleregal überall.** Ein Spiel ist immer dieselbe Schachtel, auf der Startseite,
in der Lobby und beim Wechseln. Das ist das Wiedererkennungsmerkmal; drumherum bleibt es ruhig.

### Lobby-Kopf neu („Spielkiste“)
```
┌──────────────────────────────────────────────────────────────┐
│ ┌──────┐  Preis-Schätzer                          ▌ ▌ ▌ ▌    │
│ │ 💶   │  Was kostet ein Windrad? Schätzt …       B J Q F    │  ← Buchrücken: zuletzt gespielt
│ │______│  [ Anderes Spiel aus dem Regal ]          (antippen = wechseln)
│ └──────┘                                                      │
└──────────────────────────────────────────────────────────────┘
```
- Links die Schachtel des gewählten Spiels (gleiche Optik wie im Regal), rechts Titel + ein Satz, ohne „Ihr spielt“ und ohne Tag-Wolke.
- Statt der bunten Pillen: 3–4 **Buchrücken** der zuletzt gespielten Spiele (schmale Schachtel-Seiten mit senkrechtem Titel).
  Am Handy werden sie zu kleinen waagerechten Rücken in einer Zeile.
- „Anderes Spiel aus dem Regal“ öffnet ein **Regal von unten** (Bottom-Sheet am Handy, Fenster am PC) mit denselben Brettern wie die Startseite.
  Schachtel antippen = gewählt, Sheet schließt, die neue Schachtel „rutscht“ in den Kopf (eine einzige Bewegung, nur als Antwort aufs Tippen).
- Gäste sehen denselben Kopf ohne Knopf und ohne Buchrücken („Der Gastgeber wählt das Spiel“ als leise Zeile).

### Drei Farbrichtungen (nur für Startseite, Lobby, Profil, Fenster – die Spiele behalten ihre eigenen Welten)
Vorschau-Bild: `paletten.png` (im Chat geschickt am 30.11.).
- **A · Spieltisch bei Nacht** (Weiterentwicklung): Aubergine `#1d1230`, Petrol-Filz `#12505e`, Würfelweiß `#f6f2ea`,
  Figurenrot `#e5484d` (Hauptknöpfe), Siegergold `#f2b33d` (nur Schilder/Sieger). Schrift: **Bricolage Grotesque** (Titel) + **Figtree** (Text).
- **B · Karton & Druckfarbe:** dunkler Karton `#2a1c12`, Karton `#a47148`, Papierweiß `#fbf5ea`, Kobalt `#2d5be3` (Knöpfe),
  Zinnober `#e2462f` (Schilder), eckigere Formen. Schrift: **Archivo schmal** (Titel) + **Atkinson Hyperlegible** (Text, sehr gut lesbar).
- **C · Brausepulver (hell):** Himmelblau `#eaf2ff`, Tinte `#1b1d3a`, Brausepink `#ff4f9a` (Knöpfe), Zitrone `#ffd23f`, Minze `#23b89a`,
  runde Formen. Schrift: **Gabarito** (Titel) + **Figtree** (Text). Achtung: einziger heller Look – alle Fenster, Dialoge und
  Lobby-Abschnitte brauchen dann helle Varianten (mehr Arbeit, eventuell Dunkel/Hell-Umschalter in den Einstellungen).

### Umsetzung Schritt für Schritt (nach Wahl der Richtung)
1. **Design-Tokens zentral** in `style.css` (`:root` + `body[data-spiel="hub"]`): Grund, Fläche, Text, Leise, Akzent, Schild, Linie,
   Radien (Knopf/Karte/Fenster), Schriften. Alle Hub-Seiten (Startseite, Lobby, Raum-Fenster, Profil, Einstellungen, Neu-Fenster,
   Podest-Rahmen) nur noch über diese Tokens; harte Farbwerte suchen und ersetzen.
2. **Schriften**: Google-Fonts-Link in `index.html` tauschen (nur benötigte Schnitte, `display=swap`), Type-Scale festlegen
   (Titel 1,6 / Abschnitt 1,15 / Text 1 / klein 0,82 rem), Logo-Schriftzug „SpielO“ bleibt als Marke unverändert.
3. **Regal-Baustein wiederverwendbar** machen (`regalHtml`, `schachtel`, Schublade) – Startseite, Lobby-Sheet und Kopf nutzen ihn.
4. **Lobby-Kopf** neu (Schachtel + Buchrücken + Knopf), `schnellwahl`-Pillen und `spielWahlFenster`-Kachelgitter ersetzen.
5. **Regal-Sheet** für den Spielwechsel (Handy: von unten, wischbar zum Schließen; PC: Fenster), Tastatur bedienbar, Fokus-Rahmen.
6. **Lobby-Abschnitte** (Einstellungen-Karten) im neuen Look: weniger Rahmen, klare Hierarchie (Titel, Wert, Auswahl).
7. **Prüfen**: Kontrast WCAG AA für Text/Knöpfe, 320 px / iPhone / Desktop ohne seitliches Scrollen, alle Spiele aus dem Sheet
   startbar, Gäste-Sicht, „Bewegung reduzieren“. Screenshots vorher/nachher.
8. Patch-Notes, dann auf „push“ warten.

**Offene Fragen:** Welche Richtung (A, B oder C)? Buchrücken in der Lobby gut, oder lieber gar keine Schnellwahl?
Soll die Startseite die neue Farbe auch bekommen (ja, empfohlen) – und das Regal-Holz dann in der Farbe der Richtung?

## 0. Planungsliste – Ideen für später (Stand 24.11.2026)
Noch nicht beauftragt, nur zum Merken:
- **Freunde-Quartett:** eigenes Deck mit Fotos von euch, selbst ausgedachten Werten und Sprüchen.
  Fotos wie bei Cars in `bilder-eingang/` hochladen, Werte und Kategorien gemeinsam festlegen.
- **TV-Modus:** Laptop/Fernseher zeigt das Spielfeld groß, Handys sind die Fernbedienung.
- **Tagesduell:** jeden Tag dieselben 10 Quizfragen für alle, mit Tages-Bestenliste.
- **Neue Partyspiele:** Zeichnen und Raten, Wer ist der Spion?, Werwolf mit SpielO als Erzähler, Begriffe erklären (Teams).
- **Kleine Klassiker:** 4 gewinnt.
- **Eigene Fragen:** Kategorie „Unsere Clique“ / „Schechingen“ für Wissensduell und Millionenfrage.
- **Als App installierbar** (Symbol auf dem Handy-Startbildschirm, Vollbild).
- **Angekündigt:** Deckname (zurück), Casino, restliche Cars (Shu, Raoul, Carla, Smokey, Rod Redline).

**Stand: Abschnitt 1 (Fehler/Wünsche) und 2 (Qualitäts-Plan) sind umgesetzt, bis auf die Punkte, die noch auf Material warten (Baulöwe-Straßen, Quartett-Bilder) und das Casino.**

## 0b. Plan „Ruhigeres Tempo“ (Stand 25.11.2026) – ✅ umgesetzt
Wunsch: Animationen allgemein langsamer. Beispiel Quartett: Der Kampf ist viel zu schnell vorbei,
und man sieht zu spät, um welche Kategorie es geht.

**Befund Quartett (Ist-Zustand):**
- Server wartet nur `KAMPF_MS = 6600` (spiele/quartett.js), der Browser-Ablauf ist darauf abgestimmt.
- Die Kategorie erscheint erst nach 1,1 s *im* Kampf-Fenster (`spaeter(1100, …)` in public/spiele/quartett.js),
  gleichzeitig mit Karten-Umdrehen und Hochzählen. Davor wird nirgends deutlich angesagt, was gewählt wurde.
- Ergebnis nach 4,4 s, Karten fliegen nach 5,2 s weg, nach 6 s ist alles vorbei.

**Plan Quartett:**
1. Eigene **Ansage-Phase** vor dem Kampf (ca. 1,5–2 s): großes Banner „🦁 Lotti sagt an: ⚡ Tempo!“,
   die gewählte Kategorie auf der eigenen Karte hell markiert, Rest abgedunkelt.
2. Kategorie bleibt im Kampf **die ganze Zeit oben sichtbar** (feste Leiste statt kurzem Aufblitzen).
3. Ablauf strecken (Richtwerte): Ansage 0–1,8 s · Karten umdrehen 1,8 s · Werte zählen 2,4–3,8 s ·
   Angriff 4,2 s · Zusammenprall 5,2 s · Ergebnis 6,2 s (länger stehen lassen) · Karten fliegen 8 s · Ende ~9 s.
   `KAMPF_MS` im Server entsprechend auf ~9500 anheben.
4. Beim Bot-Zug kurz zeigen, *dass* der Bot überlegt („🤔 Professor wählt …“), bevor angesagt wird.

**Plan für alle Spiele (ein zentraler Regler statt überall einzeln):**
- Neue Einstellung **„Tempo“: Gemütlich / Normal / Flott** (im ⚙️-Menü, pro Gerät) → `GN.tempo` als Faktor
  (z. B. 1,5 / 1,2 / 0,8). Neuer Standard wird „Normal“ = etwas langsamer als heute.
- Browser: alle festen Animationszeiten über eine Hilfsfunktion `GN.ms(wert)` laufen lassen
  (Quartett-Kampf, Jonkler-Austeilen/Effekte, Wissensduell-Auflösung, Millionenfrage-Spannung,
  Baulöwe-Würfel/Laufen, Raus da!-Ziehen, Knaben-Würfel, Schiffe-Granate, Siegerehrung, `GN.fx.knall`-Dauer).
- Server-Wartezeiten, die auf Animationen warten (z. B. `KAMPF_MS`, `AUFLOESUNG_MS`, `NACH_SCHUSS_MS`, Bot-Denkzeiten),
  bekommen eine **Raum-Einstellung „Tempo“** des Hosts, damit alle gleich lang sehen und niemand abgehängt wird.
- Bei „Bewegung reduzieren“ bleibt alles kurz (wie bisher).
- Vorgehen: erst Quartett als Muster, mit dem Nutzer testen und Tempo festlegen, dann die anderen Spiele nachziehen.

## 0c. GoonO + „mehr Ansagen“ (Stand 25.11.2026) – ✅ umgesetzt
**GoonO (spiele/farbrausch.js, public/spiele/farbrausch.js):**
1. **Sitzordnung passt nicht zur Zugreihenfolge.** Ursache: Die Sitze zeigen `leute(z)` ohne mich in der
   Server-Reihenfolge, aber nicht ab *meiner* Position gedreht. Fix: Liste so drehen, dass der Spieler
   nach mir links/zuerst sitzt, und bei Richtungswechsel einen Pfeil um den Tisch zeigen (auch in 3D).
2. **„Du bist dran“ größer** – wie bei Jonkler: leuchtender Rahmen um die Hand + Banner „👉 DU BIST DRAN“, kurzer Ton/Vibration.
3. **„Letzte Karte!“ nur mit wirklich 1 Karte.** Heute darf man schon bei 2 Karten rufen (`h.length <= 2`).
   Neu: Ruf erst möglich, wenn nur noch 1 Karte auf der Hand ist.
4. **Erwischen erst nach Schonfrist:** Nach dem Legen der vorletzten Karte hat der Spieler ~2 s Zeit zu rufen.
   Erst danach erscheint bei den anderen der „Zu spät gesagt!“-Knopf (Server prüft die Frist: `erwischbar.ab`).

**Alle Spiele: mehr Ansagen, was gerade passiert:**
- Einheitliche **Ereigniszeile/Ticker** oben am Tisch (z. B. „🐯 Theo legt +2 → Bruno muss 2 ziehen“, „🔄 Richtung gedreht“,
  „⏭ Fritzi setzt aus“, „🎯 Lotti klopft“), die letzten 3 Meldungen sichtbar, neue blinkt kurz auf.
- Große Einblendung nur bei wichtigen Momenten (dran, Strafe, Sieg), alles andere im Ticker → nicht zu hektisch.
- Zentral als `GN.ansage(text, art)` bauen und dann in allen Spielen nutzen (GoonO, Jonkler, Quartett, Raus da!, Baulöwe, Knaben, Schiffe).
- Zusammen mit dem Plan „Ruhigeres Tempo“ (0b) umsetzen, weil beides den Spielablauf betrifft.

## 0d. Lobby: Einstellungen ohne Runterscrollen (Stand 25.11.2026) – ✅ umgesetzt
**Problem:** In der Lobby (`zeigeLobby` in public/kern.js) steht oben das große Raster „Wähle ein Spiel“ mit allen
~14 großen Karten, darunter Spieleabend, erst dann die Einstellungen. Nach der Wahl muss man ganz nach unten scrollen.

**Lösung (Empfehlung):**
1. **Gewähltes Spiel oben als kompakter Kopf:** Titelbild klein, Name, Kurzbeschreibung, Knopf „🔄 Spiel wechseln“.
2. **Einstellungen direkt darunter** (die „wichtigen“ Abschnitte offen, Rest wie bisher als Knöpfe/Fenster).
3. **Spielauswahl als eigenes Fenster** („Spiel wechseln“): Raster mit allen Spielen, Suche/Filter
   (z. B. Quiz, Karten, Brett, Action), Tipp schließt das Fenster und zeigt sofort die Einstellungen.
   Am Handy als Vollbild-Blatt von unten.
4. **Schnellwahl-Leiste** unter dem Kopf: zuletzt gespielte / beliebteste 5 Spiele als kleine Chips zum direkten Umschalten.
5. Start-Leiste bleibt unten fest (wie jetzt), Spieleabend-Karte rutscht unter die Einstellungen.
6. Gäste (nicht Host) sehen nur den Kopf + Einstellungen (ohne Wechseln-Knopf).

Alternative, falls das Raster bleiben soll: nach dem Antippen automatisch zu den Einstellungen scrollen und das Raster
zuklappen. Ist aber schwächer als Lösung oben.

## 0e. Wunschliste 25.11.2026 – ✅ umgesetzt
**1. Neues Spiel: Fragen-Wand (wie „Jeopardy!“, eigener Name, z. B. „Quizwand“ oder „Punkteraster“)**
- Spielfeld: 5–6 Kategorien × 5 Fragen mit 100–500 Punkten. Wer dran ist, wählt ein Feld,
  alle (oder der Wähler zuerst, dann Buzzer) antworten. Richtig = Punkte, falsch = Abzug (Hausregel abschaltbar).
- Extras: „Doppelt“-Felder (Einsatz frei wählen), Finale mit Einsatz am Schluss.
- **Vorlagen:** fertige Wände (Allgemeinwissen, Ü18, Schechingen/Clique, Film & Musik …).
- **Eigene Wände bauen:** Editor im Browser (Kategorien, Fragen, Antworten, Punkte). Speichern im Gerät
  und als **Teilen-Code/Link**, damit Freunde sie laden können (Render-Disk ist flüchtig → nicht nur auf dem Server speichern).
- Antwort-Modus wählbar: Multiple Choice (automatisch gewertet) oder „Moderator wertet“ (Host drückt richtig/falsch) für freie Antworten.
- Name/Look eigenständig, nicht die TV-Show nachbauen.

**2. Mehr Quizfragen** für Millionenfrage und Wissensduell (daten/quiz): deutlich mehr pro Kategorie,
vor allem für hohe Stufen, damit sich nichts wiederholt.

**3. Millionenfrage:**
- **Risiko-Modus** (wie in der echten Show): 4. Joker (z. B. „Zusatzjoker“: jemand aus dem Publikum),
  dafür nur **eine** Sicherheitsstufe (500 €); fällt man danach, bleibt nur die 500 €.
- **Schwierigkeit ab Frage 10 spürbar anziehen** (Fragen-Stufen neu kalibrieren, schwerste Fragen nur für 13–15).

**4. Schiffe versenken – mehr Abwechslung:**
- Modi/Feldgröße: Klein 8×8 (schnell), Klassisch 10×10, Groß 12×12.
- Flotten-Varianten: neue Schiffe (z. B. Fregatte 3, Korvette 2, Minensucher 1, Patrouillenboot 1, Großkampfschiff 6), Flotte wählbar.
- Optionale Spezialwaffen (Hausregel): Radar-Scan 3×3 einmal, Salve (3 Schüsse) einmal, Minen im eigenen Feld.

**5. Schlangengrube (Slither):**
- **Bug:** Nur der Host kann seinen Look wählen. Ursache: Spiel-Einstellungen werden nur für den Host gebunden
  (`if (host) spiel.binde…` in kern.js). Fix: persönliche Bereiche (Skin, Name-Farbe) für **jeden** Spieler bedienbar machen,
  allgemein als „Mein Look“-Abschnitt (gilt auch für Baulöwe-Figur).
- Mehr Variation: Modi (Zeitrennen, Last Snake Standing, Kleine Arena), mehr Skins, Muster/Farben selbst mischen.

**6. Ü18-Kategorien** (Sex, Drogen & Alkohol, Party, peinliche Fakten) für Wissensduell, Millionenfrage, Quizwand, Stadt-Land:
- **Standardmäßig an** (Wunsch), aber in der Lobby mit Schalter „🔞 Ü18-Fragen“ abschaltbar und gut sichtbar gekennzeichnet.
- Inhalt: lustig/frech und faktenbasiert, nicht explizit; nichts mit Minderjährigen, keine Gewalt.
- **Stil-Beispiele vom Nutzer:** „Wie kann man zum Kitzler noch sagen?“ · „Wie nennt man Oralverkehr noch?“ ·
  „Was ist kein Sexspielzeug?“ → also v. a. **Umgangssprache/Synonyme**, „Was gehört nicht dazu?“,
  Begriffe erkennen, Fakten & Rekorde (Drogen-Slang, Cocktail-Zutaten, Promille, Kondom-Fakten …).
  Falschantworten dabei echt klingende Begriffe aus demselben Themenfeld (z. B. Sexspielzeug vs. Küchengerät mit ähnlichem Namen).

**8. Schlauere Antwortmöglichkeiten bei allen Quizfragen** (Wissensduell, Millionenfrage, Quizwand):
- Ziel: Wer es nicht weiß, soll nicht durch Ausschluss raten können.
- Regeln für Falschantworten: **gleicher Typ** (Stadt ↔ Stadt, Jahr ↔ Jahr, Person ↔ Person derselben Epoche/Branche),
  **ähnliche Größenordnung** bei Zahlen (±10–40 %, gleich gerundet), ähnliche Länge/Schreibweise, keine Witz-Antworten
  außer bei bewusst lustigen Fragen, keine Antwort, die offensichtlich „zu speziell“ oder „zu glatt“ wirkt.
- Bei Zahlenfragen mit generierten Falschantworten: Abstände je nach Stufe enger (schwere Fragen = nah beieinander).
- **Prüf-Skript** über alle Fragen (`daten/quiz`): markiert Fragen, bei denen Falschantworten vom Typ der richtigen
  abweichen (Zahl vs. Text, sehr unterschiedliche Länge, Dubletten, richtige Antwort als einzige mit Einheit o. ä.),
  dann diese Fragen von Hand nachschärfen. Gemeldete Fragen (Admin-Seite) gleich mit einarbeiten.

**7. Kartenspiele (Jonkler): große Ansagen bei wichtigen Momenten**
- Beispiel Schnauze: Wer 31 hat, beendet die Runde – heute endet das Spiel einfach. Neu: großes Overlay
  „🎯 SCHNAUZE! Theo hat 31“, alle Blätter aufdecken, kurz stehen lassen, dann weiter.
- Ebenso: Feuer, Klopfen, Leben verloren, raus; Arschloch: Bombe/Stich weg/fertig; Mau-Mau: Mau/Mau-Mau, Strafkarten.
- Hängt mit Plan 0b (Tempo) und 0c (Ansage-Ticker) zusammen → gemeinsam umsetzen.

## 0j. Mehr Kategorien & Fragen + neues Spiel „Tic-Tac-Toe mit Kategorien“ (Stand 26.11.2026) – ✅ umgesetzt
**Mehr Kategorien und Fragen für die Wissensspiele** (Wissensduell, Millionenfrage, später Quizwand, Tic-Tac-Toe):
- Heute: 23 Kategorien, 824 Fragen. Ziel: **mind. 40 Kategorien und 3.000+ Fragen**, jede Kategorie mit allen Stufen (leicht → sehr schwer).
- Neue Kategorien (Ideen): Fußball (Bundesliga, WM/EM, Vereine), Formel 1 & Motorsport, Olympia, Autos & Marken, Mode,
  Schule & Allgemeinbildung, Religion & Mythen, Politik & Gesellschaft, Wirtschaft, Erfindungen, Computerspiele, Anime & Comics,
  YouTube/Social Media & Memes, Rap & Hip-Hop, Schlager & Party-Hits, 2000er/2010er, Promis & Skandale, Reisen & Wahrzeichen,
  Pflanzen & Garten, Kochen, Getränke & Cocktails, Berufe, Rekorde & Kurioses, Redewendungen, Logos erkennen, Schwaben/Baden-Württemberg,
  „Unsere Clique/Schechingen“ (eigene), **Ü18-Kategorien** (siehe 0e Punkt 6).
- Neue Fragetypen: Bild-/Logo-Rätsel, „Was gehört nicht dazu?“, Schätzfragen mit Zahl (nächster dran gewinnt), Sortieren (gibt es schon), Wahr/Falsch.
- Qualität: schlauere Falschantworten (0e Punkt 8), Prüf-Skript, gemeldete Fragen einarbeiten.

**Neues Spiel: Tic-Tac-Toe mit Kategorien** (Name z. B. „Kreuz & Quiz“ oder „Raster-Duell“)
- **Prinzip:** 3×3-Raster. Über den Spalten und neben den Zeilen steht je eine Bedingung. Um ein Feld zu holen, nennt man etwas,
  das **beide** Bedingungen erfüllt. Beispiel Fußball: Zeile „FC Bayern“ × Spalte „Weltmeister“ → „Thomas Müller“.
  Drei in einer Reihe gewinnt (wie Tic-Tac-Toe); ist das Raster voll, gewinnt wer mehr Felder hat.
- **Modi:**
  - **Normal:** klassisches Tic-Tac-Toe (X/O) ohne Fragen – schnell, auch gegen den Computer.
  - **Kategorien-Raster:** wie oben, 2 Spieler/Teams abwechselnd, Zeit pro Zug (z. B. 30 s), falsch/zu spät = Zug weg.
  - **Klauen** (Hausregel): ein besetztes Feld mit einer *anderen* richtigen Antwort übernehmen.
  - **Alle gegen alle:** jeder füllt sein eigenes Raster, seltene Antworten geben mehr Punkte.
- **Vorgefertigte Raster:** Fußball (Vereine × Nationen/Titel/Positionen), Allgemein (Länder × Anfangsbuchstabe, Tiere × Eigenschaft),
  Filme & Serien (Schauspieler × Film-Genre/Jahrzehnt), Musik (Künstler × Jahrzehnt/Genre), Essen (Gericht × Land/Zutat),
  Geografie (Land × Kontinent/Flaggenfarbe), Marken, Ü18-Raster. Viele Raster pro Thema, Tagesraster für alle gleich.
- **Antworten prüfen:**
  - Vorlagen: Antwort-Datenbank mit Synonymen/Tippfehler-Toleranz und **Eingabe mit Vorschlägen** (Autovervollständigen), damit nur
    echte Namen gewählt werden; jede Antwort nur einmal pro Partie.
  - Eigene Raster: entweder Antwortlisten mitgeben oder **Mitspieler stimmen ab** (👍/👎, Host entscheidet bei Gleichstand).
- **Selbst designen:** Editor (Zeilen-/Spaltenbedingungen, optional erlaubte Antworten), speichern im Gerät + **Teilen-Code/Link** (wie bei der Quizwand, 0e Punkt 1).
- **Optik & Animation:** Kreidetafel- oder Stadion-Look je Thema, X/O werden „gezeichnet“, Gewinnreihe leuchtet und wird durchgestrichen,
  ruhiges Tempo (0b) + Ansagen (0c): „⚽ Theo nennt Thomas Müller – richtig!“.
- **Automatischer Schiedsrichter – erst mal OHNE KI-Schlüssel, mit Wikipedia/Wikidata (wie bei Stadt Land Puss):**
  Prüft, ob eine Antwort wirklich beide Bedingungen erfüllt. Vorbild: `spiele/slf-pruefer.js` (Wortlisten → Wikipedia → Abstimmung).
  - **Stufe 1 – eigene Datenbank** (schnell, offline): Antwortlisten der fertigen Raster, Tippfehler-Toleranz (Levenshtein wie in SLF).
  - **Stufe 2 – Wikidata** (kostenlos, ohne Schlüssel, strukturierte Fakten): Antwort per Suche einer Person/Sache zuordnen,
    dann Eigenschaften prüfen, z. B. Fußball: „spielte für Verein“ (P54), „Nationalmannschaft/Staatsangehörigkeit“ (P1532/P27),
    „Auszeichnung/Titel“ (P166), Position, Geburtsjahr; Filme: Darsteller (P161), Genre, Jahr; Länder: Kontinent, Hauptstadt …
    Jede Raster-Bedingung bekommt dafür eine **Prüfregel** (welche Eigenschaft, welcher Wert).
  - **Stufe 3 – Wikipedia-Text** (wie SLF): deutscher/englischer Artikel; beide Begriffe in Kurzbeschreibung/Einleitung/Infobox → „wahrscheinlich richtig“.
  - **Stufe 4 – Abstimmung:** Mitspieler 👍/👎, Host entscheidet bei Gleichstand. Auch nach einem automatischen Urteil kann man **Einspruch** einlegen.
  - Anzeige mit Begründung: „✅ laut Wikidata: Thomas Müller – FC Bayern München (seit 2008), Weltmeister 2014“.
  - Urteile **zwischenspeichern**, Zeitlimit ~3 s pro Prüfung (sonst Abstimmung), Anfragen mit eigenem User-Agent, sparsam (Wikimedia-Regeln).
  - **Raster-Editor:** über Wikidata vorab zählen, wie viele Antworten je Feld möglich sind → Warnung bei unlösbaren Feldern.
  - **Später (erst auf Zuruf):** Claude-API als zusätzliche Stufe für Fälle, die Wikidata nicht abdeckt (braucht `ANTHROPIC_API_KEY` auf Render, kleine Kosten, Tageslimit).
- **Vorbild playfootball.games „Footy Tic Tac Toe“** (Seite war von hier aus nicht erreichbar, Mechanik aus Beschreibungen):
  3×3-Raster, Spalten = Verein, Zeilen = Nation/Titel; ein Feld bekommt nur, wer einen Spieler nennt, der zu **beiden** passt;
  Eingabe über Suche in einer Spieler-Datenbank (Autovervollständigen), dann wird geprüft; 2 Spieler abwechselnd, Zeitlimit pro Zug,
  falsch/zu spät = Zug verloren; drei in einer Reihe gewinnt. So bauen wir es auch: Suche mit Vorschlägen + Datenbank,
  KI nur als Ergänzung für Lücken und eigene Raster. Vor dem Bau die Seite selbst ansehen (Netzwerk-Freigabe nötig) und Details abgleichen.
- **Computer-Gegner:** nutzt die Antwort-Datenbank (einfach: kennt nur bekannte Namen, schwer: blockt Reihen und wählt seltene Antworten).
- **Vorgehen:** Regeln & Datenformat → erstes Fußball- und Allgemein-Raster mit Antwortlisten → Server-Modul + Bot + Simulation →
  Browser (Raster, Eingabe mit Vorschlägen, Handy) → Editor & Teilen → weitere Raster → Tests & Patch-Notes.

## 0f. Casino-Modus + Profil-Ausbau (Stand 25.11.2026) – ✅ umgesetzt
**Casino = eigener Bereich/Modus auf der Startseite, kein normales Spiel in der Spielliste.**
- **Währung „Ayris“, Zeichen Д** (kyrillisches D), z. B. „1.250 Д“. Reines Spielgeld:
  **kein Echtgeld, nichts kaufbar, nichts auszahlbar** (wichtig, damit es kein Glücksspiel im rechtlichen Sinn ist).
- **Kontostand im Profil** (lokal im Gerät wie das Profil, später evtl. Sync-Code). Startguthaben z. B. 1.000 Д.
- **Täglicher Bonus** (z. B. 200 Д, mit Serien-Bonus für mehrere Tage am Stück); wer auf 0 fällt, kann trotzdem weiterspielen.
- **Allein oder mit Freunden** (gemeinsamer Casino-Tisch im Raum, jeder setzt sein eigenes Guthaben).
  Mit Freunden: Server rechnet Gewinne aus, das Gerät bucht sie aufs eigene Konto (Schummelschutz nur einfach, ist ja Spielgeld).
- **Spiele zuerst (die bekanntesten):** Roulette, Blackjack (17 und 4 aus Jonkler umbauen), Texas Hold'em (Poker aus Jonkler umbauen),
  Spielautomat (Slot), danach evtl. Baccarat, Craps/Würfel, Rubbellos, Glücksrad.
- **Einsätze:** Chips 10/50/100/500/1000 Д, Mindest-/Höchsteinsatz je Tisch, „Alles setzen“.
- **Optik:** edles 3D-Casino (dunkles Holz, grüner Filz, Messing, warmes Licht, Kronleuchter), echter Roulettekessel mit
  rollender Kugel, Kartenschlitten, Chips-Stapel, Slot-Walzen. **Ruhiges Tempo** wie im Rest (Plan 0b):
  Karten gleiten langsam, Kugel läuft lange aus, Spannung statt Hektik. Musik: Lounge/Jazz.
- **Einladende Lobby:** „Willkommen im SpielO Casino“, Tische zum Hinsetzen, Kontostand und Tagesbonus groß,
  Gewinner-Ticker („Theo hat 2.400 Д am Roulette gewonnen“), Bestenliste reichster Spieler.
- **Prinzipien:** Spaß und Atmosphäre zuerst, faire Quoten (echte Roulette-/Blackjack-Regeln), klare Anzeige was man gesetzt
  hat und was man gewinnen kann, keine Druck-Mechaniken (kein „nur noch 5 Minuten!“), optional Hinweis „Spielgeld, kein Echtgeld“.
- **Fernziel (nur Gedanke, NICHT einbauen):** später ganz SpielO über Ayris laufen lassen (Gewinne aus allen Spielen, Wetten auf Partien,
  Skins/Figuren mit Ayris freischalten).

**Profil & Fortschritt ausbauen (Ideen):**
- **Historie:** Liste aller Partien (Spiel, Datum, Mitspieler, Platz, Punkte), filterbar; Klick zeigt Details/Endstand.
- **Level & Erfahrung (XP):** XP für jedes Spiel, Sieg-Bonus, Level-Aufstieg mit Animation; Level-Abzeichen neben dem Namen.
- **Mehr Erfolge** (mit Stufen Bronze/Silber/Gold) pro Spiel, plus geheime Erfolge.
- **Statistiken je Spiel** mit kleinen Diagrammen (Siegquote über Zeit, Lieblingskategorien im Quiz, Trefferquote bei Schiffe versenken …).
- **Rivalen:** Bilanz gegen Freunde („Du vs. Theo: 12:9“), wer ist dein Angstgegner.
- **Wochen-Aufgaben** (z. B. „Gewinne 3 Quizrunden“) mit Ayris-Belohnung → verbindet Profil und Casino.
- **Profil-Look:** Profilbild/Avatar-Rahmen, Titel („Quizkönig“, „Admiral“), Lieblingsspiel, freischaltbar über Erfolge/Level.
- **Profilkarte teilen** (Bild mit Level, Erfolgen, Bestwerten) und **Sync-Code**, um das Profil aufs neue Handy mitzunehmen.
- **Jahresrückblick / Abend-Zusammenfassung** (nach dem Spieleabend: wer war Held des Abends).

## 0g. Neues Strategiespiel im Stil von „Risiko“ (Stand 25.11.2026) – ✅ umgesetzt
Eigener Name und eigene Optik (Risiko ist eine geschützte Marke), z. B. **„Feldzug“**, „Eroberer“ oder „Weltenbrand“.
Spielprinzip: Gebiete besetzen, Truppen verteilen, mit Würfeln angreifen, Kontinente halten, Gegner auslöschen.

**Regeln (Grundversion):**
- 2–6 Spieler, freie Plätze Computer. Gebiete werden zu Beginn verteilt (zufällig oder reihum wählen).
- Zug: 1) **Verstärken** (Gebiete/3, mind. 3, + Kontinent-Bonus, + Karten eintauschen) →
  2) **Angreifen** (Angreifer bis 3 Würfel, Verteidiger bis 2; höchste Würfel vergleichen, Gleichstand für Verteidiger) →
  3) **Truppen verschieben** (einmal, zwischen verbundenen eigenen Gebieten).
- Wer in einem Zug mind. ein Gebiet erobert, zieht eine **Karte** (Soldat/Reiter/Kanone); 3er-Sets gegen Truppen tauschen.
- **Siegziele wählbar:** Welteroberung · Geheimmissionen (z. B. „Erobere 2 Kontinente“, „Vernichte Rot“) · Zeit-/Runden-Limit mit Punkten.
- Hausregeln: Blitzangriff (bis zum Ende auswürfeln), Nebel des Krieges, neutrale Armeen bei 2 Spielern, feste/steigende Kartenboni.

**Karten (Maps):** eigene, gezeichnete Karten statt Nachbau des Originalbretts:
- **Weltkarte** (6 Kontinente, ~42 Gebiete) als Klassiker-Variante.
- **Europa**, **Deutschland** (Bundesländer/Regionen), **Schechingen & Umgebung** (Spaßkarte),
  **Fantasy-Insel**, **Mond/Mars**, **Kleine Karte** (2–3 Spieler, schnell).
- Karten als Datendatei: Gebiete (Name, Umriss als SVG-Pfad, Mittelpunkt), Nachbarschaften, Kontinente mit Bonus.
  Prüf-Skript: alle Nachbarschaften beidseitig, jedes Gebiet erreichbar, Umrisse ohne Lücken.

**Optik & Animation (3D wie Baulöwe/Raus da!, 2D als Alternative):**
- Karte als Reliefplatte auf einem Holztisch (Berge, Wasser, Länderfarben je Besitzer), Gebietsnamen.
- Truppen als Figuren (Soldat = 1, Reiter = 5, Kanone = 10), stapeln sich, marschieren sichtbar über Grenzen.
- Angriff: Pfeil vom Angreifer zum Ziel, Würfel fallen in 3D (wie Würfel in Raus da!), Gefallene kippen um,
  Eroberung: Fahne wird eingerammt, Land färbt sich um, kurze Fanfare. Kontinent komplett: Leuchten + Ansage.
- Ruhiges Tempo (Plan 0b) + Ansage-Ticker (Plan 0c): „🐯 Theo greift mit 3 Würfeln Bayern an … 2 Verluste!“.
- Handy: Karte zoom- und verschiebbar, Gebiet antippen = Auswahl, Bedienleiste unten (Truppen +/−, Angreifen, Blitz, Fertig).

**Computer-Gegner (einfach/mittel/schwer):** Verstärken an Fronten, Kontinente gezielt holen/verteidigen,
nur mit Übermacht angreifen, Karten klug tauschen; „schwer“ rechnet Erfolgswahrscheinlichkeiten.

**Vorgehen Schritt für Schritt (wie bei den anderen Spielen):**
1. Regeln festzurren + Kartendaten-Format; erste Karte (Klein) + Prüf-Skript.
2. Server-Modul `spiele/feldzug.js` (Phasen, Würfel, Karten, Missionen, Zeit pro Zug, Abwesende vertreten).
3. Computer-Gegner + **Simulation** (hunderte Partien nur mit Bots: keine Fehler, keine Hänger, Spiele enden).
4. Browser 2D (SVG-Karte, Bedienung, Handy-Layout) → Test mit Playwright Desktop + Handy.
5. 3D-Ansicht (Relief, Figuren, Würfel, Marsch-/Eroberungs-Animationen) mit 2D/3D-Umschalter.
6. Weitere Karten (Welt, Europa, Deutschland, Schechingen …), Missionen, Hausregeln.
7. Siegerehrung, Auszeichnungen (z. B. „Feldherr“, „Würfelpech“), Profil-Statistiken, Patch-Notes; dann mit dem Nutzer testen.

## 0h. Recherche-Ergebnis: Casino- & Spieleseiten-Design → Verbesserungen für SpielO (Stand 25.11.2026)
**Was Profis machen (Kurzfassung):**
- Casino-Lobbys: Handy zuerst, klare Kategorien ohne Überschneidung, Suche/Filter/Favoriten, „Zuletzt gespielt“,
  ruhiges Layout (Effekte nur als Akzent), Fortschritt/Aufgaben wie in Spiele-Lobbys, Spielerschutz unauffällig aber da.
- Spielgefühl („Juice“): sofortiges Feedback auf jede Aktion (Ton, kurzes Aufleuchten, Partikel, leichtes Wackeln, Mini-Pause beim Treffer),
  UI-Elemente mit **ease-out** einblenden (nicht ease-in), Mikro-Animationen kurz (~150–300 ms), große Momente dafür lang und inszeniert.
  Wichtig: Effekte haben einen Zweck, Dauer-Gewackel = Lärm.
- 3D im Browser: Draw-Calls klein halten (Instancing/Zusammenführen gleicher Teile), Pixel-Ratio aufs Handy begrenzen (~1,5),
  Schatten/Nachbearbeitung je nach Gerät abschalten, Qualitätsstufen nach Geräteleistung, auf echten Handys messen.
- Tagesbonus/Belohnungen: verbreitet, aber Grenze zu „Dark Patterns“ beachten (Zwang zum täglichen Einloggen,
  Serien die bei 1 Tag Pause komplett verfallen, Zufallsbelohnungen als Köder). Kein Geld-Bezug.

**Was wir bei SpielO verbessern können:**
1. **Lobby/Startseite:** Kategorien (Quiz · Karten · Brett · Action · Strategie), Suche, ⭐ Favoriten, „Zuletzt gespielt“ (passt zu Plan 0d).
2. **Feedback-Bibliothek vereinheitlichen:** GN.fx um „Treffer-Pause“, „Squash & Stretch“ für Knöpfe/Karten, Zahl-Hochzählen überall gleich;
   Regel: kleine Aktionen schnell (≤300 ms, ease-out), große Momente langsam und mit Ansage (Plan 0b/0c).
3. **3D-Qualitätsstufen** automatisch (Hoch/Mittel/Niedrig nach FPS der ersten Sekunden): Schatten, Pixel-Ratio, Partikelmenge, Wellen-Auflösung.
   Bei uns konkret: Millionär-Publikum ist schon instanziert ✓; Schiffe: Rauch-Sprites → ein Partikelsystem (Points) statt vieler Sprites;
   Baulöwe/Knaben: Häuser/Figuren instanzieren; überall `renderer.info` im Admin-/Debugmodus anzeigen.
4. **Ladeerlebnis:** schöne Ladeanimation je Spiel statt leerer Fläche, 3D-Kram erst laden, wenn gebraucht (machen wir schon) + Fortschrittsbalken.
5. **Barrierefreiheit:** Kontraste prüfen (WCAG AA), alle Knöpfe per Tastatur, Farbschwäche-Modus (z. B. GoonO-Farben mit Symbolen), Textgröße-Regler.
6. **Casino (Plan 0f) fair gestalten:** Tagesbonus ohne harte Serien-Strafe (Serie pausiert statt verfällt), keine Zufalls-Login-Belohnung als Köder,
   Hinweis „Spielgeld“, Pausen-Erinnerung optional, Kontostand/Einsatz immer klar sichtbar.
7. **Sound-Design:** einheitliche Lautstärke, eigene Lautstärke für Musik/Effekte, bei Tab-Wechsel leiser.

## 0i. Musik & Website-Check (Stand 25.11.2026) – ✅ umgesetzt
**Musik:** ✅ erledigt am 26.11.2026 (Jazz aus, Spielmusik für Schiffe versenken und Jonkler, SpielO-Beat startet beim ersten Tipp).
Alte Notizen:
- **Jazz abschalten:** `config.json` → `"musikAus": ["jazz"]` (die Jazz-Lieder sind kommerzielle Titel, auch rechtlich besser weg).
- **SpielO-Beat beim Öffnen der Seite** als Hintergrundmusik. Browser erlauben Ton erst nach einer Nutzer-Aktion →
  Musik startet beim **ersten Tipp/Klick** (sanft einblenden), Mute-Knopf immer sichtbar, Wahl wird gemerkt (wer „Aus“ wählt, bleibt aus).
- **Spielmusik je Spiel:** beim Spielstart automatisch wechseln, beim Zurück in die Lobby wieder SpielO-Beat (weich überblenden).
  - **Schiffe versenken:** eigener Track `musik-eingang/schiffe-versenken.mp3` (vom Nutzer, 4,3 MB) → nach `public/musik/spiele/` übernehmen,
    evtl. auf ~128 kbit/s verkleinern.
  - **Jonkler:** „Cantina Band“ – laut Nutzer ein eigener Track (heißt nur so) → als `public/musik/spiel-jonkler.mp3` eingebaut.
- Technik: Musik-Zuordnung pro Spiel in `config.json` (`"spielMusik": { "schiffe": "...", "skat": "..." }`), Lautstärke getrennt von Effekten.

**Website-Check nach dem nächsten Push** (Nutzer-Vorgabe: „sofort spielbar, sauber strukturiert, wenig Reibung, jedes Extra hat eine Aufgabe“):
Live-Seite mit Playwright (Handy + Desktop) durchgehen und messen:
1. **Zeit/Klicks bis zum ersten Spielzug** (Seite öffnen → Name → Raum → Spiel → Start). Ziel: so wenig Schritte wie möglich,
   z. B. „Sofort spielen“-Knopf mit zufälligem Namen + Computer-Gegnern.
2. **Startseite:** Raster übersichtlich? Thumbnails, Titel, kurze Einordnung („2 Min.“, „1–10 Spieler“, Genre)? (passt zu Plan 0d/0h)
3. **Spiel-Rahmen:** Vollbild, Neustart, Ton an/aus immer an derselben Stelle? Steuerungs-Hinweis (Touch/Maus/Tastatur) beim Start?
4. **Animationen:** nur `transform`/`opacity`, kurze Mikro-Animationen mit ease-out, `prefers-reduced-motion` überall beachtet, 60 FPS.
5. **Sound:** kein Autoplay-Schock, Mute sofort erreichbar, Effekt-Töne leicht variieren (Tonhöhe), damit sie nicht nerven.
6. **Ladezeit & Dateigrößen:** Lighthouse-Werte, große Bilder/Audio komprimieren.
7. **Was raus kann:** blinkende/überflüssige Effekte, Pop-ups beim Start (z. B. „Neu“-Fenster nur, wenn wirklich neu), überladene Bereiche.
Ergebnis als Liste mit Verbesserungen → mit dem Nutzer abstimmen → umsetzen.

**Ergebnis Website-Check 29.11.2026** (lokal mit dem gepushten Stand; Live-Adresse preis-schatzer.onrender.com meldete
„no-server“ bei Render → Dienst prüfen):
- Gemessen: Seite lädt in 0,3 s (Desktop) / 0,6 s (Handy), ~3,4 MB, 45 Anfragen, keine Fehler; 27 Regeln für „Bewegung reduzieren“ ✓.
- **5 Klicks / 3,4–5 s bis zum ersten Spielzug** (Neu-Fenster schließen → Name → Raum erstellen → Spiel wählen → Start).
1. **„Neu auf SpielO“-Fenster** kommt erst nach ~2 s und legt sich dann über den Knopf, den man gerade drücken will.
   → Sofort zeigen oder als kleines Banner/Glocke oben statt Fenster; nie über laufende Eingaben legen; kürzer (3 Punkte + „mehr“).
2. **Lobby am Handy:** Einstellungen erst nach ~2 Bildschirmen (1.400 px), Desktop nach 2.500 px; Start-Knopf zeigt am Handy
   den alten Spielnamen, solange man scrollt → Plan 0d (kompakter Kopf + „Spiel wechseln“-Fenster) umsetzen.
3. **Startseite am Handy 5.200 px lang** (8 Bildschirme) → Kategorien/Filter + kleinere Karten, wichtigste oben (Plan 0h Punkt 1).
4. **„Sofort spielen“-Knopf** auf der Startseite: zufälliger Name (änderbar), Raum + Computer-Gegner, beliebtestes/letztes Spiel → 1–2 Klicks bis zum Spiel.
5. **Emoji-Reaktionsknopf** unten links überdeckt am Handy den Start-Knopf/„Raum verlassen“ → in der Lobby ausblenden oder über die Leiste setzen.
6. **SpielO-Beat (1,7 MB) lädt schon beim Öffnen** → erst beim ersten Tipp laden (spart Datenvolumen), kleiner kodieren (~96 kbit/s).
7. **Spiel-Rahmen vereinheitlichen:** Ton an/aus, Vollbild, Regeln (?), Neustart immer an derselben Stelle oben im Spiel.
8. **Kurz-Hinweis zur Steuerung** beim ersten Start jedes Spiels (z. B. Schlangengrube: „Finger/Maus führt die Schlange, tippen = Turbo“).
9. Kleinigkeiten: 1 Knopf ohne Beschriftung/aria-label, 4 Tippflächen < 40 px am Handy.

## 1. Fehler und Wünsche (Stand 22.11.2026)
- **Knaben von Schechingen:**
  - Straßen und Rohstoffe unten blinken weiter, wenn ein anderer Spieler dran ist, nach dem Würfeln und kurz nach „Zug beenden“. Das soll weg.
  - Zu unübersichtlich und zu schnell. Gut sichtbar sein soll:
    - wer gerade was hat (längste Straße, Wirtshaus usw.)
    - wer mit Punkten führt
  - Ein Feld war grau und funktionierte nicht (Gewitter? unklar) → prüfen.
- **Jonkler:** Austeil-Animationen fehlen bzw. sind zu schlicht. Sie sollen so schön werden wie die im Qualitäts-Update.
- **Alle Spiele mit Bots:** Auswahl der Schwierigkeit: einfach, mittel, schwer.
- **Jonkler – 17 und 4 und Poker:** ausgeblendet (`AUSGEBLENDET` in spiele/skat.js), werden später fürs Casino überarbeitet.
- **Baulöwe:** wartet auf Straßennamen und Kartenideen (daten/baulowe.js).
- **Quartett:** wartet auf Bilder (G2, H2, H3, H4 KFP; C1, B4, F3, H4 Dragons; neue Karten I1–J4 beider Decks).

## 2. Qualitäts-Plan „Teil 3“
Teils schon da: fx.js mit GN.fx.zahl/pop/funken/flug/schuettel, Ton.serie, ⚙️-Menü, Welle auf Knöpfen.

### A) Für die ganze Seite
1. **`GN.fx` ausbauen.** Gewünschte Funktionen:
   - `zaehle(el, von, bis)`: zählt hoch, mit Tick-Tönen
   - `knall(text, stärke)`: Einblendung in 3 Stufen
   - `wackeln(stärke)`: klein bei Kleinigkeiten, groß nur beim Sieg
   - `teilchen(x, y, art)`: Funken, Sterne oder Münzen
   - `flieg(von, nach, icon)`: Gegenstand fliegt von A nach B
   - `stopp(ms)`: Hit-Stop vor großen Momenten

   Danach die vorhandenen Effekte aller Spiele darauf umstellen.
2. **Einheitliche Tonleiter:**
   - Serien steigen um je einen Halbton.
   - Feste Bedeutungen: Klick = Auswahl, Ding = du bist dran, Fanfare = großer Erfolg, tiefer Ton = Fehler.
3. **Knöpfe:** beim Drücken auf 0,95 einsinken, beim Loslassen nachfedern. Leichte Vibration bei wichtigen Knöpfen.
4. **Einstellungen:**
   - Animationen reduzieren; Standard ist die Einstellung des Geräts.
   - Farbenblind-Modus auch für die Spielerfarben (Muster oder Symbole).
   - Vibration.
   - Eule.
5. **Übergänge:** weich zwischen Lobby, Spiel und Siegerehrung (wischen oder Vorhang).
6. **Idle-Leben:**
   - Der aktive Spieler pulsiert.
   - Handkarten schweben leicht.
   - Der Hintergrund bewegt sich langsam.
   - Wartende sehen eine Animation statt starrem Text.

### B) Pro Spiel
- **Preis-Schätzer:**
  - Trommelwirbel, dann rollt der Preis als Zählwerk auf die Zahl.
  - Je näher dran, desto stärker das Feuerwerk.
  - Die Schätzungen fliegen als Pins auf den Zahlenstrahl.
- **Stadt Land Puss:**
  - Buchstabe als Glücksrad.
  - 👍/👎 als fliegende Daumen.
  - Doppelte Antworten werden mit Ton durchgestrichen.
- **Quartett:**
  - Hit-Stop beim Vergleich: der Gewinner groß, die verlierende Karte fliegt zu ihm.
  - Die Karte neigt sich zur Maus und hat Glanz.
- **GoonO:**
  - Karten neigen und heben sich.
  - Ablegen mit Abprall und schräg wie echt.
  - +2/+4 stapeln sich sichtbar, mit steigendem Ton und stärkerem Wackeln.
  - Farbwechsel als Welle über den Tisch.
  - Bei „letzte Karte“ pulsiert der Rufer rot.
- **Kartenrunde:**
  - 3D-Flip beim Umdrehen.
  - Klopfen mit Wackeln und Klopf-Ton.
  - Arschloch: Titel zeremoniell verleihen (Krone bzw. Abwertung).
- **Würfelglück:**
  - Fünfling: einfrieren, dann Explosion.
  - Die Zahl fliegt vom Teller in die Tabelle.
  - 63er-Bonus: Balken füllt sich und zerplatzt in Sternen.
- **Knaben:**
  - Höfe fallen mit Staubwolke aufs Brett, Wege werden Brett für Brett gelegt.
  - Gewitter: Blitz über dem Brett, Wackeln, die Wolke zieht sichtbar zum neuen Feld.
  - Sieg: Zoom auf den Gewinner, seine Gebäude leuchten nacheinander auf.
  - Bot-Züge mit Zeiger zeigen.
- **Arena:**
  - Die Fanfare steigt mit der Stufe; der Lorbeer ist laut und mit Hit-Stop.
  - Der Jubel wird mit der Stufe lauter.

### C) Reihenfolge
1. Schnell: Knöpfe, Tonleiter, Übergänge.
2. Mittel: GN.fx ausbauen und umstellen, Einstellungen, pro Spiel 2–3 Momente.
3. Groß: Karten-Neigung und Glanz (GoonO, Quartett, Kartenrunde); Zoom und Bau-Effekte bei den Knaben.
4. Mit Freunden testen: Wo zögert jemand oder fragt „Wer ist dran?“ bzw. „Was ist passiert?“. Genau dort fehlt Rückmeldung.
