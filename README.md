# Scroll Blocker

Safari-Web-Extension für das iPhone: sperrt die Endlos-Feeds auf **instagram.com** und **tiktok.com** (Reels, Explore, „Für dich“, „Folge ich“, LIVE). DMs, Suche, Profile, Stories, Kommentare und Likes funktionieren weiter. Geöffnete Videos laufen als Einzelansicht ohne Weiterwischen. Auf Profilen darf man durch die Videos des Accounts wischen.

Hintergrund, Architektur und Entscheidungen: [PLAN.md](PLAN.md).

> Die Erweiterung ist bewusst unauffällig gebaut (PLAN.md 3.4): kein Code im Seitenkontext, keine Netzwerkanfragen, keine Spuren im DOM. Sie blendet nur per Erweiterungs-Stylesheet aus und navigiert so, wie es ein Mensch täte.

## Projektaufbau

```
App/                  SwiftUI-Container-App (Anleitung)
Extension/            Safari-Web-Extension-Target
  Resources/          ← Build-Output aus web/ (eingecheckt, nicht von Hand bearbeiten)
web/                  Quellcode der Erweiterung (TypeScript)
  src/platforms/      ★ instagram.config.ts / tiktok.config.ts: alle URL-Regeln und Selektoren
  src/core/           Routen, Navigation, Policy, CSS-Baukasten, Einstellungen
  test/               Unit-Tests (node --test)
docs/                 Recon-Ergebnisse und Testmatrix
tools/                Icon-Generator
```

## Bauen und aufs iPhone bringen

Voraussetzungen: Xcode 26, Node ≥ 22.6 (für die Tests mit TypeScript-Stripping), bezahlter Developer-Account (Team ist im Projekt eingetragen).

```bash
cd web
npm install
npm run check      # Typcheck + Tests + Build nach Extension/Resources
```

Danach `ScrollBlocker.xcodeproj` öffnen, iPhone auswählen und mit ⌘R starten. Auf dem iPhone:

1. Einstellungen → Apps → Safari → Erweiterungen → **Scroll Blocker** einschalten
2. Website-Zugriff für instagram.com und tiktok.com auf **Erlauben**
3. Optional: in privaten Tabs erlauben
4. Instagram/TikTok **nur in normalen Safari-Tabs** nutzen. In Web-Apps vom Home-Bildschirm laufen keine Erweiterungen.
5. Empfohlen für TikTok: auf tiktok.com Seiten-Symbol links in der Adressleiste → „…“ → unter „Website-Einstellungen für tiktok.com“ **Desktop-Website anfordern**. Die mobile Website leitet Videos und Suchtreffer in die App; die Desktop-Website kann alles im Web, und die Erweiterung passt ihr Layout ans iPhone an.

Während der Entwicklung: `npm run watch` baut die TS-Dateien bei jeder Änderung neu (statische Dateien in `web/static/` nur über `npm run build`). Danach in Xcode erneut ⌘R.

> Kommt eine **neue Datei auf oberster Ebene** in `Extension/Resources/` hinzu (z. B. ein neuer Entry-Point), muss sie in Xcode einmalig zur Gruppe `Extension/Resources` und zum Target „ScrollBlocker Extension“ hinzugefügt werden. Unterordner (`icons/`, `_locales/`) sind Ordner-Referenzen und werden automatisch übernommen.

## Im Simulator testen

Das Projekt zielt auf iOS 26. Der Simulator „iPhone 16“ (iOS 18.6) braucht beim Bauen eine niedrigere Version. Am Projekt ändert sich dadurch nichts:

```bash
xcodebuild -project ScrollBlocker.xcodeproj -scheme ScrollBlocker -sdk iphonesimulator -arch x86_64 \
  -derivedDataPath build IPHONEOS_DEPLOYMENT_TARGET=18.0 CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= build
xcrun simctl install <UDID von „iPhone 16“ aus `xcrun simctl list devices`> build/Build/Products/Debug-iphonesimulator/ScrollBlocker.app
```

(`-arch x86_64` auf Intel-Macs, `arm64` auf Apple Silicon.) Danach im Simulator: Einstellungen → Apps → Safari → Erweiterungen → Scroll Blocker an, tiktok.com/instagram.com auf „Erlauben“. **Nicht im Simulator bei Instagram/TikTok einloggen** (neues „Gerät“ → Sicherheitsabfragen).

## Debuggen

1. iPhone: Einstellungen → Apps → Safari → Erweitert → **Web-Inspektor** an.
2. Mac: Safari → Entwickler → *dein iPhone* → Tab mit instagram.com/tiktok.com.
3. Im Popup der Erweiterung **Debug-Modus** einschalten:
   - Ausgeblendetes wird pink umrandet statt versteckt.
   - Die Konsole zeigt `[sb]`-Zeilen mit Route, Herkunft, erlaubtem Video und Entscheidung (`allow`/`leave`/`revert`).
4. Debug-Modus danach wieder ausschalten. Er ist das Einzige, was sichtbare Spuren hinterlässt.

## Wenn etwas kaputtgeht (Wartung)

| Symptom | Wo anpassen |
|---|---|
| Reels-/Feed-Tab wieder sichtbar | `navEntries` in der jeweiligen `*.config.ts` |
| „App öffnen“-Banner taucht wieder auf | `appPrompts` (ausblenden) |
| Tipp öffnet trotzdem App/App Store | `appTriggers` in der Config bzw. Muster in `core/app-guard.ts` (Debug-Log: `app-opener blocked`) |
| Wischen zum nächsten Video geht wieder | `playerLock` (Scroll-Container), sonst Debug-Log prüfen, ob `revert` kommt |
| Neue URL-Form (z. B. `/:user/reel/:id`) wird nicht erkannt | `rules` + Test in `web/test/route.*.test.ts` |
| Suchtreffer nicht begrenzt | `gridLimit` |
| TikTok-Desktop-Website auf dem iPhone sieht kaputt aus | `phoneLayout` in `tiktok.config.ts` (Komponentennamen per `cls()`, Nachrichten: `DM_LIST`/`DM_CHAT`, siehe docs/recon-tiktok.md) |
| TikTok-Feed auf tiktok.com wieder sichtbar | `feedHidden` in `tiktok.config.ts` |
| Lücke/Verteilung in der unteren Leiste | IG: `polish` + `navEntries.ig_reels`, TikTok: `phoneLayout` (`BAR`, `NAV_ZOOM`) |

Vorgehen: Mit dem Web Inspector das Element finden. Dabei stabile Merkmale bevorzugen (`href`, `role`, `aria-*`, `data-e2e`), **keine** generierten Klassennamen. Einzige Ausnahme ist `phoneLayout`: Dort wird nur der lesbare Komponentenname am Ende einer Emotion-Klasse verwendet, nie der Hash. Dann die Config anpassen, `npm run check` ausführen, in Xcode neu installieren und das Ergebnis mit Datum in `docs/recon-*.md` eintragen.

## Tests

```bash
cd web && npm test
```

Die Tests decken die URL-Klassifikation beider Plattformen, die Entscheidungslogik (DM → Reel → Wischen = Rücksprung, Profil-Wischen, Pause, Login-Seiten) und den CSS-Baukasten ab. Die manuelle Testmatrix für das Gerät steht in [docs/testmatrix.md](docs/testmatrix.md).
