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

/**
 * Desktop-Website: Viele Container haben keine data-e2e-Attribute, aber
 * Emotion-Klassen mit lesbarem Komponentennamen („css-1a2b3c-DivSideNavContainer e1x2y3“
 * oder „css-…-5e6d46e3--DivSideNavContainer …“). Wir matchen nur das Namens-Suffix –
 * nie den generierten Hash.
 */
const cls = (name: string) => `:is([class*="-${name} "], [class$="-${name}"])`;

/**
 * Nachrichtenseite der Desktop-Website: ohne Login nicht einsehbar, daher mehrere
 * Kandidaten für die Komponentennamen. Passt keiner, bleibt das Desktop-Layout.
 */
/** Höhe der unteren Tab-Leiste (Desktop-Website auf dem iPhone), ohne Safe Area. */
const BAR = 68;
/** Container der Seitenleiste, die im Handy-Layout „display: contents“ bekommen. */
const NAV_GROUPS = `:is(${['DivFixedContentContainer', 'DivScrollingContentContainer', 'DivMainNavContainer', 'DivSearchWrapper'].map(cls).join(', ')})`;

const DM_LIST = `:is(${['DivConversationListContainer', 'DivConversationList', 'DivConversationListWrapper', 'DivChatListContainer'].map(cls).join(', ')})`;
const DM_CHAT = `:is(${['DivChatBox', 'DivChatContainer', 'DivChatBoxContainer', 'DivChatMainContainer'].map(cls).join(', ')})`;
const DM_ROW = `:is(${['DivMessageContainer', 'DivMessageLayoutContainer', 'DivMessagesContainer'].map(cls).join(', ')}, div:has(> ${DM_LIST}))`;

export const tiktok: PlatformConfig = {
  id: 'tiktok',
  homePath: '/',
  // Gesperrte Feeds werden nicht verlassen, sondern auf tiktok.com ausgeblendet (css.feedHidden).
  leaveTo: 'hide',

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
      tt_foryou: `[data-e2e="nav-foryou"], div:has(> [data-e2e="nav-foryou"]), a[href="/foryou"] { HIDE }`,
      tt_following: `[data-e2e="nav-following"], div:has(> [data-e2e="nav-following"]), a[href="/following"] { HIDE }`,
      // „Home“ (home-icon) bleibt sichtbar: führt auf tiktok.com, dort ist der Feed ausgeblendet.
      tt_explore: `[data-e2e="nav-explore"], a[href="/explore"],
[data-e2e="nav-short-drama"], a[href="/shortdrama"],
div:has(> [data-e2e="nav-explore"]), div:has(> [data-e2e="nav-short-drama"]),
a[data-e2e="discover-icon"], a[href="/discover"], a[href^="/discover?"] { HIDE }`,
      tt_live: `[data-e2e="nav-live"], a[href="/live"], a[href^="/live?"],
${cls('DivLiveNavWrapper')} { HIDE }`,
      tt_friends: `[data-e2e="nav-friends"], div:has(> [data-e2e="nav-friends"]), a[href="/friends"] { HIDE }`,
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

/* Mobile Bottom-Sheets (Wrapper > [.tt-sheet__mask, .tt-sheet__container]), die in
   die App führen: ganzen Wrapper ausblenden, sonst bleibt die Abdunklung stehen. */
div:has(> .tt-sheet__mask):has(> .tt-sheet__container :is(
  a[href*="tiktokv.com/redirect"], a[href*="/download-link/"], a[href^="snssdk"],
  a[href*="apps.apple.com"], [data-e2e="bottom-cta-container"],
  [data-e2e="launch-popup-open"], [data-e2e="returning-popup-open"])) { HIDE }

/* Mobile Videoseite: „Jetzt ansehen / Jetzt nicht“-Dialog (TUX-Dialog, Recon 05.12.2026) */
.tux-base-dialog:has([data-e2e="launch-popup-open"]),
.tux-base-dialog:has([data-e2e="returning-popup-open"]) { HIDE }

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

    // Gesperrter Feed (Für dich, Folge ich, Explore, LIVE …): Inhalt weg, Navigation bleibt.
    // Desktop (Recon 05.12.2026): main#main-content-homepage_hot > #column-list-container >
    // article[data-e2e=recommend-list-item-container], daneben aside (Pfeile hoch/runter).
    feedHidden: `
[id^="main-content-"], #column-list-container, [data-e2e="recommend-list-item-container"],
[data-e2e="feed-video-list"], [data-e2e="feed-video"], ${cls('AsideOneColumnSidebar')},
${cls('DivFeedNavigationContainer')}, [data-e2e="feed-navigation-next"],
[data-e2e="feed-navigation-prev"], video { HIDE }
`,

    // Desktop-Website auf dem iPhone (Recon 05.12.2026, Desktop-DOM bei 393 pt Breite):
    // Seitenleiste → untere Tab-Leiste, Inhalte volle Breite, Video im Hochformat,
    // Kommentare darunter, Profil-Raster dreispaltig.
    // Sichtbare Vergrößerung der Tab-Leisten-Symbole, unabhängig vom Seitenzoom (core/css.ts).
    phoneNavZoom: 1.45,
    phoneLayout: `
/* ---- Seitenleiste → Tab-Leiste unten ---- */
${cls('DivSideNavPlaceholderContainer')} {
  width: 0 !important; min-width: 0 !important; flex: 0 0 0 !important;
}
${cls('DivSideNavContainer')} {
  position: fixed !important; inset: auto 0 0 0 !important;
  width: 100% !important; height: calc(${BAR}px + env(safe-area-inset-bottom)) !important;
  padding: 0 4px env(safe-area-inset-bottom) !important;
  display: flex !important; flex-direction: row !important;
  box-sizing: border-box !important;
  align-items: center !important; justify-content: safe center !important; gap: 4px !important;
  border-top: 1px solid rgba(128, 128, 128, 0.25) !important;
  border-right: 0 !important;
  z-index: 1000 !important; overflow: visible !important;
}
${cls('DivFixedContentContainer')}, ${cls('DivScrollingContentContainer')},
${cls('DivMainNavContainer')}, ${cls('DivSearchWrapper')} {
  display: contents !important;
}
/* Einträge: größer (Symbole + Tippflächen), mittig ohne Lücken aneinandergereiht.
   Abstandhalter der Desktop-Leiste (flex-grow, margin-top: auto …) werden neutralisiert. */
${NAV_GROUPS} > :not(${NAV_GROUPS}) {
  flex: 0 0 auto !important; width: auto !important; margin: 0 !important; zoom: NAVZOOM !important;
}
/* Hüllen ohne bedienbaren Eintrag (z. B. die Hülle um „Hochladen“, die sonst als leerer,
   100 % breiter Block alle Symbole aus dem Bild schiebt – Recon 05.12.2026). */
${NAV_GROUPS} > :not(${NAV_GROUPS}):not(:is(a, button)):not(:has(a, button)),
${NAV_GROUPS} > :not(${NAV_GROUPS}):has([data-e2e="nav-upload"]) { HIDE }
${cls('DivSideNavContainer')} ${cls('DivLogoWrapper')},
${cls('SubMainNavContentContainer')}, ${cls('SubMainNavFooterContainer')},
${cls('DivSideNavContainer')} ${cls('DivAnimationCover')},
div:has(> a[data-e2e="nav-upload"]) { HIDE }

/* ---- Hauptbereich: volle Breite, Platz für die Tab-Leiste ---- */
[id^="main-content-"], main#grid-main, ${cls('DivMainContainer')}, ${cls('UserContainer')} {
  margin-left: 0 !important; padding-left: 0 !important; padding-right: 0 !important;
  width: 100% !important; max-width: 100% !important; min-width: 0 !important;
}
[id^="main-content-"]:not(#main-content-video_detail) {
  padding-bottom: calc(${BAR + 10}px + env(safe-area-inset-bottom)) !important;
}
#top-right-action-bar > div:has(#top-right-get-coins-button),
#top-right-action-bar ${cls('DivVerticalDivider')} { HIDE }

/* ---- Schubladen der Seitenleiste (Suche, „Mehr“) als Vollbild über der Tab-Leiste ----
   DivSideNavContainer > [DivDrawerMask, DivDrawerContainer]. Die Schublade existiert nur,
   solange sie offen ist (Recon 05.12.2026). */
${cls('DivSideNavContainer')} ${cls('DivDrawerContainer')} {
  position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important;
  bottom: calc(${BAR}px + env(safe-area-inset-bottom)) !important;
  width: 100% !important; max-width: none !important; height: auto !important;
  padding-top: env(safe-area-inset-top) !important; border-radius: 0 !important;
  overflow-x: hidden !important; overflow-y: auto !important; z-index: 1001 !important;
}
${cls('DivSideNavContainer')} ${cls('DivDrawerMask')} {
  position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important;
  bottom: calc(${BAR}px + env(safe-area-inset-bottom)) !important;
  width: 100% !important; height: auto !important;
}
${cls('DivDrawerContainer')} ${cls('DivSearchContainer')},
${cls('DivDrawerContainer')} ${cls('DivSearchFormContainer')},
${cls('DivDrawerContainer')} form[data-e2e="search-box"] {
  width: auto !important; max-width: none !important; box-sizing: border-box !important;
}
${cls('DivDrawerContainer')} ${cls('DivSearchFormContainer')} { margin: 0 12px !important; }
${cls('DivDrawerCloseButtonContainer')} { top: calc(12px + env(safe-area-inset-top)) !important; right: 12px !important; }

/* ---- Nachrichten (/messages) ----
   Ohne Login nicht einsehbar → Komponentennamen geschätzt (mehrere Kandidaten, siehe
   docs/recon-tiktok.md). Liste als schmale Avatar-Spalte links, Chat daneben – so ist
   immer beides erreichbar, ohne Zurück-Knopf. */
:is([id^="main-content-message"], ${DM_ROW}) {
  display: flex !important; flex-direction: row !important;
  width: 100% !important; max-width: none !important; min-width: 0 !important;
  height: calc(100svh - ${BAR}px - env(safe-area-inset-bottom)) !important; min-height: 0 !important;
  margin: 0 !important; padding: 0 !important; gap: 0 !important;
}
${DM_LIST} {
  flex: 0 0 68px !important; width: 68px !important; min-width: 68px !important; max-width: 68px !important;
  height: 100% !important; overflow-x: hidden !important; overflow-y: auto !important;
  padding: 0 !important; margin: 0 !important; border-right: 1px solid rgba(128, 128, 128, 0.25) !important;
}
${DM_LIST} [data-e2e="chat-list-item"] {
  padding-left: 10px !important; padding-right: 0 !important; width: 68px !important; overflow: hidden !important;
}
${DM_CHAT} {
  flex: 1 1 auto !important; width: auto !important; min-width: 0 !important; max-width: none !important;
  height: 100% !important; margin: 0 !important;
}
${DM_CHAT} :is(textarea, [contenteditable="true"]) { min-width: 0 !important; }
html:has(${DM_LIST}) #fixed-top-container { HIDE }
#fixed-top-container { top: 6px !important; right: 6px !important; left: auto !important; width: auto !important; }

/* ---- Video-Seite: Video füllt den Bildschirm, Kommentare darunter ---- */
${cls('DivVideoDetailContainer')}, ${cls('DivVideoDetailContainer')} ${cls('DivContentContainer')} {
  display: block !important; height: auto !important; min-height: 0 !important;
  width: 100% !important; padding: 0 !important;
}
${cls('DivVideoDetailContainer')} ${cls('DivLeftContainer')} {
  width: 100% !important; max-width: none !important;
  height: calc(100svh - ${BAR}px - env(safe-area-inset-bottom)) !important;
}
${cls('DivVideoDetailContainer')} #column-list-container,
${cls('DivVideoDetailContainer')} [data-e2e="recommend-list-item-container"] {
  width: 100% !important; height: 100% !important; padding: 0 !important; margin: 0 !important;
}
${cls('DivVideoDetailContainer')} ${cls('DivContentFlexLayout')} {
  position: relative !important; width: 100% !important; height: 100% !important;
  padding: 0 !important; margin: 0 !important; gap: 0 !important;
}
${cls('DivVideoDetailContainer')} section[data-e2e="feed-video"] {
  width: 100% !important; max-width: none !important; height: 100% !important;
  border-radius: 0 !important;
}
${cls('DivVideoDetailContainer')} ${cls('SectionActionBarContainer')} {
  position: absolute !important; right: 6px !important; bottom: 24px !important;
  z-index: 5 !important;
}
${cls('DivVideoListTabBarWrapper')} {
  position: static !important; width: 100% !important; max-width: none !important;
  height: auto !important; padding: 8px 12px calc(${BAR + 18}px + env(safe-area-inset-bottom)) !important;
}
${cls('DivVideoListTabBarWrapper')} ${cls('VideoDetailContentPanelSpacer')} { HIDE }

/* ---- Video-Overlay (aus Profil/Suche geöffnet): Video oben, Infos + Kommentare darunter ----
   Overlay (fixed) > [Videospalte mit browse-close, DivContentContainer] */
div:has(> div > [data-e2e="browse-close"]) {
  display: flex !important; flex-direction: column !important;
  overflow-x: hidden !important; overflow-y: auto !important;
  -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important;
}
div:has(> [data-e2e="browse-close"]) {
  flex: none !important; width: 100% !important; max-width: none !important;
  height: 74svh !important; overflow: hidden !important;
}
div:has(> div > [data-e2e="browse-close"]) > ${cls('DivContentContainer')} {
  flex: none !important; width: 100% !important; max-width: none !important;
  height: auto !important; min-height: 60svh !important;
  padding-bottom: env(safe-area-inset-bottom) !important;
}

/* ---- Profil ---- */
${cls('DivShareLayoutContentV2')} { padding: 12px 12px 0 !important; }
${cls('CreatorPageHeader')} { flex-wrap: wrap !important; gap: 12px !important; height: auto !important; }
[data-e2e="user-avatar"], [data-e2e="user-avatar"] ${cls('DivAvatarWrapper')},
[data-e2e="user-avatar-surface"], [data-e2e="user-avatar-surface"] img {
  width: 84px !important; height: 84px !important; min-width: 84px !important; flex: none !important;
}
${cls('CreatorPageHeaderShareContainer')} {
  flex: 1 1 220px !important; min-width: 0 !important; margin: 0 !important; height: auto !important;
}
${cls('DivButtonPanelWrapper')}, ${cls('H3CountInfos')}, ${cls('DivUserIdentifierWrapper')} {
  flex-wrap: wrap !important; gap: 6px 12px !important; height: auto !important;
}
${cls('DivFeedTabWrapper')} { flex-wrap: wrap !important; }
${cls('DivVideoFeedTab')} { overflow-x: auto !important; max-width: 100% !important; }
#user-post-sort-control { margin-left: 0 !important; }
#user-post-item-list {
  display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 2px !important;
}
#user-post-item-list > div { width: auto !important; min-width: 0 !important; }
${cls('DivPlaylistContainer')} { overflow-x: auto !important; }

/* ---- Suche ---- */
${cls('DivSearchBodyContainer')}, ${cls('DivSearchContentBodyContainer')} {
  padding: 0 8px !important; width: 100% !important; max-width: none !important;
}
#search-tabs { overflow-x: auto !important; top: 0 !important; }
[data-e2e="search_top-item-list"], [data-e2e="search_video-item-list"],
[data-e2e="challenge-item-list"], [data-e2e="music-item-list"] {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 6px !important;
}
`,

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
