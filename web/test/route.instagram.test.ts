import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../src/core/route.ts';
import { instagram } from '../src/platforms/instagram.config.ts';

const ig = (path: string) => classify(instagram, `https://www.instagram.com${path}`);

test('Instagram: Feeds und Explore', () => {
  assert.equal(ig('/').kind, 'home');
  assert.equal(ig('/reels/').kind, 'feed_blocked');
  assert.equal(ig('/reels/').feature, 'ig_reels');
  assert.equal(ig('/reels').kind, 'feed_blocked');
  assert.equal(ig('/explore/').kind, 'explore');
  assert.equal(ig('/explore/search/').kind, 'search');
  assert.equal(ig('/explore/search/keyword/?q=katzen').kind, 'search_results');
  assert.equal(ig('/explore/tags/katzen/').kind, 'tag');
  assert.equal(ig('/explore/locations/123/berlin/').kind, 'tag');
});

test('Instagram: einzelne Medien', () => {
  assert.deepEqual(ig('/reel/C9abcDEF123/'), { kind: 'video', path: '/reel/C9abcDEF123/', mediaId: 'C9abcDEF123' });
  assert.equal(ig('/reels/C9abcDEF123/').kind, 'video');
  assert.equal(ig('/reels/C9abcDEF123/').mediaId, 'C9abcDEF123');
  const withUser = ig('/some.user_1/reel/DAbc-12_xy/');
  assert.equal(withUser.kind, 'video');
  assert.equal(withUser.author, 'some.user_1');
  assert.equal(withUser.mediaId, 'DAbc-12_xy');
  assert.equal(ig('/p/CxYz12345/').kind, 'post');
  assert.equal(ig('/p/CxYz12345/?img_index=2').mediaId, 'CxYz12345');
  assert.equal(ig('/Some.User/p/CxYz12345/').author, 'some.user');
  assert.equal(ig('/reel/C9abcDEF123/comments/').kind, 'video');
});

test('Instagram: Soziales und Profile', () => {
  assert.equal(ig('/direct/inbox/').kind, 'dm_inbox');
  assert.equal(ig('/direct/t/1234567890/').kind, 'dm_thread');
  assert.equal(ig('/direct/new/').kind, 'dm_inbox');
  assert.equal(ig('/stories/someone/3456789/').kind, 'stories');
  assert.equal(ig('/stories/highlights/1789/').kind, 'stories');
  assert.equal(ig('/accounts/activity/').kind, 'notifications');
  assert.deepEqual(ig('/natgeo/'), { kind: 'profile', path: '/natgeo/', author: 'natgeo' });
  assert.equal(ig('/natgeo/reels/').kind, 'profile_videos');
  assert.equal(ig('/natgeo/reels/').author, 'natgeo');
  assert.equal(ig('/natgeo/tagged/').kind, 'profile_videos');
});

test('Instagram: reservierte Pfade sind keine Profile', () => {
  assert.notEqual(ig('/explore/').kind, 'profile');
  assert.notEqual(ig('/direct/').kind, 'profile');
  assert.equal(ig('/accounts/edit/').kind, 'other');
});

test('Instagram: Login & Sicherheitsabläufe werden nie angefasst', () => {
  for (const p of ['/accounts/login/', '/accounts/login/?next=%2Freels%2F', '/challenge/abc/', '/accounts/password/reset/', '/accounts/onetap/', '/checkpoint/']) {
    assert.equal(ig(p).kind, 'never_touch', p);
  }
});
