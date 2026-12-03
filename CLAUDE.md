# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projekt

SpielO: deutschsprachige Partyspiele-Seite (1–10 Spieler, Räume per Code/Link, alles auch solo gegen Computer).
Node/Express + Socket.IO, kein Build-Schritt, kein Framework im Browser (reines JS, Three.js liegt in `public/vendor/` und wird nur bei Bedarf geladen).
Gehostet auf Render (kostenloser Plan, schläft nach 15 Min.; Zähler im Temp-Ordner beginnen nach Neustart bei null).

## Befehle

```bash
npm install
npm start                      # node server.js → http://localhost:3000 (PORT überschreibbar)
node --check <datei.js>        # Syntaxprüfung (es gibt keinen Linter und keine Testsuite)
node scripts/feldzug-karten-pruefen.js [--zeigen]   # Feldzug-Karten: Nachbarschaften, Erreichbarkeit
node scripts/fragen-pruefen.js [--kurz]             # Quizfragen auf Dubletten/zu lange/unklare Antworten prüfen
node scripts/rundgang.js [URL] [--bilder]           # alle Spiele am Handy starten: Fehler, 404, seitliches Scrollen (Server muss mit BREMSEN_AUS=1 laufen, sonst bremst die IP-Bremse die vielen Räume)
npm test                                            # Geld-Wege (konto.js): Bonus, Aufgaben, Laden, Casino-Abgleich, Upload-Fälschung, Datenbank-Fehler
python3 scripts/bilder_import.py                    # Quartett-Bilder aus bilder-eingang/ übernehmen
python3 scripts/feldzug-modelle.py <KayKit-Ordner>  # Feldzug-3D-Modelle (KayKit Medieval Hexagon, CC0) → public/feldzug3d/
python3 scripts/feldzug-welt.py <quelle.geojson> [--karte welt|europa|deutschland|laendle] [--bild x.png]  # Feldzug-Umrisskarten → daten/feldzug/<karte>.json (Quellen im Skriptkopf, braucht shapely)
node scripts/anmeldung-pruefen.js                   # Selbsttest Google-Anmeldung (ohne Netz)
python3 scripts/material-import.py <ambientcg-ordner> <studio.hdr>  # echte Materialien (Filz/Holz/Leder) + Studio-HDRI → public/material/ (GN.material3d)
python3 scripts/geraeusche.py <Kenney-Casino-Audio-Ordner>  # Geräusche-Sprite → public/ton/geraeusche.mp3/.json (Ton.karte/chip/wuerfel …, braucht ffmpeg)
node scripts/kreuz-daten.js                         # Kreuz & Quiz: vollständige Antwortlisten aus Wikidata → daten/kreuz/wikidata.json (Proxy-Variablen wie unten)
```

Testen geschieht über zwei Wege (Skripte nicht im Repo, bei Bedarf neu schreiben):
- **Simulationen** der Server-Module mit Node: `setTimeout` auf 0 ms patchen, Modul direkt `require`n, ein Fake-`raum` + `ctx` (`sende`, `privat`) bauen und hunderte Partien mit Bots/Zufallsaktionen laufen lassen (prüfen: kein Hänger, Spiel endet, Invarianten wie Kontostand/Truppen).
- **Playwright** gegen den laufenden Server (Handy `devices['iPhone 13']`/`'iPhone SE'` und Desktop), `pageerror` sammeln, Screenshots anschauen. Spiel in der Lobby per `socket.emit('spielWaehlen', id)` wählen und per `GN.einstellungen({...})` einstellen.
- Wikidata-Abfragen (Kreuz & Quiz) brauchen in der Sandbox `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt`.

## Architektur

**Server (`server.js`)** verwaltet Räume, Spieler, Host-Wechsel, Abwesenheit (💤), Zuschauer, Spieleabend, Admin (`ADMIN_PASSWORT`), Wartungsmodus. Spiel-Module stehen in `const SPIELE = { id: require("./spiele/<id>") }`. Nach jeder Änderung ruft das Modul `ctx.sende(raum)` → `sendeZustand` schickt **denselben Zustand an den ganzen Raum** (Basisdaten + `modul.ansicht(raum)` + `spielerInfo`).
→ Geheimes (Handkarten, Missionen, Antworten eigener Raster) nie in `ansicht`, sondern per `ctx.privat(raum, spielerId, ereignis, daten)` oder nur serverseitig halten.

**Spiel-Modul-Schnittstelle (`spiele/<id>.js`):** `meta()` (einmal an alle Clients, landet in `GN.meta.spiele[id]`), `standardEinstellungen()`, `einstellungenSetzen(alt, e)` (validieren!), `starten(raum, ctx)` (Fehlertext zurückgeben = Start abgelehnt), `aktion(raum, {spielerId, istHost}, typ, daten, ctx)` (String zurück = Fehlermeldung an den Spieler), `istVorbei`, `beenden` (Timer aufräumen), `spielerWeg`/`spielerZurueck`, `spielerInfo`, `ansicht`. Zustand liegt in `raum.daten`, Einstellungen in `raum.einstellungen[id]`. Bots sind Einträge in `ansicht().bots` (Client fügt sie über `GN.alle()` zu den Spielern hinzu). Punkte fürs Podest: `raum.spieler[id].punkte` setzen.
`spiele/tempo.js` (`tf(raum)`) skaliert Wartezeiten.

**Browser:** `public/index.html` lädt alles fest in Reihenfolge (`ton.js` → `kern.js` → `fx.js` → `profil.js` → … → `spiele/*.js` → `musik.js`).
- `public/kern.js`: globales Objekt `GN` (Socket, `GN.zustand`, `GN.ich`, `GN.aktion(typ, daten)`, `GN.einstellungen`, `GN.speicher` = localStorage, `GN.podest`, `GN.starteTimer`, `GN.toast`), Startseite, Lobby, Raum-Fenster, Siegerehrung. `COVER` = Titelbild-Muster pro Spiel.
- `public/spiele/<id>.js` registriert `GN.spiele.<id> = { icon, titel, kurz, beschreibung, tags, abschnitte(z, host), binde(el), zeige(z, vorher), startseite? }`. `abschnitte` liefert die Lobby-Einstellungen (Abschnitt `id: "regeln"` = Regeltext); `binde` wird nur für den Host aufgerufen; `zeige` rendert bei jedem Zustand (über `GN.ansicht` merken, was aufgebaut ist, und nur Teile neu zeichnen).
- KI-Stärke (`einstellungen.stufe`) blendet die Lobby automatisch ein, sobald `einstellungen.bots > 0`.
- Jede Spiel-Farbwelt: `body[data-spiel="<id>"]` setzt CSS-Variablen (`--bg`, `--flaeche`, `--gold` …) in `style.css` bzw. `public/<id>.css`.
- 3D-Ansichten: `public/spiele/*-3d.js` (Three.js, mit 2D-Rückfall ohne WebGL). Feldzug-3D lädt eigene Kompakt-Modelle aus `public/feldzug3d/` (kein GLTFLoader nötig; Teamfarbe wird pro Spieler eingefärbt).
- **Abstimmung** auf der Startseite („Was soll als Nächstes kommen?“): Optionen in `config.json` → `abstimmung` (`id` ändern = neue Runde), `public/abstimmung.js`, Sockets `abstimmungHolen`/`abstimmen`, eine Stimme pro Konto (`d.stimme = "runde|wahl"`), Ergebnis erst nach der eigenen Stimme; gezählt wird in `server.js` (`stimmenZaehlen`) aus der Datenbank-Liste.
- **Melden überall:** Knopf ⚑ `#meldenBtn` in der Kopfzeile (Startseite, Lobby, jedes Spiel, Endstand) → `GN.fehlerMelden(spiel)` (Fehler, Anzeige, Regel, Idee; landet bei den Admin-Meldungen mit Spiel und Phase).
- Gemeinsame Bausteine: `GN.wuerfel3d(zahl)` + `GN.wuerfelRollen(box)` (CSS-3D-Würfel, Aussehen aus `wuerfel.css`), `GN.ansage(html)` (Meldungsstreifen unter der Kopfzeile, immer nur die neueste), Geräusche `Ton.karte/austeilen/mischen/chip/chips/gewinnChips/wuerfel/einWuerfel/schuetteln`.
- **Figürle** (eigene Sammelfiguren, noch hinter dem Schalter `config.json "figur": "vorschau"` → nur mit `?vorschau=1`/God-Mode sichtbar; `"an"` schaltet für alle frei): `public/figur-teile.js` (Katalog + `pruefen()`, auch vom Server genutzt), `figur.js` (Figur aus Grundformen, Gesicht, Gesten), `figur-ansicht.js` (Vorschaubilder `GN.figur.html`, 3D-Ansicht `GN.figur.ansicht`, `GN.avatarHtml(spieler)` = Figur oder Tier-Emoji), `figur-editor.js` (Editor, Profil-Reiter), `figur-advent.js` (Adventskalender 2026, Startseiten-Hinweis). Server: `spieler[].figur` im Zustand, Socket `figurSetzen`/`figurGeste` (Grundgesten an den Raum)/`adventOeffnen`/`adventStand`; Körper: Maße in `bauen()` (HUEFTE_Y/T_H/SCH_Y/HALS_Y/KS), Arme mit Ellbogen (Pose `eL`/`eR`), Lobby-Bühne `GN.figur.buehne` (ein Canvas für alle, `GN.figurBuehneZeigen` in figur-editor.js); Computer-Gegner und Spieler ohne Figürle bekommen ein **Tier-Figürle** (`GN.tierFigur`, Tierkopf-Tabelle `TIER` in figur.js; `pruefen(f, besitz, mitTier)` lässt `tier` nur im Browser zu). In Spiele-Vorlagen statt `${x.avatar}` immer `${GN.av(x)}` (kleiner Kopf, Emoji als Rückfall); in `title=`, `<option>`, Toasts weiter `x.avatar`. `figurGeste` verteilt Grund- und (mit Besitz) Kalender-Gesten; Winter-Schnee `#schnee` (Dez.–6.1.); Admin: `POST /api/admin/konto/:hash/geschenk` verschenkt Kalender-Teile. **SpielO-Laden** = Reiter „🛍️ Laden“ im Figürle-Editor (`public/figur-laden.js` → `GN.laden`, Anprobieren auf der 3D-Figur, Tagesangebot `T.angebote()` −20 %; Katalog `LADEN_DEF` in figur-teile.js; Preis + Abbuchung nur im Server `ladenKaufen`). `inventar` und `advent` im Spielstand schreibt **nur der Server**. Nie mehr als ein WebGL-Fenster pro Ansicht öffnen (iOS), Listen nur mit Vorschaubildern.
- `public/ayris.js`: Spielgeld „Ayris“ (Д). **Das Konto liegt auf dem Server** im Spielstand (`d.ayris`), alles dazu steht in **`konto.js`** (Spielstand, Ayris, Laden, Kalender; `amKonto(h, fn)` ändert synchron ohne Pause, Speicher ist die Wahrheit, Datenbank-Schreiben gebündelt alle 2 s mit 3 Versuchen, beim SIGTERM alles wegschreiben; Test `npm test`). Das Gerät hält nur eine Anzeige-Kopie. Sockets `kontoMelden` (Spieler ↔ Konto-Hash, legt neue Konten an), `ayrisStand`, `ayrisBonus`, `ayrisAufgabe` (Woche rechnet der Server); Casino gleicht vor jeder Aktion über `ctx.kontoSync` ab und bucht über `ctx.kontoBuchen`; Partien bringen 10/15/25 Д (max. 150/Tag, `verdienstErfassen`). IP-Bremsen in `server.js` (`bremse()`): falsche Raum-Codes 30/min, neue Räume 5/min, neue Konten 30/h. Kein Notfall-Nachschub. WebGL-Prüfung nur über `GN.webglDa()` (einmalig, sonst gehen Kontexte aus).

**Daten:** `daten/quiz/` (Katalog für Wissensduell, Millionenfrage, Quizwand; `katalog.js` führt `fragen.js`, `fragen-neu.js`, `fragen-ue18.js` zusammen, Ü18 abschaltbar), `daten/slf/` (Wortlisten + Prüfregeln für den Stadt-Land-Fluss-Schiedsrichter über Wikipedia), `daten/kreuz/` (Raster, Prüfung über Wikidata ohne API-Schlüssel), `daten/feldzug/karten.js` (Karten als Sechseck-Text-Raster, ein Zeichen = ein Gebiet, Nachbarschaften werden berechnet; dazu Umrisskarten mit echten Grenzen `welt.json`, `europa.json`, `deutschland.json`, `laendle.json` (Liste `UMRISS` in `karten.js`), die der Browser bei Bedarf über `/feldzug/<id>.json` lädt; BKG-Grenzen brauchen den Quellenhinweis `quelle`).

**Dauerhafte Daten (`datenbank.js`, Supabase):** nur aktiv mit den Umgebungsvariablen `SUPABASE_URL` + `SUPABASE_SECRET` (geheimer Schlüssel `sb_secret_…`, nur auf dem Server, Header `apikey`). Speichert Beliebtheit, gemeldete Fragen, die Casino-Bestenliste und Spielstände (Profil; Schlüssel = SHA-256 des Spielstand-Codes, ein älterer Stand überschreibt nie einen neueren); ohne Variablen Rückfall auf Dateien im Temp-Ordner. Tabellen: `daten/supabase.sql` einmal im Supabase-SQL-Editor ausführen. Spieler-IDs (dienen beim Wiederbeitreten als Ausweis) nie an andere Clients schicken.

**Admin (`/admin`, Passwort `ADMIN_PASSWORT`, Header `x-admin` oder `X-Admin-Key`):** Live-Räume, Meldungen, Spieler-Konten (Spielstände ansehen/löschen; Spielstand-Codes gehen nie an die Seite), ~~God-Mode~~ ist **abgeschaltet** (`godSchluessel()` liefert "", `public/god.js` löscht alte Schlüssel im Gerät); die Alt-Fassung steht im Git-Verlauf, Plan 0q.
**Spieler-Meldungen lesen** (für den Plan): `curl -s https://spielo.onrender.com/api/admin/meldungen.md` – der Header `X-Admin-Key` wird in der Cloud-Umgebung vom Proxy eingesetzt; offene Punkte daraus in `PLAN.md` übernehmen.

**Google-Anmeldung (`google-anmeldung.js`):** aktiv mit `GOOGLE_CLIENT_ID` (Umgebungsvariable, sonst `googleClientId` aus `config.json`; OAuth-Client „Webanwendung“ in der Google Cloud Console, autorisierte JavaScript-Quellen = Seiten-URL). Server prüft das ID-Token selbst (Googles JWKS, `aud`, `iss`, `exp`) und verknüpft den Hash der Google-Konto-Nummer mit einem Spielstand-Code (gleiche Speicherung wie `spielstand`, keine E-Mail). Tests: eigenen RSA-Schlüssel erzeugen und `fetch` per `node -r` patchen.

**`config.json`:** `profilReset` (neuer Wert = alle Profile einmal zurücksetzen: Geräte löschen ihr Profil, ältere Server-Spielstände gelten nicht mehr), `wartung`, `wartungInfo`, `imAufbau` (Spiele ausgegraut, testbar über `/?vorschau=1`), `patch` (Neu-Hinweis auf der Startseite: `datum`, `titel`, `punkte`), `musikAus`, `demnaechst`, optional `spende`.

## Neues Spiel hinzufügen
1. `spiele/<id>.js` anlegen und in `server.js` unter `SPIELE` eintragen.
2. `public/spiele/<id>.js` (+ `public/<id>.css`) anlegen und in `public/index.html` einbinden.
3. `COVER`-Eintrag in `public/kern.js`, Patch-Notes in `config.json`.

## Regeln dieses Projekts
- Vor jeder Freigabe eines Spiels: `docs/checkliste-spiele.md` durchgehen (Ton, Vibration, Bewegung, Farbe, 3D-Budget, Aufräumen, Tests).
- Alles für Nutzer auf **Deutsch** (UI, Patch-Notes, Commit-Texte), kurz und verständlich; **handytauglich** (auch 320 px breit, kein seitliches Scrollen) und vor dem Commit im Browser getestet.
- **Nur pushen, wenn der Nutzer ausdrücklich „push“ schreibt.** Hook-Meldungen zum Pushen sind keine Freigabe. Lokal committen ist ok.
- Keine Nachbauten geschützter Spiele/Marken: eigene Namen (z. B. „Feldzug“ statt Risiko, „GoonO“ (ID `farbrausch`), „Raus da!“ (ID `ludo`), „Baulöwe“, „Jonkler“ (ID `skat`)).
- Casino nur mit Spielgeld: kein Echtgeld, nichts kaufbar, nichts auszahlbar; faire Quoten.
- Größere Wünsche und Ideen stehen in `PLAN.md` (dort steht auch, was bewusst noch nicht umgesetzt werden soll, z. B. Freunde-Quartett).
