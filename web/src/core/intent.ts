/**
 * Liest Taps auf Links passiv mit (Capture-Phase, ohne preventDefault/stopPropagation).
 * Die Seite bemerkt davon nichts (PLAN.md 3.4, Regel 9).
 */
import type { PlatformConfig } from '../platforms/types.ts';
import type { Intent } from './policy.ts';
import { classifyHref } from './route.ts';

export interface IntentTracker {
  current(): Intent | null;
  clear(): void;
}

export function trackIntents(config: PlatformConfig): IntentTracker {
  let last: Intent | null = null;

  const onTap = (ev: Event) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    const a = t.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href) return;
    const target = classifyHref(config, href, location.href);
    if (!target) return;
    // Auch Taps auf Feed-Einstiege (z. B. "/reels/") werden gemerkt: Die Policy
    // erkennt daran, dass ein anschließend geöffnetes Video aus dem Feed kommt.
    last = { target, ts: Date.now() };
  };

  document.addEventListener('click', onTap, { capture: true, passive: true });

  return {
    current: () => last,
    clear: () => { last = null; },
  };
}
