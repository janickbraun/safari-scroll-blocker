import { tiktok } from '../platforms/tiktok.config.ts';
import { runPlatform } from '../core/runtime.ts';
import { isMobileUserAgent } from '../core/device.ts';
import { STORAGE_KEYS } from '../core/messages.ts';

runPlatform(tiktok);

// Für die Startseite der Erweiterung merken, ob TikTok gerade die mobile oder die
// Desktop-Website liefert (nur im Erweiterungsspeicher, nichts auf der Seite).
if (window.top === window) {
  const mobile = isMobileUserAgent(navigator.userAgent);
  void browser.storage.local.get(STORAGE_KEYS.tiktokMobile).then((r) => {
    if (r[STORAGE_KEYS.tiktokMobile] !== mobile) {
      return browser.storage.local.set({ [STORAGE_KEYS.tiktokMobile]: mobile });
    }
  }).catch(() => undefined);
}
