/**
 * ★ TikTok – zentrale Konfiguration ★
 *
 * Alle URL-Regeln und Selektoren für tiktok.com. TikTok setzt viele
 * `data-e2e`-Attribute (Test-IDs), die deutlich stabiler sind als die
 * generierten Klassennamen – die bevorzugen wir.
 *
 * Status der Selektoren: siehe docs/recon-tiktok.md.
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

    // Profile
    { kind: 'profile', re: new RegExp(`^/${USER}/?$`), authorGroup: 1 },
  ],


  css: {
    base: '',

    navEntries: {
      tt_foryou: `[data-e2e="nav-foryou"], a[href="/foryou"] { HIDE }`,
      tt_following: `[data-e2e="nav-following"], a[href="/following"] { HIDE }`,
      tt_explore: `[data-e2e="nav-explore"], a[href="/explore"] { HIDE }`,
      tt_live: `[data-e2e="nav-live"], a[href="/live"], a[href^="/live?"] { HIDE }`,
      tt_friends: `[data-e2e="nav-friends"], a[href="/friends"] { HIDE }`,
    },

    appPrompts: `
a[href^="itms-apps:"], a[href^="itms-appss:"], a[href*="apps.apple.com"],
a[href^="snssdk"], a[href^="tiktok:"], a[href*="onelink.me"], a[href*="app.link"],
[data-e2e="open-app"], [data-e2e="open-app-button"], [data-e2e="launch-app"],
[data-e2e="bottom-open-app"], [data-e2e="top-open-app"],
[data-e2e="download-app"], [data-e2e="get-app"] { HIDE }

[role="dialog"]:has(a[href*="apps.apple.com"]),
[role="dialog"]:has(a[href^="snssdk"]),
[role="dialog"]:has([data-e2e="open-app"]) { HIDE }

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

    route: {
      // Auf Video-Seiten: Empfehlungen unter/neben dem Video ausblenden.
      video: `
[data-e2e="recommend-list-item-container"], [data-e2e="related-video-list"],
[data-e2e="video-recommend"], [data-e2e="more-videos"] { HIDE }
`,
    },

    gridLimit: `
[data-e2e="search_top-item-list"] > div:nth-child(n+LIMIT1),
[data-e2e="search_video-item-list"] > div:nth-child(n+LIMIT1),
[data-e2e="challenge-item-list"] > div:nth-child(n+LIMIT1),
[data-e2e="music-item-list"] > div:nth-child(n+LIMIT1) { HIDE }
`,

    playerLock: `
[data-e2e="feed-video-list"], [data-e2e="swiper"], div:has(> [data-e2e="recommend-list-item-container"]) {
  overflow: hidden !important; overscroll-behavior: contain !important;
}
`,
  },
};
