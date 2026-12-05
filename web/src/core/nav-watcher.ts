/**
 * Erkennt URL-Wechsel in Single-Page-Apps – ausschließlich aus der isolierten
 * Welt heraus, ohne History-Patching im Seitenkontext (PLAN.md 3.3/3.4).
 *
 * Reihenfolge: Navigation API (Safari ≥ 26.2) → popstate → MutationObserver
 * (rAF-gedrosselt) → 500-ms-Intervall. Alle Wege rufen denselben Vergleich auf;
 * wer zuerst bemerkt, gewinnt. Die Quelle wird für den Debug-Modus mitgeliefert.
 */
export type NavSource = 'navigation-api' | 'popstate' | 'pageshow' | 'mutation' | 'interval';

export interface NavWatcher {
  /** Prüft sofort (z. B. nach eigener Navigation). */
  check(source?: NavSource): void;
  readonly hasNavigationApi: boolean;
}

/** URL ohne Hash – Hash-Änderungen sind keine Navigation im Sinne der Sperre. */
export function urlKey(href: string): string {
  const i = href.indexOf('#');
  return i === -1 ? href : href.slice(0, i);
}

export function watchNavigation(
  onChange: (url: string, source: NavSource) => void,
): NavWatcher {
  let last = urlKey(location.href);

  const check = (source: NavSource = 'interval') => {
    const now = urlKey(location.href);
    if (now !== last) {
      last = now;
      onChange(location.href, source);
    }
  };

  let hasNavigationApi = false;
  try {
    const nav = window.navigation;
    if (nav && typeof nav.addEventListener === 'function') {
      nav.addEventListener('currententrychange', () => check('navigation-api'));
      nav.addEventListener('navigatesuccess', () => check('navigation-api'));
      hasNavigationApi = true;
    }
  } catch {
    hasNavigationApi = false;
  }

  window.addEventListener('popstate', () => check('popstate'));

  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      check('mutation');
    });
  });
  const startObserving = () => {
    observer.observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.documentElement) startObserving();
  else document.addEventListener('readystatechange', startObserving, { once: true });

  setInterval(() => check('interval'), 500);

  return { check, hasNavigationApi };
}
