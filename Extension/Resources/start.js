"use strict";
(() => {
  // src/core/messages.ts
  var STORAGE_KEYS = {
    settings: "settings",
    state: "state"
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
      uiPolish: true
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

  // src/start/start.ts
  var form = document.getElementById("search");
  var q = document.getElementById("q");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const term = q.value.trim();
    if (!term) return;
    location.href = `https://www.tiktok.com/search?q=${encodeURIComponent(term)}`;
  });
  void browser.storage.local.get(STORAGE_KEYS.settings).then((raw) => {
    const settings = mergeSettings(raw[STORAGE_KEYS.settings]);
    const user = settings.tiktok.username.trim().replace(/^@/, "");
    if (!user) return;
    const a = document.getElementById("link-profile");
    a.href = `https://www.tiktok.com/@${encodeURIComponent(user)}`;
    document.getElementById("profile-name").textContent = `@${user}`;
    a.hidden = false;
  });
})();
