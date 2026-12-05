/**
 * Klick-Schutz gegen versehentliches Öffnen der App bzw. des App Stores.
 *
 * Das Ausblenden per CSS (appPrompts) reicht nicht immer: Manche Auslöser sind
 * Buttons, die per JavaScript `instagram://…`, `snssdk…://` oder den App Store
 * öffnen, oder sie tauchen auf, bevor das Stylesheet greift. Deshalb fangen
 * wir Taps auf solche Auslöser ab, bevor die Seite sie sieht.
 *
 * Unauffälligkeit (PLAN.md 3.4, Ausnahme zu Regel 9): Der Listener sitzt in der
 * isolierten Welt am `window` (Capture-Phase, registriert bei document_start,
 * also vor allen Listenern der Seite). Bei einem Treffer ruft er
 * `preventDefault` + `stopImmediatePropagation` auf. Die Seite erhält das Event
 * dann gar nicht – für sie sieht es so aus, als hätte niemand getippt. Es wird
 * nichts ins DOM geschrieben und keine Seitenfunktion aufgerufen. Alle anderen
 * Taps bleiben unberührt.
 */
import type { PlatformConfig } from '../platforms/types.ts';

/** Ziele, die die App oder den App Store öffnen. */
export const APP_HREF_RE = new RegExp(
  [
    // App-Schemata
    '^(?:itms|itms-apps|itms-appss|itms-services|instagram|instagram-stories|snssdk\\d*|tiktok|musically|aweme|intent|fb|fb-messenger|fbapi)\\s*:',
    // App Store
    '^(?:https?:)?//(?:apps|itunes)\\.apple\\.com/',
    // Deep-Link-/Attributionsdienste
    '^(?:https?:)?//[^/]*(?:onelink\\.me|app\\.link|bnc\\.lt|adj\\.st|app\\.adjust\\.com|smart\\.link|page\\.link|go\\.link)(?:/|$)',
    // TikTok-Weiterleitung in die App: https://app-va.tiktokv.com/redirect/?redirect_url=snssdk…
    '^(?:https?:)?//[^/]*tiktokv\\.com/redirect',
    '^(?:https?://(?:www\\.)?tiktok\\.com)?/download-link/',
    // Download-Seiten der Plattformen (leiten in den App Store weiter)
    '^(?:https?://(?:www\\.)?(?:instagram|tiktok)\\.com)?/download(?:/|\\?|$)',
  ].join('|'),
  'i',
);

/**
 * Beschriftungen typischer „In der App öffnen“-Knöpfe (deutsch/englisch).
 * Verglichen wird der GANZE, normalisierte Text eines kurzen Buttons/Links –
 * so wird kein Chat-Text und kein Kommentar erfasst.
 */
export const APP_LABEL_RE = new RegExp(
  '^(?:' + [
    '(?:in der |in |zur )?app (?:öffnen|holen|laden|herunterladen|installieren|nutzen|verwenden|ansehen|anschauen|wechseln)',
    'öffne (?:die )?app',
    '(?:weiter|fortfahren|weiterschauen|ansehen|anschauen) in der app',
    'in der app (?:weiter|weiterschauen|fortfahren|ansehen|anschauen|öffnen)',
    '(?:instagram|tiktok)(?:[ -]app)? (?:öffnen|holen|herunterladen|laden)',
    'zur app',
    'jetzt (?:herunterladen|installieren)',
    'open(?: in)?(?: the)?(?: instagram| tiktok)? app',
    'open (?:instagram|tiktok)',
    '(?:get|download|install|use|try)(?: the)?(?: instagram| tiktok)? app',
    '(?:switch to|continue in|watch in|view in|keep watching in)(?: the)? app',
  ].join('|') + ')$',
  'i',
);

const INTERACTIVE = 'a[href], button, [role="button"], [role="link"]';
const MAX_LABEL_LEN = 40;

export function normalizeLabel(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[„“”"'’!.…:>›→]+/g, '')
    .trim()
    .toLowerCase();
}

/** Reine Prüfung (testbar): Führt dieser Auslöser in die App / den App Store? */
export function isAppOpener(href: string | null, label: string | null): boolean {
  if (href && APP_HREF_RE.test(href.trim())) return true;
  if (label) {
    const l = normalizeLabel(label);
    if (l && l.length <= MAX_LABEL_LEN && APP_LABEL_RE.test(l)) return true;
  }
  return false;
}

function findOpener(target: EventTarget | null, extraSelector: string | undefined): Element | null {
  if (!(target instanceof Element)) return null;
  if (extraSelector) {
    try {
      const hit = target.closest(extraSelector);
      if (hit) return hit;
    } catch { /* ungültiger Selektor in der Config → ignorieren */ }
  }
  const el = target.closest(INTERACTIVE);
  if (!el) return null;
  const href = el.getAttribute('href');
  // Text nur bei kurzen Elementen lesen (keine großen Container durchsuchen).
  const label = (el.textContent?.length ?? 0) <= MAX_LABEL_LEN * 2
    ? (el.textContent ?? '') || el.getAttribute('aria-label')
    : el.getAttribute('aria-label');
  return isAppOpener(href, label) ? el : null;
}

export function guardAppOpeners(
  config: PlatformConfig,
  isActive: () => boolean,
  log: (...args: unknown[]) => void,
): void {
  const handler = (ev: Event) => {
    if (!isActive()) return;
    const el = findOpener(ev.target, config.appTriggers);
    if (!el) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (ev.type === 'click') log('app-opener blocked', el.getAttribute('href') ?? normalizeLabel(el.textContent ?? ''));
  };
  // click/auxclick: Links und die meisten JS-Handler. touchend/pointerup/mouseup:
  // Handler, die schon dort die App öffnen. Start-Events (touchstart, pointerdown)
  // bleiben unberührt, damit Scrollen nie gestört wird.
  for (const type of ['click', 'auxclick', 'touchend', 'pointerup', 'mouseup']) {
    window.addEventListener(type, handler, { capture: true, passive: false });
  }
}
