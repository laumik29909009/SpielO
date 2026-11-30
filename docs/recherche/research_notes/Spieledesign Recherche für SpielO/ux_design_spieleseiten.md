# UI/UX design patterns for multiplayer game websites (lobby, joining, avatars, results, tablet layout, accessibility), as of 2025–2026

Method note: the session's network allowed only WebSearch. WebFetch to gameaccessibilityguidelines.com and builtin.com failed with DNS errors (host not on the allowlist), so the findings below come from search-result excerpts of primary pages (W3C, Microsoft Learn, Apple, Android Developers, Jackbox and Kahoot support, Baymard, web.dev, MDN). Claims marked "(snippet)" were not checked against the full page. Many product-specific sources (Among Us, skribbl.io, BGA) are fan wikis, forums or blogs.

## 1. Lobby and join flow (Jackbox, Kahoot, Gartic Phone, BGA, skribbl.io, Among Us): what reduces friction?

### Takeaway
The current pattern is a large short code on the shared screen, a QR code that opens the join page with the code already filled in, a direct link, and only a nickname to enter. Nothing to install and no account. The host alone controls settings and Start, and settings are locked once play begins. The player list fills up live in the lobby.

### Cited Findings
- Jackbox: the host screen shows a four-letter room code. Players open jackbox.tv on their phone, enter the code and a name, and press Play. Phones are the controllers, so guests do not need to own the game or install an app. — [Jackbox How to Play](https://www.jackboxgames.com/how-to-play); [Jackbox: play remotely](https://jackboxgames.com/how-to-play-jackbox-games-with-friends-and-family-remotely/)
- Newer Jackbox releases show a QR code on the game screen. Scanning it opens jackbox.tv with the room code already filled in. — search summary of [Jackbox How to](https://www.jackboxgames.com/how-to) and the [Netflix Jackbox Party Essentials FAQ](https://games-netflix.helpshift.com/hc/en/57-the-jackbox-party-essentials/faq/1863-how-do-i-find-the-jackbox-party-essentials-on-netflix) (snippet)
- The most common join failure is "invalid room code", usually a typo. — search summary (low-quality SEO sources, treat as anecdotal) (snippet)
- Jackbox cut its games down to as little friction as possible and hired a UX-trained "advocate" for the phone controller. — [Built In: design principles of Jackbox](https://builtin.com/media-gaming/jackbox-games-design-party-pack) (snippet; the page could not be fetched)
- For streaming, Jackbox can hide the room code (setting since Party Pack 8), so the code can go privately to chosen players. — [Jackbox PP8 streaming/moderation/accessibility](https://www.jackboxgames.com/streaming-moderation-accessibility-features-jackbox-party-pack-eight/)
- Kahoot: the host creates a game PIN plus a QR code. The QR code can be enlarged for scanning. Clicking the PIN copies a direct link that takes players straight into the game without typing the PIN. PIN and QR stay valid for up to 8 hours. — [Kahoot: How to host a live kahoot](https://support.kahoot.com/hc/articles/360039422694); [Kahoot: find PIN](https://support.kahoot.com/hc/en-us/articles/360000109048)
- Kahoot: the PIN sits at the top centre of the lobby, the lobby fills as players join, and the host presses Start. The host's gear menu covers player identifier, characters (avatars) and lobby music. Optional "2-Step Join": players must repeat a tile pattern shown on the host screen (protects against strangers). — [Kahoot support](https://support.kahoot.com/hc/articles/360039422694); [Kahoot join](https://support.kahoot.com/hc/articles/360039890713) (snippet)
- Gartic Phone: the host clicks "New Room" and immediately gets an invite link. Settings must be fixed before the start and cannot be changed mid-game. Moderation lives in Custom Settings; switching it on creates a new invite link and invalidates the old one (secondary source, unverified). — [Gartic Medium: customize match](https://medium.com/gartic/unlocking-gartic-phone-how-to-fully-customize-your-gartic-phone-match-3c3d67f418de); [Gartic Medium: play safely](https://medium.com/gartic/playing-gartic-phone-safely-essential-tips-for-gamers-and-streamers-ac642a10dc02); [helloroam guide](https://www.helloroam.com/blog/gartic-phone-how-to-play-all-game-modes-and-hosting-tips)
- skribbl.io: "Create Private Room" on the start page, invite link at the bottom of the screen. The room size is reported inconsistently as up to 12 or 2–20 players. The only identity input is a name (plus a simple avatar, not verified). — [progameguides](https://progameguides.com/skribbl/what-is-skribbl-io-how-to-play-it); [mytour](https://mytour.vn/en/blog/kinh-nghiem-hay/how-to-create-a-private-room-in-skribblio-mytour.html) (sources conflict)
- Among Us: only the host changes settings, and only in the lobby (opened through a laptop object in the lobby room). A button next to the room code shows and toggles Public/Private; rooms are private by default. The code sits at the bottom of the screen. Players change their appearance in the lobby while they wait. — [Among Us Wiki: Host](https://among-us.fandom.com/wiki/Host); [alphr: change settings](https://www.alphr.com/change-setting-among-us/); [nerdschalk](https://nerdschalk.com/among-us-play-with-friends/) (fan and blog sources)
- Board Game Arena: solo games can be found on the Games page with the filter "Number of players: Solo". — [BGA FAQ](https://boardgamearena.com/faq)

### Inferences
- For SpielO (PC shared screen first): show the 4-letter code very large plus a QR code (scanning lands directly in the room with the code filled in) and a "copy link" button. The code is the only thing a phone guest has to read off the screen, so it should be readable from a sofa distance, and the alphabet should avoid confusable letters (O/0, I/1/L) to reduce typos (the most common Jackbox error).
- Join = name only (pre-filled from localStorage) → immediately in the lobby. Avatar choice is optional and can happen while waiting, the way Among Us lets players dress up in the lobby.
- Host controls (choose game, settings, Start) belong only to the host; everyone else sees the settings read-only. Lock them on Start (Gartic, Among Us).
- Optional for streamers: a "hide code" toggle (Jackbox) and "kick / lock room".
- A ready state is not mandatory in the products examined: Kahoot and Jackbox start when the host presses Start. "Ready" mainly helps when players need setup time (avatar, team choice).

### Gaps
- No primary source (fetchable) for the exact screen layouts of the Jackbox/Kahoot lobbies (positions of player list and Start button); only the PIN "top centre" is documented.
- No data on conversion rates of QR vs. code vs. link (the percentages found came from dubious sources and were left out).
- skribbl.io and Gartic Phone avatar details not verified.

## 2. Game library / catalog UX (filters, search, cards, recently played)

### Takeaway
For only 17 games, a few clearly visible filter chips (player count, duration, genre) plus a visible overview of active filters and a "recently played" shelf matter more than full search. Steam's shelf-based library with dynamic collections is the most relevant pattern for "boxes on shelves".

### Cited Findings
- Baymard: an overview of applied filters makes finding products faster and helps orientation, yet 28% of sites don't provide one. Without it, users can get a wrong picture of how large the catalog is. — [Baymard: How to design applied filters](https://baymard.com/research-articles/how-to-design-applied-filters) (updated 13 May 2026)
- Baymard: keep active filters visible while browsing (20% of sites fail at this). On mobile, show them as removable chips in a horizontal list or stacked above the results. — [Baymard: applied filters](https://baymard.com/research-articles/how-to-design-applied-filters); [Baymard: filter UI](https://baymard.com/learn/ecommerce-filter-ui)
- Baymard: filter state must survive a visit to the detail page and the way back, otherwise users have to filter again. — [Baymard: filter UI](https://baymard.com/blog/ecommerce-filter-ui) (snippet)
- Baymard: offer filters for the attributes shown in the list itself. — [Baymard: have filters for list item info](https://baymard.com/research-articles/have-filters-for-list-item-info) (title only)
- Steam library (redesign 2019, flag as older): home view made of customizable "shelves"; collections can sit on the page as shelves, sorted e.g. by playtime or release date. "Dynamic collections" are filter or tag based and take in new games automatically. Filters cover genre, player count and controller support. Criticism: tags combine only with AND (no OR, no exclusion). — [PC Gamer](https://www.pcgamer.com/steam-library-redesign-date-preview); [PC Gamer: control your collection](https://pcgamer.com/steam-finally-lets-you-take-control-of-your-game-collection-but-needs-more-options); [Steam library update](https://store.steampowered.com/libraryupdate)
- BGA: player count (incl. "Solo") is a filter. Complexity/luck/strategy filters have been requested by users (bug report #46404); whether they exist is not confirmed. Duration is shown only on the game page (speed slider plus estimate, hover or tap for details). There is also a "Popular" list. — [BGA FAQ](https://boardgamearena.com/faq); [BGA bug #46404](https://da.boardgamearena.com/bug?id=46404); [BGA forum](https://forum.boardgamearena.com/viewtopic.php?p=246953)

### Inferences
- SpielO with 17 games: shelves ("Zuletzt gespielt", "Für viele Spieler", "Quiz", "Brett & Strategie", "Schnell (unter 10 Min.)") as fixed dynamic collections. Above them, chips for player count (e.g. the current number in the room is pre-selected: "passt für 5"), duration, genre. Active chips are always visible and removable with ×.
- Boxes should show player count range and duration directly on the cover, because that is what the filters use (Baymard: filter what the list shows). Games that do not fit the current room size should be dimmed with a reason ("ab 3 Spielern") rather than hidden, so the catalog does not look smaller than it is.
- Store "recently played" in localStorage (per device) and show it as the first shelf.
- Search is only worthwhile above roughly 30 games (own estimate, not sourced).

### Gaps
- No current source on the Nintendo eShop or Xbox library UI found (search results were limited to Steam).
- No NN/g article found on catalog cards specifically for games.

## 3. Avatars and player identity

### Takeaway
Party games keep identity creation in a few seconds: name plus one quick choice (colour/character, or a quick self-drawing in Drawful). It happens while waiting in the lobby and never blocks joining. Cosmetics in Among Us are optional and changeable in the lobby.

### Cited Findings
- Drawful 2: after the room code and a name (max. 12 characters), players draw themselves on the phone, and the drawing is their avatar for the game. — [Steam community, developer post 2016](https://steamcommunity.com/app/442070/discussions/0/358415206096198643?ctp=3) (older source)
- Kahoot: the host can switch "characters" (avatars) on or off in the game settings, alongside the player identifier and lobby music. — [Kahoot support](https://support.kahoot.com/hc/articles/360039422694) (snippet)
- Among Us: players customize their appearance in the lobby while waiting. Cosmetics are earned or bought through the "Cosmicube" (battle pass system). — [Among Us Wiki: Host](https://among-us.fandom.com/wiki/Host); [TechRadar](https://techradar.com/gaming/you-can-finally-dress-your-among-us-impostor-like-sans-from-undertale-thanks-to-this-huge-indie-crossover-event)

### Inferences
- SpielO: avatar = emoji or figure + colour as a default that is assigned automatically (no two players with the same colour). Changeable with one tap in the lobby, stored in localStorage. An "editor" with layers (hat, face, colour) only as an optional extra; never a step that blocks joining.
- A drawn avatar (Drawful style) fits SpielO's drawing-free games poorly and is slow on PC with a mouse; a small preset grid is faster.
- Avatars must not carry information through colour alone (see section 6): colour + shape/emoji + name.
- Casino rule (no real money) also means: no cosmetics for sale; at most unlockable through play.

### Gaps
- No primary source on Jackbox's avatar system in newer packs or on Kahoot's avatar picker UI.
- No study found on how long avatar creation may take before it costs players.

## 4. Results, podium and winner screens

### Takeaway
There is little hard research. The design advice: celebrate clearly, make the outcome understandable at a glance, keep animations short, and give the others something too (stats, awards, a smaller secondary podium) instead of only showing the winner. Then offer "play again" without detours.

### Cited Findings
- A results screen should celebrate the accomplishment, show clearly how the player did, and send them off satisfied, not a dry data dump or an anticlimax. — [bugnet: how to design a results/victory screen](https://bugnet.io/blog/how-to-design-a-results-or-victory-screen) (developer blog)
- Visually separate winner and loser screens (brighter/darker); keep animations short (often under 0.5 s). — [Studyraid](https://app.studyraid.com/en/read/98838/4441472/designing-the-winner-and-eliminated-screens) (tutorial source, weak)
- Players suggested a smaller secondary podium for the losing team, with clear labels. — [PlayHive forum](https://forum.playhive.com/t/show-3-other-podiums-for-the-opposing-team/87261) (community feedback)
- Kahoot users asked in the community forum for a stronger podium celebration (sign that the podium moment matters). — [Kahoot community: Podium Celebration](https://support.kahoot.com/hc/en-us/community/posts/40636423376147-Podium-Celebration) (snippet)
- The impact of post-game screens (Overwatch, Rocket League) on player behaviour has not been tested; more tests are needed. — [Game Developer: how post-game screens keep us playing](https://gamedeveloper.com/design/how-post-game-screens-keep-us-playing-or-don-t-)

### Inferences
- SpielO podium: top 3 on a podium, everyone else in a list below, with a fun stat or award per player ("Mutigste Schätzung", "Knapp daneben", "Meiste Treffer") so last place also gets a moment. Bots are marked as bots.
- Make the reveal short and skippable (host), offer "Nochmal" (same settings) and "Anderes Spiel" right away; respect reduced motion (confetti off).
- On a shared screen the podium is the focus; on phones a personal line ("Du: Platz 4, +120") is enough.

### Gaps
- No empirical study found on how losers in party games experience end screens.

## 5. Responsive layout for tablets (breakpoints, container queries, touch targets, hover)

### Takeaway
2025–2026: media queries for page layout and container queries (Baseline "widely available" since August 2025) for components such as game boxes, player list and settings panel. Breakpoints can follow the Material window size classes (600/840/1200 px). Touch targets: WCAG 2.2 AA minimum 24×24 CSS px, but 44 pt (Apple) / 48 dp (Android) are the practical goal for touch. Hover only as an extra, never the only way to reach something.

### Cited Findings
- Container queries: supported in all major engines since 2023, Baseline "Widely available" since 14 Aug 2025. Components adapt to the space of their container instead of the viewport. Style queries (on custom properties) became Baseline "newly available" in May 2026. — [web-features: container queries](https://web-platform-dx.github.io/web-features-explorer/features/container-queries); [web.dev Baseline digest Aug 2025](https://web.dev/blog/baseline-digest-aug-2025); [web.dev Baseline digest May 2026](https://web.dev/blog/baseline-digest-may-2026.md.txt); [web.dev: Baseline in action – container queries](https://web.dev/articles/baseline-in-action-container-queries.md.txt)
- Window size classes (Android / Material 3): width compact < 600 dp, medium 600–839 dp, expanded 840–1199 dp, large 1200–1599 dp, extra-large ≥ 1600 dp; height compact < 480, medium 480–899, expanded ≥ 900. Width matters more than height. The class can change at runtime (resizing, rotation). — [Android: window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/window-size-classes); [Android: use window size classes](https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes)
- WCAG 2.2 SC 2.5.8 Target Size (Minimum), level AA: targets at least 24×24 CSS px, or a 24 px circle around the target centre does not overlap any other target; inline text links are exempt. WCAG 2.2 has been a W3C Recommendation since 5 Oct 2023. SC 2.5.5 (AAA) asks for 44×44 CSS px. — [W3C Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html); [W3C What's new in 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/); [Smashing Magazine 2024](https://smashingmagazine.com/2024/07/getting-bottom-minimum-wcag-conformant-interactive-element-size/)
- Apple: controls at least 44 × 44 points so they can be tapped reliably with a finger. Apple points are not CSS pt. — [Apple Developer: design tips](https://developer.apple.com/design/tips); [W3C wiki: Proposed SC Target Size](https://www.w3.org/WAI/GL/mobile-a11y-tf/wiki/Proposed_SC_Target_Size)
- Android: minimum touch target 48 × 48 dp. — quoted in the search summary of [specification.website: touch target size](https://specification.website/spec/accessibility/touch-target-size/) (secondary source; Material page not fetched)
- `@media (hover: hover)` reports only the primary input; `pointer: coarse/fine` reports precision; `any-hover`/`any-pointer` cover all inputs. A common pattern is `(hover: hover) and (pointer: fine)` for hover effects. On touch, `:hover` "sticks" after a tap. — [MDN: pointer](https://developer.mozilla.org/docs/Web/CSS/@media/pointer); [Smashing: hover and pointer media queries (2022)](https://smashingmagazine.com/2022/03/guide-hover-pointer-media-queries); [web.dev Learn Design: Interaction](https://web.dev/learn/design/interaction)
- WebKit note: authors should not judge touch suitability by `pointer: coarse` alone and should also consider `any-pointer` (mixed devices such as touch laptops and iPads with keyboards). — [WebKit Bugzilla 209292](https://bugs.webkit.org/show_bug.cgi?id=209292)

### Inferences
- Breakpoints for SpielO (CSS px ≈ dp): < 600 phone (1 column), 600–839 iPad portrait (2 columns: player list next to game/settings, or game boxes in a 3-column grid), 840–1199 iPad landscape / small laptop (lobby in 3 areas: players | game | settings/chat), ≥ 1200 PC shared screen (larger type, code + QR permanently visible). iPad portrait at 768/810/820 px falls into "medium", landscape at 1024–1180 into "expanded".
- Build game boxes, player cards and the settings panel with `container-type: inline-size` so that the same box works on a shelf, in the sidebar and on the phone.
- Touch targets: at least 44 px for all game controls (cards, fields, buttons); 24 px only for secondary icons with spacing.
- Hover previews (e.g. a box "opens" on hover) only inside `@media (hover: hover) and (pointer: fine)`; on touch, the first tap opens the details (no sticky hover). Information that appears on hover (player count, duration) must be visible without hover.
- Handle orientation changes on the iPad via width classes, not via `orientation`, because split view/Stage Manager changes the width.

### Gaps
- Material 3 touch target page (48 dp) and the Apple HIG layout page not fetched directly.
- No source on shared-screen "TV/10-foot" type sizes for browser games (Jackbox-style big screen) found.

## 6. Game accessibility (GAG, Xbox XAG, WCAG 2.2)

### Takeaway
For a turn-based party site, the important points are: never convey information by colour alone; readable default text size with contrast choice; adjustable or switchable timers (WCAG 2.2.1, XAG 116, Jackbox's "extended timers"/"no timer"); turning off motion, blinking and confetti (XAG 117, reduced motion); and for screen readers a permanent `aria-live="polite"` region for turns and results, plus labelled fields.

### Cited Findings
- Game Accessibility Guidelines (Basic): "Ensure no essential information is conveyed by a fixed colour alone"; easily readable default font size with simple text formatting; "Provide a choice of text colour, low/high contrast choice as a minimum"; precise timing should not be essential (alternatives such as acting while paused or a skip mechanism). — [Game Accessibility Guidelines – Basic](https://gameaccessibilityguidelines.com/basic/); [GAG start page](https://gameaccessibilityguidelines.com/) (snippets; the site could not be fetched directly)
- Contrast: normal text at least 4.5:1, large text at least 3:1 (WCAG values, quoted by Unity). — [Unity: accessibility basics](https://unity.com/blog/video-game-accessibility-basics)
- XAG (current version v3.2, 8 June 2023): XAG 101 text display (readability incl. low vision: font size, line spacing, colour, customization); XAG 102 contrast; XAG 103 additional channels for visual and audio cues; XAG 104 subtitles/captions (larger default size for captions recommended); XAG 116 time limits (only when essential and unavoidable, adjustable in settings); XAG 117 "visual distractions and motion settings" (players can pause/stop scrolling, blinking, auto-updating content; renamed in 3.2); XAG 120 communication experiences. — [Microsoft Learn: Xbox Accessibility Guidelines](https://learn.microsoft.com/en-us/gaming/accessibility/guidelines); [XAG 116](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/116); [XAG 102](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102); [XAG 103](https://learn.microsoft.com/en-gb/gaming/accessibility/xbox-accessibility-guidelines/103); [XAG version history](https://learn.microsoft.com/ar-sa/xbox/accessibility/xag-version-history) (the 2023 version is the most recent found; flag as possibly outdated)
- WCAG 2.2 SC 2.2.1 Timing Adjustable (A): for every time limit, users must be able to turn it off, adjust it or extend it; exceptions for real-time events, essential limits and limits over 20 hours. Moving/scrolling content also implicitly creates a time limit for reading. — [W3C Understanding 2.2.1 (WCAG 2.2)](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html)
- Jackbox in practice: "Extended timers" in almost all games since Party Pack 2 (helps players who need more time to hear/read prompts, not only for stream delay); Party Pack 8 adds a "No Timer" option. Family filter, manual moderation (since PP7), profanity filter (None/Moderate/Strict), subtitles and motion sensitivity settings; from PP8–10 some settings can be changed after the room is created. — [Jackbox: accessibility features PP10](https://jackboxgames.com/blog/accessibility-features-in-the-jackbox-party-pack-10); [Jackbox PP8 features](https://jackboxgames.com/streaming-moderation-accessibility-features-jackbox-party-pack-eight); [Jackbox support: accessibility features](https://support.jackboxgames.com/hc/en-us/articles/15794801592855-What-accessibility-features-are-available-in-your-games); [Jackbox support: screen readers](https://support.jackboxgames.com/hc/en-us/articles/15794836346775-Which-games-or-packs-work-best-with-screen-readers)
- Screen readers in browser games: the `aria-live` region must already be in the DOM before its content changes; `polite` for normal moves/turns, `assertive` only for urgent events; per-cell `aria-label` (e.g. coordinates) or `aria-describedby` with the game state; announce turn and outcome. Pitfalls: own game sounds overlap with the screen reader; focus control in custom UIs is hard. Lichess "blind mode" as a reference with live move announcements. — [LogRocket: rich accessible JS interfaces](https://blog.logrocket.com/build-rich-accessible-javascript-interfaces); [Scrimba docs: accessibility](https://docs.scrimba.com/react/accessibility); [GitHub: accessible tic-tac-toe](https://github.com/lchen7809/ttt); [Lichess blind mode changelog](https://lichess.org/page/blind-mode-changelog); [ARIA for Web Games (Substack, Nov 2024)](https://ianeress.substack.com/p/aria-for-web-games-november-13-2024)

### Inferences
- SpielO checklist:
  1. Player colours always with a second channel (emoji/symbol/name, pattern on game pieces); check colour-blind safe palettes.
  2. Host setting "Zeitlimit: normal / lang / aus" for all timer games (via the existing `tempo.js`/`tf(raum)`), labelled as an accessibility option. Exception: real-time games (Schlangengrube) as an "essential" timing case under WCAG 2.2.1.
  3. Respect `prefers-reduced-motion` plus a separate switch on the page (confetti, shaking, 3D camera moves, blinking turn markers), per XAG 117.
  4. Font size switch (normal/large) and high-contrast option; at least 4.5:1 for text.
  5. A hidden `aria-live="polite"` region in the game frame: "Du bist dran", "Lena hat 3 gewürfelt", "Runde vorbei: …"; announcing the existing ticker announcements (Ansage-Ticker) there too would be cheap.
  6. Game fields as `<button>` with `aria-label`; keyboard operability for turn-based games (Kreuz & Quiz, Schiffe versenken, Quizwand).
  7. Sound effects must not be the only cue (XAG 103); music off is already possible (`musikAus`).

### Gaps
- gameaccessibilityguidelines.com and the individual XAG pages could not be fetched in full (network allowlist); the exact guideline texts and levels (Basic/Intermediate/Advanced) beyond the snippets above are missing.
- WCAG 2.3.3 Animation from Interactions (AAA) and `prefers-reduced-motion` came up in no search result with a primary source; MDN/W3C pages should be added.
- No source found on whether XAG had a version after 3.2 (2023) by 2026.
