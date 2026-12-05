import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../src/core/route.ts';
import { decide, EMPTY_CONTEXT, type Intent, type NavContext } from '../src/core/policy.ts';
import { instagram } from '../src/platforms/instagram.config.ts';
import { tiktok } from '../src/platforms/tiktok.config.ts';
import type { PlatformConfig, Route } from '../src/platforms/types.ts';

const flags = { feedBlocked: (r: Route) => !!r.feature && r.feature !== 'tt_friends', singleVideoLock: true, allowProfileSwipe: true };

/** Simuliert eine Folge von Navigationen und liefert die Entscheidungen. */
function run(config: PlatformConfig, host: string, steps: Array<{ path: string; tap?: boolean; domAuthor?: string; first?: boolean }>) {
  let ctx: NavContext = { ...EMPTY_CONTEXT };
  let prev: Route | null = null;
  let prevUrl: string | null = null;
  const out: string[] = [];
  let t = 1_000_000;
  for (const s of steps) {
    t += 5000;
    const url = `https://${host}${s.path}`;
    const next = classify(config, url);
    const intent: Intent | null = s.tap ? { target: next, ts: t - 100 } : null;
    const d = decide({ config, prev: s.first ? null : prev, prevUrl, next, nextUrl: url, ctx, intent, now: t, flags, domAuthor: s.domAuthor ?? null });
    out.push(`${d.action}:${d.reason}`);
    ctx = d.ctx;
    if (d.action === 'allow') { prev = next; prevUrl = url; }
    // Bei revert bleibt die Seite (im Test) auf dem vorherigen Stand.
  }
  return out;
}

const IG = 'www.instagram.com';

test('Reel aus DM: ansehen ja, weiterwischen nein, zurück in den Chat', () => {
  const r = run(instagram, IG, [
    { path: '/direct/t/123/', first: true },
    { path: '/reel/AAAAA1/', tap: true },
    { path: '/reel/BBBBB2/' }, // Wischen
  ]);
  assert.deepEqual(r, ['allow:not-media', 'allow:enter:dm', 'revert:swipe']);
});

test('Direkter Link von außen = Einzelansicht', () => {
  const r = run(instagram, IG, [
    { path: '/reel/AAAAA1/', first: true },
    { path: '/reels/BBBBB2/' },
  ]);
  assert.deepEqual(r, ['allow:enter:direct', 'revert:swipe']);
});

test('Reels-Feed wird verlassen', () => {
  const r = run(instagram, IG, [{ path: '/', first: true }, { path: '/reels/' }]);
  assert.deepEqual(r, ['allow:not-media', 'leave:feed:ig_reels']);
});

test('Tap auf Reels-Tab, der direkt auf /reels/<id>/ springt, wird verlassen', () => {
  let ctx: NavContext = { ...EMPTY_CONTEXT };
  const home = classify(instagram, 'https://www.instagram.com/');
  const next = classify(instagram, 'https://www.instagram.com/reels/XYZ123/');
  const intent: Intent = { target: classify(instagram, 'https://www.instagram.com/reels/'), ts: 999 };
  const d = decide({ config: instagram, prev: home, prevUrl: 'https://www.instagram.com/', next, nextUrl: 'x', ctx, intent, now: 1000, flags });
  assert.equal(d.action, 'leave');
});

test('Suche → Video: Einzelansicht; Tap auf verlinktes Video ist erlaubt', () => {
  const r = run(instagram, IG, [
    { path: '/explore/search/keyword/?q=katzen', first: true },
    { path: '/p/AAAAA1/', tap: true },
    { path: '/reel/CCCCC3/', tap: true },
    { path: '/reel/DDDDD4/' },
  ]);
  assert.deepEqual(r, ['allow:not-media', 'allow:enter:search', 'allow:tap', 'revert:swipe']);
});

test('Profil: Wischen durch Videos desselben Accounts erlaubt, fremde gesperrt', () => {
  const r = run(instagram, IG, [
    { path: '/natgeo/reels/', first: true },
    { path: '/reel/AAAAA1/', tap: true },
    { path: '/reel/BBBBB2/', domAuthor: 'natgeo' },
    { path: '/reel/CCCCC3/', domAuthor: 'someoneelse' },
    { path: '/reel/DDDDD4/' }, // Autor unbekannt → fail closed
  ]);
  assert.deepEqual(r, [
    'allow:not-media', 'allow:enter:profile', 'allow:profile-swipe',
    'revert:profile-swipe-foreign:someoneelse', 'revert:profile-swipe-foreign:unknown',
  ]);
});

test('Gleiches Medium (z. B. Kommentare) ist kein Wischen', () => {
  const r = run(instagram, IG, [
    { path: '/reel/AAAAA1/', first: true },
    { path: '/reel/AAAAA1/comments/' },
  ]);
  assert.deepEqual(r, ['allow:enter:direct', 'allow:same-media']);
});

test('Einzelansicht abgeschaltet → alles erlaubt', () => {
  const ctx = { ...EMPTY_CONTEXT, allowedId: 'A1', origin: 'dm' as const };
  const prev = classify(instagram, 'https://www.instagram.com/reel/AAAAA1/');
  const next = classify(instagram, 'https://www.instagram.com/reel/BBBBB2/');
  const d = decide({ config: instagram, prev, prevUrl: null, next, nextUrl: 'x', ctx, intent: null, now: 1, flags: { ...flags, singleVideoLock: false } });
  assert.equal(d.action, 'allow');
});

test('Pause: Feed-Sperre aus → Reels erreichbar', () => {
  const home = classify(instagram, 'https://www.instagram.com/');
  const reels = classify(instagram, 'https://www.instagram.com/reels/');
  const d = decide({ config: instagram, prev: home, prevUrl: null, next: reels, nextUrl: 'x', ctx: EMPTY_CONTEXT, intent: null, now: 1, flags: { ...flags, feedBlocked: () => false } });
  assert.equal(d.action, 'allow');
});

test('Login-Seiten: nie eingreifen', () => {
  const r = run(instagram, IG, [{ path: '/accounts/login/?next=/reels/', first: true }]);
  assert.deepEqual(r, ['allow:never_touch']);
});

const TT = 'www.tiktok.com';

test('TikTok: Für dich, Folge ich, LIVE werden verlassen; Freunde nicht', () => {
  const r = run(tiktok, TT, [
    { path: '/', first: true },
    { path: '/following' },
    { path: '/live' },
    { path: '/friends' },
  ]);
  assert.deepEqual(r, ['leave:feed:tt_foryou', 'leave:feed:tt_following', 'leave:feed:tt_live', 'allow:not-media']);
});

test('TikTok: Kurzlink → Einzelvideo, kein Weiterwischen', () => {
  const r = run(tiktok, TT, [
    { path: '/@a/video/7300000000000000001', first: true },
    { path: '/@b/video/7300000000000000002' },
  ]);
  assert.deepEqual(r, ['allow:enter:direct', 'revert:swipe']);
});

test('TikTok: Profil-Wischen über Autor in der URL', () => {
  const r = run(tiktok, TT, [
    { path: '/@a', first: true },
    { path: '/@a/video/7300000000000000001', tap: true },
    { path: '/@a/video/7300000000000000002' },
    { path: '/@b/video/7300000000000000003' },
  ]);
  assert.deepEqual(r, ['allow:not-media', 'allow:enter:profile', 'allow:profile-swipe', 'revert:profile-swipe-foreign:b']);
});

test('TikTok: eigenes Profil (/profile, mobil) – Autor aus dem ersten Video', () => {
  const r = run(tiktok, TT, [
    { path: '/profile', first: true },
    { path: '/@me/video/7300000000000000001', tap: true },
    { path: '/@me/video/7300000000000000002' },
    { path: '/@x/video/7300000000000000003' },
  ]);
  assert.deepEqual(r, ['allow:not-media', 'allow:enter:profile', 'allow:profile-swipe', 'revert:profile-swipe-foreign:x']);
});

test('TikTok: Freunde-Feed erlaubt Wischen', () => {
  const r = run(tiktok, TT, [
    { path: '/friends', first: true },
    { path: '/@a/video/7300000000000000001' },
    { path: '/@b/video/7300000000000000002' },
  ]);
  assert.deepEqual(r, ['allow:not-media', 'allow:enter:friends', 'allow:friends-swipe']);
});
