/**
 * Erweiterungseigene TikTok-Startseite (ersetzt den „Für dich“-Feed).
 * Lädt keine Daten von TikTok – nur Links und ein Suchformular.
 */
import { STORAGE_KEYS } from '../core/messages.ts';
import { mergeSettings } from '../core/settings.ts';

const form = document.getElementById('search') as HTMLFormElement;
const q = document.getElementById('q') as HTMLInputElement;

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const term = q.value.trim();
  if (!term) return;
  location.href = `https://www.tiktok.com/search?q=${encodeURIComponent(term)}`;
});

void browser.storage.local.get(STORAGE_KEYS.settings).then((raw) => {
  const settings = mergeSettings(raw[STORAGE_KEYS.settings]);
  const user = settings.tiktok.username.trim().replace(/^@/, '');
  if (!user) return;
  const a = document.getElementById('link-profile') as HTMLAnchorElement;
  a.href = `https://www.tiktok.com/@${encodeURIComponent(user)}`;
  (document.getElementById('profile-name') as HTMLElement).textContent = `@${user}`;
  a.hidden = false;
});
