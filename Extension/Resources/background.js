"use strict";
(() => {
  // src/background/background.ts
  var session = browser.storage.session ?? browser.storage.local;
  var SESSION_PREFIX = browser.storage.session ? "" : "sess:";
  var ctxKey = (tabId) => `${SESSION_PREFIX}ctx:${tabId}`;
  var cssKey = (tabId, frameId) => `${SESSION_PREFIX}css:${tabId}:${frameId}`;
  var userOriginSupported = null;
  async function insert(tabId, frameId, css) {
    const target = { tabId, frameIds: [frameId] };
    if (userOriginSupported !== false) {
      try {
        await browser.scripting.insertCSS({ target, css, origin: "USER" });
        userOriginSupported = true;
        return;
      } catch (e) {
        if (userOriginSupported === true) throw e;
        userOriginSupported = false;
      }
    }
    await browser.scripting.insertCSS({ target, css });
  }
  async function remove(tabId, frameId, css) {
    const target = { tabId, frameIds: [frameId] };
    try {
      if (userOriginSupported) await browser.scripting.removeCSS({ target, css, origin: "USER" });
      else await browser.scripting.removeCSS({ target, css });
    } catch {
    }
  }
  var queues = /* @__PURE__ */ new Map();
  function enqueue(key, job) {
    const prev = queues.get(key) ?? Promise.resolve();
    const next = prev.then(job, job).finally(() => {
      if (queues.get(key) === next) queues.delete(key);
    });
    queues.set(key, next);
    return next;
  }
  async function applyCss(tabId, frameId, css) {
    const key = cssKey(tabId, frameId);
    await enqueue(key, async () => {
      const stored = (await session.get(key))[key];
      const old = typeof stored === "string" ? stored : "";
      if (old === css) return;
      if (css) await insert(tabId, frameId, css);
      if (old) await remove(tabId, frameId, old);
      if (css) await session.set({ [key]: css });
      else await session.remove(key);
    });
  }
  browser.runtime.onMessage.addListener((raw, sender) => {
    const tabId = sender.tab?.id;
    const frameId = sender.frameId ?? 0;
    if (tabId === void 0) return void 0;
    switch (raw?.type) {
      case "hello":
        return (async () => {
          await session.remove(cssKey(tabId, frameId));
          const ctx = (await session.get(ctxKey(tabId)))[ctxKey(tabId)];
          return { tabId, ctx: ctx ?? null };
        })();
      case "ctx":
        return session.set({ [ctxKey(tabId)]: raw.ctx }).then(() => true);
      case "css":
        return applyCss(tabId, frameId, raw.css).then(() => true, (e) => ({ error: String(e) }));
      case "leaveToStart":
        return browser.tabs.update(tabId, { url: browser.runtime.getURL("start.html") }).then(() => true);
      default:
        return void 0;
    }
  });
  browser.tabs.onRemoved.addListener((tabId) => {
    void session.get(null).then((all) => {
      const keys = Object.keys(all).filter((k) => k === ctxKey(tabId) || k.startsWith(`${SESSION_PREFIX}css:${tabId}:`));
      if (keys.length) void session.remove(keys);
    });
  });
})();
