"use strict";
(() => {
  // src/core/messages.ts
  var STORAGE_KEYS = {
    settings: "settings",
    state: "state",
    /** Zuletzt gesehene TikTok-Ansicht: true = mobile Website, false = Desktop-Website. */
    tiktokMobile: "tt:mobile"
  };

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
      username: "",
      hideAppPrompts: true,
      uiPolish: true,
      phoneLayout: true
    },
    general: {
      pauseWaitSeconds: 30,
      pauseOptionsMin: [5, 10, 15],
      debugMode: false
    }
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
  function isPaused(state2, now) {
    return state2.pauseUntil !== null && state2.pauseUntil > now;
  }
  function localDay(now) {
    const d = new Date(now);
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }
  function pauseWaitSeconds(settings2, state2, now) {
    const count = state2.pausesToday.date === localDay(now) ? state2.pausesToday.count : 0;
    return settings2.general.pauseWaitSeconds * Math.pow(2, Math.min(count, 6));
  }
  function startPause(state2, minutes, now) {
    const today = localDay(now);
    const count = state2.pausesToday.date === today ? state2.pausesToday.count + 1 : 1;
    return { pauseUntil: now + minutes * 6e4, pausesToday: { date: today, count } };
  }

  // src/popup/popup.ts
  var $ = (id) => document.getElementById(id);
  var settings;
  var state;
  async function load() {
    const raw = await browser.storage.local.get([STORAGE_KEYS.settings, STORAGE_KEYS.state]);
    settings = mergeSettings(raw[STORAGE_KEYS.settings]);
    state = mergeState(raw[STORAGE_KEYS.state]);
  }
  function getPath(obj, path) {
    return path.split(".").reduce((o, k) => o?.[k], obj);
  }
  function setPath(obj, path, value) {
    const keys = path.split(".");
    let o = obj;
    for (const k of keys.slice(0, -1)) o = o[k];
    o[keys[keys.length - 1]] = value;
  }
  function renderSettings() {
    for (const input of Array.from(document.querySelectorAll("input[data-key]"))) {
      const v = getPath(settings, input.dataset.key);
      if (input.type === "checkbox") input.checked = !!v;
      else input.value = String(v ?? "");
    }
  }
  function bindSettings() {
    for (const input of Array.from(document.querySelectorAll("input[data-key]"))) {
      input.addEventListener("change", async () => {
        let value;
        if (input.type === "checkbox") value = input.checked;
        else if (input.type === "number") value = Math.max(0, Math.min(300, Math.round(Number(input.value) || 0)));
        else value = input.value.trim().replace(/^@/, "");
        setPath(settings, input.dataset.key, value);
        await browser.storage.local.set({ [STORAGE_KEYS.settings]: settings });
      });
    }
  }
  async function renderStatus() {
    const el = $("status");
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error("kein Tab");
      const reply = await browser.tabs.sendMessage(tab.id, { type: "ping" });
      if (!reply) throw new Error("keine Antwort");
      const name = reply.platform === "instagram" ? "Instagram" : "TikTok";
      if (!reply.enabled) {
        el.textContent = `${name}: ausgeschaltet`;
        el.className = "status warn";
      } else if (reply.paused) {
        el.textContent = `${name}: aktiv, Sperren pausiert`;
        el.className = "status warn";
      } else {
        el.textContent = `Aktiv auf diesem Tab (${name})`;
        el.className = "status ok";
      }
    } catch {
      el.textContent = "Nicht aktiv auf diesem Tab. Auf instagram.com/tiktok.com: Website-Zugriff „Immer erlauben“.";
      el.className = "status";
    }
  }
  var countdown;
  function showPane(id) {
    for (const p of ["pause-idle", "pause-wait", "pause-choose", "pause-active"]) $(p).hidden = p !== id;
  }
  function renderPause() {
    if (countdown) {
      clearInterval(countdown);
      countdown = void 0;
    }
    if (isPaused(state, Date.now()) && state.pauseUntil) {
      $("pause-until").textContent = new Date(state.pauseUntil).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
      showPane("pause-active");
    } else {
      const wait = pauseWaitSeconds(settings, state, Date.now());
      $("pause-start").textContent = `Pausieren … (${wait} s warten)`;
      showPane("pause-idle");
    }
  }
  function startCountdown() {
    let left = pauseWaitSeconds(settings, state, Date.now());
    $("pause-count").textContent = String(left);
    showPane("pause-wait");
    countdown = setInterval(() => {
      left -= 1;
      $("pause-count").textContent = String(Math.max(0, left));
      if (left <= 0) {
        clearInterval(countdown);
        countdown = void 0;
        showChoices();
      }
    }, 1e3);
  }
  function showChoices() {
    const row = $("pause-options");
    row.replaceChildren();
    for (const min of settings.general.pauseOptionsMin) {
      const b = document.createElement("button");
      b.className = "btn";
      b.textContent = `${min} min`;
      b.addEventListener("click", async () => {
        state = startPause(state, min, Date.now());
        await browser.storage.local.set({ [STORAGE_KEYS.state]: state });
        renderPause();
      });
      row.append(b);
    }
    showPane("pause-choose");
  }
  function bindPause() {
    $("pause-start").addEventListener("click", startCountdown);
    $("pause-cancel").addEventListener("click", renderPause);
    $("pause-cancel2").addEventListener("click", renderPause);
    $("pause-end").addEventListener("click", async () => {
      state = { ...state, pauseUntil: null };
      await browser.storage.local.set({ [STORAGE_KEYS.state]: state });
      renderPause();
    });
  }
  void (async () => {
    await load();
    renderSettings();
    bindSettings();
    bindPause();
    renderPause();
    void renderStatus();
  })();
})();
