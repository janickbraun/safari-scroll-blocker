/**
 * Entscheidungslogik (siehe PLAN.md 3.3). Reine Funktionen, vollständig testbar.
 *
 * Kernidee: Ein Video zu öffnen ist erlaubt. Der Wechsel von einem Video zum
 * nächsten ohne Antippen eines Links ist Wischen – und wird rückgängig gemacht.
 * Ausnahmen: Wischen innerhalb eines Profils, im TikTok-Freunde-Feed oder wenn
 * die Einzelansicht abgeschaltet bzw. pausiert ist.
 */
import type { PlatformConfig, Route, RouteKind } from '../platforms/types.ts';
import { isMedia } from './route.ts';

export type Origin =
  | 'direct' | 'dm' | 'search' | 'profile' | 'home' | 'notifications'
  | 'friends' | 'stories' | 'other';

export interface NavContext {
  /** Zuletzt gesehene Route (für Herkunft beim nächsten Wechsel). */
  lastRoute: Route | null;
  /** Herkunft der aktuellen Video-Sitzung. */
  origin: Origin | null;
  /** Aktuell erlaubtes Medium (Einzelansicht). */
  allowedId: string | null;
  /** URL des erlaubten Mediums (Ziel für "revert"). */
  allowedUrl: string | null;
  /** Bei origin=profile: Benutzername, dessen Videos durchgewischt werden dürfen. */
  allowedAuthor: string | null;
  /** URL, von der aus die Video-Sitzung begann (Rückweg). */
  originUrl: string | null;
}

export const EMPTY_CONTEXT: NavContext = {
  lastRoute: null,
  origin: null,
  allowedId: null,
  allowedUrl: null,
  allowedAuthor: null,
  originUrl: null,
};

/** Ein Tap auf einen Link, passiv mitgelesen. */
export interface Intent {
  /** Route des angetippten Links. */
  target: Route;
  ts: number;
}

export interface PolicyFlags {
  /** Ist die Sperre für dieses Feed-Feature aktiv (inkl. Pause)? */
  feedBlocked: (route: Route) => boolean;
  singleVideoLock: boolean;
  allowProfileSwipe: boolean;
}

export type Decision =
  | { action: 'allow'; ctx: NavContext; reason: string }
  | { action: 'leave'; ctx: NavContext; reason: string }
  | { action: 'revert'; ctx: NavContext; reason: string; to: string | null };

export interface PolicyInput {
  config: PlatformConfig;
  /** Vorherige Route in diesem Dokument/Tab, null = frischer Einstieg. */
  prev: Route | null;
  next: Route;
  nextUrl: string;
  prevUrl: string | null;
  ctx: NavContext;
  intent: Intent | null;
  now: number;
  flags: PolicyFlags;
  /** Autor des sichtbaren Videos laut DOM (nur wenn die URL keinen enthält). */
  domAuthor?: string | null;
}

/** Wie lange ein Tap als Absicht für den folgenden URL-Wechsel gilt. */
export const INTENT_WINDOW_MS = 2500;

export function originOf(route: Route | null): Origin {
  if (!route) return 'direct';
  const map: Partial<Record<RouteKind, Origin>> = {
    dm_inbox: 'dm', dm_thread: 'dm',
    search: 'search', search_results: 'search', tag: 'search', explore: 'search',
    profile: 'profile', profile_videos: 'profile',
    home: 'home',
    notifications: 'notifications',
    friends_feed: 'friends',
    stories: 'stories',
  };
  return map[route.kind] ?? 'other';
}

export function intentMatches(intent: Intent | null, next: Route, now: number): boolean {
  if (!intent || now - intent.ts > INTENT_WINDOW_MS || now < intent.ts) return false;
  if (intent.target.path === next.path) return true;
  return !!intent.target.mediaId && intent.target.mediaId === next.mediaId;
}

function startSession(ctx: NavContext, prev: Route | null, prevUrl: string | null, next: Route, nextUrl: string): NavContext {
  const origin = originOf(prev);
  return {
    ...ctx,
    lastRoute: next,
    origin,
    allowedId: next.mediaId ?? null,
    allowedUrl: nextUrl,
    // Eigenes Profil (/profile) hat keinen Namen in der URL → Autor des ersten Videos.
    allowedAuthor: origin === 'profile' ? (prev?.author ?? next.author ?? null) : null,
    originUrl: prevUrl,
  };
}

export function decide(input: PolicyInput): Decision {
  const { prev, next, nextUrl, prevUrl, ctx, intent, now, flags } = input;

  if (next.kind === 'never_touch') {
    return { action: 'allow', ctx: { ...EMPTY_CONTEXT, lastRoute: next }, reason: 'never_touch' };
  }

  // 1) Gesperrte Feeds verlassen.
  if (next.kind === 'feed_blocked' && flags.feedBlocked(next)) {
    return { action: 'leave', ctx: { ...ctx }, reason: `feed:${next.feature ?? '?'}` };
  }
  // Freunde-Feed (TikTok) ist ein Feed-Feature, das gesperrt werden *kann*.
  if (next.kind === 'friends_feed' && next.feature && flags.feedBlocked(next)) {
    return { action: 'leave', ctx: { ...ctx }, reason: `feed:${next.feature}` };
  }

  // Tap auf einen Feed-Einstieg (z. B. Reels-Tab), auch wenn die Ziel-URL anders aussieht.
  if (intent && now - intent.ts <= INTENT_WINDOW_MS && intent.target.kind === 'feed_blocked'
      && flags.feedBlocked(intent.target) && isMedia(next) && !isMedia(prev)) {
    return { action: 'leave', ctx: { ...ctx }, reason: 'feed-entry-tap' };
  }

  // 2) Keine Medienseite → erlauben, Video-Sitzung beenden.
  if (!isMedia(next)) {
    return {
      action: 'allow',
      ctx: { ...ctx, lastRoute: next, origin: null, allowedId: null, allowedUrl: null, allowedAuthor: null, originUrl: null },
      reason: 'not-media',
    };
  }

  // 3) Medienseite.
  if (!flags.singleVideoLock) {
    return { action: 'allow', ctx: startSession(ctx, prev, prevUrl, next, nextUrl), reason: 'lock-off' };
  }

  // Gleiches Medium (z. B. Query-Änderung, Kommentare geöffnet).
  if (next.mediaId && next.mediaId === ctx.allowedId) {
    return { action: 'allow', ctx: { ...ctx, lastRoute: next }, reason: 'same-media' };
  }

  // Einstieg aus einer Nicht-Medien-Seite (DM, Suche, Profil, Home, Direktlink).
  if (!isMedia(prev)) {
    return { action: 'allow', ctx: startSession(ctx, prev, prevUrl, next, nextUrl), reason: `enter:${originOf(prev)}` };
  }

  // Medium → anderes Medium.
  if (intentMatches(intent, next, now)) {
    const keepProfile = ctx.origin === 'profile' && ctx.allowedAuthor;
    return {
      action: 'allow',
      ctx: {
        ...ctx,
        lastRoute: next,
        allowedId: next.mediaId ?? null,
        allowedUrl: nextUrl,
        allowedAuthor: keepProfile ? ctx.allowedAuthor : null,
        origin: keepProfile ? 'profile' : ctx.origin,
      },
      reason: 'tap',
    };
  }

  if (ctx.origin === 'friends') {
    return { action: 'allow', ctx: { ...ctx, lastRoute: next, allowedId: next.mediaId ?? null, allowedUrl: nextUrl }, reason: 'friends-swipe' };
  }

  if (ctx.origin === 'profile' && flags.allowProfileSwipe && ctx.allowedAuthor) {
    const author = next.author ?? input.domAuthor ?? null;
    if (author && author === ctx.allowedAuthor) {
      return {
        action: 'allow',
        ctx: { ...ctx, lastRoute: next, allowedId: next.mediaId ?? null, allowedUrl: nextUrl },
        reason: 'profile-swipe',
      };
    }
    return { action: 'revert', ctx: { ...ctx }, to: ctx.allowedUrl, reason: `profile-swipe-foreign:${author ?? 'unknown'}` };
  }

  return { action: 'revert', ctx: { ...ctx }, to: ctx.allowedUrl, reason: 'swipe' };
}
