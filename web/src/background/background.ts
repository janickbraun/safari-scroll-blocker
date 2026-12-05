/**
 * Background (nicht-persistent). Enthält bewusst keine Plattform-Logik,
 * nur Dienste, die Content Scripts selbst nicht aufrufen können:
 *  - Stylesheets per scripting.insertCSS/removeCSS ein-/ausspielen (PLAN.md 3.4, Regel 3)
 *  - Tab auf die Erweiterungs-Startseite lenken (TikTok)
 *  - Navigationskontext pro Tab in storage.session halten (Regel 8)
 * Keine Netzwerkanfragen, keine Timer.
 */
import type { HelloReply, ToBackground } from '../core/messages.ts';
import type { NavContext } from '../core/policy.ts';

const session: browser.storage.Area = browser.storage.session ?? browser.storage.local;
const SESSION_PREFIX = browser.storage.session ? '' : 'sess:';

const ctxKey = (tabId: number) => `${SESSION_PREFIX}ctx:${tabId}`;
const cssKey = (tabId: number, frameId: number) => `${SESSION_PREFIX}css:${tabId}:${frameId}`;

/** Merkt sich, ob Safari den Parameter origin:"USER" akzeptiert. */
let userOriginSupported: boolean | null = null;

async function insert(tabId: number, frameId: number, css: string): Promise<void> {
  const target = { tabId, frameIds: [frameId] };
  if (userOriginSupported !== false) {
    try {
      await browser.scripting.insertCSS({ target, css, origin: 'USER' });
      userOriginSupported = true;
      return;
    } catch (e) {
      if (userOriginSupported === true) throw e;
      userOriginSupported = false;
    }
  }
  await browser.scripting.insertCSS({ target, css });
}

async function remove(tabId: number, frameId: number, css: string): Promise<void> {
  const target = { tabId, frameIds: [frameId] };
  try {
    if (userOriginSupported) await browser.scripting.removeCSS({ target, css, origin: 'USER' });
    else await browser.scripting.removeCSS({ target, css });
  } catch {
    // Dokument wurde inzwischen ersetzt – nichts zu entfernen.
  }
}

/** Pro Tab/Frame nacheinander abarbeiten, damit insert/remove nicht durcheinandergeraten. */
const queues = new Map<string, Promise<void>>();
function enqueue(key: string, job: () => Promise<void>): Promise<void> {
  const prev = queues.get(key) ?? Promise.resolve();
  const next = prev.then(job, job).finally(() => {
    if (queues.get(key) === next) queues.delete(key);
  });
  queues.set(key, next);
  return next;
}

async function applyCss(tabId: number, frameId: number, css: string): Promise<void> {
  const key = cssKey(tabId, frameId);
  await enqueue(key, async () => {
    const stored = (await session.get(key))[key];
    const old = typeof stored === 'string' ? stored : '';
    if (old === css) return;
    // Erst das neue einspielen, dann das alte entfernen → kein Aufblitzen.
    if (css) await insert(tabId, frameId, css);
    if (old) await remove(tabId, frameId, old);
    if (css) await session.set({ [key]: css });
    else await session.remove(key);
  });
}

browser.runtime.onMessage.addListener((raw: ToBackground, sender) => {
  const tabId = sender.tab?.id;
  const frameId = sender.frameId ?? 0;
  if (tabId === undefined) return undefined;

  switch (raw?.type) {
    case 'hello':
      return (async (): Promise<HelloReply> => {
        // Neues Dokument: früher eingespieltes CSS existiert nicht mehr.
        await session.remove(cssKey(tabId, frameId));
        const ctx = (await session.get(ctxKey(tabId)))[ctxKey(tabId)] as NavContext | undefined;
        return { tabId, ctx: ctx ?? null };
      })();
    case 'ctx':
      return session.set({ [ctxKey(tabId)]: raw.ctx }).then(() => true);
    case 'css':
      return applyCss(tabId, frameId, raw.css).then(() => true, (e) => ({ error: String(e) }));
    case 'leaveToStart':
      return browser.tabs.update(tabId, { url: browser.runtime.getURL('start.html') }).then(() => true);
    default:
      return undefined;
  }
});

browser.tabs.onRemoved.addListener((tabId) => {
  void session.get(null).then((all) => {
    const keys = Object.keys(all).filter((k) =>
      k === ctxKey(tabId) || k.startsWith(`${SESSION_PREFIX}css:${tabId}:`));
    if (keys.length) void session.remove(keys);
  });
});
