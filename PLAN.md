# PLAN – scroll-blocker (Arbeitstitel)

iOS-Safari-Web-Extension für instagram.com und tiktok.com: endlose Empfehlungs-Feeds weg, alles Soziale bleibt, mobile Website fühlt sich mehr nach App an.

Stand: 05.12.2026 · Xcode 26.3 · Bundle-ID `com.janickbraun.scrollblocker` · nur iPhone · Status: **Plan, wartet auf Freigabe**

---

## 1. Zusammenfassung des Ansatzes

**Grundidee: Ein Video ansehen ist erlaubt, wenn man es gezielt geöffnet hat. Von Video zu Video weiterwischen ist es nicht. Die einzige Ausnahme sind Profile.**

Wir versuchen nicht, jeden Feed einzeln zu erkennen und auszuschließen. Die Erweiterung setzt drei Regeln durch, die nicht von der Herkunft abhängen:

1. **Feed-Routen sind gesperrt.** Instagram `/reels/` und das Explore-Raster, TikTok „Für dich“, „Folge ich“, Explore und LIVE. Auf Instagram werden diese Einträge in der Navigation ausgeblendet. Ruft man eine gesperrte Route direkt auf, verlässt die Erweiterung sie: Instagram leitet auf die Startseite um, TikTok auf eine eigene Startseite der Erweiterung (siehe 3.2).
2. **Videos werden einzeln angezeigt.** Wenn man ein Video gezielt öffnet (aus einer DM, der Suche, dem Home-Feed oder per Link von außen), merkt sich die Erweiterung seine ID. Ein Wechsel auf eine *andere* Video-ID ohne vorherigen Tap auf einen Link gilt als Wischen und wird über die Browser-History rückgängig gemacht. Mit „Zurück“ landet man wieder dort, wo man herkam: im Chat oder in der Suche. **Ausnahme:** Wer ein Video von einem Profil aus öffnet, darf durch die Videos *dieses* Profils wischen.
3. **Kosmetik:** App-Banner, Bottom Sheets und Deep-Link-Buttons werden ausgeblendet. Dazu kommt CSS-Feinschliff (Zoom, Tap-Highlight, Overscroll, Safe Area).

**Leitlinie Unauffälligkeit (verbindlich, siehe 3.4):** Für Instagram und TikTok soll die Erweiterung so wenig wie technisch möglich erkennbar sein. Konkret heißt das:
- kein Code im Seitenkontext,
- keine Netzwerkanfragen,
- keine eigenen Elemente, Attribute oder Inline-Styles im DOM der Seite,
- Ausblenden ausschließlich über Stylesheets, die Safari als Nutzer-Stylesheets einspielt.

Von außen soll das aussehen wie ein Mensch, der bestimmte Bereiche nicht besucht und bestimmte Dinge nicht antippt.

Abgegrenzt nach Anforderung 3d: Die Erweiterung löst keine Likes, Follows oder Nachrichten aus, liest keine API-Antworten und fasst Login-, Checkpoint- und Challenge-Seiten nicht an. Telemetrie gibt es keine.

### Ergebnisse der Vorab-Recherche

| Frage | Ergebnis | Konsequenz |
|---|---|---|
| Laufen Erweiterungen in Home-Screen-Web-Apps (iOS 26 „Als Web-App öffnen“)? | **Nein.** Auf iOS lassen sich Erweiterungen für Web-Apps auf dem Home-Bildschirm nicht aktivieren. Seit iOS 26 öffnet sich jedes Lesezeichen auf dem Home-Bildschirm standardmäßig als Web-App. | Instagram und TikTok **nur in normalen Safari-Tabs** nutzen. Wer ein Home-Screen-Icon will, muss beim Hinzufügen **„Als Web-App öffnen“ ausschalten**. Das kommt in die Anleitung der Container-App. |
| Gibt es TikTok-DMs auf der mobilen Website? | Laut Quellen nur in der App bzw. auf der Desktop-Website (`/messages`). Ohne Login leitet `/messages` auf `/foryou` um. Eingeloggt ist das noch **auf dem Gerät zu bestätigen** (M0). | Vorschläge siehe 3.2 „TikTok-DMs“. |
| Navigation API in Safari? | Verfügbar seit **Safari 26.2**. Ob die `navigate`-Events auch in der isolierten Welt eines Content Scripts ankommen, ist für Safari nicht dokumentiert und wird **in M0 getestet**. | Primär die Navigation API, sonst Fallbacks (siehe 3.3). Patchen im Seitenkontext ist ausgeschlossen (3.4). |
| `declarativeNetRequest`-Redirects | In Safari 26.0 gibt es Fehlerberichte zu Redirect-Regeln, außerdem Probleme mit Prioritäten. | **Kein DNR.** Umleitungen laufen per Navigation aus dem Content Script bzw. per `tabs.update`. |
| Smart App Banner | Safari liest `apple-itunes-app` offenbar nur aus dem ersten HTML. Instagram liefert (ohne Login) gar kein `apple-itunes-app`, sondern nur `al:ios:*`-App-Links-Metas. | Ob überhaupt ein Banner kommt, prüfen wir in M0. Das Meta-Tag entfernen wir nicht, weil das eine sichtbare DOM-Änderung wäre (3.4). |
| Viewport (öffentliches HTML, iPhone-UA) | Instagram: `maximum-scale=1, viewport-fit=cover`. Das verhindert bereits Auto-Zoom, und die Seite ist selbst für Safe Areas verantwortlich. TikTok: nur `width=device-width,initial-scale=1`. Auto-Zoom bei Feldern unter 16px ist dort also wahrscheinlich. | TikTok-Zoom wird per CSS (Schriftgröße der Felder) gelöst, nicht über das Viewport-Meta (3.4). |

> Grenzen dieser Recherche: Eingeloggte Seiten kann ich von hier aus nicht ansehen, und das soll ich mit deinem Konto auch nicht. Alle Aussagen zu Routen und DOM im eingeloggten Zustand sind daher **Hypothesen**. Sie werden in M0 auf dem iPhone mit dem Web Inspector bestätigt und dann in die Konfigurationsdateien übernommen.

---

## 2. Projekt- und Dateistruktur

```
safari-scroll-blocker/
├── PLAN.md
├── README.md                      # Build, Installation aufs iPhone, Wartung der Selektoren
├── .gitignore
├── docs/
│   ├── recon-instagram.md         # Ergebnis M0: echte Routen/DOM-Merkmale mit Datum
│   ├── recon-tiktok.md
│   └── testmatrix.md              # Testfälle + letztes Prüfdatum je Fall
├── ScrollBlocker.xcodeproj
├── App/                           # SwiftUI-Container-App (iOS 26, nur iPhone)
│   ├── ScrollBlockerApp.swift
│   ├── OnboardingView.swift       # Anleitung: Erweiterung aktivieren, Websites erlauben, „Als Web-App“ aus
│   └── Assets.xcassets
├── Extension/                     # Safari-Web-Extension-Target
│   ├── SafariWebExtensionHandler.swift   # Standard-Stub, in v1 ohne Logik
│   ├── Info.plist
│   └── Resources/                 # ← Build-Output aus web/ (generiert, eingecheckt)
└── web/                           # Quellcode der Erweiterung (TypeScript)
    ├── package.json               # devDeps: typescript, esbuild – sonst nichts
    ├── tsconfig.json
    ├── build.mjs                  # esbuild: bündelt pro Entry eine IIFE, kopiert statische Dateien
    ├── static/
    │   ├── manifest.json
    │   ├── _locales/de/messages.json
    │   ├── icons/
    │   ├── popup.html
    │   └── start.html             # TikTok-Ersatz-Startseite (Erweiterungsseite, nicht im TikTok-DOM)
    ├── src/
    │   ├── platforms/
    │   │   ├── instagram.config.ts    # ★ ALLE IG-URL-Regeln, Selektoren, CSS-Bausteine
    │   │   ├── tiktok.config.ts       # ★ ALLE TT-URL-Regeln, Selektoren, CSS-Bausteine
    │   │   └── types.ts               # PlatformConfig, RouteKind, …
    │   ├── core/
    │   │   ├── route.ts           # URL → RouteKind + videoId + author (reine Funktionen, testbar)
    │   │   ├── nav-watcher.ts     # SPA-Navigation erkennen (Navigation API → Fallbacks)
    │   │   ├── intent.ts          # Tap-Absicht passiv mitlesen (Capture-Click, kein preventDefault)
    │   │   ├── nav-context.ts     # Herkunft + erlaubte Video-ID (Memory + storage.session)
    │   │   ├── policy.ts          # Entscheidung: allow / leave / revert
    │   │   ├── styles.ts          # fordert beim Background Stylesheet-Wechsel an (insertCSS/removeCSS)
    │   │   ├── settings.ts        # Defaults, Laden, onChanged, Pause-Logik
    │   │   └── debug.ts           # nur bei Debug-Modus: Konsole + Overlay
    │   ├── content/
    │   │   ├── instagram.ts       # Entry: verdrahtet core mit instagram.config
    │   │   └── tiktok.ts
    │   ├── background/
    │   │   └── background.ts      # nicht-persistent: insertCSS/removeCSS, tabs.update, storage.session
    │   ├── styles/
    │   │   ├── instagram.base.css     # immer aktiv: Nav-Einträge, App-Prompts, Raster-Limit, Polish
    │   │   ├── instagram.*.css        # zuschaltbar: home-videos.css, suggested.css, …
    │   │   ├── tiktok.base.css
    │   │   ├── tiktok.*.css
    │   │   ├── leaving.css            # während des Verlassens einer gesperrten Route: Inhalt verbergen
    │   │   └── polish.css
    │   ├── popup/popup.ts
    │   └── start/start.ts
    └── test/
        ├── route.instagram.test.ts    # node --test, keine Test-Dependencies
        ├── route.tiktok.test.ts
        └── policy.test.ts             # Szenarien: DM→Reel→Wischen = revert, Profil→Wischen = allow …
```

**Entscheidungen dazu:**

- **TypeScript mit esbuild** als einzige Build-Abhängigkeiten (dazu `tsc --noEmit` für den Typcheck). Content Scripts dürfen in MV3 keine ES-Module sein. esbuild bündelt deshalb jeden Entry zu einer einzelnen IIFE-Datei. Gebaut wird mit `npm run build` bzw. `npm run watch` nach `Extension/Resources/`. Der Output wird **eingecheckt**, damit Xcode ohne npm baut.
- **Projekt-Erzeugung:** einmalig mit `xcrun safari-web-extension-converter … --ios-only --swift --bundle-identifier com.janickbraun.scrollblocker --no-open`. Danach räumen wir auf (Extension-ID `com.janickbraun.scrollblocker.Extension`, Ordnerstruktur wie oben, nur iPhone als Gerätefamilie). Es gibt kein XcodeGen und kein CocoaPods.
- **Schlankes, nicht-persistentes Background-Script.** Es ist nötig, weil `scripting.insertCSS`/`removeCSS` und `tabs.update` nur dort verfügbar sind (siehe 3.4). Es enthält keine Logik außer diesen Diensten, keine Timer und keine Netzwerkanfragen.
- **Manifest (Skizze):**
  ```json
  {
    "manifest_version": 3,
    "name": "__MSG_extName__",
    "version": "0.1.0",
    "default_locale": "de",
    "permissions": ["storage", "scripting"],
    "host_permissions": ["*://*.instagram.com/*", "*://*.tiktok.com/*"],
    "background": { "scripts": ["background.js"], "persistent": false },
    "content_scripts": [
      { "matches": ["*://*.instagram.com/*"], "js": ["instagram.js"], "css": ["instagram.base.css", "polish.css"], "run_at": "document_start" },
      { "matches": ["*://*.tiktok.com/*"],    "js": ["tiktok.js"],    "css": ["tiktok.base.css", "polish.css"],    "run_at": "document_start" }
    ],
    "action": { "default_popup": "popup.html" }
  }
  ```
  Bewusst **ohne** `web_accessible_resources` und **ohne** `world: "MAIN"`. Das Basis-CSS kommt über das Manifest und ist damit vor dem ersten Paint aktiv. Abschaltbare Teile spielt das Background-Script pro Tab per `insertCSS` ein bzw. nimmt sie per `removeCSS` wieder heraus.

---

## 3. Pro Plattform: blockieren, erlauben, erkennen

### 3.0 Gemeinsames Routen-Modell

Jede URL wird über die Regeln in `*.config.ts` in eine `RouteKind` übersetzt:

`home · feed_blocked · video · post · profile · profile_videos · search · search_results · tag · dm_inbox · dm_thread · stories · notifications · friends_feed · never_touch · other`

Zusätzlich werden die Video- bzw. Post-ID und, falls aus der URL ablesbar, der Autor extrahiert. `never_touch` steht für Login, Signup, Passwort-Reset, Challenge und Checkpoint. Dort deaktiviert sich die Erweiterung vollständig. So kann sie sich nie in Konto-Sicherheitsabläufe einmischen.

### 3.1 Instagram

**Blockieren**

| Bereich | URL-Muster (Hypothese, in M0 bestätigen) | Maßnahme |
|---|---|---|
| Reels-Feed | `/reels/`, `/reels/:id/` (ohne gezielten Tap) | Navigationseintrag per CSS ausblenden (`a[href="/reels/"]`). Bei Aufruf `leaving.css` einspielen und `location.replace("/")`. |
| Explore-Raster | `/explore/` | Raster per CSS ausblenden. Das Suchfeld bleibt, denn auf Mobile ist `/explore/` zugleich der **Einstieg in die Suche** (Lupe in der unteren Leiste). Falls `/explore/search/` eine eigene Route ist, leiten wir dorthin um (M0). |
| Vorgeschlagene Beiträge im Home-Feed | `/`: eingestreute „Vorgeschlagen für dich“-Blöcke und alles nach „Du bist auf dem neuesten Stand“ | **Standard: ausgeblendet** (Einstellung). Per CSS: Geschwister nach dem „Neuester Stand“-Block (`X ~ article`) bzw. Blöcke mit strukturellem Merkmal. Die Marker bestimmen wir in M0. |
| Wischen im Reel-Player | Wechsel der Video-ID ohne Tap und nicht von einem Profil aus | `revert` (siehe 3.3), zusätzlich Scroll-Sperre per CSS, falls strukturell adressierbar |
| Videos im Home-Feed | `article:has(video)` | **Einstellung**, Standard aus. Wenn aktiv, wird der Beitrag komplett ausgeblendet. Einen Platzhalter gibt es nicht, weil dafür eigene Elemente im DOM nötig wären (3.4). |

**Erlaubt** (wird nie gesperrt): `/` (Home-Feed von gefolgten Accounts), `/:user/` inkl. aller Tabs, `/p/:id/` und `/:user/p/:id/`, `/reel/:id/` und `/:user/reel/:id/`, `/stories/…` inkl. Highlights (voll erlaubt, auch mit automatischem Weiterspringen), `/direct/inbox/`, `/direct/t/:id/`, `/accounts/activity/` (Benachrichtigungen), Kommentare, Like, Teilen, Speichern sowie Einstellungen.

**Profile:** Öffnet man auf einem Profil (`/:user/`, `/:user/reels/`) ein Video, darf man durch die Videos dieses Profils wischen. Die Policy prüft beim ID-Wechsel, ob der Autor gleich geblieben ist. Das geschieht über die URL (`/:user/reel/:id/`), sonst über den Autor-Link im aktiven Video (`a[href="/:user/"]`), der nur gelesen wird. Ist der Autor nicht ermittelbar, wird gesperrt (fail closed).

**Suche (2b), beschlossen: Einzelansicht und begrenzte Trefferliste**
- Accounts und Hashtags in der Suche bleiben unverändert.
- Keyword-Treffer (`/explore/search/keyword/?q=…`) sowie Hashtag- und Orts-Raster werden **nach 24 Kacheln abgeschnitten**. Das passiert rein per CSS (`:nth-child(n+25) { display:none }` auf dem strukturell ermittelten Raster). Weil der Sentinel für das Nachladen nie sichtbar wird, lädt die Seite nichts nach. Für die Seite sieht das aus wie ein Nutzer, der nicht weiterscrollt.
- Ein Video aus den Treffern öffnet sich als **Einzelansicht** ohne Wischen. „Zurück“ führt zur Trefferliste.

**DM-Reels (2a):** Ein Tap im Chat auf ein geteiltes Reel öffnet vermutlich `/reel/:id/`; ob es auch ein Overlay ohne URL-Wechsel sein kann, klären wir in M0. Herkunft ist dann `dm_thread`, die ID wird als erlaubt gemerkt, und Wischen führt zu `revert`. „Zurück“ ist ein normales `history.back()` in den Thread. Weil `revert` keine fremden Einträge im Verlauf stehen lässt, bleibt der Thread der direkte Vorgänger.

### 3.2 TikTok

**Blockieren**

| Bereich | URL-Muster (Hypothese) | Maßnahme |
|---|---|---|
| „Für dich“ | `/`, `/foryou` | Tab wird auf die Erweiterungs-Startseite gelenkt |
| „Folge ich“ | `/following` | ebenso |
| Explore | `/explore` | ebenso |
| LIVE | `/live`, `/@user/live` | ebenso |
| Weiterwischen auf Video-Seiten | `/@user/video/:id`, ID-Wechsel ohne Tap und nicht von einem Profil aus | `revert`. Die Leiste „Mehr Videos“ unter dem Video wird per CSS ausgeblendet. |
| App-Zwang-Overlays | Bottom Sheet „In App öffnen“, „TikTok öffnen“-Pill | per CSS ausblenden, Body-Scroll-Sperre per CSS aufheben (siehe 4) |

**Nicht gesperrt:** **„Freunde“** (`/friends`). Dort ist auch Wischen erlaubt.

**Erweiterungs-Startseite statt TikTok-Feed:** Die Startseite von TikTok *ist* der Für-dich-Feed. Deshalb lenkt das Background-Script den Tab per `tabs.update` auf `start.html` der Erweiterung. Das ist eine eigene Seite und kein Eingriff in TikToks DOM; TikTok sieht nur, dass die Seite verlassen wurde. Auf der Seite gibt es:
- ein Suchfeld (Absenden öffnet `tiktok.com/search?q=…`),
- Links zu „Freunde“, zum eigenen Profil (Benutzername optional in den Einstellungen) und zu `/messages`,
- einen kurzen Hinweis.

Es werden keine Daten von TikTok geladen.

**Erlaubt:** `/@user` (Profil, Wischen durch dessen Videos erlaubt; der Autor steht in der URL), `/@user/video/:id` und `/@user/photo/:id` als Einzelansicht, `/search…` (Trefferliste, auf 24 begrenzt), `/tag/:tag`, `/music/:id` (Raster begrenzt), `/friends`, Kommentare und Like, soweit die mobile Website sie ohne App erlaubt. Kurzlinks (`vm.tiktok.com`, `vt.tiktok.com`, `tiktok.com/t/…`) leitet TikTok serverseitig auf `/@user/video/:id` um. Von uns ist dafür keine Logik nötig.

**TikTok-DMs (Anforderung 8):** Nach aktuellem Stand gibt es keine DMs auf der mobilen Website. In M0 prüfen wir eingeloggt `/messages`, normal und mit „Desktop-Website anfordern“. Falls es so bleibt:
1. Wer dir TikToks schickt, teilt sie per iMessage oder WhatsApp als Link. Das ist im Teilen-Menü von TikTok vorgesehen.
2. Zum gelegentlichen Lesen: `tiktok.com/messages` mit „Desktop-Website anfordern“, falls das funktioniert. Die Selektoren für das Desktop-Layout sind getrennt konfigurierbar, das hat niedrige Priorität.

> **Vorschlag (keine Pflicht):** Instagram- und TikTok-App deinstallieren. Solange sie installiert sind, greifen Universal Links: Links aus iMessage oder WhatsApp öffnen dann die App statt Safari, und die Erweiterung wirkt dort nicht. Außerdem bleiben Deep-Link-Versuche der Websites wirksam. Die Container-App erwähnt das als Tipp.

### 3.3 Kernarchitektur: Woher kommt ein Video?

Drei Signale werden kombiniert. Keines muss allein perfekt sein, und alle drei sind von außen nicht sichtbar.

**A) URL-Klassifikation (`route.ts`)**: Sie ist rein funktional und mit Unit-Tests abgedeckt. Sie liefert `RouteKind`, `videoId` und `author`.

**B) Tap-Absicht (`intent.ts`)**: Ein passiver `click`-Listener in der Capture-Phase auf `document` in der isolierten Welt. Er ruft weder `preventDefault` noch `stopPropagation` auf, die Seite merkt also nichts. Bei jedem Tap auf ein `<a href>` oder ein `[role=link]` wird `{ href, fromRoute, ts }` gespeichert. Wechselt die URL innerhalb von etwa 2 s auf ein Ziel, das zu dieser Absicht passt, gilt das als **gezieltes Öffnen**. Wisch-Gesten im Player erzeugen keine Klicks auf Video-Links. Dieser Unterschied ist das robusteste Merkmal, das wir haben, und er hängt nicht an Klassennamen.

**C) Navigationskontext (`nav-context.ts`)**: Er liegt im Speicher des Content Scripts und überlebt so die SPA-Navigation. Zusätzlich wird er über das Background-Script in **`browser.storage.session`** gespiegelt (Schlüssel pro Tab), damit er auch harte Reloads übersteht. `sessionStorage`, `localStorage`, Cookies und `window.name` werden bewusst nicht verwendet, denn die Seite kann sie lesen.
```ts
{ prevRoute: RouteKind, origin: 'dm'|'search'|'profile'|'home'|'direct'|'notifications'|'friends'|null,
  allowedVideoId: string|null, allowedAuthor: string|null, entryUrl: string, ts: number }
```

**Entscheidungstabelle (`policy.ts`):**

| Situation | Erkennung | Entscheidung |
|---|---|---|
| Erster Seitenaufruf im Tab auf `video` (Link aus WhatsApp/iMessage) | kein Kontext, `document.referrer` leer oder fremd | `origin=direct`, ID erlauben, Einzelansicht |
| `dm_thread` → `video` mit Tap | Intent passt | `origin=dm`, ID erlauben |
| `search_results`/`tag`/`home` → `video` mit Tap | Intent passt | ID erlauben, Einzelansicht |
| `profile*` → `video` mit Tap | Intent passt | `origin=profile`, `allowedAuthor` setzen |
| `video(A)` → `video(B)` mit `origin=profile` und gleichem Autor | Autor aus URL oder Autor-Link | **erlauben** (Wischen im Profil) |
| `friends_feed` (TikTok) → Wischen | Route | erlauben |
| `video(A)` → `video(B)` **ohne** Tap, sonst | ID-Wechsel, kein Intent | **revert**: `history.back()`, wenn der vorige Eintrag A ist, sonst `location.replace(A)`. Fehlt A, geht es zur Herkunftsroute zurück. Gedrosselt auf höchstens einen Eingriff pro Sekunde. |
| `video(A)` → `video(B)` **mit** Tap (z. B. verlinktes Video in der Beschreibung) | Intent passt | erlauben, B wird die neue Einzelansicht |
| beliebig → `feed_blocked` | Route | `leaving.css` einspielen, dann IG `location.replace("/")` bzw. TT `tabs.update` auf `start.html` |
| Overlay-Player ohne URL-Wechsel (z. B. Reel als Modal im Chat) | DOM wird nur gelesen: Dialog mit `<video>` | nur die Scroll-Sperre per CSS (strukturell, siehe D). Ist sie nicht adressierbar, bleibt der Fall offen und wird in M0 entschieden. |

**D) Scroll-Sperre im Player per CSS**: Signal A versagt, wenn die Plattform beim Wischen die URL gar nicht ändert. Dann soll eine **reine CSS-Regel** den Scroll-Container des Players sperren (`overflow-y: hidden !important`) und Geschwister-Items verbergen. Den Selektor ermitteln wir in M0 aus der Struktur, also aus `:has(video)`, ARIA-Rollen und Scroll-Snap-Eigenschaften, ohne Klassennamen. Die Regel wird je nach Kontext per `insertCSS`/`removeCSS` zu- oder abgeschaltet (auf Profilen aus). Markiert wird bewusst nichts mit eigenen Attributen (3.4). Lässt sich der Container nur über Klassennamen treffen, verlassen wir uns allein auf `revert`. Dann ist kurz das nächste Video zu sehen, bevor es zurückspringt.

**SPA-Navigation erkennen (`nav-watcher.ts`)**, in dieser Reihenfolge:
1. **Navigation API** (`navigation.addEventListener('navigatesuccess' | 'currententrychange')`), Safari ab 26.2. Ob die Events in der isolierten Welt ankommen, testen wir in M0.
2. **Fallback:** `popstate` plus ein rein lesender `MutationObserver` mit rAF-gedrosseltem `location.href`-Vergleich plus ein 500-ms-Intervall als letzte Absicherung.
3. ~~History-Patching im Seitenkontext~~ ist wegen 3.4 **ausgeschlossen**. Die verbleibende Reaktionslücke (Millisekunden) überbrückt `leaving.css`.

Wir brechen Navigationen nie per `navigate.preventDefault()` ab. Das würde URL und Router-Zustand der Seite auseinanderbringen und wäre für die Seite bemerkbar.

### 3.4 Unauffälligkeit gegenüber Instagram und TikTok

**Ziel:** Die Plattformen sollen nicht erkennen können, dass eine Erweiterung ihr Frontend verändert. Für ihre Server und ihren Seiten-Code soll das Verhalten nicht von einem Nutzer zu unterscheiden sein, der bestimmte Bereiche nicht besucht, bestimmte Elemente nicht antippt und nicht weiterscrollt.

**Ehrliche Einordnung:** Eine *Garantie* gibt es technisch nicht. Der Seiten-Code kann immer feststellen, dass eines seiner Elemente nicht sichtbar ist (über berechnete Styles bzw. IntersectionObserver). Wir können aber alles vermeiden, was eine **eindeutige Erweiterungs-Signatur** wäre. Übrig bleiben Signale, die auch bei ganz normaler Nutzung entstehen (siehe unten). Zur Risikoeinschätzung: Sperren treffen nach allem, was öffentlich bekannt ist, Automatisierung, Scraping, Fake-Engagement und Login-Missbrauch. Rein kosmetisches Ausblenden machen Inhaltsblocker (AdGuard, 1Blocker usw.) auf diesen Seiten massenhaft. Das ist eine Einschätzung, keine Zusage der Plattformen.

**Verbindliche Regeln (werden bei jedem Meilenstein im Review geprüft):**
1. **Kein Code im Seitenkontext.** Kein `world: "MAIN"`, kein Patchen von `history`, `window.open` oder Prototypen, keine globalen Variablen, keine `<script>`-Injektion.
2. **Keine Netzwerkanfragen** der Erweiterung, kein Lesen oder Ändern von Requests und Responses, kein `declarativeNetRequest`.
3. **Ausblenden nur über Erweiterungs-Stylesheets**, also Manifest-`css` sowie `scripting.insertCSS`/`removeCSS`. Safari spielt sie als Nutzer- bzw. Erweiterungs-Stylesheets ein: Sie stehen nicht in `document.styleSheets` und erzeugen keine DOM-Mutation. **In M0 nachweisen.**
4. **Keine Spuren im DOM der Seite.** Keine eigenen Elemente, Attribute, Klassen oder Inline-Styles und kein Shadow DOM an Seitenelementen. Zustandswechsel (z. B. „Profil-Kontext, Scroll-Sperre aus“) erfolgen durch Ein- und Ausspielen ganzer Stylesheets über das Background-Script.
5. **Nichts entfernen oder umschreiben.** Das gilt auch für `<meta>`-Tags (Smart App Banner, Viewport). Es wird nur ausgeblendet.
6. **Gesperrte Bereiche werden verlassen, nicht überdeckt.** Auf Instagram ist das eine normale Navigation auf `/`. TikTok lenkt den Tab auf eine Erweiterungsseite. Ein Overlay im Seiten-DOM gibt es nicht.
7. **Keine `web_accessible_resources`**, damit die Erweiterung nicht über ihre Ressourcen-URLs aufspürbar ist.
8. **Zustand nur in Erweiterungsspeichern** (`storage.local`/`storage.session`), nie in Web-Storage, Cookies, IndexedDB oder `window.name` der Seite.
9. **Nur passiv beobachten.** Event-Listener rufen kein `preventDefault` oder `stopPropagation` auf. Es gibt keine synthetischen Events, kein `element.click()`, kein `video.pause()` und kein Auslösen von Seitenfunktionen.
   **Ausnahme (seit 05.12.2026, auf Wunsch): Klick-Schutz gegen App-/App-Store-Öffnen** (`core/app-guard.ts`). Ein Listener in der isolierten Welt am `window` (Capture, vor allen Seiten-Listenern registriert) verschluckt Taps (`preventDefault` + `stopImmediatePropagation`) nur auf Auslöser, die die App oder den App Store öffnen: Links auf App-Schemata, App Store, Deep-Link-Dienste und Knöpfe, deren *ganzer* kurzer Text „App öffnen“ o. Ä. lautet. Die Seite bekommt das Event gar nicht zu sehen, für sie hat niemand getippt. Nichts im DOM, kein Seitenkontext. Abschaltbar über „App-Banner ausblenden“.
10. **Navigation nur in Formen, die auch ein Mensch auslöst** (`history.back()`, Aufruf einer normalen Seite), gedrosselt auf höchstens einen Eingriff pro Sekunde, mit Schleifenschutz.
11. **Keine Änderung von Fingerprint-Merkmalen** (User-Agent, Viewport, Header).
12. Ausnahme ist nur der **Debug-Modus**, der in der Standard-Konfiguration aus ist und nur zum Entwickeln eingeschaltet wird. Er darf ein Overlay und Umrisse einblenden.

**Handy-Layout für die TikTok-Desktop-Website (seit 05.12.2026, auf Wunsch):** Reines Erweiterungs-Stylesheet (`phoneLayout`), eingespielt nur, wenn Safari auf dem iPhone die Desktop-Website lädt (Erkennung aus UA, `maxTouchPoints` und Bildschirmgröße, nur gelesen). Regeln 1–11 gelten unverändert: keine DOM-Änderung, kein Seitenkontext. Dass die Seite einen Mac-UA mit iPhone-Viewport sieht, ist Safaris eigenes Verhalten, nicht unseres (Regel 11). Weil die Desktop-Container kaum `data-e2e` haben, matchen die Selektoren den lesbaren Komponentennamen am Ende der Emotion-Klassen, nie den Hash.

**Was bleibt (nicht vermeidbar, aber unspezifisch):**
- Ausgeblendete Elemente (App-Prompts, Vorschläge, Raster ab Kachel 25) sind für die Seite „nie sichtbar geworden“. Das gleicht einem Nutzer, der nicht hinscrollt oder das Sheet sofort wegwischt.
- Ein gesperrter Pfad wird kurz aufgerufen und sofort verlassen. Das gleicht einem schnellen Zurück.
- Das Wischen wird rückgängig gemacht. Das gleicht einem Nutzer, der zurückwischt.

**Was dadurch wegfällt (gegenüber Version 1 des Plans):** der Platzhalter „Video ausgeblendet“, das Overlay auf gesperrten Routen, der History-Patch und der Deep-Link-Klick-Blocker im Seitenkontext, das Entfernen des Smart-App-Banner-Metas, das Ändern des Viewports, `sessionStorage` als Kontextspeicher und das Markieren von Elementen per Attribut.

---

## 4. UI-Verbesserungen (priorisiert)

Alles ist reines CSS, liegt in Erweiterungs-Stylesheets, ist pro Plattform abschaltbar und wird in M0 gegen die echte, eingeloggte Seite geprüft.

**P1: Banner und Deep Links (Anforderung 3a/3b)**
1. **App-Prompts ausblenden:** Kandidaten sind „App öffnen“/„Open app“-Buttons in Kopfleisten, „In der App ansehen“-Bottom-Sheets, das Interstitial „Mehr von X in der App“, „Benachrichtigungen aktivieren“-Dialoge (in Safari-Tabs ohnehin wirkungslos) und TikToks „TikTok öffnen“-Pill sowie Vollbild-Gates. Selektoren arbeiten mit stabilen Merkmalen, z. B. `[role=dialog]:has(a[href*="apps.apple.com"])`, `a[href^="itms-apps:"]`, `a[href^="instagram://"]`, `a[href^="snssdk1233://"]` und ARIA-Labels. Eine Text-Heuristik läuft nur im Debug-Modus. Sie listet Kandidaten in der Konsole, damit wir daraus Selektoren ableiten. Sie markiert nichts.
2. **Scroll-Sperre nach ausgeblendeten Modals aufheben:** Seiten setzen bei offenen Modals oft `overflow:hidden` auf `body`. Das lösen wir ohne Inline-Eingriff per CSS: `html:has(<Prompt-Selektor>) body { overflow: auto !important; position: static !important }`. Ohne diesen Punkt wäre P1.1 unbrauchbar.
3. **Deep-Link-Auslöser:** Alle Links und Buttons zu App-Schemes und zum App Store werden per CSS ausgeblendet. So kann man sie gar nicht erst antippen. Von Skripten ausgelöste Weiterleitungen fangen wir bewusst nicht ab, weil das Seitenkontext-Code bräuchte (3.4). Kommt so etwas vor, fragt Safari „In App Store öffnen?“, und man lehnt ab. Mit deinstallierten Apps laufen App-Schemes ohnehin ins Leere.
4. **Smart App Banner:** In M0 klären wir, ob überhaupt einer erscheint. Falls ja, bleibt nur das Schließen per „×“, denn ein Entfernen des Metas widerspräche 3.4.

**P2: Bedienung**
5. **Auto-Zoom beim Fokussieren (TikTok):** `input, textarea, [contenteditable] { font-size: max(16px, 1em) !important }`. Instagram verhindert den Zoom bereits selbst.
6. **Doppeltipp-Konflikt:** `touch-action: manipulation` auf Medien-Containern. Doppeltipp soll *liken* und nicht zoomen.
7. **Tap-Highlights:** `-webkit-tap-highlight-color: transparent`.
8. **Scroll-Chaining:** `overscroll-behavior: contain` auf inneren Scroll-Bereichen (Chat-Verlauf, Kommentar-Sheet). Den Bounce der ganzen Seite lassen wir, damit Safaris Pull-to-Refresh bleibt.
9. **Safe Area und Safaris schwebende Leiste (iOS 26):** In M0 prüfen wir, ob sich die untere Navigation oder das Kommentarfeld mit Safaris Toolbar überschneidet. Falls ja, korrigieren wir das per `padding-bottom: env(safe-area-inset-bottom)`.

**P3: Feinschliff**
10. `-webkit-text-size-adjust: 100%`.
11. `-webkit-touch-callout: none` nur auf UI-Icons und Buttons, nicht auf Bildern.
12. Sanftere Übergänge: Realistisch ist wenig möglich, weil View Transitions JS im Router der Seite bräuchten. Erwartung: kleiner Gewinn, wird nur umgesetzt, wenn es sich spürbar besser anfühlt.
13. `theme-color` und Dark Mode bei TikTok prüfen.

---

## 5. Einstellungsmodell

Gespeichert wird in `browser.storage.local`, Schlüssel `settings` (mit Version für spätere Migration) und `state`.

```ts
interface Settings {
  v: 1;
  instagram: {
    enabled: boolean;              // true
    blockReelsFeed: boolean;       // true
    blockExploreGrid: boolean;     // true
    singleVideoLock: boolean;      // true
    allowProfileSwipe: boolean;    // true
    hideHomeFeedVideos: boolean;   // false (Anforderung 1c)
    hideSuggestedPosts: boolean;   // true
    searchGridLimit: number;       // 24 (0 = unbegrenzt)
    hideAppPrompts: boolean;       // true
    uiPolish: boolean;             // true
  };
  tiktok: {
    enabled: boolean;              // true
    blockForYou: boolean;          // true
    blockFollowing: boolean;       // true
    blockExplore: boolean;         // true
    blockLive: boolean;            // true
    blockFriends: boolean;         // false
    singleVideoLock: boolean;      // true
    allowProfileSwipe: boolean;    // true
    searchGridLimit: number;       // 24
    username: string;              // "" – nur für den Profil-Link auf start.html
    hideAppPrompts: boolean;       // true
    uiPolish: boolean;             // true
  };
  general: {
    pauseWaitSeconds: number;      // 30
    pauseOptionsMin: number[];     // [5, 10, 15]
    debugMode: boolean;            // false
  };
}
interface State {
  pauseUntil: number | null;       // epoch ms
  pausesToday: { date: string; count: number };   // nur für die Eskalation der Wartezeit
}
```

**Popup (einzige Einstellungs-Oberfläche in v1):** Schalter pro Plattform und Funktion, auf Deutsch, im iOS-Look (System-Font, Light/Dark). Dazu eine Anzeige „Auf diesem Tab aktiv“.

**Pausieren mit Hürde:**
- Tap auf „Pausieren…“ startet einen Countdown (Standard 30 s) mit ruhigem Text („Was suchst du gerade?“). Erst danach erscheint die Auswahl 5, 10 oder 15 Minuten.
- Jede weitere Pause am selben Tag verdoppelt die Wartezeit (30 s, 60 s, 120 s …). **Kein Tageslimit.**
- Pausiert werden nur die Feed-Sperren und der Video-Lock. App-Prompt-Ausblendung und Feinschliff laufen weiter.
- Die Content Scripts prüfen `pauseUntil` bei jeder Navigation und setzen zusätzlich einen `setTimeout` auf das Pausenende. Ist man bei Ablauf in einem Feed, wird er sofort verlassen.

**Container-App:** In v1 enthält sie nur die Anleitung:
- Erweiterung aktivieren,
- instagram.com und tiktok.com „Immer erlauben“,
- „Als Web-App öffnen“ ausschalten,
- für privates Surfen aktivieren,
- Tipp: Apps deinstallieren.

Einstellungen in der App würden App Group und Native Messaging erfordern. Das gehört zum optionalen Meilenstein M6.

---

## 6. Test- und Debug-Vorgehen

**Werkzeuge**
- iPhone: Einstellungen → Apps → Safari → Erweitert → **Web-Inspektor** an. Mac: Safari → Einstellungen → Erweitert → „Funktionen für Webentwickler“. Dann im Menü Entwickler → *iPhone* → Tab bzw. Erweiterung. Content Scripts erscheinen unter „Extension Scripts“. Popup und Background lassen sich separat inspizieren.
- **iOS-Simulator** für schnelle Zyklen bei Build und Popup. Logins in Instagram und TikTok **nur auf dem echten iPhone**, weil ein neues „Gerät“ Sicherheitsabfragen auslösen kann.
- **Debug-Modus** (Einstellung): Konsolen-Logs mit Präfix `[sb]` (`route · origin · allowedId · Entscheidung`), ausgeblendete Elemente bekommen einen Umriss statt `display:none`, und die Text-Heuristik listet App-Prompt-Kandidaten. Er ist im Alltag immer aus (3.4).
- **Unit-Tests** ohne Dependencies: `node --test` für `route.ts` (mit echten URLs aus der Recon) und `policy.ts` (Szenario-Sequenzen).
- **Unauffälligkeits-Check** (Skript zum Einfügen in die Web-Inspector-Konsole, Seitenkontext), das bei jedem Meilenstein läuft:
  - `document.styleSheets` enthält keine Erweiterungsregeln,
  - kein Attribut, keine Klasse und kein Element von uns im DOM (Vergleich mit Snapshot bei deaktivierter Erweiterung),
  - `history.pushState.toString()` und `window.open.toString()` sind nativ,
  - Web-Storage und Cookies enthalten keine Schlüssel von uns,
  - der Netzwerk-Tab zeigt keine Anfragen der Erweiterung.

**Testmatrix** (wird in `docs/testmatrix.md` mit Prüfdatum gepflegt)

| # | Plattform | Fall | Erwartung |
|---|---|---|---|
| 1 | IG | Reels-Tab antippen | Tab unsichtbar. Bei erzwungenem Aufruf über die URL → Startseite, kein Video hörbar |
| 2 | IG | `instagram.com/reels/` direkt eingeben | Umleitung auf `/` ohne sichtbaren Feed |
| 3 | IG | Lupe / Explore | Nur das Suchfeld, kein Raster |
| 4 | IG | Reel aus DM öffnen | Spielt vollständig, Ton, Kommentare und Like gehen |
| 5 | IG | …dann nach oben wischen | Kein nächstes Video. Bei Versuch springt es auf das Reel zurück |
| 6 | IG | …dann Zurück | Im Chat-Thread |
| 7 | IG | Post-Link (Foto) aus DM | Normal sichtbar |
| 8 | IG | Profil → Reels-Tab → Reel → wischen | **Wischen durch die Reels dieses Profils möglich**, Zurück führt zum Profil |
| 9 | IG | …beim Wischen bis zu einem Reel eines *anderen* Accounts (falls IG das anbietet) | gesperrt |
| 10 | IG | Keyword-Suche → Raster | Nach 24 Kacheln Ende, Video aus Treffer als Einzelansicht |
| 11 | IG | Reel-Link aus WhatsApp/iMessage | Einzelansicht, kein Weiterwischen (mit installierter App: öffnet die App, siehe Tipp) |
| 12 | IG | Home-Feed scrollen | Keine „Vorgeschlagen“-Blöcke, nach „Neuester Stand“ ist Schluss |
| 13 | IG | Einstellung „Home-Videos ausblenden“ an/aus | Video-Beiträge weg bzw. normal |
| 14 | IG | Stories ansehen, antworten, Story aus DM | Unverändert, automatisches Weiterspringen geht |
| 15 | IG | DMs schreiben, Medien senden, Benachrichtigungen | Unverändert |
| 16 | IG | Ausloggen, einloggen, 2FA, Checkpoint | Erweiterung inaktiv (`never_touch`) |
| 17 | TT | `tiktok.com` öffnen | Erweiterungs-Startseite statt Für-dich |
| 18 | TT | „Folge ich“, Explore, LIVE | Gesperrt |
| 19 | TT | „Freunde“ | Erreichbar, Wischen möglich |
| 20 | TT | `vm.tiktok.com/…`-Link aus iMessage | Einzelvideo, kein Weiterwischen, keine „Mehr Videos“-Leiste |
| 21 | TT | Suche → Video | Einzelansicht, Zurück führt zur Suche |
| 22 | TT | Profil → Video → wischen | Wischen durch die Videos dieses Profils möglich |
| 23 | TT | App-Prompt-Sheets und -Pills | Unsichtbar, Seite bleibt scrollbar |
| 24 | TT | Kein Auto-Zoom in Suche und Kommentarfeld | — |
| 25 | TT | `/messages` (normal und als Desktop-Website) | Dokumentieren, was geht |
| 26 | beide | Pause 5 min → Feed erreichbar → Ablauf | Nach Ablauf automatisch verlassen |
| 27 | beide | Einstellung im Popup ändern bei offenem Tab | Wirkt ohne Reload |
| 28 | beide | Privates Surfen | Wirkt, wenn dort aktiviert |
| 29 | beide | Hard Reload auf Video-Seite nach DM-Öffnung | Kontext bleibt (`storage.session`), Einzelansicht |
| 30 | beide | **Unauffälligkeits-Check** (siehe oben) auf Home, Video, Suche, DM | alle Punkte grün |

---

## 7. Risiken und Wartungsaufwand

| Risiko | Wahrscheinlichkeit | Auswirkung | Gegenmaßnahme |
|---|---|---|---|
| Plattformen ändern DOM oder Banner-Varianten | **hoch** (wöchentlich bis monatlich) | Banner tauchen wieder auf, Filter greifen nicht | Alles in `*.config.ts`, Debug-Modus mit Kandidatenliste |
| URL-Schema ändert sich (wie schon bei `/:user/p/:id/` passiert) | mittel | Klassifikation falsch | Regex-Sammlung mit Tests. Unbekannte Video-ähnliche Routen werden *gesperrt*, nicht freigegeben (fail closed) |
| Plattform ändert die URL beim Wischen nicht mehr | mittel | Signal A fällt weg | CSS-Scroll-Sperre (D). Ist sie nicht adressierbar, offener Punkt |
| CSS-only-Prinzip reicht für einen Fall nicht (z. B. Vorschläge nur über Text erkennbar) | mittel | Funktion lässt sich nicht unauffällig umsetzen | Dann entfällt die Funktion bzw. wird mit dir abgestimmt, statt 3.4 aufzuweichen |
| Safari spielt `insertCSS` doch als sichtbares Stylesheet ein oder zu langsam | niedrig–mittel | Regel 3 verletzt bzw. kurzes Aufblitzen | In M0 nachweisen. Plan B: nur Manifest-CSS mit rein strukturellen Selektoren |
| Plattform erkennt Veränderungen trotzdem | niedrig | im schlimmsten Fall Konto-Hinweis | Restsignale sind unspezifisch (3.4). Bei Auffälligkeiten Erweiterung abschalten, Konto normal weiter nutzen |
| Navigation-API-Events kommen in der isolierten Welt nicht an | mittel | etwas spätere Reaktion | Fallback-Kette, `leaving.css` |
| TikTok verschärft App-Zwang auf Mobile | mittel–hoch | Funktionen fehlen | Nicht umgehen (3d), dokumentieren |
| Erweiterungs-Rechte pro Website laufen ab | mittel | Erweiterung wirkt still nicht | Anleitung „Immer erlauben“, Popup-Anzeige „aktiv auf diesem Tab“ |
| Safari-Updates (WebExtension-Bugs) | niedrig–mittel | einzelne Funktionen | wenige APIs (`storage`, `scripting`, `tabs.update`) |

**Erwarteter Wartungsaufwand:** etwa 15–30 Minuten pro Monat für Selektoren. Größere Anpassungen ein- bis zweimal pro Jahr bei Redesigns. Die Sperrlogik (URL plus Tap-Absicht) hängt kaum am DOM und übersteht Redesigns eher als die kosmetischen Teile.

---

## 8. Entscheidungen und offene Punkte

**Entschieden (05.12.2026):**

| # | Thema | Entscheidung |
|---|---|---|
| 1 | Apps deinstallieren | nur als Tipp in der Anleitung |
| 2 | Suche | Einzelansicht, Trefferraster nach 24 Kacheln abgeschnitten |
| 3 | IG-Vorschläge im Home-Feed | standardmäßig ausgeblendet |
| 4 | Profile | Wischen durch die Videos des Profils immer erlaubt |
| 5 | Home-Feed-Videos | komplett ausblenden, ohne Platzhalter (folgt aus 3.4) |
| 6 | TikTok | LIVE gesperrt, „Freunde“ erlaubt. Startseite wird die Erweiterungsseite `start.html` |
| 7 | Pause | 30 s Wartezeit mit Verdopplung pro Tag, kein Tageslimit |
| 8 | Stories | voll erlaubt |
| 9 | Build | TypeScript und esbuild, Build-Output eingecheckt |
| 10 | Bundle-ID | `com.janickbraun.scrollblocker` (Extension: `….Extension`) |
| 11 | Geräte | nur iPhone |
| 12 | Git | lokales Repo und öffentliches GitHub-Repo, Commits unter deinem Namen |
| — | Unauffälligkeit | verbindliche Regeln in 3.4 |

**Noch offen (klärt sich nebenbei, blockiert nichts):**
- Anzeigename der App: Vorschlag „Scroll Blocker“.
- Signier-Team: Xcode wählt automatisch dein bezahltes Team. Das bestätige ich beim ersten Build in M1.

---

## 9. Meilensteine

**M0: Erkundung und technische Spikes (gemeinsam am Gerät, ca. ½ Tag)**
- Minimal-Erweiterung, die nur loggt: Route, URL-Wechsel, Navigation-API-Events in der isolierten Welt.
- **Unauffälligkeits-Spikes:** Erscheinen Manifest-CSS und `insertCSS` in `document.styleSheets`? Wie schnell greift `insertCSS` nach einer Nachricht ans Background-Script? Funktioniert `storage.session` auf iOS?
- Mit dem Web Inspector alle Fälle der Testmatrix durchklicken und echte URLs sowie stabile, strukturelle DOM-Merkmale notieren: `docs/recon-*.md`.
- Klären: Öffnet ein DM-Reel mit oder ohne URL-Wechsel? Ändert sich die URL beim Wischen? Lässt sich der Player-Container per CSS sperren, und wie erkennt man den Autor beim Wischen im Profil? Ist `/explore/search/` eine eigene Route? Woran erkennt man Vorschläge im Home-Feed? Gibt es TikTok-DMs? Kommt ein Smart App Banner? Überschneidet sich die Navigation mit Safaris Leiste?
- **Abnahme:** Recon-Dokumente und eine Liste bestätigter bzw. widerlegter Hypothesen. Bei Abweichungen passe ich den Plan an, bevor M1 startet.

**M1: Grundgerüst und Instagram-Feed-Sperre**
- Xcode-Projekt (App plus Extension, iOS 26, iPhone), `web/`-Build, Manifest, Background-Script (CSS-Dienst und `tabs.update`), `settings.ts` mit Defaults (noch ohne UI), `route.ts` plus Tests, `nav-watcher.ts`.
- Reels-Tab und Explore-Eintrag ausblenden, harte und SPA-Umleitung `/reels/` → `/`, Explore nur noch mit Suchfeld.
- Container-App mit Anleitung (Grundversion).
- **Abnahme:** Testfälle 1–3, 16 und 30 grün, auf dem iPhone installiert.

**M2: Einzelansicht, DM-, Such- und Profil-Regeln (Instagram)**
- `intent.ts`, `nav-context.ts`, `policy.ts` plus Szenario-Tests, CSS-Scroll-Sperre.
- Suchraster-Limit, Vorschläge ausblenden, Einstellung „Home-Feed-Videos“.
- **Abnahme:** Testfälle 4–15, 29 und 30 grün.

**M3: TikTok**
- `tiktok.config.ts`, `start.html`, Sperren (Für dich, Folge ich, Explore, LIVE), „Freunde“ erlaubt, Einzelansicht, Profil-Wischen, Kurzlinks, „Mehr Videos“-Leiste ausblenden, DM-Ergebnis dokumentiert.
- **Abnahme:** Testfälle 17–25 und 30 grün bzw. dokumentiert.

**M4: Mobile-Website verbessern**
- App-Prompts, CSS-Aufhebung der Scroll-Sperre, Ausblenden der Deep-Link-Auslöser, P2-Punkte, ausgewählte P3-Punkte.
- **Abnahme:** Prompt-Inventar aus M0 vollständig ausgeblendet, kein Auto-Zoom, eine Woche Alltagsnutzung ohne ungewollten App-Store-Sprung, Testfall 30 grün.

**M5: Einstellungen**
- Popup-UI, Live-Update über `storage.onChanged` und `insertCSS`/`removeCSS`, Pause mit Hürde und Eskalation, Anzeige „aktiv auf diesem Tab“, Debug-Schalter.
- **Abnahme:** Testfälle 26–28 grün.

**M6 (optional): Härtung und App-Store-Fähigkeit**
- README mit Wartungsleitfaden („Selektor kaputt, was tun?“), Icons und Lokalisierung, Datenschutztext („keine Daten“), Einstellungen in der Container-App über App Group und Native Messaging.

---

## Quellen der Recherche

- [heise: iOS 26 – geändertes Web-App-Verhalten auf dem Home-Bildschirm](https://heise.de/-10749652)
- [iDownloadBlog: iOS 26 öffnet jedes Home-Screen-Lesezeichen als Web-App](https://www.idownloadblog.com/?p=1042117)
- [Michael Tsai Blog, 03.10.2025 (Erweiterungen in Web-Apps)](https://mjtsai.com/blog/?p=49472)
- [WebKit: Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- [WebKit: Features in Safari 26.3 (Navigation API, AbortSignal)](https://webkit.org/blog/17798/webkit-features-for-safari-26-3/)
- [InfoQ: Navigation API Baseline (Safari 26.2)](https://infoq.com/news/2026/05/navigation-api-browser)
- [Apple Developer Forums: `world: "MAIN"` in Safari](https://developer.apple.com/forums/thread/728849)
- [WebKit Bug 270748: `world` in Manifest-`content_scripts`](https://bugs.webkit.org/show_bug.cgi?id=270748)
- [Apple Developer Forums: DNR-Redirect-Probleme in Safari 26.0](https://developer.apple.com/forums/thread/803502)
- [Apple Developer Forums: DNR-Prioritäten in Safari](https://developer.apple.com/forums/thread/774928)
- [Apple Developer Forums: Smart App Banner in SPAs / nur initiales HTML](https://developer.apple.com/forums/thread/708680)
- [Apple Developer Forums: Smart App Banner über AASA / Universal Links](https://developer.apple.com/forums/thread/814015)
- [GameRevolution: TikTok-Messaging nur in der App](https://www.gamerevolution.com/guides/676376-tiktok-messages-not-working-fix-dms-inbox)
- [TikTok Support: Direktnachrichten](https://support.tiktok.com/en/using-tiktok/messaging-and-notifications/direct-message-settings)
- [link.boo: TikTok-Links in Safari öffnen (Einschränkungen der mobilen Website)](https://link.boo/guides/open-tiktok-link-in-safari)
- Eigene Abfrage des öffentlichen HTML von instagram.com und tiktok.com mit iPhone-User-Agent (Viewport, `al:ios`-Metas, `/messages` → `/foryou` ohne Login), 05.12.2026
