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
| Untere Leiste: Home | `a[data-e2e="home-icon"]` | `/` → Erweiterungs-Startseite (bleibt sichtbar, dient als „Start“) |
| Entdecken | `a[data-e2e="discover-icon"]` | `/discover` → ausgeblendet (`tt_explore`) |
| „+“ | `div[data-e2e="open-titok-icon"]` | öffnet die App → ausgeblendet (`appPrompts`) |
| Posteingang | `a[data-e2e="dm-icon"]` | `/inbox` |
| Profil | `a[data-e2e="profile-icon"]` | `/profile` (ohne Benutzernamen) |
| App-Popup im Feed | `[data-e2e="fyp-launch-popup"]`, `section[data-e2e="bottom-cta-container"]` | ausgeblendet (`appPrompts`) |
| Feed/Player | `video-card`, `video-slide-active`, `video-slide-N`, `view-nav-arrow` | `view-nav-arrow` im `playerLock` ausgeblendet. Scroll-Container mobil noch offen |

- `/explore` leitet mobil auf `/foryou?lang=de-DE` um (beides gesperrt).
- `/search?q=…` zeigt mobil ohne Login nur „Vielleicht gefällt dir“ / „Letzte Suchen“, keine Treffer. Das Absenden öffnet einen App-Link. **Mit Login auf dem iPhone prüfen.**
- `/tag/…` mobil: Kopf `challenge-header`, Raster wurde wegen CAPTCHA nicht erreicht.
- Im Simulator bestätigt: `/` → Startseite, Tipp auf „Home“ (SPA-Navigation) → Startseite, „Entdecken“ und „+“ unsichtbar.

### App-Öffnen-Dialog auf Profilen (mobil, nicht eingeloggt)

- „TikTok ist bei TikTok – TikTok öffnen / Jetzt nicht“: Overlay `div` > `div.app-launch-dialog-polyfill` > … > `[data-e2e="bottom-cta-container"]`.
- „TikTok öffnen“ ist ein Link auf `https://app-va.tiktokv.com/redirect/?redirect_url=snssdk1233://…` (Fallback über `/download-link/…` → App Store).
- Am Ende des Profil-Rasters: „Genieße das vollständige App-Erlebnis“ + „TikTok öffnen“. Im Simulator: Dialog ausgeblendet, Tipp auf den Knopf am Rasterende wird verschluckt.
- **Nicht eingeloggt** öffnen auch die Video-Kacheln eines Profils die App (`snssdk…`). Eingeloggt öffnen sie das Video im Web – deshalb nicht blockiert.

## Offen (auf dem iPhone mit Web Inspector prüfen)

- [ ] Mobile Markup der Video-Seite: gleicher `#column-list-container`?
- [ ] App-Prompt-Sheets: `role`/`data-e2e`/`href`
- [ ] `/messages` mit Safari-UA (mobil heißt der Einstieg `/inbox`)
- [ ] Mobile Video-Seite: Scroll-Container für `playerLock`, Wisch-URL (replace/push?)
- [ ] Mobile Suche mit Login: Gibt es Treffer? Raster-Selektor für `gridLimit`
- [ ] Kommt die Navigation API in der isolierten Welt an? (Debug-Modus: `[sb] init … navigationApi: true/false`)
