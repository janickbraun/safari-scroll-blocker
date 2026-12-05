import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDesktopSiteOnPhone, isMobileUserAgent } from '../src/core/device.ts';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15';

test('device: mobiler User-Agent', () => {
  assert.equal(isMobileUserAgent(IPHONE), true);
  assert.equal(isMobileUserAgent(MAC), false);
});

test('device: Desktop-Website auf dem iPhone', () => {
  assert.equal(isDesktopSiteOnPhone(MAC, 5, 393, 852), true);
  assert.equal(isDesktopSiteOnPhone(MAC, 5, 852, 393), true, 'Querformat');
  assert.equal(isDesktopSiteOnPhone(MAC, 0, 1512, 982), false, 'echter Mac');
  assert.equal(isDesktopSiteOnPhone(MAC, 5, 1024, 1366), false, 'iPad');
  assert.equal(isDesktopSiteOnPhone(IPHONE, 5, 393, 852), false, 'mobile Website');
});
