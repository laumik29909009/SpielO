# 3D-Modelle und 3D-Avatar-Systeme für Browserspiele mit Three.js (Stand Ende 2026)

Hinweis zur Methode: In der Sandbox waren kenney.nl, quaternius.com, poly.pizza, itch.io und opengameart.org gesperrt (DNS-Fehler). Lizenzen und Inhalte stammen daher aus Suchtreffer-Auszügen dieser Seiten und aus den GitHub-Seiten von KayKit, die sich direkt abrufen ließen. Vor der Übernahme von Dateien die LICENSE-Datei im ZIP prüfen.

## 1. Freie CC0-Quellen: Lizenz, Formate, Größe, Animationen, Rig

### Takeaway
Kenney, Quaternius und KayKit veröffentlichen ihre Modelle unter CC0, also ohne Namensnennung, und liefern fast immer auch glTF. Poly Pizza ist dagegen gemischt, meist CC-BY. Für Feldzug passt am besten KayKit Medieval Hexagon (Sechseckfelder und Gebäude in 4 Farben) zusammen mit dem Kenney Castle Kit. Für die Figuren bieten KayKit Adventurers und Kenney Mini Characters fertige Animationen. Wer Teile tauschen will, braucht ein gemeinsames Skelett, das bietet Quaternius' Universal-Familie (Base Characters, Outfits, Animation Library).

### Cited Findings
**Kenney**
- Castle Kit: CC0, 75 Dateien, Version 2.0 („Complete remake“) vom 27.03.2024 (1.0 von 2017). — [kenney.nl Castle Kit](https://www.kenney.nl/assets/castle-kit)
- Castle Kit laut itch.io in den Formaten OBJ, FBX und glTF, ZIP mit 2,1 MB, „in any project including commercial ones“. Ob einzelne `.glb`-Dateien enthalten sind, ließ sich nicht bestätigen. — [kenney-assets.itch.io Castle Kit](https://kenney-assets.itch.io/castle-kit)
- Mini Characters 1: CC0, 12 Figuren mit je 32 Animationen (auch für Rollstuhl). — [kenney.nl Mini Characters 1](https://www.kenney.nl/assets/mini-characters-1)
- Blocky Characters: CC0, 18 Skins, 27 Animationen. — [OpenGameArt Blocky Characters](https://opengameart.org/content/blocky-characters)
- Animated Characters 1–3: CC0, aber nur 3 Animationen (idle, jump, run); Animated Characters 3 hat 4 Skins. — [OpenGameArt Animated Characters 1](https://opengameart.org/content/animated-characters-1); [itch.io Animated Characters 3](https://kenney-assets.itch.io/animated-characters-3)
- „Board Game Pack“ ist bei Kenney nur ein **2D**-Paket (490 Assets, CC0), kein 3D. — [kenney.nl Board Game Pack](https://kenney.nl/assets/boardgame-pack)
- Kenney Hexagon Kit gibt es als 3D-Paket, als Alternative für Sechseckfelder. — [itch.io Hexagon Kit](https://kenney-assets.itch.io/hexagon-kit)
- Laut einem Nutzerbericht löschte Kenneys Import-Anleitung die Animationen aus der FBX. Daher besser direkt die glTF-Dateien nehmen. — (Auszug aus Suchtreffern, Quelle nicht direkt eingesehen) [cinevva Übersicht](https://app.cinevva.com/game-assets/free-3d-character-models)

**Quaternius**
- Universal Base Characters: 6 Figuren in den Proportionen Superhero, Regular und Teen (m/w), „Humanoid rig allowing easy retargeting“, als OBJ, FBX und glTF, CC0. — [quaternius.com Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html)
- Modular Character Outfits – Fantasy: 12 Outfits aus 62 modularen Teilen, passend zu den Universal Base Characters, als FBX und glTF. — [quaternius.com Outfits Fantasy](https://quaternius.com/packs/modularcharacteroutfitsfantasy.html)
- Universal Animation Library 2: über 130 Clips auf einem einzigen Universal-Humanoid-Rig, laut Seite auch mit Mixamo kompatibel. — [quaternius.com UAL2](https://quaternius.com/packs/universalanimationlibrary2.html); [digitalproduction.com, 02/2026](https://digitalproduction.com/2026/02/10/130-animations-one-rig-zero-drama/)
- Universal Animation Library 1: Fortbewegung in 8 Richtungen, Sitzen, Tod usw., als OBJ, FBX und glTF, frei nutzbar. — [quaternius.com UAL](https://quaternius.com/packs/universalanimationlibrary.html)
- LowPoly Animated Knight: CC0, Animationen idle, death, jump, roll, run, walk und attack. Nur **FBX, OBJ und Blend, kein glTF**, also in Blender umwandeln. ZIP 8 MB (OGA-Version von 2018: 2,5 MB). — [quaternius.itch.io Knight](https://quaternius.itch.io/lowpoly-animated-knight); [OpenGameArt Knight](https://opengameart.org/content/lowpoly-animated-knight)
- Die Seite zu „Ultimate Modular Characters“ selbst war nicht erreichbar. Gefunden wurde nur ein Verweis auf „Ultimate Modular Women“ (CC0). — [quaternius.com Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html)

**KayKit (Kay Lousberg)**
- Character Pack Adventurers: CC0 1.0 („no attribution required“), FBX und glTF, 4 Figuren (2 weitere in der kostenpflichtigen EXTRA-Version), „fully rigged“, 75 Animationen, mehr als 25 Waffen und Zubehörteile (Schwerter, Schilde, Äxte, Armbrust, Stab, Zauberstab). Alle teilen sich **einen Gradient-Atlas mit 1024×1024 px**, der sich auf 128×128 verkleinern lässt. — [GitHub KayKit Adventurers](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0)
- Widerspruch: Eine Bearbeitungsseite im Godot-Asset-Katalog erwähnt Namensnennung, das GitHub-Repo sagt dagegen CC0 ohne Namensnennung. Maßgeblich ist das Repo bzw. LICENSE.txt. — [Godot Asset Library](https://godotengine.org/asset-library/asset/2129)
- Medieval Hexagon Pack: CC0, über 200 Low-Poly-Modelle. Dazu gehören Sechseckfelder (Straße, Fluss, See/Meer, Küste) und Gebäude (Schmiede, Kirche, Taverne, Markt, Windmühle, Kaserne, Bogenschießplatz …), **jedes in Blau, Rot, Grün und Gelb**, außerdem Bäume, Felsen, Berge und Wolken. Ein gemeinsamer Gradient-Atlas mit 1024² px. Formate FBX und glTF. Einheiten gibt es nur in der EXTRA-Version. — [GitHub KayKit Medieval Hexagon](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0); [itch.io](https://kaylousberg.itch.io/kaykit-medieval-hexagon)
- KayKit Character Animations: CC0, glTF ab Update 1.2, passend zu den KayKit-Figuren. — [OpenGameArt KayKit Character Animations](https://opengameart.org/content/kaykit-character-animations)
- Auf itch.io gilt „Zahl, was du willst“, bei GDevelop kostet es 8,99 $. Die freie Version bleibt trotzdem CC0. — [GDevelop Store](https://gdevelop.io/asset-store/kaykit-adventurers-character-0ddf088a-5dd9-4f9e-94a0-cf44b33e7f35)

**Poly Pizza und andere**
- Poly Pizza: „mostly CC-BY, some CC0, shown per model“. Das Archiv der Google-Poly-Sammlung umfasst etwa 2.294 Modelle. **Bei CC-BY ist Namensnennung Pflicht.** Die Angabe stammt aus einer Sekundärquelle, die Lizenzseite selbst war nicht erreichbar. — [cinevva Übersicht 2026](https://app.cinevva.com/guides/free-3d-model-sites)
- Google Poly veröffentlichte Remix-Inhalte unter CC-BY 3.0. — [Google Poly Hilfe](https://support.google.com/poly/answer/7418679)
- Poly Pizza bündelt auch Kenney-Pakete (z. B. Mini Skate Kit); diese bleiben CC0. — [poly.pizza Bundle](https://poly.pizza/bundle/Mini-Skate-Kit-eqdKbbencg)
- Kytric „Voxel Board Games“: 380 Modelle (Schach, Dame, Backgammon, Ludo, Mühle, „Monopoly“, Domino, Würfel, Spielmarken), als vox, obj und gltf, CC0. — [kytric.itch.io](https://kytric.itch.io/board-game-assets)

### Inferences
- Feldzug: KayKit Hexagon liefert genau die Felder samt Gebäuden in 4 Spielerfarben. Mit den Türmen, Mauern und Fahnen aus dem Kenney Castle Kit wäre die 3D-Karte fast vollständig abgedeckt. Beide nutzen eine Atlas- bzw. Farbpalette, was zu Low-Poly-Toon passt. Für mehr als 4 Spieler können die Farben über eine eigene Atlas-Textur pro Spieler oder per Shader eingefärbt werden.
- Ritterfiguren: Die KayKit-Adventurers-Ritter (glTF, 75 Animationen, Atlas) sind direkter nutzbar als der Quaternius-Knight, der nur als FBX vorliegt. Die Kenney Mini Characters sind die einfachste Lösung für Partyspiel-Figuren.
- Für reine CC0-Nutzung Poly Pizza nur nehmen, wenn das einzelne Modell als CC0 gekennzeichnet ist.

### Gaps
- Genaue Dateigrößen pro GLB und Polygonzahlen ließen sich nicht ermitteln, weil die Herstellerseiten gesperrt waren. Lokal mit `gltf-transform inspect` messen.
- Rig-Kompatibilität zwischen den Paketen ist unbekannt. Die Bone-Namen von Kenney und KayKit ließen sich nicht prüfen. Es ist anzunehmen, dass jedes Paket ein eigenes Rig hat und nur innerhalb des Pakets getauscht werden kann.
- Nicht bestätigt sind die Inhalte von „Ultimate Modular Characters“ (Quaternius) und ob das Kenney Castle Kit Ritter- oder Fahnenmodelle enthält.

## 2. Stil-Konsistenz: Low-Poly, Toon-Shading, Mischung mit Primitiven

### Takeaway
MeshToonMaterial mit einer harten `gradientMap` (NearestFilter) wirkt auf eigene Primitiv-Figuren und auf geladene Atlas-Modelle gleich, wenn man das Material beim Laden ersetzt. Umrisse kosten einen zusätzlichen Pass (OutlineEffect) oder doppelte Draw-Calls (Inverted Hull).

### Cited Findings
- Bei MeshToonMaterial übergibt man eine kleine 1D-Textur als `gradientMap` und stellt Nearest-Filterung ein, damit die Stufen hart bleiben. — [salivity: Cel Shading mit MeshToonMaterial](https://salivity.github.io/three.js/article/three-js-cel-shading-with-meshtoonmaterial)
- OutlineEffect ist ein „outline effect for toon shaders“ und läuft nur mit dem WebGLRenderer. Für WebGPU gibt es ToonOutlinePassNode. — [three.js Docs OutlineEffect](https://threejs.org/docs/pages/OutlineEffect.html)
- Inverted Hull: Das Mesh wird ein zweites Mal etwas größer mit BackSide und schwarz gerendert. Der WebGPU-ToonOutlinePassNode verwendet ebenfalls `side = BackSide`. — [Josh Marinacci: Cartoon Outline Effect](https://medium.com/@joshmarinacci/cartoon-outline-effect-6c4e95545537); [ToonOutlinePassNode-Quelle](https://syntax-scribe.github.io/sample-three.js/src/nodes/display/ToonOutlinePassNode)
- Bekannte Schwächen von Inverted Hull: Lücken und ungleich dicke Linien, berichtet aus Godot- und Unreal-Foren. — [Godot Forum](https://forum.godotengine.org/t/how-does-stencil-outline-work-and-is-it-efficient-on-mobile-gpus/133096); [Unreal Forum](https://forums.unrealengine.com/t/best-way-to-fix-gaps-in-toon-outlines-when-using-inverted-hull-method/1319625)
- Ein Forenbeitrag berichtet, dass OutlineEffect nach dem Wechsel zu MeshToonMaterial nicht funktionierte (unbeantwortet). — [discourse.threejs.org](https://discourse.threejs.org/t/outline-effect-not-work-use-with-meshtoonmaterial/40961)
- KayKit-Pakete nutzen einen gemeinsamen Gradient-Atlas mit 1024² px, verkleinerbar auf 128². — [GitHub KayKit Hexagon](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0)

### Inferences
- Für SpielO: Beim Laden jedes Mesh per `traverse` auf ein gemeinsames MeshToonMaterial umstellen und die Atlas-`map` übernehmen. Dieselbe `gradientMap` auch für die Primitiv-Figuren verwenden, dann passt die Beleuchtung zusammen. Atlas-Modelle (eine Textur, Farbe über UV) und Primitive mit Vollfarbe vertragen sich optisch gut, weil beide flach gefärbt sind.
- Auf Handys Umrisse nur für Figuren (wenige Meshes) per Inverted Hull zeichnen und Gelände und Felder ohne Umriss lassen. Alternativ die Umrisse in der Qualitätsstufe „niedrig“ abschalten.
- Kenney (meist Vollfarben-Materialien) und KayKit (Atlas) unterscheiden sich in den Farbtönen. Abhilfe: Kenney-Materialfarben auf die KayKit-Palette umrechnen.

### Gaps
- Für Three.js gibt es keine Messung, wie viel OutlineEffect gegenüber Inverted Hull auf Mobilgeräten kostet.

## 3. Modularer Charakter / Avatar-Editor in Three.js

### Takeaway
Am robustesten ist eine einzige glTF-Datei, in der alle Teile (Körper, Haare, Hüte, Zubehör) auf dasselbe Skelett geskinnt sind. Zur Laufzeit wird nur `visible` umgeschaltet und die Farben werden über Materialien bzw. Palettentexturen gesetzt. Steife Zubehörteile wie Hut oder Brille hängt man einfach an einen Bone (z. B. Head) an. Ready Player Me ist seit 31.01.2026 abgeschaltet. Character Studio (M3, MIT) dient als Vorlage auf VRM-Basis, ist für SpielO aber zu schwer.

### Cited Findings
- Empfehlung im Forum: „create a single GLTF file containing all your meshes skinned to the same skeleton“ und die Teile ein- und ausblenden. — [discourse: Swapping skinned mesh](https://discourse.threejs.org/t/swapping-out-a-skinned-mesh-with-another-skinned-mesh/34733)
- Gemeinsames Skelett zur Laufzeit: `shirt.skeleton = character.skeleton; shirt.bind(shirt.skeleton, parentBone.matrixWorld)`. Rebinden auf ein „gleich gebautes“ fremdes Skelett hat bei einem Nutzer die Gewichte zerstört. Bones nach Namen umsortieren und danach `skeleton.update()` aufrufen. — [discourse: Load rigged mesh to existing skeleton](https://discourse.threejs.org/t/load-a-gltf-rigged-mesh-and-add-it-to-a-skeleton-of-an-existing-rigged-mesh/34389); [discourse: rebind to different skeleton](https://discourse.threejs.org/t/how-to-rebind-a-skinned-mesh-to-a-different-skeleton-same-structure/46226)
- Ein Mixer lässt sich nur teilen, wenn die Skelette völlig identisch sind (Bone-Namen, Ausrichtung, Inverse-Bind-Matrizen), sonst einen Mixer pro Figur verwenden. — [discourse: multiple animations on different GLTF](https://discourse.threejs.org/t/pattern-to-use-for-multiple-animations-on-different-gltf-models/49350)
- Das npm-Paket `three-gltf-combine` bietet `replaceSkinnedMesh`. — [npm three-gltf-combine](https://www.npmjs.com/package/three-gltf-combine)
- Quaternius liefert ein passendes Ökosystem: Base Characters, 62 Outfit-Teile und 130 Animationen auf demselben Rig. — siehe Abschnitt 1, [Outfits Fantasy](https://quaternius.com/packs/modularcharacteroutfitsfantasy.html)
- Character Studio (M3-org): MIT-Lizenz, Three.js, WebGL und React (laut Doku inzwischen ohne React-Pflicht), erzeugt VRM-Avatare. Teile kommen aus vorgeladenen Assets oder einer `manifest.json`, programmatisches Zusammensetzen ist noch WIP. — [Character Studio Docs](https://m3-org.github.io/characterstudio-docs/docs/about); [GitHub M3-org](https://github.com/m3-org)
- Ready Player Me: Netflix kaufte das Unternehmen im Dezember 2025. Plattform, API und SDKs wurden am 31.01.2026 abgeschaltet, Avatare laden nicht mehr. — [TechCrunch 19.12.2025](https://techcrunch.com/2025/12/19/netflix-acquires-gaming-avatar-maker-ready-player-me/); [FrameVR: RPM Closure](https://learn.framevr.io/blog/rpm-closure); [avatarsdk Migrationsleitfaden (Anbieter-Werbung)](https://avatarsdk.com/blog/2026/07/07/ready-player-me-migration-guide/)
- Erfahrungsbericht über den Ersatz von RPM durch ein eigenes Avatarsystem. — [dev.to](https://dev.to/usman_awan/ready-player-me-shut-down-heres-how-i-rebuilt-our-avatar-system-4p75)
- Laut avatarsdk wurden 2026 auch Union Avatars eingestellt. Fremde Avatar-Dienste sind also ein Abhängigkeitsrisiko. — [avatarsdk: Union Avatars shut down](https://avatarsdk.com/blog/2026/07/07/union-avatars-shut-down/); [avatarsdk: Avatar platforms 2026](https://avatarsdk.com/blog/2026/08/31/avatar-platforms-2026-whos-alive-whos-gone/)
- VRM ist ein auf glTF basierendes Avatarformat, für Three.js gibt es three-vrm. — [itch devlog: What is VRM](https://pandako.itch.io/with-threejs-extension-for-gdevelop/devlog/998994/what-is-vrm-and-how-to-make-it)

### Inferences
- SpielO baut seine Figuren bisher aus Primitiven. Am günstigsten bleibt deshalb ein **prozeduraler Avatar aus Primitiven**: Körperform als Skalierung bzw. Kapsel, Augen und Mund als kleine Meshes oder als Canvas-Textur auf dem Kopf, Hüte und Zubehör als eigene kleine Gruppen. Das braucht kein Skelett, die 2D-Lobby-Ansicht lässt sich aus denselben Daten per Canvas oder SVG zeichnen, und es lädt nichts nach. Geskinnte glTF-Teile lohnen sich erst, wenn echte Laufanimationen nötig sind.
- Wer glTF-Teile verwendet, nimmt eine Datei pro Basiskörper mit allen Optionen als Kinder, schaltet sie über `visible` um und klont sie pro Spieler mit `SkeletonUtils.clone`. Hüte und Brillen hängt man an den Kopf-Bone, ohne Skinning.
- Speicherformat (eigener Vorschlag): ein kleines Objekt mit Index-Feldern, z. B. `{v:1,k:2,h:"#e8b",a:1,m:3,f:4,z:[2,7],o:"#36c"}`. Das ergibt etwa 60 Byte JSON in `GN.speicher` und lässt sich per Socket an den Raum schicken. Noch kompakter wären Base36- oder Bitfelder-Strings. Das Feld `v` (Version) ist Pflicht, damit neue Teile alte Avatare nicht zerstören. Unbekannte Indizes auf 0 zurücksetzen und auf dem Server prüfen (Länge, Wertebereiche, Farben als Hex-Muster).
- Farben pro Spieler: das Material pro Avatar klonen und `color` setzen. Bei Atlas-Modellen ein kleines Palette-Canvas als `map` pro Spieler verwenden oder Vertex-Farben nutzen.

### Gaps
- Kein Erfahrungsbericht gefunden, der speziell einen Avatar-Editor im Toon- oder Primitivstil ohne Framework beschreibt. Ebenso fehlt eine Quelle zu empfohlenen Speicherformaten. Der Formatvorschlag oben ist eigene Ableitung.
- Den aktuellen Wartungsstand von Character Studio (letzte Commits) konnte ich nicht prüfen.

## 4. Asset-Pipeline: glTF/GLB, Draco vs. Meshopt, KTX2, Budgets, Instancing

### Takeaway
Bei kleinen Low-Poly-Modellen bringt Meshopt (mit Quantisierung) praktisch dieselbe Größe wie Draco, dekodiert aber schneller und komprimiert auch Animationen. Atlas-Modelle mit 128–1024 px Textur brauchen kaum KTX2. Viele gleiche statische Objekte (Felder, Burgen, Fahnen) zeichnet man mit InstancedMesh. Geskinnte Figuren lassen sich in Three.js nicht nativ instanzieren.

### Cited Findings
- Draco komprimiert etwas kleiner, dekodiert aber langsamer, und sein Decoder ist rund 10-mal größer. Meshopt unterstützt Animationskompression. Empfehlung: Draco für statische, Meshopt für animierte Modelle. — [jvinhit Blog: glTF-Kompression](https://jvinhit.github.io/blog/threejs-16-gltf-compression-draco-meshopt-ktx2/)
- Ein Forennutzer fand bei rund 20k Dreiecken den Größenvorteil von Draco „almost insignificant“. Meshopt war nach gzip sogar kleiner, Draco lud lange. — [discourse: Compression draco + ktx2](https://discourse.threejs.org/t/compression-draco-ktx2-example/31382)
- Bei den meisten Modellen bestimmen Texturen die GLB-Größe, deshalb lohnt KTX2 dort am meisten. ETC1S wird etwa 6–8-mal kleiner, UASTC 2–4-mal, braucht dafür aber mehr VRAM bei besserer Qualität. — [discourse (ebd.)](https://discourse.threejs.org/t/compression-draco-ktx2-example/31382); [dev.to translight3d](https://dev.to/translight3d/from-geometry-compression-to-ktx2-texture-compression-advanced-threejs-scene-optimization-with-4fp5)
- Ein Leitfaden für Mobilgeräte empfiehlt Meshopt plus KTX2 mit 512–1024 px. In einem iOS-WebView schlug Meshopt mit WebP fehl, daher auf echten Geräten testen. — [cinevva: optimize GLB for web](https://app.cinevva.com/guides/optimize-glb-for-web); [discourse](https://discourse.threejs.org/t/gltf-and-or-glb-online-optimization-and-compression/62753)
- Needle-Doku zu Optimierung und Kompression (Meshopt, KTX2, Progressive Loading) als Vergleichspunkt. — [Needle Docs](https://needle.gitbook.io/needle-engine/documentation/how-to-guides/optimization/index)
- BatchedMesh: Laut Forenbericht wurde die Leistung ab r166 schlechter (CAD-Szene mit 20 statt 60 FPS gegenüber einzelnen Meshes). Das ist eine einzelne Erfahrung mit statischer Geometrie. — [discourse: BatchedMesh performance drop](https://discourse.threejs.org/t/significant-performance-drop-and-high-cpu-usage-with-batchedmesh/67324)
- Geskinnte Figuren: In einem älteren Test (r126) fiel die Bildrate ab etwa 200 Skinned Meshes unter 60 FPS, die CPU-Last kam vom Animation-Mixing. Ein PR für InstancedSkinnedMesh (#22667) existiert. Das Community-Paket three-sbml bündelt geskinnte Figuren in BatchedMesh. — [discourse: 100–1000 skinned meshes](https://discourse.threejs.org/t/optimization-of-large-amounts-100-1000-of-skinned-meshes-cpu-bottlenecks/58196); [dev.to InstancedSkinnedMesh](https://dev.to/sagacheng/using-instancedskinnedmesh-in-threejs-enabling-the-rendering-of-hundreds-of-3d-characters-on-screen-simultaneously-15gm); [three-sbml README](https://app.unpkg.com/three-sbml-guestgd@0.0.3/files/README.md)

### Inferences
- Typische gltf-transform-Befehle (CLI `@gltf-transform/cli`, offline per `npx`, kein Build-Schritt auf der Seite):
  - `gltf-transform inspect modell.glb` (Größen, Draw-Calls, Texturen)
  - `gltf-transform optimize in.glb out.glb --compress meshopt --texture-compress webp --texture-size 512` (Dedup, Prune, Weld, Quantisierung, Meshopt)
  - Für Atlas-Packs `--texture-size 256` oder kleiner, KTX2 nur bei großen Texturen (`--texture-compress ktx2`, braucht KTX-Software)
  - Mehrere Kenney- oder KayKit-Dateien vorher mit `gltf-transform merge` zu einer Datei pro Spiel zusammenfassen, das spart Requests.
- Lader in SpielO: `GLTFLoader` und `MeshoptDecoder` aus `examples/jsm` (r170) zusätzlich nach `public/vendor/` legen und erst beim Öffnen der 3D-Ansicht laden, so wie Three.js schon jetzt. Der Meshopt-Decoder ist klein und braucht keine WASM-Datei aus einem eigenen Ordner, anders als Draco. Für ein Projekt ohne Bundler ist das einfacher.
- Größenbudget (eigene Schätzung, nicht belegt): unter 1–2 MB GLB pro Spiel, Figuren je unter 100–300 KB, eine geteilte Atlas-Textur. Felder, Burgen und Fahnen in Feldzug als InstancedMesh, je Modellart ein Draw-Call; die Spielerfarbe pro Instanz über `setColorAt`.
- Bei höchstens 10 Spielern und wenigen Figuren pro Spieler sind geskinnte Figuren ohne Instancing unproblematisch. Feldzug-Truppen (viele gleiche Ritter) besser als statische, instanzierte Figuren mit Zahl-Schild darstellen oder die Animation prozedural lösen (siehe Abschnitt 5).

### Gaps
- Eine belastbare Messung von Dekodierzeiten Draco vs. Meshopt auf Mittelklasse-Handys fehlt, die Zahlen in Blogs widersprechen sich.
- Ob r170 BatchedMesh-Verbesserungen enthält, die das r166-Problem beheben, ist ungeklärt; dazu die Release-Notes prüfen.

## 5. Animation: Mixer, Crossfade, Retargeting, prozedural

### Takeaway
Clips aus demselben Paket bzw. vom selben Rig direkt im AnimationMixer abspielen und mit `crossFadeTo` überblenden. Retargeting zwischen fremden Rigs (`SkeletonUtils.retargetClip`) gilt als unzuverlässig. Für Primitiv-Figuren reicht prozedurale Bewegung wie Wippen, Squash/Stretch und Hüpfen.

### Cited Findings
- `SkeletonUtils.retargetClip` überträgt einen Clip auf ein Zielobjekt und muss als Addon importiert werden. — [three.js Docs SkeletonUtils](https://threejs.org/docs/pages/module-SkeletonUtils.html)
- Haben beide Modelle dieselben Bones, ist kein Retargeting nötig. Bei abweichenden Proportionen zeigen Nutzer schlechte Ergebnisse (umgedrehte Füße, verdrehte Hände). Retarget-Funktionen kommen in keinem offiziellen Beispiel vor (Stand Mai 2024). — [discourse: retarget Mixamo](https://discourse.threejs.org/t/skeletonutils-retarget-doesnt-work-with-mixamorig-skeleton-inverted-feet-backward-hands/54892); [discourse: Fixing retarget](https://discourse.threejs.org/t/fixing-skeletonutils-retarget-and-retargetclip-functions/65149)
- Ein Mixer kann nur bei völlig identischen Skeletten geteilt werden. — [discourse](https://discourse.threejs.org/t/pattern-to-use-for-multiple-animations-on-different-gltf-models/49350)
- Die Quaternius Universal Animation Library 2 ist für ein einziges Universal-Rig gebaut und laut Hersteller Mixamo-kompatibel. — [quaternius.com UAL2](https://quaternius.com/packs/universalanimationlibrary2.html)

### Inferences
- Muster: pro Figur `mixer = new AnimationMixer(root)`, Aktionen `idle/walk/attack` vorab erzeugen. Beim Wechsel `neu.reset().play(); alt.crossFadeTo(neu, 0.25)`. Einmalige Clips wie attack mit `LoopOnce` und `clampWhenFinished` abspielen und über das Mixer-Ereignis `finished` zurück zu idle wechseln.
- Prozedural für Primitiv-Avatare: `y = sin(t*f)*a` zum Wippen, beim Landen Squash/Stretch über `scale.set(1+s, 1-s, 1+s)` (volumen-erhaltend), kurzes Hüpfen bei Punkten oder Treffern, Kopf zur Kamera bzw. zum aktiven Spieler drehen. Das kostet keine Assets und passt zum bestehenden Stil.
- Feldzug-Kampf: kurze, prozedurale „Stoß“-Bewegung der Ritter Richtung Nachbarfeld plus Würfel-Ergebnis reicht. Geskinnte Clips nur für wenige Helden-Figuren einsetzen.

### Gaps
- Kein aktueller offizieller Retargeting-Workflow für Three.js r170 gefunden.

## 6. Leistung auf Tablets und Handys

### Takeaway
Die größten Hebel sind Draw-Calls (Instancing, gemeinsamer Atlas), die Pixel-Ratio (begrenzen) und Schatten (eine Lichtquelle, kleine Shadow-Map oder Fake-Schatten). Skinned Meshes kosten vor allem CPU.

### Cited Findings
- Die CPU-Kosten vieler Skinned Meshes kommen vom Animation-Mixing, ab etwa 200 Figuren fällt die Bildrate (älterer Test). — [discourse](https://discourse.threejs.org/t/optimization-of-large-amounts-100-1000-of-skinned-meshes-cpu-bottlenecks/58196)
- Tipps für geskinnte Figuren (Bones und Materialien reduzieren usw.). — [discourse: Tips for optimizing skinned characters](https://discourse.threejs.org/t/tips-for-optimizing-skinned-boned-characters/47326)
- Texturen dominieren oft den Speicher, zur VRAM-Rechnung und zum Zusammenführen von Meshes siehe Forum. — [discourse: scene optimization limits](https://discourse.threejs.org/t/three-scene-optimization-texture-size-calculation-in-gpu-compression-merge-meshes-what-the-limits/23972); [discourse: GLTF memory usage](https://discourse.threejs.org/t/gltf-model-memory-usage/42048)
- Ein Gradient-Atlas lässt sich bei KayKit von 1024² auf 128² verkleinern. — [GitHub KayKit](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0)

### Inferences (allgemeine Three.js-Praxis, hier nicht einzeln belegt)
- `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))` auf Handys, in der Stufe „niedrig“ 1–1,5. Antialiasing in „niedrig“ aus.
- Schatten: ein DirectionalLight mit einer Shadow-Map von 512–1024 px, `castShadow` nur für Figuren und Burgen. Felder empfangen nur Schatten. Alternativ ein Blob-Schatten (Kreis-Textur) unter jeder Figur, das ist billig und passt zum Toon-Look.
- Draw-Calls unter etwa 100 halten. Feldzug: jede Feldart, jedes Gebäude und jede Fahne als eigenes InstancedMesh. Fahnen im Vertex-Shader per `onBeforeCompile` (Sinus) wehen lassen statt als Skinned Mesh.
- LOD ist bei Low-Poly kaum nötig. Sinnvoller ist es, in der Übersicht Figuren durch Zahl-Schilder bzw. Sprites zu ersetzen und Wolken oder Deko abzuschalten.
- Render-Schleife nur bei Änderungen oder Animationen laufen lassen (Akku), die bestehenden Qualitätsstufen aus Task 46 wiederverwenden.
- `renderer.info.render.calls` beim Rundgang-Skript protokollieren.

### Gaps
- Keine aktuellen (2025/26) Benchmarks speziell für Three.js auf Mittelklasse-Android oder älteren iPads gefunden.
