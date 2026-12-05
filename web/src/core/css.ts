/**
 * Baut aus Konfiguration + Einstellungen + aktuellem Zustand EIN Stylesheet.
 * Das Background-Script spielt es per scripting.insertCSS ein (PLAN.md 3.4):
 * keine <style>-Elemente, keine Attribute im DOM der Seite.
 */
import type { FeedFeature, PlatformConfig, RouteKind } from '../platforms/types.ts';
import type { PlatformSwitches } from './settings.ts';

export interface CssState {
  routeKind: RouteKind;
  /** Gerade dabei, eine gesperrte Route zu verlassen → Inhalt verbergen. */
  leaving: boolean;
  /** Gesperrter Feed, auf dem wir bleiben (leaveTo 'hide') → Feed ausblenden. */
  feedHidden?: boolean;
  /** Einzelansicht aktiv (Scroll-Sperre im Player). */
  playerLock: boolean;
  /** Feed-Features, deren Sperre gerade aktiv ist (inkl. Pause-Berücksichtigung). */
  activeFeatures: FeedFeature[];
  /** Desktop-Website auf einem Handy (core/device.ts). */
  desktopOnPhone?: boolean;
  debug: boolean;
}

const HIDE_REAL = 'display: none !important;';
const HIDE_DEBUG = 'outline: 3px dashed #ff00aa !important; outline-offset: -3px !important; opacity: 0.35 !important;';

const LEAVING_CSS = `
html, body { background: #000 !important; }
body > * { visibility: hidden !important; }
video, audio { visibility: hidden !important; }
`;

const GRID_KINDS: ReadonlySet<RouteKind> = new Set(['search_results', 'tag', 'search']);

export function buildCss(config: PlatformConfig, sw: PlatformSwitches, st: CssState): string {
  if (!sw.enabled || st.routeKind === 'never_touch') return '';
  const c = config.css;
  const parts: string[] = [];
  const add = (label: string, css: string | undefined) => {
    if (css && css.trim()) parts.push(`/* ${label} */\n${css.trim()}`);
  };

  add('base', c.base);
  for (const f of st.activeFeatures) add(`nav:${f}`, c.navEntries[f]);
  if (sw.hideAppPrompts) add('appPrompts', c.appPrompts);
  if (sw.uiPolish) add('polish', c.polish);
  if (sw.phoneLayout && st.desktopOnPhone) {
    // Wie Safaris Seitenzoom: WebKit rechnet Viewport-Einheiten und fixierte Elemente
    // unter `zoom` korrekt um (im Simulator geprüft, 05.12.2026).
    const zoom = Math.min(200, Math.max(100, Math.round(Number(sw.pageZoom) || 100)));
    const navZoom = ((c.phoneNavZoom ?? 1) / (zoom / 100)).toFixed(3);
    add('phoneLayout', c.phoneLayout?.replaceAll('NAVZOOM', navZoom));
    if (zoom > 100) add('pageZoom', `html { zoom: ${zoom / 100} !important; }`);
  }

  if (st.routeKind === 'explore') {
    if (sw.blockExploreGrid) add('route:explore', c.route.explore);
  } else {
    add(`route:${st.routeKind}`, c.route[st.routeKind]);
  }

  if (sw.searchGridLimit > 0 && GRID_KINDS.has(st.routeKind)) {
    const n = Math.max(1, Math.floor(sw.searchGridLimit));
    add('gridLimit', c.gridLimit
      .replaceAll('ROWS', String(Math.ceil(n / 3) + 1))
      .replaceAll('LIMIT1', String(n + 1)));
  }

  if (st.feedHidden) add('feedHidden', c.feedHidden);
  if (st.playerLock) add('playerLock', c.playerLock);
  if (st.routeKind === 'home') {
    if (sw.hideHomeFeedVideos) add('homeVideos', c.homeVideos);
    if (sw.hideSuggestedPosts) add('suggestedPosts', c.suggestedPosts);
  }

  let css = parts.join('\n\n');
  css = css.replaceAll('{ HIDE }', `{ ${st.debug ? HIDE_DEBUG : HIDE_REAL} }`);
  css = css.replaceAll('HIDE', st.debug ? HIDE_DEBUG : HIDE_REAL);
  // "Verlassen" wird auch im Debug-Modus wirklich verborgen.
  if (st.leaving) css += `\n\n/* leaving */\n${LEAVING_CSS.trim()}`;
  return css;
}
