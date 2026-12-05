# Recon TikTok

Ergebnisse der Erkundung echter Seiten. Jede Zeile hat ein Prüfdatum; bei Website-Updates hier nachtragen und `web/src/platforms/tiktok.config.ts` anpassen.

## 05.12.2026 – Chrome (Desktop-UA, schmales Fenster ~720 px, eingeloggt)

> Achtung: Desktop-User-Agent. Die mobile Website auf dem iPhone (Safari-UA) kann ein anderes Markup liefern – auf dem Gerät gegenprüfen (Testmatrix).

### Navigation (`data-e2e`)

| Ziel | Selektor | Pfad |
|---|---|---|
| Für dich | `[data-e2e="nav-foryou"]` | `/` |
| Explore | `[data-e2e="nav-explore"]` | `/explore` |
| Folge ich | `[data-e2e="nav-following"]` | `/following` |
| Freunde | `[data-e2e="nav-friends"]` | `/friends` |
| **Kurzdramen** (neu) | `[data-e2e="nav-short-drama"]` | `/shortdrama` → als Explore-Feature gesperrt |
| LIVE | `[data-e2e="nav-live"]` | `/live` |
| Nachrichten | `[data-e2e="nav-messages"]` | `/messages` |
| Suche | `[data-e2e="nav-search"]`, `[data-e2e="search-user-input"]` | `/search?q=` |

### Feed und Video-Seite

- Für-dich-Feed: Scroll-Container `#column-list-container` (`overflow-y: scroll`, `scroll-snap-type: y mandatory`), Kinder `<article data-e2e="recommend-list-item-container" id="one-column-item-N" data-scroll-index>`.
- **Die Video-Seite `/@user/video/<id>` nutzt denselben Container** (14 Artikel geladen). Der erste Artikel ist das geöffnete Video, danach folgen Empfehlungen.
- **Beim Wischen ändert TikTok die URL per `replaceState`** (`history.length` bleibt gleich). Konsequenz: Rücksprung über `location.replace(<erlaubtes Video>)`. Zusätzlich sperrt `playerLock` den Container und blendet alle Artikel nach dem ersten aus.
- Aufruf mit numerischer Autoren-ID (`/@7102003020153717765/video/…`) wird per `replaceState` auf den Benutzernamen umgeschrieben. Die Medien-ID bleibt gleich, deshalb erkennt die Policy das als „same-media“.
- Pfeil-Buttons: `[data-e2e="feed-navigation-prev"]`, `[data-e2e="feed-navigation-next"]`.
- `window.navigation` (Navigation API) ist im Seitenkontext vorhanden (Chrome).

### Suche

- `/search?q=katze`: `[data-e2e="search_top-item-list"]` mit direkten `div`-Kindern (je 1 Treffer, `[data-e2e="search_top-item"]` darin). 15 initial geladen, lädt beim Scrollen nach. Das Limit per `:nth-child(n+25)` passt.

### Nachrichten

- `/messages` funktioniert in der Desktop-Ansicht: `dm-new-conversation-list`, `dm-new-conversation-item`, `dm-new-chatbox`. Geteilte Videos erscheinen als Links `a[href*="/video/"]`.
- Auf dem iPhone noch offen: Geht `/messages` mit Safari-UA, oder nur mit „Desktop-Website anfordern“?

### App-Banner

- In der Desktop-Ansicht keine App-Prompts gefunden. Mobile-Selektoren in `appPrompts` sind Hypothesen → auf dem iPhone prüfen.

## 05.12.2026 – mobile Website (Handy-UA, nicht eingeloggt) + iPhone-16-Simulator

> Die mobile Website hat **andere `data-e2e`-Werte** als die Desktop-Ansicht. Beide Varianten stehen in `tiktok.config.ts`.

| Element | Selektor | Ziel / Wirkung |
|---|---|---|
| Untere Leiste: Home | `a[data-e2e="home-icon"]` | `/` → tiktok.com mit ausgeblendetem Feed |
| Entdecken | `a[data-e2e="discover-icon"]` | `/discover` → ausgeblendet (`tt_explore`) |
| „+“ | `div[data-e2e="open-titok-icon"]` | öffnet die App → ausgeblendet (`appPrompts`) |
| Posteingang | `a[data-e2e="dm-icon"]` | `/inbox` |
| Profil | `a[data-e2e="profile-icon"]` | `/profile` (ohne Benutzernamen) |
| App-Popup im Feed | `[data-e2e="fyp-launch-popup"]`, `section[data-e2e="bottom-cta-container"]` | ausgeblendet (`appPrompts`) |
| Feed/Player | `video-card`, `video-slide-active`, `video-slide-N`, `view-nav-arrow` | `view-nav-arrow` im `playerLock` ausgeblendet. Scroll-Container mobil noch offen |

- `/explore` leitet mobil auf `/foryou?lang=de-DE` um (beides gesperrt).
- `/search?q=…` zeigt mobil ohne Login nur „Vielleicht gefällt dir“ / „Letzte Suchen“, keine Treffer. Das Absenden öffnet einen App-Link. **Mit Login auf dem iPhone prüfen.**
- `/tag/…` mobil: Kopf `challenge-header`, Raster wurde wegen CAPTCHA nicht erreicht.
- Im Simulator bestätigt (damals mit Erweiterungs-Startseite, inzwischen ersetzt durch Ausblenden): „Entdecken“ und „+“ unsichtbar.

### App-Öffnen-Dialog auf Profilen (mobil, nicht eingeloggt)

- „TikTok ist bei TikTok – TikTok öffnen / Jetzt nicht“: Overlay `div` > `div.app-launch-dialog-polyfill` > … > `[data-e2e="bottom-cta-container"]`.
- „TikTok öffnen“ ist ein Link auf `https://app-va.tiktokv.com/redirect/?redirect_url=snssdk1233://…` (Fallback über `/download-link/…` → App Store).
- Am Ende des Profil-Rasters: „Genieße das vollständige App-Erlebnis“ + „TikTok öffnen“. Im Simulator: Dialog ausgeblendet, Tipp auf den Knopf am Rasterende wird verschluckt.
- **Nicht eingeloggt** öffnen auch die Video-Kacheln eines Profils die App (`snssdk…`). Eingeloggt öffnen sie das Video im Web – deshalb nicht blockiert.

## 05.12.2026 – Mobile Website lenkt in die App (Linker-Strategie)

- Das SSR-HTML enthält `webapp.linker-strategy` mit Wrappern (`wrapper_video`, `wrapper_user`, `wrapper_search`, `wrapper_challenge`, …). Sie öffnen `snssdk1233://…` mit Fallback `https://www.tiktok.com/download-link/…` (App Store). Das ist serverseitig gewollt und per CSS nicht zu reparieren.
- Video-Kacheln (Profil, Suche, Hashtag) haben **kein `href`**. Ein „direkt öffnen“-Umweg ist deshalb nicht möglich (getestet und wieder entfernt).
- `/search?q=` zeigt mobil nur Vorschläge. `/search/user?q=` funktioniert, Nutzertreffer sind normale Links. (Die frühere Erweiterungs-Startseite nutzte das für eine Personensuche; sie ist entfernt.)
- Weitere App-Dialoge: `#app-launch-skeleton` > `DivContainer` > [`DivMask` (Inline-Hintergrund), `.app-launch-dialog-polyfill`], Bottom-Sheets `div > [.tt-sheet__mask, .tt-sheet__container]`, auf Video-Seiten `.tux-base-dialog` mit `[data-e2e="launch-popup-open"]` bzw. `[data-e2e="returning-popup-open"]`.

## 05.12.2026 – Desktop-Website auf dem iPhone (Safari „Desktop-Website anfordern“)

- Safari schickt dann einen Mac-UA, rendert aber mit `width=device-width` auf 393 px. Erkennung in `core/device.ts`: Mac-UA + `maxTouchPoints > 1` + kürzere Bildschirmseite < 600.
- Fast alles funktioniert im Web (Videos, Suche, Hashtags, Nachrichten), nur das Layout ist für Desktop gebaut. Einstellung `tiktok.phoneLayout` (Standard an) spielt `phoneLayout`-CSS ein.
- DOM wird nur im Client gerendert. Container ohne `data-e2e` tragen Emotion-Klassen mit lesbarem Namen (`css-<hash>-DivSideNavContainer e…`). Wir matchen nur das Namens-Suffix (`cls()` in der Config), nie den Hash.
- **Seitenleiste:** `DivSideNavPlaceholderContainer > DivSideNavContainer` > `DivFixedContentContainer` (Logo, `button[data-e2e=nav-search]`), `DivScrollingContentContainer > DivMainNavContainer` (`a[data-e2e=nav-*]` in `StyledTUXTooltip`-Wrappern, LIVE in `DivLiveNavWrapper`, `button[data-e2e=nav-more-menu]`), `SubMainNavContentContainer`, `SubMainNavFooterContainer`. → wird zur unteren Tab-Leiste.
- **Video-Seite:** `#main-content-video_detail > DivVideoDetailContainer > DivContentContainer` > `DivLeftContainer > #column-list-container > article[data-e2e=recommend-list-item-container] > DivContentFlexLayout > [section[data-e2e=feed-video], SectionActionBarContainer]` und `DivVideoListTabBarWrapper` (Kommentare, „Creator*innen-Videos“). Rechts oben `#fixed-top-container > #top-right-action-bar`.
- **Video-Overlay** (aus Profil geöffnet): fixes `div` ohne Klassennamen > [Videospalte mit `button[data-e2e=browse-close]`, `arrow-left/right`, `[data-e2e=browse-video]`; `DivContentContainer` mit Infos und Kommentaren]. → Video oben (74svh), Infos/Kommentare darunter scrollbar. Im Simulator bestätigt.
- **Profil:** `#main-content-others_homepage > DivShareLayoutContentV2` > `CreatorPageHeader` (Avatar 172 px, `CreatorPageHeaderShareContainer`), `DivShareLayoutMain` (`DivFeedTabWrapper`, `#user-post-item-list` mit `[data-e2e=user-post-item]`). → 3-spaltiges Raster. Im Simulator bestätigt.
- **Suche:** `main#grid-main > #main-content-general_search.DivSearchBodyContainer`. Ohne Login „Es ist etwas schiefgelaufen“ – mit Login auf dem iPhone prüfen.
- Ohne Login blendet die Video-Seite beim Wischen/Antippen eine Login-Wand ein (normales TikTok-Verhalten, nicht bearbeitet).
- **Startseite `/`:** `main#main-content-homepage_hot.DivMainContainer > #column-list-container.DivColumnListContainer > article#one-column-item-N[data-e2e=recommend-list-item-container]`, daneben `aside.AsideOneColumnSidebar > DivFeedNavigationContainer` (Pfeile). → `feedHidden`.
- **Such-Schublade:** `button[data-e2e=nav-search]` öffnet `DivSideNavContainer > [DivDrawerMask (Vollbild), DivDrawerContainer (fixed, left 72px, 320 px breit)]` > `DivSearchContainer > DivSearchFormContainer > form[data-e2e=search-box] > input[data-e2e=search-user-input]`, dazu `DivDrawerCloseButtonContainer`. „Mehr“ nutzt dieselbe Schublade. Geschlossen ist die Schublade nicht im DOM. → Handy-Layout: Vollbild über der Tab-Leiste.
- Zweites, verstecktes Suchfeld im alten Kopf `#app-header` (0×0), ignorieren.
- `#top-right-action-bar` (ohne Login): Münzen (`#top-right-get-coins-button`), ein weiterer Knopf, Anmelden. → Nur Münzen ausgeblendet.
- **Nachrichten** (`/messages`): ohne Login nicht einsehbar. Handy-Layout rät Komponentennamen (`DivConversationListContainer`, `DivChatBox` u. a., siehe `DM_LIST`/`DM_CHAT` in der Config) und `[data-e2e="chat-list-item"]`. **Mit Web Inspector auf dem iPhone prüfen und Namen nachtragen.**

## Offen (auf dem iPhone mit Web Inspector prüfen)

- [ ] Mobile Markup der Video-Seite: gleicher `#column-list-container`?
- [ ] App-Prompt-Sheets: `role`/`data-e2e`/`href`
- [ ] `/messages` mit Safari-UA (mobil heißt der Einstieg `/inbox`)
- [ ] Mobile Video-Seite: Scroll-Container für `playerLock`, Wisch-URL (replace/push?)
- [ ] Mobile Suche mit Login: Gibt es Treffer? Raster-Selektor für `gridLimit`
- [ ] Kommt die Navigation API in der isolierten Welt an? (Debug-Modus: `[sb] init … navigationApi: true/false`)
- [ ] Desktop-Website mit Login: Suche, `/messages`, Video-Seite (Kommentare erreichbar? Wischen gesperrt?), Lücken im Handy-Layout
