import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCss } from '../src/core/css.ts';
import { DEFAULT_SETTINGS, switchesFor } from '../src/core/settings.ts';
import { instagram } from '../src/platforms/instagram.config.ts';
import { tiktok } from '../src/platforms/tiktok.config.ts';

const base = { leaving: false, playerLock: false, activeFeatures: [] as never[], debug: false };

test('CSS: kein HIDE-Platzhalter bleibt übrig', () => {
  for (const cfg of [instagram, tiktok]) {
    for (const routeKind of ['home', 'explore', 'video', 'search_results'] as const) {
      const css = buildCss(cfg, switchesFor(DEFAULT_SETTINGS, cfg.id), { ...base, routeKind, playerLock: true, activeFeatures: ['ig_reels', 'tt_foryou'] });
      assert.ok(!/\bHIDE\b|LIMIT1|ROWS|NAVZOOM/.test(css), `${cfg.id}/${routeKind}`);
    }
  }
});

test('CSS: Login-Seiten bekommen nichts', () => {
  assert.equal(buildCss(instagram, switchesFor(DEFAULT_SETTINGS, 'instagram'), { ...base, routeKind: 'never_touch' }), '');
});

test('CSS: Plattform aus → leer', () => {
  const s = structuredClone(DEFAULT_SETTINGS);
  s.instagram.enabled = false;
  assert.equal(buildCss(instagram, switchesFor(s, 'instagram'), { ...base, routeKind: 'home' }), '');
});

test('CSS: Raster-Limit setzt die Zahl ein', () => {
  const css = buildCss(tiktok, switchesFor(DEFAULT_SETTINGS, 'tiktok'), { ...base, routeKind: 'search_results' });
  assert.match(css, /nth-child\(n\+25\)/);
});

test('CSS: Debug-Modus blendet nicht aus, sondern umrandet', () => {
  const css = buildCss(instagram, switchesFor(DEFAULT_SETTINGS, 'instagram'), { ...base, debug: true, routeKind: 'home', activeFeatures: ['ig_reels'] });
  assert.ok(!css.includes('display: none'));
  assert.ok(css.includes('outline'));
});

test('CSS: Handy-Layout nur bei Desktop-Website auf dem iPhone', () => {
  const sw = switchesFor(DEFAULT_SETTINGS, 'tiktok');
  const marker = '#user-post-item-list';
  assert.ok(!buildCss(tiktok, sw, { ...base, routeKind: 'profile' }).includes(marker));
  assert.ok(buildCss(tiktok, sw, { ...base, routeKind: 'profile', desktopOnPhone: true }).includes(marker));
  const off = structuredClone(DEFAULT_SETTINGS);
  off.tiktok.phoneLayout = false;
  assert.ok(!buildCss(tiktok, switchesFor(off, 'tiktok'), { ...base, routeKind: 'profile', desktopOnPhone: true }).includes(marker));
  // Instagram hat kein Handy-Layout.
  assert.ok(!buildCss(instagram, switchesFor(DEFAULT_SETTINGS, 'instagram'), { ...base, routeKind: 'profile', desktopOnPhone: true }).includes(marker));
});

test('CSS: TikTok-Feed wird nur bei gesperrtem Feed ausgeblendet', () => {
  const sw = switchesFor(DEFAULT_SETTINGS, 'tiktok');
  const marker = '#column-list-container, [data-e2e="recommend-list-item-container"]';
  assert.ok(!buildCss(tiktok, sw, { ...base, routeKind: 'profile' }).includes(marker));
  assert.ok(buildCss(tiktok, sw, { ...base, routeKind: 'feed_blocked', feedHidden: true }).includes(marker));
});

test('CSS: Seitenzoom nur auf der Desktop-Website am iPhone, begrenzt auf 100–200 %', () => {
  const sw = switchesFor(DEFAULT_SETTINGS, 'tiktok');
  assert.match(buildCss(tiktok, sw, { ...base, routeKind: 'profile', desktopOnPhone: true }), /html \{ zoom: 1\.25 !important; \}/);
  assert.ok(!buildCss(tiktok, sw, { ...base, routeKind: 'profile' }).includes('zoom: 1.25'));
  assert.ok(!buildCss(tiktok, { ...sw, pageZoom: 100 }, { ...base, routeKind: 'profile', desktopOnPhone: true }).includes('html { zoom'));
  assert.match(buildCss(tiktok, { ...sw, pageZoom: 500 }, { ...base, routeKind: 'profile', desktopOnPhone: true }), /html \{ zoom: 2 !important; \}/);
});

test('CSS: Tab-Leiste bleibt bei jedem Seitenzoom gleich groß', () => {
  const s = structuredClone(DEFAULT_SETTINGS);
  for (const [pz, nz] of [[100, '1.450'], [125, '1.160'], [150, '0.967']] as const) {
    s.tiktok.pageZoom = pz;
    const css = buildCss(tiktok, switchesFor(s, 'tiktok'), { ...base, routeKind: 'profile', desktopOnPhone: true });
    assert.ok(!css.includes('NAVZOOM'), `Platzhalter übrig bei ${pz} %`);
    assert.ok(css.includes(`zoom: ${nz} !important`), `Symbolzoom bei ${pz} %`);
  }
});
