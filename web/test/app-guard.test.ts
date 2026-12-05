import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAppOpener } from '../src/core/app-guard.ts';

test('App-Schutz: App-/App-Store-Ziele werden erkannt', () => {
  for (const href of [
    'itms-apps://apps.apple.com/app/id389801252',
    'https://apps.apple.com/de/app/instagram/id389801252',
    '//itunes.apple.com/app/id835599320',
    'instagram://reels_home',
    'snssdk1233://aweme/detail/123',
    'tiktok://',
    'intent://open#Intent;end',
    'https://tiktok.onelink.me/abc',
    'https://instagram.app.link/xyz',
    '/download/?source=banner',
    'https://www.tiktok.com/download?lang=de',
    'https://app-va.tiktokv.com/redirect/?redirect_url=snssdk1233%3A%2F%2Fuser%2Fprofile%2F107955',
    'https://www.tiktok.com/download-link/ol/bIdt?domain_source=tiktok',
  ]) assert.equal(isAppOpener(href, null), true, href);
});

test('App-Schutz: normale Links bleiben', () => {
  for (const href of [
    '/', '/reels/', '/direct/inbox/', '/@someone/video/7300000000000000001',
    '/search?q=apps', 'https://www.instagram.com/p/abc/', '/explore/search/keyword/?q=app',
    'https://help.instagram.com/download-your-data', '/downloads-and-more',
  ]) assert.equal(isAppOpener(href, null), false, href);
});

test('App-Schutz: Knopf-Beschriftungen', () => {
  for (const label of [
    'App öffnen', 'In der App öffnen', '  Öffne die App ', 'App holen', 'TikTok öffnen',
    'Open app', 'Open in app', 'Open TikTok', 'Get the app', 'Use the app', 'Weiter in der App',
    'In der App ansehen', 'Instagram-App herunterladen',
  ]) assert.equal(isAppOpener(null, label), true, label);
  for (const label of [
    'Öffnen', 'Nachricht senden', 'Folgen', 'Die neue App öffnen wir morgen, kommst du mit?',
    'Apps', 'Home', 'Profil', 'Teilen',
  ]) assert.equal(isAppOpener(null, label), false, label);
});
