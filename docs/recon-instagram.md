# Recon Instagram

Ergebnisse der Erkundung echter Seiten. Jede Zeile hat ein Prüfdatum; bei Website-Updates hier nachtragen und `web/src/platforms/instagram.config.ts` anpassen.

## 05.12.2026 – öffentliches HTML und Chrome (nicht eingeloggt)

- Viewport-Meta im Desktop-Browser: `width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=2, viewport-fit=cover`. Mit iPhone-UA: `maximum-scale=1`. Auto-Zoom ist dort also schon unterbunden.
- Kein `<meta name="apple-itunes-app">`, aber `al:ios:*`-Metas (App Links: `instagram://mainfeed`, App-Store-ID 389801252).
- Ohne Login zeigt die Seite einen Cookie-Dialog und eine Login-Wand. Für die Struktur des eingeloggten Feeds hat das keine Aussagekraft.

## Hypothesen, die auf dem iPhone geprüft werden müssen

Mit Web Inspector und eingeschaltetem **Debug-Modus** (Popup → Entwicklung). Ausgeblendete Elemente bekommen dann einen pinken Umriss, und in der Konsole stehen `[sb]`-Zeilen.

| # | Hypothese | Wo im Code | Status |
|---|---|---|---|
| 1 | Reels-Tab ist `a[href="/reels/"]` | `navEntries.ig_reels` | offen |
| 2 | Lupe führt auf `/explore/`, Raster-Kacheln sind `a[href*="/p/"]`/`a[href*="/reel/"]` innerhalb `main` | `route.explore` | offen |
| 3 | Ein Reel aus einer DM öffnet `/reel/<id>/` oder `/reels/<id>/` (mit URL-Wechsel) | `rules` | offen |
| 4 | Wischen im Reel-Viewer ändert die URL (push oder replace?) | Policy `revert` | offen |
| 5 | Scroll-Container des Reel-Viewers lässt sich strukturell treffen | `playerLock` | offen (aktueller Selektor ist eine Vermutung) |
| 6 | Autor des sichtbaren Reels als Link `/<user>/` in der Nähe des `<video>` | `authorFromDom` | offen |
| 7 | Suchraster: Zeilen à 3 Kacheln als Geschwister | `gridLimit` | offen |
| 8 | „Vorgeschlagen für dich“ im Home-Feed erkennbar ohne Text | `suggestedPosts` | offen |
| 9 | App-Prompts enthalten Links zu `apps.apple.com` / `instagram://` | `appPrompts` | offen |
| 10 | Untere Navigation kollidiert nicht mit Safaris Toolbar | `polish` | offen |

### So prüfst du eine Hypothese

1. iPhone per Kabel verbinden, auf dem Mac Safari → Entwickler → *iPhone* → instagram.com wählen.
2. In der Konsole: `document.querySelectorAll('a[href="/reels/"]').length` usw.
3. URL-Verhalten beim Wischen: `history.length` vor und nach dem Wischen vergleichen.
4. Selektor in `instagram.config.ts` anpassen, `npm run build`, App in Xcode neu installieren.
