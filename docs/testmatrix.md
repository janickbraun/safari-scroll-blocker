# Testmatrix

Manuelle Tests auf dem Gerät (Fälle aus PLAN.md, Abschnitt 6). Nach jedem Website-Update oder Release erneut durchgehen und Datum/Status eintragen.

Legende: ✅ bestanden · 🟡 teilweise/vorläufig · ❌ fehlgeschlagen · ⬜ offen

| # | Plattform | Fall | Erwartung | Status | Geprüft | Notiz |
|---|---|---|---|---|---|---|
| 1 | IG | Reels-Tab antippen | Tab unsichtbar. Bei erzwungenem Aufruf über die URL → Startseite, kein Video hörbar | ⬜ offen |  |  |
| 2 | IG | `instagram.com/reels/` direkt eingeben | Umleitung auf `/` ohne sichtbaren Feed | ⬜ offen | 05.12.2026 | Ohne Login nur Cookie-Dialog + Login-Wand – braucht Login auf dem iPhone |
| 3 | IG | Lupe / Explore | Nur das Suchfeld, kein Raster | ⬜ offen |  |  |
| 4 | IG | Reel aus DM öffnen | Spielt vollständig, Ton, Kommentare und Like gehen | ⬜ offen |  |  |
| 5 | IG | …dann nach oben wischen | Kein nächstes Video. Bei Versuch springt es auf das Reel zurück | ⬜ offen |  |  |
| 6 | IG | …dann Zurück | Im Chat-Thread | ⬜ offen |  |  |
| 7 | IG | Post-Link (Foto) aus DM | Normal sichtbar | ⬜ offen |  |  |
| 8 | IG | Profil → Reels-Tab → Reel → wischen | **Wischen durch die Reels dieses Profils möglich**, Zurück führt zum Profil | ⬜ offen |  |  |
| 9 | IG | …beim Wischen bis zu einem Reel eines *anderen* Accounts (falls IG das anbietet) | gesperrt | ⬜ offen |  |  |
| 10 | IG | Keyword-Suche → Raster | Nach 24 Kacheln Ende, Video aus Treffer als Einzelansicht | ⬜ offen |  |  |
| 11 | IG | Reel-Link aus WhatsApp/iMessage | Einzelansicht, kein Weiterwischen (mit installierter App: öffnet die App, siehe Tipp) | ⬜ offen |  |  |
| 12 | IG | Home-Feed scrollen | Keine „Vorgeschlagen“-Blöcke, nach „Neuester Stand“ ist Schluss | ⬜ offen |  |  |
| 13 | IG | Einstellung „Home-Videos ausblenden“ an/aus | Video-Beiträge weg bzw. normal | ⬜ offen |  |  |
| 14 | IG | Stories ansehen, antworten, Story aus DM | Unverändert, automatisches Weiterspringen geht | ⬜ offen |  |  |
| 15 | IG | DMs schreiben, Medien senden, Benachrichtigungen | Unverändert | ⬜ offen |  |  |
| 16 | IG | Ausloggen, einloggen, 2FA, Checkpoint | Erweiterung inaktiv (`never_touch`) | ⬜ offen |  |  |
| 17 | TT | `tiktok.com` öffnen | tiktok.com bleibt, Feed ausgeblendet, Suche/Nachrichten/Profil bedienbar, kein Ton | ⬜ offen | 05.12.2026 | Umgestellt von Erweiterungs-Startseite auf Ausblenden |
| 18 | TT | „Folge ich“, Explore, LIVE | Gesperrt | 🟡 teilweise | 05.12.2026 | Mobil: „Entdecken“ ausgeblendet, `/explore` leitet dort auf `/foryou` um → Feed ausgeblendet. Eingeloggt prüfen |
| 19 | TT | „Freunde“ | Erreichbar, Wischen möglich | ⬜ offen |  |  |
| 20 | TT | `vm.tiktok.com/…`-Link aus iMessage | Einzelvideo, kein Weiterwischen, keine „Mehr Videos“-Leiste | ⬜ offen |  |  |
| 21 | TT | Suche → Video | Einzelansicht, Zurück führt zur Suche | ⬜ offen |  |  |
| 22 | TT | Profil → Video → wischen | Wischen durch die Videos dieses Profils möglich | ⬜ offen |  |  |
| 23 | TT | App-Prompt-Sheets und -Pills | Unsichtbar, Seite bleibt scrollbar | 🟡 teilweise | 05.12.2026 | Simulator (nicht eingeloggt): App-Dialog auf Profilen weg, Seite scrollbar; Taps auf „TikTok öffnen“ verschluckt. Eingeloggt auf dem iPhone gegenprüfen |
| 24 | TT | Kein Auto-Zoom in Suche und Kommentarfeld | — | ⬜ offen |  |  |
| 25 | TT | `/messages` (normal und als Desktop-Website) | Dokumentieren, was geht | ⬜ offen |  |  |
| 26 | beide | Pause 5 min → Feed erreichbar → Ablauf | Nach Ablauf automatisch verlassen | ⬜ offen |  |  |
| 27 | beide | Einstellung im Popup ändern bei offenem Tab | Wirkt ohne Reload | ⬜ offen |  |  |
| 28 | beide | Privates Surfen | Wirkt, wenn dort aktiviert | ⬜ offen |  |  |
| 29 | beide | Hard Reload auf Video-Seite nach DM-Öffnung | Kontext bleibt (`storage.session`), Einzelansicht | ⬜ offen |  |  |
| 30 | beide | **Unauffälligkeits-Check** (siehe oben) auf Home, Video, Suche, DM | alle Punkte grün | ⬜ offen |  |  |
| 31 | TT | Desktop-Website: Suche über die Tab-Leiste | Such-Schublade bildschirmfüllend, Absenden öffnet Treffer | ⬜ offen | 05.12.2026 | Schublade im Browser vermessen, auf dem iPhone prüfen |
| 32 | TT | Desktop-Website anfordern → Profil, Video-Overlay | Untere Tab-Leiste, 3er-Raster; Video oben, Infos/Kommentare darunter | ✅ Simulator | 05.12.2026 | Nicht eingeloggt; Overlay-Wischen bleibt beim Profil |
| 33 | TT | Desktop-Website: Video-Seite, Suchtreffer, Nachrichten (Avatar-Spalte + Chat) | Video bildschirmfüllend, Aktionen rechts, kein Weiterwischen; Suche/Nachrichten bedienbar | ⬜ offen | 05.12.2026 | Ohne Login Login-Wand bzw. Serverfehler – auf dem iPhone mit Login prüfen |
| 34 | TT | Desktop-Website: Seitenzoom (Popup, Standard 125 %) | Alles größer wie bei Safaris Seitenzoom, Leiste unten bündig. Safari-Zoom dafür auf 100 % | ⬜ offen | 05.12.2026 | CSS `zoom` auf `html`; WebKit-Verhalten (svh, fixed) im Simulator mit Testseite geprüft |
| 35 | beide | Untere Leiste | Symbole mittig ohne Lücken aneinander, keine leere Stelle für Reels | ⬜ offen | 05.12.2026 | IG-Selektoren geschätzt (Leiste = Einträge mit `/` und `/explore/`) |

## Bekannte Beobachtungen

- **Klick-Schutz:** Taps auf „App öffnen“-Auslöser tun nichts. Wenn sich trotzdem die App oder der App Store öffnet: Debug-Modus an, im Web Inspector das angetippte Element ansehen und in `appTriggers` bzw. `core/app-guard.ts` ergänzen.
- **TikTok mobile Website:** Videos, Video-Suche und Hashtags leitet TikTok absichtlich in die App (Linker-Strategie, Kacheln ohne `href`). Ohne App landet man im App Store. Empfohlen: „Desktop-Website anfordern“ für tiktok.com – dann funktioniert fast alles im Web, und die Erweiterung passt das Layout ans iPhone an (Einstellung „Desktop-Website ans iPhone anpassen“).
- **TikTok zeigt bei automatisiertem Zugriff Puzzle-CAPTCHAs.** Recon deshalb nur kurz und nie im Login-Konto automatisieren.
- **Simulator:** Das Gerät „iPhone 16“ läuft mit iOS 18.6, das Projekt zielt auf iOS 26. Für den Simulator mit `IPHONEOS_DEPLOYMENT_TARGET=18.0` bauen (siehe README). Code verwendet nichts iOS-26-Spezifisches.
