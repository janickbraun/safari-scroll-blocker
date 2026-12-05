import type { PlatformConfig, Route, RouteKind } from '../platforms/types.ts';

/** Arten, bei denen ein einzelnes Medium angezeigt wird (Wisch-Erkennung). */
export const MEDIA_KINDS: ReadonlySet<RouteKind> = new Set(['video', 'post']);

export function isMedia(route: Route | null | undefined): boolean {
  return !!route && MEDIA_KINDS.has(route.kind);
}

/** Pfad normalisieren: führender Slash, kein doppelter Slash, Groß/Klein bleibt. */
export function normalizePath(pathname: string): string {
  let p = pathname || '/';
  if (!p.startsWith('/')) p = '/' + p;
  p = p.replace(/\/{2,}/g, '/');
  return p;
}

/**
 * Übersetzt eine URL in eine Route. Reine Funktion – keine DOM-Zugriffe.
 */
export function classify(config: PlatformConfig, url: string | URL): Route {
  const u = typeof url === 'string' ? new URL(url) : url;
  const path = normalizePath(u.pathname);

  for (const rule of config.rules) {
    const m = rule.re.exec(path);
    if (!m) continue;
    let kind: RouteKind = rule.kind;
    let hasQuery = false;
    if (rule.queryParam) {
      const q = u.searchParams.get(rule.queryParam);
      hasQuery = !!q && q.trim().length > 0;
      if (hasQuery && rule.kindWithQuery) kind = rule.kindWithQuery;
    }
    const route: Route = { kind, path };
    if (rule.feature) route.feature = rule.feature;
    if (rule.idGroup !== undefined && m[rule.idGroup]) route.mediaId = m[rule.idGroup];
    if (rule.authorGroup !== undefined && m[rule.authorGroup]) {
      route.author = m[rule.authorGroup].toLowerCase();
    }
    if (hasQuery) route.hasQuery = true;
    return route;
  }
  return { kind: 'other', path };
}

/** Extrahiert aus einem href (relativ oder absolut) die Route, sofern gleiche Plattform. */
export function classifyHref(config: PlatformConfig, href: string, base: string): Route | null {
  try {
    const u = new URL(href, base);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (u.host !== new URL(base).host) return null;
    return classify(config, u);
  } catch {
    return null;
  }
}
