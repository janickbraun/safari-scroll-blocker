/**
 * Erweiterungseigene TikTok-Startseite (ersetzt den „Für dich“-Feed).
 * Lädt keine Daten von TikTok – nur Links und ein Suchformular.
 */
import { STORAGE_KEYS } from '../core/messages.ts';
import { mergeSettings } from '../core/settings.ts';

const form = document.getElementById('search') as HTMLFormElement;
const q = document.getElementById('q') as HTMLInputElement;

// Mobile TikTok-Website: Die allgemeine Suche zeigt dort keine Treffer (nur
// Vorschläge, Tippen öffnet die App). Die Personensuche funktioniert dagegen.
let searchPath = '/search/user';

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const term = q.value.trim();
  if (!term) return;
  location.href = `https://www.tiktok.com${searchPath}?q=${encodeURIComponent(term)}`;
});

// Desktop- oder mobile TikTok-Ansicht? (merkt sich das Content Script)
void browser.storage.local.get(STORAGE_KEYS.tiktokMobile).then((r) => {
  const mobile = r[STORAGE_KEYS.tiktokMobile];
  if (mobile !== false) (document.getElementById('desktop-tip') as HTMLElement).hidden = false;
  if (mobile === false) {
    searchPath = '/search';
    q.placeholder = 'Auf TikTok suchen';
    const inbox = document.getElementById('link-inbox') as HTMLAnchorElement;
    inbox.href = 'https://www.tiktok.com/messages';
    inbox.firstChild!.textContent = 'Nachrichten';
    (inbox.querySelector('small') as HTMLElement).textContent = 'Direktnachrichten';
  }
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
