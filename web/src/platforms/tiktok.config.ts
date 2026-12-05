/**
 * ★ TikTok – zentrale Konfiguration ★
 *
 * Alle URL-Regeln und Selektoren für tiktok.com. TikTok setzt viele
 * `data-e2e`-Attribute (Test-IDs), die deutlich stabiler sind als die
 * generierten Klassennamen – die bevorzugen wir.
 *
 * Status der Selektoren: siehe docs/recon-tiktok.md.
 *
 * Wichtig (Recon 05.12.2026): Eine Video-Seite /@user/video/<id> ist technisch
 * ein Feed – #column-list-container mit scroll-snap und weiteren
 * [data-e2e="recommend-list-item-container"]-Artikeln. Beim Wischen ersetzt
 * TikTok die URL per replaceState (kein neuer History-Eintrag).
 */
import type { PlatformConfig } from './types.ts';

const USER = '@([A-Za-z0-9._-]{1,40})';

export const tiktok: PlatformConfig = {
  id: 'tiktok',
  homePath: '/',
  leaveTo: 'startpage',

  rules: [
    { kind: 'never_touch', re: /^\/(?:login|signup|passport|auth|logout|account\/(?:security|password))(?:\/|$)/ },

    // Feeds
    { kind: 'feed_blocked', feature: 'tt_foryou', re: /^\/(?:foryou|for-you|fyp)?\/?$/ },
    { kind: 'feed_blocked', feature: 'tt_following', re: /^\/following\/?$/ },
    { kind: 'feed_blocked', feature: 'tt_explore', re: /^\/(?:explore|discover)\/?$/ },
    { kind: 'feed_blocked', feature: 'tt_explore', re: /^\/shortdrama(?:\/|$)/ },
    { kind: 'feed_blocked', feature: 'tt_live', re: /^\/live(?:\/|$)/ },
    { kind: 'feed_blocked', feature: 'tt_live', re: new RegExp(`^/${USER}/live(?:/|$)`) },
    { kind: 'friends_feed', feature: 'tt_friends', re: /^\/friends\/?$/ },

    // Einzelne Videos/Fotos
    { kind: 'video', re: new RegExp(`^/${USER}/(?:video|photo)/(\\d+)`), authorGroup: 1, idGroup: 2 },
    { kind: 'video', re: /^\/v\/(\d+)/, idGroup: 1 },

    // Suche & Raster
    { kind: 'search', re: /^\/search(?:\/(?:video|user|live|photo))?\/?$/, queryParam: 'q', kindWithQuery: 'search_results' },
    { kind: 'tag', re: /^\/(?:tag|music|discover)\// },

    // Soziales
    { kind: 'dm_inbox', re: /^\/messages(?:\/|$)/ },
    { kind: 'notifications', re: /^\/(?:inbox|notifications|activity)(?:\/|$)/ },

    // Profile (/profile = eigenes Profil in der mobilen Ansicht, ohne Benutzernamen in der URL)
    { kind: 'profile', re: new RegExp(`^/${USER}/?$`), authorGroup: 1 },
    { kind: 'profile', re: /^\/profile\/?$/ },
  ],


  // Mobile Knöpfe, die per JavaScript die App öffnen (Recon 05.12.2026).
  appTriggers: [
    '[data-e2e="open-titok-icon"]',
    '[data-e2e="fyp-launch-popup-confirm"]',
    '[data-e2e="bottom-cta-confirm-btn"]',
    '[data-e2e="open-app"]', '[data-e2e="open-app-button"]', '[data-e2e="launch-app"]',
    '[data-e2e="bottom-open-app"]', '[data-e2e="top-open-app"]',
  ].join(', '),

  css: {
    base: '',

    navEntries: {
      tt_foryou: `[data-e2e="nav-foryou"], a[href="/foryou"] { HIDE }`,
      tt_following: `[data-e2e="nav-following"], a[href="/following"] { HIDE }`,
      // „Home“ (home-icon) bleibt sichtbar: führt auf die erweiterungseigene Startseite.
      tt_explore: `[data-e2e="nav-explore"], a[href="/explore"],
[data-e2e="nav-short-drama"], a[href="/shortdrama"],
a[data-e2e="discover-icon"], a[href="/discover"], a[href^="/discover?"] { HIDE }`,
      tt_live: `[data-e2e="nav-live"], a[href="/live"], a[href^="/live?"] { HIDE }`,
      tt_friends: `[data-e2e="nav-friends"], a[href="/friends"] { HIDE }`,
    },

    appPrompts: `
a[href^="itms-apps:"], a[href^="itms-appss:"], a[href^="itms:"], a[href*="apps.apple.com"],
a[href*="itunes.apple.com"], a[href^="intent:"],
a[href^="snssdk"], a[href^="tiktok:"], a[href^="musically:"], a[href^="aweme:"],
a[href*="onelink.me"], a[href*="app.link"], a[href*="bnc.lt"], a[href*="adj.st"],
a[href*="app.adjust.com"], a[href^="/download"], a[href*="tiktok.com/download"],
a[href*="tiktokv.com/redirect"], a[href*="/download-link/"],
[data-e2e="open-app"], [data-e2e="open-app-button"], [data-e2e="launch-app"],
[data-e2e="bottom-open-app"], [data-e2e="top-open-app"],
[data-e2e="download-app"], [data-e2e="get-app"],
[data-e2e="open-titok-icon"], [data-e2e="fyp-launch-popup"],
[data-e2e="bottom-cta-container"] { HIDE }

[role="dialog"]:has(a[href*="apps.apple.com"]),
[role="dialog"]:has(a[href^="snssdk"]),
[role="dialog"]:has([data-e2e="open-app"]) { HIDE }

/* „TikTok ist bei TikTok – TikTok öffnen / Jetzt nicht“ (mobil, Recon 05.12.2026):
   Overlay > .app-launch-dialog-polyfill > … > [data-e2e="bottom-cta-container"] */
.app-launch-dialog-polyfill,
div:has(> .app-launch-dialog-polyfill),
div:has(> div > a[href*="tiktokv.com/redirect"]) { HIDE }

html:has([role="dialog"] a[href*="apps.apple.com"]) body,
html:has([role="dialog"] [data-e2e="open-app"]) body {
  overflow: auto !important;
  position: static !important;
}
`,

    polish: `
html { -webkit-text-size-adjust: 100% !important; }
* { -webkit-tap-highlight-color: transparent !important; }
video, [data-e2e="feed-video"] { touch-action: manipulation; }
[role="dialog"], [role="dialog"] * { overscroll-behavior: contain; }
/* TikTok setzt kein maximum-scale → iOS zoomt bei Feldern < 16px */
input, textarea, [contenteditable="true"] { font-size: max(16px, 1em) !important; }
`,

    route: {},

    gridLimit: `
[data-e2e="search_top-item-list"] > div:nth-child(n+LIMIT1),
[data-e2e="search_video-item-list"] > div:nth-child(n+LIMIT1),
[data-e2e="challenge-item-list"] > div:nth-child(n+LIMIT1),
[data-e2e="music-item-list"] > div:nth-child(n+LIMIT1) { HIDE }
`,

    // Einzelansicht: Liste nicht scrollbar, nur der erste Artikel (das geöffnete
    // Video) bleibt sichtbar, Weiter-/Zurück-Pfeile weg.
    playerLock: `
#column-list-container, [data-e2e="feed-video-list"],
div:has(> [data-e2e="recommend-list-item-container"]) {
  overflow: hidden !important;
  scroll-snap-type: none !important;
  overscroll-behavior: contain !important;
}
[data-e2e="recommend-list-item-container"] ~ [data-e2e="recommend-list-item-container"],
[data-e2e="feed-navigation-next"], [data-e2e="feed-navigation-prev"],
[data-e2e="view-nav-arrow"] { HIDE }
`,
  },
};
