"use strict";
(() => {
  // src/platforms/tiktok.config.ts
  var USER = "@([A-Za-z0-9._-]{1,40})";
  var cls = (name) => `:is([class*="-${name} "], [class$="-${name}"])`;
  var BAR = 68;
  var NAV_GROUPS = `:is(${["DivFixedContentContainer", "DivScrollingContentContainer", "DivMainNavContainer", "DivSearchWrapper"].map(cls).join(", ")})`;
  var DM_LIST = `:is(${["DivConversationListContainer", "DivConversationList", "DivConversationListWrapper", "DivChatListContainer"].map(cls).join(", ")})`;
  var DM_CHAT = `:is(${["DivChatBox", "DivChatContainer", "DivChatBoxContainer", "DivChatMainContainer"].map(cls).join(", ")})`;
  var DM_ROW = `:is(${["DivMessageContainer", "DivMessageLayoutContainer", "DivMessagesContainer"].map(cls).join(", ")}, div:has(> ${DM_LIST}))`;
  var tiktok = {
    id: "tiktok",
    homePath: "/",
    // Gesperrte Feeds werden nicht verlassen, sondern auf tiktok.com ausgeblendet (css.feedHidden).
    leaveTo: "hide",
    rules: [
      { kind: "never_touch", re: /^\/(?:login|signup|passport|auth|logout|account\/(?:security|password))(?:\/|$)/ },
      // Feeds
      { kind: "feed_blocked", feature: "tt_foryou", re: /^\/(?:foryou|for-you|fyp)?\/?$/ },
      { kind: "feed_blocked", feature: "tt_following", re: /^\/following\/?$/ },
      { kind: "feed_blocked", feature: "tt_explore", re: /^\/(?:explore|discover)\/?$/ },
      { kind: "feed_blocked", feature: "tt_explore", re: /^\/shortdrama(?:\/|$)/ },
      { kind: "feed_blocked", feature: "tt_live", re: /^\/live(?:\/|$)/ },
      { kind: "feed_blocked", feature: "tt_live", re: new RegExp(`^/${USER}/live(?:/|$)`) },
      { kind: "friends_feed", feature: "tt_friends", re: /^\/friends\/?$/ },
      // Einzelne Videos/Fotos
      { kind: "video", re: new RegExp(`^/${USER}/(?:video|photo)/(\\d+)`), authorGroup: 1, idGroup: 2 },
      { kind: "video", re: /^\/v\/(\d+)/, idGroup: 1 },
      // Suche & Raster
      { kind: "search", re: /^\/search(?:\/(?:video|user|live|photo))?\/?$/, queryParam: "q", kindWithQuery: "search_results" },
      { kind: "tag", re: /^\/(?:tag|music|discover)\// },
      // Soziales
      { kind: "dm_inbox", re: /^\/messages(?:\/|$)/ },
      { kind: "notifications", re: /^\/(?:inbox|notifications|activity)(?:\/|$)/ },
      // Profile (/profile = eigenes Profil in der mobilen Ansicht, ohne Benutzernamen in der URL)
      { kind: "profile", re: new RegExp(`^/${USER}/?$`), authorGroup: 1 },
      { kind: "profile", re: /^\/profile\/?$/ }
    ],
    // Mobile Knöpfe, die per JavaScript die App öffnen (Recon 05.12.2026).
    appTriggers: [
      '[data-e2e="open-titok-icon"]',
      '[data-e2e="fyp-launch-popup-confirm"]',
      '[data-e2e="bottom-cta-confirm-btn"]',
      '[data-e2e="open-app"]',
      '[data-e2e="open-app-button"]',
      '[data-e2e="launch-app"]',
      '[data-e2e="bottom-open-app"]',
      '[data-e2e="top-open-app"]'
    ].join(", "),
    css: {
      base: "",
      navEntries: {
        tt_foryou: `[data-e2e="nav-foryou"], div:has(> [data-e2e="nav-foryou"]), a[href="/foryou"] { HIDE }`,
        tt_following: `[data-e2e="nav-following"], div:has(> [data-e2e="nav-following"]), a[href="/following"] { HIDE }`,
        // „Home“ (home-icon) bleibt sichtbar: führt auf tiktok.com, dort ist der Feed ausgeblendet.
        tt_explore: `[data-e2e="nav-explore"], a[href="/explore"],
[data-e2e="nav-short-drama"], a[href="/shortdrama"],
div:has(> [data-e2e="nav-explore"]), div:has(> [data-e2e="nav-short-drama"]),
a[data-e2e="discover-icon"], a[href="/discover"], a[href^="/discover?"] { HIDE }`,
        tt_live: `[data-e2e="nav-live"], a[href="/live"], a[href^="/live?"],
${cls("DivLiveNavWrapper")} { HIDE }`,
        tt_friends: `[data-e2e="nav-friends"], div:has(> [data-e2e="nav-friends"]), a[href="/friends"] { HIDE }`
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
[data-e2e="feed-video-list"], [data-e2e="feed-video"], ${cls("AsideOneColumnSidebar")},
${cls("DivFeedNavigationContainer")}, [data-e2e="feed-navigation-next"],
[data-e2e="feed-navigation-prev"], video { HIDE }
`,
      // Desktop-Website auf dem iPhone (Recon 05.12.2026, Desktop-DOM bei 393 pt Breite):
      // Seitenleiste → untere Tab-Leiste, Inhalte volle Breite, Video im Hochformat,
      // Kommentare darunter, Profil-Raster dreispaltig.
      // Sichtbare Vergrößerung der Tab-Leisten-Symbole, unabhängig vom Seitenzoom (core/css.ts).
      phoneNavZoom: 1.45,
      phoneLayout: `
/* ---- Seitenleiste → Tab-Leiste unten ---- */
${cls("DivSideNavPlaceholderContainer")} {
  width: 0 !important; min-width: 0 !important; flex: 0 0 0 !important;
}
${cls("DivSideNavContainer")} {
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
${cls("DivFixedContentContainer")}, ${cls("DivScrollingContentContainer")},
${cls("DivMainNavContainer")}, ${cls("DivSearchWrapper")} {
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
${cls("DivSideNavContainer")} ${cls("DivLogoWrapper")},
${cls("SubMainNavContentContainer")}, ${cls("SubMainNavFooterContainer")},
${cls("DivSideNavContainer")} ${cls("DivAnimationCover")},
div:has(> a[data-e2e="nav-upload"]) { HIDE }

/* ---- Hauptbereich: volle Breite, Platz für die Tab-Leiste ---- */
[id^="main-content-"], main#grid-main, ${cls("DivMainContainer")}, ${cls("UserContainer")} {
  margin-left: 0 !important; padding-left: 0 !important; padding-right: 0 !important;
  width: 100% !important; max-width: 100% !important; min-width: 0 !important;
}
[id^="main-content-"]:not(#main-content-video_detail) {
  padding-bottom: calc(${BAR + 10}px + env(safe-area-inset-bottom)) !important;
}
#top-right-action-bar > div:has(#top-right-get-coins-button),
#top-right-action-bar ${cls("DivVerticalDivider")} { HIDE }

/* ---- Schubladen der Seitenleiste (Suche, „Mehr“) als Vollbild über der Tab-Leiste ----
   DivSideNavContainer > [DivDrawerMask, DivDrawerContainer]. Die Schublade existiert nur,
   solange sie offen ist (Recon 05.12.2026). */
${cls("DivSideNavContainer")} ${cls("DivDrawerContainer")} {
  position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important;
  bottom: calc(${BAR}px + env(safe-area-inset-bottom)) !important;
  width: 100% !important; max-width: none !important; height: auto !important;
  padding-top: env(safe-area-inset-top) !important; border-radius: 0 !important;
  overflow-x: hidden !important; overflow-y: auto !important; z-index: 1001 !important;
}
${cls("DivSideNavContainer")} ${cls("DivDrawerMask")} {
  position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important;
  bottom: calc(${BAR}px + env(safe-area-inset-bottom)) !important;
  width: 100% !important; height: auto !important;
}
${cls("DivDrawerContainer")} ${cls("DivSearchContainer")},
${cls("DivDrawerContainer")} ${cls("DivSearchFormContainer")},
${cls("DivDrawerContainer")} form[data-e2e="search-box"] {
  width: auto !important; max-width: none !important; box-sizing: border-box !important;
}
${cls("DivDrawerContainer")} ${cls("DivSearchFormContainer")} { margin: 0 12px !important; }
${cls("DivDrawerCloseButtonContainer")} { top: calc(12px + env(safe-area-inset-top)) !important; right: 12px !important; }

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
${cls("DivVideoDetailContainer")}, ${cls("DivVideoDetailContainer")} ${cls("DivContentContainer")} {
  display: block !important; height: auto !important; min-height: 0 !important;
  width: 100% !important; padding: 0 !important;
}
${cls("DivVideoDetailContainer")} ${cls("DivLeftContainer")} {
  width: 100% !important; max-width: none !important;
  height: calc(100svh - ${BAR}px - env(safe-area-inset-bottom)) !important;
}
${cls("DivVideoDetailContainer")} #column-list-container,
${cls("DivVideoDetailContainer")} [data-e2e="recommend-list-item-container"] {
  width: 100% !important; height: 100% !important; padding: 0 !important; margin: 0 !important;
}
${cls("DivVideoDetailContainer")} ${cls("DivContentFlexLayout")} {
  position: relative !important; width: 100% !important; height: 100% !important;
  padding: 0 !important; margin: 0 !important; gap: 0 !important;
}
${cls("DivVideoDetailContainer")} section[data-e2e="feed-video"] {
  width: 100% !important; max-width: none !important; height: 100% !important;
  border-radius: 0 !important;
}
${cls("DivVideoDetailContainer")} ${cls("SectionActionBarContainer")} {
  position: absolute !important; right: 6px !important; bottom: 24px !important;
  z-index: 5 !important;
}
${cls("DivVideoListTabBarWrapper")} {
  position: static !important; width: 100% !important; max-width: none !important;
  height: auto !important; padding: 8px 12px calc(${BAR + 18}px + env(safe-area-inset-bottom)) !important;
}
${cls("DivVideoListTabBarWrapper")} ${cls("VideoDetailContentPanelSpacer")} { HIDE }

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
div:has(> div > [data-e2e="browse-close"]) > ${cls("DivContentContainer")} {
  flex: none !important; width: 100% !important; max-width: none !important;
  height: auto !important; min-height: 60svh !important;
  padding-bottom: env(safe-area-inset-bottom) !important;
}

/* ---- Profil ---- */
${cls("DivShareLayoutContentV2")} { padding: 12px 12px 0 !important; }
${cls("CreatorPageHeader")} { flex-wrap: wrap !important; gap: 12px !important; height: auto !important; }
[data-e2e="user-avatar"], [data-e2e="user-avatar"] ${cls("DivAvatarWrapper")},
[data-e2e="user-avatar-surface"], [data-e2e="user-avatar-surface"] img {
  width: 84px !important; height: 84px !important; min-width: 84px !important; flex: none !important;
}
${cls("CreatorPageHeaderShareContainer")} {
  flex: 1 1 220px !important; min-width: 0 !important; margin: 0 !important; height: auto !important;
}
${cls("DivButtonPanelWrapper")}, ${cls("H3CountInfos")}, ${cls("DivUserIdentifierWrapper")} {
  flex-wrap: wrap !important; gap: 6px 12px !important; height: auto !important;
}
${cls("DivFeedTabWrapper")} { flex-wrap: wrap !important; }
${cls("DivVideoFeedTab")} { overflow-x: auto !important; max-width: 100% !important; }
#user-post-sort-control { margin-left: 0 !important; }
#user-post-item-list {
  display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 2px !important;
}
#user-post-item-list > div { width: auto !important; min-width: 0 !important; }
${cls("DivPlaylistContainer")} { overflow-x: auto !important; }

/* ---- Suche ---- */
${cls("DivSearchBodyContainer")}, ${cls("DivSearchContentBodyContainer")} {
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
`
    }
  };

  // src/core/app-guard.ts
  var APP_HREF_RE = new RegExp(
    [
      // App-Schemata
      "^(?:itms|itms-apps|itms-appss|itms-services|instagram|instagram-stories|snssdk\\d*|tiktok|musically|aweme|intent|fb|fb-messenger|fbapi)\\s*:",
      // App Store
      "^(?:https?:)?//(?:apps|itunes)\\.apple\\.com/",
      // Deep-Link-/Attributionsdienste
      "^(?:https?:)?//[^/]*(?:onelink\\.me|app\\.link|bnc\\.lt|adj\\.st|app\\.adjust\\.com|smart\\.link|page\\.link|go\\.link)(?:/|$)",
      // TikTok-Weiterleitung in die App: https://app-va.tiktokv.com/redirect/?redirect_url=snssdk…
      "^(?:https?:)?//[^/]*tiktokv\\.com/redirect",
      "^(?:https?://(?:www\\.)?tiktok\\.com)?/download-link/",
      // Download-Seiten der Plattformen (leiten in den App Store weiter)
      "^(?:https?://(?:www\\.)?(?:instagram|tiktok)\\.com)?/download(?:/|\\?|$)"
    ].join("|"),
    "i"
  );
  var APP_LABEL_RE = new RegExp(
    "^(?:" + [
      "(?:in der |in |zur )?app (?:öffnen|holen|laden|herunterladen|installieren|nutzen|verwenden|ansehen|anschauen|wechseln)",
      "öffne (?:die )?app",
      "(?:weiter|fortfahren|weiterschauen|ansehen|anschauen) in der app",
      "in der app (?:weiter|weiterschauen|fortfahren|ansehen|anschauen|öffnen)",
      "(?:instagram|tiktok)(?:[ -]app)? (?:öffnen|holen|herunterladen|laden)",
      "zur app",
      "jetzt (?:herunterladen|installieren)",
      "open(?: in)?(?: the)?(?: instagram| tiktok)? app",
      "open (?:instagram|tiktok)",
      "(?:get|download|install|use|try)(?: the)?(?: instagram| tiktok)? app",
      "(?:switch to|continue in|watch in|view in|keep watching in)(?: the)? app"
    ].join("|") + ")$",
    "i"
  );
  var INTERACTIVE = 'a[href], button, [role="button"], [role="link"]';
  var MAX_LABEL_LEN = 40;
  function normalizeLabel(text) {
    return text.replace(/\s+/g, " ").replace(/[„“”"'’!.…:>›→]+/g, "").trim().toLowerCase();
  }
  function isAppOpener(href, label) {
    if (href && APP_HREF_RE.test(href.trim())) return true;
    if (label) {
      const l = normalizeLabel(label);
      if (l && l.length <= MAX_LABEL_LEN && APP_LABEL_RE.test(l)) return true;
    }
    return false;
  }
  function findOpener(target, extraSelector) {
    if (!(target instanceof Element)) return null;
    if (extraSelector) {
      try {
        const hit = target.closest(extraSelector);
        if (hit) return hit;
      } catch {
      }
    }
    const el = target.closest(INTERACTIVE);
    if (!el) return null;
    const href = el.getAttribute("href");
    const label = (el.textContent?.length ?? 0) <= MAX_LABEL_LEN * 2 ? (el.textContent ?? "") || el.getAttribute("aria-label") : el.getAttribute("aria-label");
    return isAppOpener(href, label) ? el : null;
  }
  function guardAppOpeners(config, isActive, log) {
    const handler = (ev) => {
      if (!isActive()) return;
      const el = findOpener(ev.target, config.appTriggers);
      if (!el) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (ev.type === "click") log("app-opener blocked", el.getAttribute("href") ?? normalizeLabel(el.textContent ?? ""));
    };
    for (const type of ["click", "auxclick", "touchend", "pointerup", "mouseup"]) {
      window.addEventListener(type, handler, { capture: true, passive: false });
    }
  }

  // src/core/css.ts
  var HIDE_REAL = "display: none !important;";
  var HIDE_DEBUG = "outline: 3px dashed #ff00aa !important; outline-offset: -3px !important; opacity: 0.35 !important;";
  var LEAVING_CSS = `
html, body { background: #000 !important; }
body > * { visibility: hidden !important; }
video, audio { visibility: hidden !important; }
`;
  var GRID_KINDS = /* @__PURE__ */ new Set(["search_results", "tag", "search"]);
  function buildCss(config, sw, st) {
    if (!sw.enabled || st.routeKind === "never_touch") return "";
    const c = config.css;
    const parts = [];
    const add = (label, css2) => {
      if (css2 && css2.trim()) parts.push(`/* ${label} */
${css2.trim()}`);
    };
    add("base", c.base);
    for (const f of st.activeFeatures) add(`nav:${f}`, c.navEntries[f]);
    if (sw.hideAppPrompts) add("appPrompts", c.appPrompts);
    if (sw.uiPolish) add("polish", c.polish);
    if (sw.phoneLayout && st.desktopOnPhone) {
      const zoom = Math.min(200, Math.max(100, Math.round(Number(sw.pageZoom) || 100)));
      const navZoom = ((c.phoneNavZoom ?? 1) / (zoom / 100)).toFixed(3);
      add("phoneLayout", c.phoneLayout?.replaceAll("NAVZOOM", navZoom));
      if (zoom > 100) add("pageZoom", `html { zoom: ${zoom / 100} !important; }`);
    }
    if (st.routeKind === "explore") {
      if (sw.blockExploreGrid) add("route:explore", c.route.explore);
    } else {
      add(`route:${st.routeKind}`, c.route[st.routeKind]);
    }
    if (sw.searchGridLimit > 0 && GRID_KINDS.has(st.routeKind)) {
      const n = Math.max(1, Math.floor(sw.searchGridLimit));
      add("gridLimit", c.gridLimit.replaceAll("ROWS", String(Math.ceil(n / 3) + 1)).replaceAll("LIMIT1", String(n + 1)));
    }
    if (st.feedHidden) add("feedHidden", c.feedHidden);
    if (st.playerLock) add("playerLock", c.playerLock);
    if (st.routeKind === "home") {
      if (sw.hideHomeFeedVideos) add("homeVideos", c.homeVideos);
      if (sw.hideSuggestedPosts) add("suggestedPosts", c.suggestedPosts);
    }
    let css = parts.join("\n\n");
    css = css.replaceAll("{ HIDE }", `{ ${st.debug ? HIDE_DEBUG : HIDE_REAL} }`);
    css = css.replaceAll("HIDE", st.debug ? HIDE_DEBUG : HIDE_REAL);
    if (st.leaving) css += `

/* leaving */
${LEAVING_CSS.trim()}`;
    return css;
  }

  // src/core/device.ts
  function isDesktopSiteOnPhone(ua, maxTouchPoints, screenW, screenH) {
    return /\bMacintosh\b/.test(ua) && maxTouchPoints > 1 && Math.min(screenW, screenH) < 600;
  }

  // src/core/route.ts
  var MEDIA_KINDS = /* @__PURE__ */ new Set(["video", "post"]);
  function isMedia(route) {
    return !!route && MEDIA_KINDS.has(route.kind);
  }
  function normalizePath(pathname) {
    let p = pathname || "/";
    if (!p.startsWith("/")) p = "/" + p;
    p = p.replace(/\/{2,}/g, "/");
    return p;
  }
  function classify(config, url) {
    const u = typeof url === "string" ? new URL(url) : url;
    const path = normalizePath(u.pathname);
    for (const rule of config.rules) {
      const m = rule.re.exec(path);
      if (!m) continue;
      let kind = rule.kind;
      let hasQuery = false;
      if (rule.queryParam) {
        const q = u.searchParams.get(rule.queryParam);
        hasQuery = !!q && q.trim().length > 0;
        if (hasQuery && rule.kindWithQuery) kind = rule.kindWithQuery;
      }
      const route = { kind, path };
      if (rule.feature) route.feature = rule.feature;
      if (rule.idGroup !== void 0 && m[rule.idGroup]) route.mediaId = m[rule.idGroup];
      if (rule.authorGroup !== void 0 && m[rule.authorGroup]) {
        route.author = m[rule.authorGroup].toLowerCase();
      }
      if (hasQuery) route.hasQuery = true;
      return route;
    }
    return { kind: "other", path };
  }
  function classifyHref(config, href, base) {
    try {
      const u = new URL(href, base);
      if (u.protocol !== "https:" && u.protocol !== "http:") return null;
      if (u.host !== new URL(base).host) return null;
      return classify(config, u);
    } catch {
      return null;
    }
  }

  // src/core/intent.ts
  function trackIntents(config) {
    let last = null;
    const onTap = (ev) => {
      const t = ev.target;
      if (!(t instanceof Element)) return;
      const a = t.closest("a[href]");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href) return;
      const target = classifyHref(config, href, location.href);
      if (!target) return;
      last = { target, ts: Date.now() };
    };
    document.addEventListener("click", onTap, { capture: true, passive: true });
    return {
      current: () => last,
      clear: () => {
        last = null;
      }
    };
  }

  // src/core/messages.ts
  var STORAGE_KEYS = {
    settings: "settings",
    state: "state"
  };

  // src/core/nav-watcher.ts
  function urlKey(href) {
    const i = href.indexOf("#");
    return i === -1 ? href : href.slice(0, i);
  }
  function watchNavigation(onChange) {
    let last = urlKey(location.href);
    const check = (source = "interval") => {
      const now = urlKey(location.href);
      if (now !== last) {
        last = now;
        onChange(location.href, source);
      }
    };
    let hasNavigationApi = false;
    try {
      const nav = window.navigation;
      if (nav && typeof nav.addEventListener === "function") {
        nav.addEventListener("currententrychange", () => check("navigation-api"));
        nav.addEventListener("navigatesuccess", () => check("navigation-api"));
        hasNavigationApi = true;
      }
    } catch {
      hasNavigationApi = false;
    }
    window.addEventListener("popstate", () => check("popstate"));
    let scheduled = false;
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        check("mutation");
      });
    });
    const startObserving = () => {
      observer.observe(document.documentElement, { childList: true, subtree: true });
    };
    if (document.documentElement) startObserving();
    else document.addEventListener("readystatechange", startObserving, { once: true });
    setInterval(() => check("interval"), 500);
    return { check, hasNavigationApi };
  }

  // src/core/policy.ts
  var EMPTY_CONTEXT = {
    lastRoute: null,
    origin: null,
    allowedId: null,
    allowedUrl: null,
    allowedAuthor: null,
    originUrl: null
  };
  var INTENT_WINDOW_MS = 2500;
  function originOf(route) {
    if (!route) return "direct";
    const map = {
      dm_inbox: "dm",
      dm_thread: "dm",
      search: "search",
      search_results: "search",
      tag: "search",
      explore: "search",
      profile: "profile",
      profile_videos: "profile",
      home: "home",
      notifications: "notifications",
      friends_feed: "friends",
      stories: "stories"
    };
    return map[route.kind] ?? "other";
  }
  function intentMatches(intent, next, now) {
    if (!intent || now - intent.ts > INTENT_WINDOW_MS || now < intent.ts) return false;
    if (intent.target.path === next.path) return true;
    return !!intent.target.mediaId && intent.target.mediaId === next.mediaId;
  }
  function startSession(ctx, prev, prevUrl, next, nextUrl) {
    const origin = originOf(prev);
    return {
      ...ctx,
      lastRoute: next,
      origin,
      allowedId: next.mediaId ?? null,
      allowedUrl: nextUrl,
      // Eigenes Profil (/profile) hat keinen Namen in der URL → Autor des ersten Videos.
      allowedAuthor: origin === "profile" ? prev?.author ?? next.author ?? null : null,
      originUrl: prevUrl
    };
  }
  function decide(input) {
    const { prev, next, nextUrl, prevUrl, ctx, intent, now, flags } = input;
    if (next.kind === "never_touch") {
      return { action: "allow", ctx: { ...EMPTY_CONTEXT, lastRoute: next }, reason: "never_touch" };
    }
    if (next.kind === "feed_blocked" && flags.feedBlocked(next)) {
      return { action: "leave", ctx: { ...ctx }, reason: `feed:${next.feature ?? "?"}` };
    }
    if (next.kind === "friends_feed" && next.feature && flags.feedBlocked(next)) {
      return { action: "leave", ctx: { ...ctx }, reason: `feed:${next.feature}` };
    }
    if (intent && now - intent.ts <= INTENT_WINDOW_MS && intent.target.kind === "feed_blocked" && flags.feedBlocked(intent.target) && isMedia(next) && !isMedia(prev)) {
      return { action: "leave", ctx: { ...ctx }, reason: "feed-entry-tap" };
    }
    if (!isMedia(next)) {
      return {
        action: "allow",
        ctx: { ...ctx, lastRoute: next, origin: null, allowedId: null, allowedUrl: null, allowedAuthor: null, originUrl: null },
        reason: "not-media"
      };
    }
    if (!flags.singleVideoLock) {
      return { action: "allow", ctx: startSession(ctx, prev, prevUrl, next, nextUrl), reason: "lock-off" };
    }
    if (next.mediaId && next.mediaId === ctx.allowedId) {
      return { action: "allow", ctx: { ...ctx, lastRoute: next }, reason: "same-media" };
    }
    if (!isMedia(prev)) {
      return { action: "allow", ctx: startSession(ctx, prev, prevUrl, next, nextUrl), reason: `enter:${originOf(prev)}` };
    }
    if (intentMatches(intent, next, now)) {
      const keepProfile = ctx.origin === "profile" && ctx.allowedAuthor;
      return {
        action: "allow",
        ctx: {
          ...ctx,
          lastRoute: next,
          allowedId: next.mediaId ?? null,
          allowedUrl: nextUrl,
          allowedAuthor: keepProfile ? ctx.allowedAuthor : null,
          origin: keepProfile ? "profile" : ctx.origin
        },
        reason: "tap"
      };
    }
    if (ctx.origin === "friends") {
      return { action: "allow", ctx: { ...ctx, lastRoute: next, allowedId: next.mediaId ?? null, allowedUrl: nextUrl }, reason: "friends-swipe" };
    }
    if (ctx.origin === "profile" && flags.allowProfileSwipe && ctx.allowedAuthor) {
      const author = next.author ?? input.domAuthor ?? null;
      if (author && author === ctx.allowedAuthor) {
        return {
          action: "allow",
          ctx: { ...ctx, lastRoute: next, allowedId: next.mediaId ?? null, allowedUrl: nextUrl },
          reason: "profile-swipe"
        };
      }
      return { action: "revert", ctx: { ...ctx }, to: ctx.allowedUrl, reason: `profile-swipe-foreign:${author ?? "unknown"}` };
    }
    return { action: "revert", ctx: { ...ctx }, to: ctx.allowedUrl, reason: "swipe" };
  }

  // src/core/settings.ts
  var DEFAULT_SETTINGS = {
    v: 1,
    instagram: {
      enabled: true,
      blockReelsFeed: true,
      blockExploreGrid: true,
      singleVideoLock: true,
      allowProfileSwipe: true,
      hideHomeFeedVideos: false,
      hideSuggestedPosts: true,
      searchGridLimit: 24,
      hideAppPrompts: true,
      uiPolish: true
    },
    tiktok: {
      enabled: true,
      blockForYou: true,
      blockFollowing: true,
      blockExplore: true,
      blockLive: true,
      blockFriends: false,
      singleVideoLock: true,
      allowProfileSwipe: true,
      searchGridLimit: 24,
      hideAppPrompts: true,
      uiPolish: true,
      phoneLayout: true,
      pageZoom: 125
    },
    general: {
      pauseWaitSeconds: 30,
      pauseOptionsMin: [5, 10, 15],
      debugMode: false
    }
  };
  var DEFAULT_STATE = {
    pauseUntil: null,
    pausesToday: { date: "", count: 0 }
  };
  function mergeSettings(raw) {
    const r = raw && typeof raw === "object" ? raw : {};
    return {
      v: 1,
      instagram: { ...DEFAULT_SETTINGS.instagram, ...r.instagram ?? {} },
      tiktok: { ...DEFAULT_SETTINGS.tiktok, ...r.tiktok ?? {} },
      general: { ...DEFAULT_SETTINGS.general, ...r.general ?? {} }
    };
  }
  function mergeState(raw) {
    const r = raw && typeof raw === "object" ? raw : {};
    return {
      pauseUntil: typeof r.pauseUntil === "number" ? r.pauseUntil : null,
      pausesToday: r.pausesToday && typeof r.pausesToday.date === "string" ? { date: r.pausesToday.date, count: Number(r.pausesToday.count) || 0 } : { date: "", count: 0 }
    };
  }
  function isPaused(state, now) {
    return state.pauseUntil !== null && state.pauseUntil > now;
  }
  function featureEnabled(settings, feature) {
    switch (feature) {
      case "ig_reels":
        return settings.instagram.blockReelsFeed;
      case "tt_foryou":
        return settings.tiktok.blockForYou;
      case "tt_following":
        return settings.tiktok.blockFollowing;
      case "tt_explore":
        return settings.tiktok.blockExplore;
      case "tt_live":
        return settings.tiktok.blockLive;
      case "tt_friends":
        return settings.tiktok.blockFriends;
    }
  }
  function switchesFor(settings, id) {
    if (id === "instagram") {
      const s2 = settings.instagram;
      return {
        enabled: s2.enabled,
        singleVideoLock: s2.singleVideoLock,
        allowProfileSwipe: s2.allowProfileSwipe,
        searchGridLimit: s2.searchGridLimit,
        hideAppPrompts: s2.hideAppPrompts,
        uiPolish: s2.uiPolish,
        blockExploreGrid: s2.blockExploreGrid,
        hideHomeFeedVideos: s2.hideHomeFeedVideos,
        hideSuggestedPosts: s2.hideSuggestedPosts,
        phoneLayout: false,
        pageZoom: 100
      };
    }
    const s = settings.tiktok;
    return {
      enabled: s.enabled,
      singleVideoLock: s.singleVideoLock,
      allowProfileSwipe: s.allowProfileSwipe,
      searchGridLimit: s.searchGridLimit,
      hideAppPrompts: s.hideAppPrompts,
      uiPolish: s.uiPolish,
      blockExploreGrid: false,
      hideHomeFeedVideos: false,
      hideSuggestedPosts: false,
      phoneLayout: s.phoneLayout,
      pageZoom: s.pageZoom
    };
  }

  // src/core/runtime.ts
  var REVERT_BURST = 3;
  var REVERT_WINDOW_MS = 4e3;
  var MIN_ACTION_GAP_MS = 800;
  function send(msg) {
    return browser.runtime.sendMessage(msg).catch(() => void 0);
  }
  function runPlatform(config) {
    if (window.top !== window) return;
    let settings = DEFAULT_SETTINGS;
    let state = DEFAULT_STATE;
    let ctx = { ...EMPTY_CONTEXT };
    let ready = false;
    let currentUrl = location.href;
    let currentRoute = classify(config, currentUrl);
    let leaving = false;
    let feedHidden = false;
    let playerLock = false;
    let lastCss = null;
    let lastActionAt = 0;
    let revertTimes = [];
    let historyLenAtAllowed = history.length;
    let pauseTimer;
    const debug = (...args) => {
      if (settings.general.debugMode) console.debug("[sb]", ...args);
    };
    const sw = () => switchesFor(settings, config.id);
    const paused = () => isPaused(state, Date.now());
    guardAppOpeners(
      config,
      () => sw().enabled && sw().hideAppPrompts && currentRoute.kind !== "never_touch",
      (...a) => debug(...a)
    );
    const feedBlocked = (route) => !!route.feature && !paused() && featureEnabled(settings, route.feature);
    const desktopOnPhone = isDesktopSiteOnPhone(
      navigator.userAgent,
      navigator.maxTouchPoints,
      screen.width,
      screen.height
    );
    function pushCss() {
      if (!ready) return;
      const s = sw();
      const activeFeatures = ["ig_reels", "tt_foryou", "tt_following", "tt_explore", "tt_live", "tt_friends"].filter((f) => !paused() && featureEnabled(settings, f));
      const css = buildCss(config, s, {
        routeKind: currentRoute.kind,
        leaving,
        feedHidden,
        playerLock: playerLock && s.singleVideoLock && !paused(),
        activeFeatures,
        desktopOnPhone,
        debug: settings.general.debugMode
      });
      if (css === lastCss) return;
      lastCss = css;
      void send({ type: "css", css });
    }
    let ctxTimer;
    function saveCtx(immediate = false) {
      if (ctxTimer) clearTimeout(ctxTimer);
      if (immediate) return send({ type: "ctx", ctx });
      ctxTimer = setTimeout(() => void send({ type: "ctx", ctx }), 150);
      return Promise.resolve();
    }
    async function leave(reason) {
      const onFeed = currentRoute.kind === "feed_blocked" || currentRoute.kind === "friends_feed";
      if (config.leaveTo === "hide" && onFeed) {
        debug("hide feed", reason, currentUrl);
        feedHidden = true;
        leaving = false;
        playerLock = false;
        ctx = { ...ctx, lastRoute: currentRoute, origin: null, allowedId: null, allowedUrl: null, allowedAuthor: null, originUrl: null };
        pushCss();
        void saveCtx();
        return;
      }
      leaving = true;
      pushCss();
      await saveCtx(true);
      debug("leave", reason, currentUrl);
      location.replace(new URL(config.homePath, location.origin).href);
    }
    async function revert(to, reason) {
      const now = Date.now();
      revertTimes = revertTimes.filter((t) => now - t < REVERT_WINDOW_MS);
      revertTimes.push(now);
      debug("revert", reason, { to, historyLen: history.length, historyLenAtAllowed });
      if (revertTimes.length > REVERT_BURST) {
        const fallback = ctx.originUrl ?? new URL(config.homePath, location.origin).href;
        await saveCtx(true);
        location.replace(fallback);
        return;
      }
      if (history.length > historyLenAtAllowed) {
        history.back();
      } else if (to) {
        await saveCtx(true);
        location.replace(to);
      } else {
        history.back();
      }
    }
    function evaluate(prev, prevUrl, source) {
      const s = sw();
      if (!s.enabled) {
        leaving = false;
        feedHidden = false;
        playerLock = false;
        pushCss();
        return;
      }
      const now = Date.now();
      let domAuthor = null;
      if (isMedia(currentRoute) && !currentRoute.author && ctx.origin === "profile" && config.authorFromDom) {
        try {
          domAuthor = config.authorFromDom(document);
        } catch {
          domAuthor = null;
        }
      }
      const decision = decide({
        config,
        prev,
        prevUrl,
        next: currentRoute,
        nextUrl: currentUrl,
        ctx,
        intent: intents.current(),
        now,
        domAuthor,
        flags: {
          feedBlocked,
          singleVideoLock: s.singleVideoLock && !paused(),
          allowProfileSwipe: s.allowProfileSwipe
        }
      });
      debug(source, decision.action, decision.reason, {
        route: currentRoute,
        prev: prev?.kind,
        origin: decision.ctx.origin,
        allowedId: decision.ctx.allowedId,
        author: decision.ctx.allowedAuthor
      });
      ctx = decision.ctx;
      const gapOk = now - lastActionAt >= MIN_ACTION_GAP_MS;
      switch (decision.action) {
        case "allow": {
          leaving = false;
          feedHidden = false;
          const wasSameMedia = decision.reason === "same-media";
          if (isMedia(currentRoute) && !wasSameMedia) historyLenAtAllowed = history.length;
          playerLock = isMedia(currentRoute) && decision.reason !== "lock-off" && ctx.origin !== "friends" && !(ctx.origin === "profile" && s.allowProfileSwipe);
          pushCss();
          void saveCtx();
          if (decision.reason === "tap" || decision.reason.startsWith("enter")) intents.clear();
          break;
        }
        case "leave":
          lastActionAt = now;
          void leave(decision.reason);
          break;
        case "revert":
          if (!gapOk) {
            setTimeout(() => {
              if (currentUrl === location.href) evaluate(prev, prevUrl, source);
            }, MIN_ACTION_GAP_MS);
            return;
          }
          lastActionAt = now;
          void revert(decision.to, decision.reason);
          break;
      }
    }
    function onUrlChange(url, source) {
      const prev = currentRoute;
      const prevUrl = currentUrl;
      currentUrl = url;
      currentRoute = classify(config, url);
      if (!ready) return;
      evaluate(prev, prevUrl, source);
    }
    function schedulePauseEnd() {
      if (pauseTimer) clearTimeout(pauseTimer);
      if (!paused() || state.pauseUntil === null) return;
      pauseTimer = setTimeout(() => {
        debug("pause ended");
        reevaluateCurrent();
      }, Math.max(0, state.pauseUntil - Date.now()) + 50);
    }
    function reevaluateCurrent() {
      if (currentRoute.kind === "feed_blocked" || currentRoute.kind === "friends_feed") {
        evaluate(ctx.lastRoute && ctx.lastRoute.path !== currentRoute.path ? ctx.lastRoute : null, ctx.originUrl, "settings");
      } else {
        pushCss();
      }
    }
    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes[STORAGE_KEYS.settings]) settings = mergeSettings(changes[STORAGE_KEYS.settings].newValue);
      if (changes[STORAGE_KEYS.state]) state = mergeState(changes[STORAGE_KEYS.state].newValue);
      if (!ready) return;
      schedulePauseEnd();
      reevaluateCurrent();
    });
    browser.runtime.onMessage.addListener((msg) => {
      if (msg?.type !== "ping") return void 0;
      const reply = {
        platform: config.id,
        route: currentRoute.kind,
        enabled: sw().enabled,
        paused: paused()
      };
      return Promise.resolve(reply);
    });
    const intents = trackIntents(config);
    const watcher = watchNavigation(onUrlChange);
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted || !ready) return;
      leaving = false;
      feedHidden = false;
      lastCss = null;
      currentUrl = location.href;
      currentRoute = classify(config, currentUrl);
      evaluate(ctx.lastRoute, null, "pageshow");
    });
    async function init() {
      const [stored, hello] = await Promise.all([
        browser.storage.local.get([STORAGE_KEYS.settings, STORAGE_KEYS.state]).catch(() => ({})),
        send({ type: "hello" })
      ]);
      settings = mergeSettings(stored[STORAGE_KEYS.settings]);
      state = mergeState(stored[STORAGE_KEYS.state]);
      const navEntry = performance.getEntriesByType("navigation")[0];
      const navType = navEntry?.type ?? "navigate";
      let sameSiteReferrer = false;
      try {
        sameSiteReferrer = !!document.referrer && new URL(document.referrer).host === location.host;
      } catch {
      }
      const keep = navType === "reload" || navType === "back_forward" || sameSiteReferrer;
      ctx = keep && hello?.ctx ? hello.ctx : { ...EMPTY_CONTEXT };
      const prev = keep ? ctx.lastRoute : null;
      ready = true;
      currentUrl = location.href;
      currentRoute = classify(config, currentUrl);
      debug("init", { navType, sameSiteReferrer, keep, navigationApi: watcher.hasNavigationApi, route: currentRoute });
      schedulePauseEnd();
      evaluate(prev, keep ? ctx.allowedUrl ?? null : null, "init");
    }
    void init();
  }

  // src/content/tiktok.ts
  runPlatform(tiktok);
})();
