/**
 * Laufzeit des Content Scripts (isolierte Welt, document_start).
 *
 * Verdrahtet: Navigationserkennung → Routen-Klassifikation → Policy →
 * Aktion (erlauben / verlassen / zurück) + Stylesheet über das Background.
 *
 * Unauffälligkeit (PLAN.md 3.4): Dieses Skript schreibt NICHTS in das DOM,
 * in Web-Storage oder in globale Variablen der Seite. Es liest URL und DOM,
 * hört passiv auf Klicks und navigiert nur so, wie es auch ein Mensch täte.
 * Einzige Ausnahme: Taps auf „App öffnen“-Auslöser werden verschluckt (app-guard.ts).
 */
import type { PlatformConfig, Route } from '../platforms/types.ts';
import { guardAppOpeners } from './app-guard.ts';
import { buildCss } from './css.ts';
import { isDesktopSiteOnPhone } from './device.ts';
import { trackIntents } from './intent.ts';
import type { HelloReply, PingReply, ToBackground, ToContent } from './messages.ts';
import { STORAGE_KEYS } from './messages.ts';
import { watchNavigation, type NavSource } from './nav-watcher.ts';
import { decide, EMPTY_CONTEXT, type NavContext } from './policy.ts';
import { classify, isMedia } from './route.ts';
import {
  DEFAULT_SETTINGS, DEFAULT_STATE, featureEnabled, isPaused, mergeSettings, mergeState,
  switchesFor, type Settings, type State,
} from './settings.ts';

/** Höchstens so viele automatische Rücksprünge in diesem Zeitfenster, sonst harter Ausstieg. */
const REVERT_BURST = 3;
const REVERT_WINDOW_MS = 4000;
/** Mindestabstand zwischen zwei Eingriffen (Regel 10). */
const MIN_ACTION_GAP_MS = 800;

function send<T = unknown>(msg: ToBackground): Promise<T | undefined> {
  return browser.runtime.sendMessage<T>(msg).catch(() => undefined);
}

export function runPlatform(config: PlatformConfig): void {
  // Nur im Hauptframe arbeiten.
  if (window.top !== window) return;

  let settings: Settings = DEFAULT_SETTINGS;
  let state: State = DEFAULT_STATE;
  let ctx: NavContext = { ...EMPTY_CONTEXT };
  let ready = false;

  let currentUrl = location.href;
  let currentRoute: Route = classify(config, currentUrl);
  let leaving = false;
  let feedHidden = false;
  let playerLock = false;
  let lastCss: string | null = null;
  let lastActionAt = 0;
  let revertTimes: number[] = [];
  let historyLenAtAllowed = history.length;
  let pauseTimer: ReturnType<typeof setTimeout> | undefined;

  const debug = (...args: unknown[]) => {
    if (settings.general.debugMode) console.debug('[sb]', ...args);
  };

  const sw = () => switchesFor(settings, config.id);
  const paused = () => isPaused(state, Date.now());

  // Versehentliches Öffnen der App / des App Stores verhindern. Gilt auch während
  // einer Pause (die hebt nur Feed-Sperren auf). Vor init() greifen die Standardwerte.
  guardAppOpeners(
    config,
    () => sw().enabled && sw().hideAppPrompts && currentRoute.kind !== 'never_touch',
    (...a) => debug(...a),
  );
  const feedBlocked = (route: Route) =>
    !!route.feature && !paused() && featureEnabled(settings, route.feature);

  // ---------- Stylesheet ----------
  const desktopOnPhone = isDesktopSiteOnPhone(
    navigator.userAgent, navigator.maxTouchPoints, screen.width, screen.height,
  );
  function pushCss(): void {
    if (!ready) return;
    const s = sw();
    const activeFeatures = (['ig_reels', 'tt_foryou', 'tt_following', 'tt_explore', 'tt_live', 'tt_friends'] as const)
      .filter((f) => !paused() && featureEnabled(settings, f));
    const css = buildCss(config, s, {
      routeKind: currentRoute.kind,
      leaving,
      feedHidden,
      playerLock: playerLock && s.singleVideoLock && !paused(),
      activeFeatures,
      desktopOnPhone,
      debug: settings.general.debugMode,
    });
    if (css === lastCss) return;
    lastCss = css;
    void send({ type: 'css', css });
  }

  // ---------- Kontext ----------
  let ctxTimer: ReturnType<typeof setTimeout> | undefined;
  function saveCtx(immediate = false): Promise<unknown> {
    if (ctxTimer) clearTimeout(ctxTimer);
    if (immediate) return send({ type: 'ctx', ctx });
    ctxTimer = setTimeout(() => void send({ type: 'ctx', ctx }), 150);
    return Promise.resolve();
  }

  // ---------- Aktionen ----------
  async function leave(reason: string): Promise<void> {
    const onFeed = currentRoute.kind === 'feed_blocked' || currentRoute.kind === 'friends_feed';
    if (config.leaveTo === 'hide' && onFeed) {
      // TikTok: auf der Seite bleiben, Feed per Stylesheet ausblenden. Navigation,
      // Suche und Nachrichten bleiben bedienbar.
      debug('hide feed', reason, currentUrl);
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
    debug('leave', reason, currentUrl);
    location.replace(new URL(config.homePath, location.origin).href);
  }

  async function revert(to: string | null, reason: string): Promise<void> {
    const now = Date.now();
    revertTimes = revertTimes.filter((t) => now - t < REVERT_WINDOW_MS);
    revertTimes.push(now);
    debug('revert', reason, { to, historyLen: history.length, historyLenAtAllowed });

    if (revertTimes.length > REVERT_BURST) {
      // Schleifenschutz: zurück zur Herkunft (Chat, Suche …) bzw. Startseite der Plattform.
      const fallback = ctx.originUrl ?? new URL(config.homePath, location.origin).href;
      await saveCtx(true);
      location.replace(fallback);
      return;
    }
    if (history.length > historyLenAtAllowed) {
      // Die Seite hat beim Wischen einen History-Eintrag angelegt → einfach zurück.
      history.back();
    } else if (to) {
      // Die Seite hat die URL ersetzt → erlaubtes Video neu laden.
      await saveCtx(true);
      location.replace(to);
    } else {
      history.back();
    }
  }

  // ---------- Bewertung ----------
  function evaluate(prev: Route | null, prevUrl: string | null, source: NavSource | 'init' | 'settings'): void {
    const s = sw();
    if (!s.enabled) {
      leaving = false;
      feedHidden = false;
      playerLock = false;
      pushCss();
      return;
    }

    const now = Date.now();
    let domAuthor: string | null = null;
    if (isMedia(currentRoute) && !currentRoute.author && ctx.origin === 'profile' && config.authorFromDom) {
      try { domAuthor = config.authorFromDom(document); } catch { domAuthor = null; }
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
        allowProfileSwipe: s.allowProfileSwipe,
      },
    });

    debug(source, decision.action, decision.reason, {
      route: currentRoute, prev: prev?.kind, origin: decision.ctx.origin,
      allowedId: decision.ctx.allowedId, author: decision.ctx.allowedAuthor,
    });

    ctx = decision.ctx;
    const gapOk = now - lastActionAt >= MIN_ACTION_GAP_MS;

    switch (decision.action) {
      case 'allow': {
        leaving = false;
        feedHidden = false;
        const wasSameMedia = decision.reason === 'same-media';
        if (isMedia(currentRoute) && !wasSameMedia) historyLenAtAllowed = history.length;
        // Scroll-Sperre nur, wenn Wischen hier nicht ausdrücklich erlaubt ist.
        playerLock = isMedia(currentRoute)
          && decision.reason !== 'lock-off'
          && ctx.origin !== 'friends'
          && !(ctx.origin === 'profile' && s.allowProfileSwipe);
        pushCss();
        void saveCtx();
        if (decision.reason === 'tap' || decision.reason.startsWith('enter')) intents.clear();
        break;
      }
      case 'leave':
        lastActionAt = now;
        void leave(decision.reason);
        break;
      case 'revert':
        if (!gapOk) {
          // Zu schnell hintereinander: kurz warten und erneut prüfen.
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

  function onUrlChange(url: string, source: NavSource): void {
    const prev = currentRoute;
    const prevUrl = currentUrl;
    currentUrl = url;
    currentRoute = classify(config, url);
    if (!ready) return; // init() bewertet nach dem Laden der Einstellungen
    evaluate(prev, prevUrl, source);
  }

  // ---------- Einstellungen / Pause ----------
  function schedulePauseEnd(): void {
    if (pauseTimer) clearTimeout(pauseTimer);
    if (!paused() || state.pauseUntil === null) return;
    pauseTimer = setTimeout(() => {
      debug('pause ended');
      reevaluateCurrent();
    }, Math.max(0, state.pauseUntil - Date.now()) + 50);
  }

  /** Nach Einstellungs-/Pausenänderung: aktuelle Seite neu bewerten, ohne Herkunft zu verlieren. */
  function reevaluateCurrent(): void {
    if (currentRoute.kind === 'feed_blocked' || currentRoute.kind === 'friends_feed') {
      evaluate(ctx.lastRoute && ctx.lastRoute.path !== currentRoute.path ? ctx.lastRoute : null, ctx.originUrl, 'settings');
    } else {
      pushCss();
    }
  }

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[STORAGE_KEYS.settings]) settings = mergeSettings(changes[STORAGE_KEYS.settings].newValue);
    if (changes[STORAGE_KEYS.state]) state = mergeState(changes[STORAGE_KEYS.state].newValue);
    if (!ready) return;
    schedulePauseEnd();
    reevaluateCurrent();
  });

  // ---------- Popup-Abfrage ----------
  browser.runtime.onMessage.addListener((msg: ToContent) => {
    if (msg?.type !== 'ping') return undefined;
    const reply: PingReply = {
      platform: config.id,
      route: currentRoute.kind,
      enabled: sw().enabled,
      paused: paused(),
    };
    return Promise.resolve(reply);
  });

  // ---------- Start ----------
  const intents = trackIntents(config);
  const watcher = watchNavigation(onUrlChange);

  // Zurück aus dem bfcache.
  window.addEventListener('pageshow', (e) => {
    if (!(e as PageTransitionEvent).persisted || !ready) return;
    leaving = false;
    feedHidden = false;
    lastCss = null; // CSS ggf. neu anfordern
    currentUrl = location.href;
    currentRoute = classify(config, currentUrl);
    evaluate(ctx.lastRoute, null, 'pageshow');
  });

  async function init(): Promise<void> {
    const [stored, hello] = await Promise.all([
      browser.storage.local.get([STORAGE_KEYS.settings, STORAGE_KEYS.state]).catch(() => ({} as Record<string, unknown>)),
      send<HelloReply>({ type: 'hello' }),
    ]);
    settings = mergeSettings(stored[STORAGE_KEYS.settings]);
    state = mergeState(stored[STORAGE_KEYS.state]);

    // Herkunft bestimmen: Reload/Zurück/interne Navigation → gespeicherten Kontext
    // übernehmen; frischer Aufruf von außen (WhatsApp, iMessage, Adresszeile) → neu.
    const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const navType = navEntry?.type ?? 'navigate';
    let sameSiteReferrer = false;
    try {
      sameSiteReferrer = !!document.referrer && new URL(document.referrer).host === location.host;
    } catch { /* leer */ }
    const keep = navType === 'reload' || navType === 'back_forward' || sameSiteReferrer;

    ctx = keep && hello?.ctx ? hello.ctx : { ...EMPTY_CONTEXT };
    const prev = keep ? ctx.lastRoute : null;

    ready = true;
    currentUrl = location.href;
    currentRoute = classify(config, currentUrl);
    debug('init', { navType, sameSiteReferrer, keep, navigationApi: watcher.hasNavigationApi, route: currentRoute });
    schedulePauseEnd();
    evaluate(prev, keep ? ctx.allowedUrl ?? null : null, 'init');
  }

  void init();
}
