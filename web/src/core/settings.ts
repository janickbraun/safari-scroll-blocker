/**
 * Einstellungsmodell (siehe PLAN.md Abschnitt 5).
 * Reine Datenlogik ohne Browser-APIs – die Speicher-Anbindung liegt in storage.ts.
 */
import type { FeedFeature, PlatformId } from '../platforms/types.ts';

export interface InstagramSettings {
  enabled: boolean;
  blockReelsFeed: boolean;
  blockExploreGrid: boolean;
  singleVideoLock: boolean;
  allowProfileSwipe: boolean;
  hideHomeFeedVideos: boolean;
  hideSuggestedPosts: boolean;
  searchGridLimit: number;
  hideAppPrompts: boolean;
  uiPolish: boolean;
}

export interface TiktokSettings {
  enabled: boolean;
  blockForYou: boolean;
  blockFollowing: boolean;
  blockExplore: boolean;
  blockLive: boolean;
  blockFriends: boolean;
  singleVideoLock: boolean;
  allowProfileSwipe: boolean;
  searchGridLimit: number;
  hideAppPrompts: boolean;
  uiPolish: boolean;
  /** Desktop-Website auf dem iPhone handytauglich anordnen. */
  phoneLayout: boolean;
  /**
   * Seitenzoom in Prozent für die Desktop-Website auf dem iPhone (wie Safaris
   * Seitenzoom, aber per CSS `zoom`). 100 = aus.
   */
  pageZoom: number;
}

export interface GeneralSettings {
  pauseWaitSeconds: number;
  pauseOptionsMin: number[];
  debugMode: boolean;
}

export interface Settings {
  v: 1;
  instagram: InstagramSettings;
  tiktok: TiktokSettings;
  general: GeneralSettings;
}

export interface State {
  pauseUntil: number | null;
  pausesToday: { date: string; count: number };
}

export const DEFAULT_SETTINGS: Settings = {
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
    uiPolish: true,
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
    hideAppPrompts: true,
    uiPolish: true,
    phoneLayout: true,
    pageZoom: 125,
  },
  general: {
    pauseWaitSeconds: 30,
    pauseOptionsMin: [5, 10, 15],
    debugMode: false,
  },
};

export const DEFAULT_STATE: State = {
  pauseUntil: null,
  pausesToday: { date: '', count: 0 },
};

/** Füllt fehlende Felder mit Defaults auf (Migration/robustes Laden). */
export function mergeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Settings>;
  return {
    v: 1,
    instagram: { ...DEFAULT_SETTINGS.instagram, ...(r.instagram ?? {}) },
    tiktok: { ...DEFAULT_SETTINGS.tiktok, ...(r.tiktok ?? {}) },
    general: { ...DEFAULT_SETTINGS.general, ...(r.general ?? {}) },
  };
}

export function mergeState(raw: unknown): State {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<State>;
  return {
    pauseUntil: typeof r.pauseUntil === 'number' ? r.pauseUntil : null,
    pausesToday: r.pausesToday && typeof r.pausesToday.date === 'string'
      ? { date: r.pausesToday.date, count: Number(r.pausesToday.count) || 0 }
      : { date: '', count: 0 },
  };
}

export function isPaused(state: State, now: number): boolean {
  return state.pauseUntil !== null && state.pauseUntil > now;
}

/** Lokales Datum JJJJ-MM-TT (für den Tageszähler der Pausen). */
export function localDay(now: number): string {
  const d = new Date(now);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Wartezeit vor der nächsten Pause: verdoppelt sich mit jeder Pause am selben Tag. */
export function pauseWaitSeconds(settings: Settings, state: State, now: number): number {
  const count = state.pausesToday.date === localDay(now) ? state.pausesToday.count : 0;
  return settings.general.pauseWaitSeconds * Math.pow(2, Math.min(count, 6));
}

export function startPause(state: State, minutes: number, now: number): State {
  const today = localDay(now);
  const count = state.pausesToday.date === today ? state.pausesToday.count + 1 : 1;
  return { pauseUntil: now + minutes * 60_000, pausesToday: { date: today, count } };
}

/** Ist die Sperre für dieses Feed-Feature aktiv (ohne Pause-Berücksichtigung)? */
export function featureEnabled(settings: Settings, feature: FeedFeature): boolean {
  switch (feature) {
    case 'ig_reels': return settings.instagram.blockReelsFeed;
    case 'tt_foryou': return settings.tiktok.blockForYou;
    case 'tt_following': return settings.tiktok.blockFollowing;
    case 'tt_explore': return settings.tiktok.blockExplore;
    case 'tt_live': return settings.tiktok.blockLive;
    case 'tt_friends': return settings.tiktok.blockFriends;
  }
}

/** Die für eine Plattform relevanten Schalter in einheitlicher Form. */
export interface PlatformSwitches {
  enabled: boolean;
  singleVideoLock: boolean;
  allowProfileSwipe: boolean;
  searchGridLimit: number;
  hideAppPrompts: boolean;
  uiPolish: boolean;
  blockExploreGrid: boolean;
  hideHomeFeedVideos: boolean;
  hideSuggestedPosts: boolean;
  phoneLayout: boolean;
  /** Seitenzoom in Prozent (nur mit phoneLayout auf der Desktop-Website). */
  pageZoom: number;
}

export function switchesFor(settings: Settings, id: PlatformId): PlatformSwitches {
  if (id === 'instagram') {
    const s = settings.instagram;
    return {
      enabled: s.enabled,
      singleVideoLock: s.singleVideoLock,
      allowProfileSwipe: s.allowProfileSwipe,
      searchGridLimit: s.searchGridLimit,
      hideAppPrompts: s.hideAppPrompts,
      uiPolish: s.uiPolish,
      blockExploreGrid: s.blockExploreGrid,
      hideHomeFeedVideos: s.hideHomeFeedVideos,
      hideSuggestedPosts: s.hideSuggestedPosts,
      phoneLayout: false,
      pageZoom: 100,
    };
  }
  const s = settings.tiktok;
  return {
    enabled: s.enabled,
    singleVideoLock: s.singleVideoLock,
    allowProfileSwipe: s.allowProfileSwipe,
    searchGridLimit: s.searchGridLimit,
    hideAppPrompts: s.hideAppPrompts,
    uiPolish: s.uiPolish,
    blockExploreGrid: false,
    hideHomeFeedVideos: false,
    hideSuggestedPosts: false,
    phoneLayout: s.phoneLayout,
    pageZoom: s.pageZoom,
  };
}
