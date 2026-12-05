import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../src/core/route.ts';
import { tiktok } from '../src/platforms/tiktok.config.ts';

const tt = (path: string) => classify(tiktok, `https://www.tiktok.com${path}`);

test('TikTok: Feeds', () => {
  assert.equal(tt('/').kind, 'feed_blocked');
  assert.equal(tt('/').feature, 'tt_foryou');
  assert.equal(tt('/?lang=de-DE').feature, 'tt_foryou');
  assert.equal(tt('/foryou').feature, 'tt_foryou');
  assert.equal(tt('/following').feature, 'tt_following');
  assert.equal(tt('/explore').feature, 'tt_explore');
  assert.equal(tt('/live').feature, 'tt_live');
  assert.equal(tt('/@someone/live').feature, 'tt_live');
  assert.equal(tt('/friends').kind, 'friends_feed');
  assert.equal(tt('/friends').feature, 'tt_friends');
});

test('TikTok: Videos, Profile, Suche', () => {
  const v = tt('/@some.user/video/7301234567890123456');
  assert.equal(v.kind, 'video');
  assert.equal(v.author, 'some.user');
  assert.equal(v.mediaId, '7301234567890123456');
  assert.equal(tt('/@x/photo/7301234567890123456').kind, 'video');
  assert.equal(tt('/@x/video/7301234567890123456?is_from_webapp=1&sender_device=pc').mediaId, '7301234567890123456');
  assert.equal(tt('/@some.user').kind, 'profile');
  assert.equal(tt('/@some.user').author, 'some.user');
  assert.equal(tt('/search').kind, 'search');
  assert.equal(tt('/search?q=katze').kind, 'search_results');
  assert.equal(tt('/search/video?q=katze').kind, 'search_results');
  assert.equal(tt('/tag/katze').kind, 'tag');
  assert.equal(tt('/messages').kind, 'dm_inbox');
  assert.equal(tt('/inbox?lang=de-DE').kind, 'notifications');
  assert.equal(tt('/profile?lang=de-DE').kind, 'profile');
  assert.equal(tt('/discover?lang=de-DE').feature, 'tt_explore');
  assert.equal(tt('/login').kind, 'never_touch');
  assert.equal(tt('/login/phone-or-email').kind, 'never_touch');
});

test('TikTok: Kurzdramen und numerische Autoren-IDs', () => {
  assert.equal(tt('/shortdrama').kind, 'feed_blocked');
  const v = tt('/@7102003020153717765/video/7713656973106908418');
  assert.equal(v.kind, 'video');
  assert.equal(v.author, '7102003020153717765');
});
