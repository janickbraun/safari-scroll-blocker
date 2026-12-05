"use strict";
(() => {
  // src/platforms/instagram.config.ts
  var RESERVED = [
    "explore",
    "reels",
    "reel",
    "p",
    "tv",
    "direct",
    "stories",
    "accounts",
    "about",
    "legal",
    "developer",
    "web",
    "api",
    "challenge",
    "checkpoint",
    "emails",
    "session",
    "privacy",
    "terms",
    "directory",
    "oauth",
    "nametag",
    "lite",
    "graphql",
    "data",
    "fragment",
    "auth_platform",
    "notifications",
    "your_activity",
    "ar",
    "threads",
    "qr",
    "press",
    "topics",
    "locations",
    "popular",
    "meta-verified"
  ].join("|");
  var USER = `(?!(?:${RESERVED})/)([A-Za-z0-9._]{1,30})`;
  var ID = "([A-Za-z0-9_-]{5,})";
  var instagram = {
    id: "instagram",
    homePath: "/",
    leaveTo: "home",
    rules: [
      // Konto-Sicherheit: hier niemals eingreifen.
      { kind: "never_touch", re: /^\/(?:accounts\/(?:login|signup|emailsignup|password|onetap|suspended|disabled|confirm_email|recovery)|challenge|checkpoint|auth_platform|two_factor)(?:\/|$)/ },
      { kind: "home", re: /^\/$/ },
      // Reels-Feed (Tab) – nur die nackte Liste ist der Feed.
      { kind: "feed_blocked", feature: "ig_reels", re: /^\/reels\/?$/ },
      // /reels/<id>/ ist ein einzelnes Reel (so verlinkt Instagram teils auch aus DMs).
      { kind: "video", re: new RegExp(`^/reels/${ID}/?$`), idGroup: 1 },
      { kind: "video", re: new RegExp(`^/reel/${ID}(?:/|$)`), idGroup: 1 },
      { kind: "video", re: new RegExp(`^/${USER}/reel/${ID}(?:/|$)`), authorGroup: 1, idGroup: 2 },
      { kind: "post", re: new RegExp(`^/(?:p|tv)/${ID}(?:/|$)`), idGroup: 1 },
      { kind: "post", re: new RegExp(`^/${USER}/p/${ID}(?:/|$)`), authorGroup: 1, idGroup: 2 },
      // Suche & Explore
      { kind: "search_results", re: /^\/explore\/search\/keyword\/?/ },
      { kind: "search", re: /^\/explore\/search\/?$/ },
      { kind: "tag", re: /^\/explore\/(?:tags|locations|audio)\// },
      { kind: "tag", re: /^\/reels\/audio\// },
      { kind: "explore", re: /^\/explore\/?/ },
      // Soziales
      { kind: "dm_thread", re: /^\/direct\/t\/[^/]+/ },
      { kind: "dm_inbox", re: /^\/direct(?:\/|$)/ },
      { kind: "stories", re: /^\/stories\// },
      { kind: "notifications", re: /^\/(?:accounts\/activity|notifications)(?:\/|$)/ },
      // Profile
      { kind: "profile_videos", re: new RegExp(`^/${USER}/(?:reels|tagged|saved|igtv|clips)/?$`), authorGroup: 1 },
      { kind: "profile", re: new RegExp(`^/${USER}/?$`), authorGroup: 1 }
    ],
    css: {
      base: "",
      navEntries: {
        // Reels-Tab in der unteren/seitlichen Navigation.
        ig_reels: `
a[href="/reels/"], a[href="/reels"] { HIDE }
/* Hülle des Reels-Tabs mit ausblenden, sonst bleibt in der Leiste eine Lücke.
   Nur Hüllen, die außer Reels-Links nichts verlinken. */
:is(div, span, li):has(> a[href="/reels/"], > a[href="/reels"]):not(:has(a:not([href^="/reels"]))),
:is(div, span, li):has(> * > a[href="/reels/"], > * > a[href="/reels"]):not(:has(a:not([href^="/reels"]))) { HIDE }
`
      },
      appPrompts: `
/* Links/Buttons, die in die App oder den App Store führen */
a[href^="itms-apps:"], a[href^="itms-appss:"], a[href^="itms:"], a[href*="apps.apple.com"],
a[href^="instagram:"], a[href^="instagram-stories:"], a[href^="fb:"], a[href^="intent:"],
a[href*="itunes.apple.com"],
a[href*="/download/?"], a[href^="https://www.instagram.com/download"], a[href^="/download"],
a[href*="app.link"], a[href*="onelink.me"], a[href*="bnc.lt"], a[href*="adj.st"],
a[href*="app.adjust.com"], a[href*="page.link"] { HIDE }

/* Dialoge/Sheets, deren Zweck "App öffnen" ist */
[role="dialog"]:has(a[href*="apps.apple.com"]),
[role="dialog"]:has(a[href^="instagram:"]),
[role="dialog"]:has(a[href^="itms-apps:"]) { HIDE }

/* Scroll-Sperre aufheben, die solche Dialoge auf <body> setzen */
html:has([role="dialog"] a[href*="apps.apple.com"]) body,
html:has([role="dialog"] a[href^="instagram:"]) body {
  overflow: auto !important;
  position: static !important;
}
`,
      polish: `
html { -webkit-text-size-adjust: 100% !important; }
* { -webkit-tap-highlight-color: transparent !important; }
/* Doppeltipp = Like, nicht Zoom */
article, video, main [role="button"] { touch-action: manipulation; }
/* Scrollen in Sheets/Dialogen soll die Seite nicht mitziehen */
[role="dialog"], [role="dialog"] * { overscroll-behavior: contain; }
/* Kein Auto-Zoom beim Fokussieren (Instagram setzt meist schon maximum-scale=1) */
input, textarea, [contenteditable="true"] { font-size: max(16px, 1em) !important; }
/* Untere Leiste (mobil): Symbole mittig und ohne Lücken aneinanderreihen.
   Leiste = Element, dessen Einträge Home und Explore verlinken (1 oder 2 Hüllen tief),
   mit mindestens 4 Einträgen (schließt äußere Container aus). */
@media (max-width: 767px) {
  div:has(> * > a[href="/"]):has(> * > a[href="/explore/"]):has(> :nth-child(4)), div:has(> * > * > a[href="/"]):has(> * > * > a[href="/explore/"]):has(> :nth-child(4)) {
    justify-content: center !important; gap: 6px !important;
  }
  div:has(> * > a[href="/"]):has(> * > a[href="/explore/"]):has(> :nth-child(4)) > *, div:has(> * > * > a[href="/"]):has(> * > * > a[href="/explore/"]):has(> :nth-child(4)) > * {
    flex: 0 0 60px !important; width: 60px !important; min-width: 0 !important; max-width: 60px !important;
    margin: 0 !important;
  }
}
`,
      route: {
        // Explore: Raster ausblenden, Suchfeld bleibt.
        explore: `
main a[href^="/p/"], main a[href^="/reel/"], main a[href*="/p/"], main a[href*="/reel/"] { HIDE }
main [role="progressbar"], main svg[aria-label="Wird geladen …"], main svg[aria-label="Loading..."] { HIDE }
`
      },
      // Kachel-Raster (Suche, Hashtags, Orte): ab Kachel N+1 nichts mehr zeigen.
      // Instagram setzt das Raster aus Zeilen à 3 Kacheln zusammen. Die Regel trifft
      // jede Zeile, deren Position > ceil(N/3) ist. Siehe docs/recon-instagram.md.
      gridLimit: `
main div:has(> div > a[href*="/p/"], > div > a[href*="/reel/"]):nth-child(n+ROWS) { HIDE }
`,
      // Scroll-Sperre im Reel-Player (Einzelansicht). Struktur siehe Recon.
      playerLock: `
main div:has(> div video):has(> div + div video) { overflow: hidden !important; overscroll-behavior: contain !important; }
`,
      homeVideos: `
main article:has(video) { HIDE }
`,
      suggestedPosts: `
/* "Vorgeschlagene Beiträge"/"Suggested posts": Instagram markiert den Block
   mit einer Überschrift; alles nach dem Block ist Empfehlung. Siehe Recon. */
main article:has(a[href*="/explore/people/"]) { HIDE }
main div:has(> h2, > div > h2):has(+ article) ~ article { HIDE }
`
    },
    authorFromDom(doc) {
      const videos = Array.from(doc.querySelectorAll("video"));
      let best = null;
      let bestArea = 0;
      const vh = doc.defaultView?.innerHeight ?? 0;
      const vw = doc.defaultView?.innerWidth ?? 0;
      for (const v of videos) {
        const r = v.getBoundingClientRect();
        const w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
        const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        if (w * h > bestArea) {
          bestArea = w * h;
          best = v;
        }
      }
      let el = best;
      const profileRe = new RegExp(`^/${USER}/?$`);
      for (let depth = 0; el && depth < 12; depth++, el = el.parentElement) {
        for (const a of Array.from(el.querySelectorAll("a[href]"))) {
          const href = a.getAttribute("href") || "";
          const m = profileRe.exec(href);
          if (m) return m[1].toLowerCase();
        }
      }
      return null;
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

  // src/content/instagram.ts
  runPlatform(instagram);
})();
