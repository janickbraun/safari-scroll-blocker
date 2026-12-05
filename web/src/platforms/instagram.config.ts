/**
 * ★ Instagram – zentrale Konfiguration ★
 *
 * Hier stehen ALLE URL-Regeln und Selektoren für instagram.com.
 * Wenn Instagram etwas ändert, ist das in der Regel die einzige Datei,
 * die angepasst werden muss. Selektoren bevorzugt über href, role,
 * aria-* und Struktur – nie über die obfuskierten Klassennamen.
 *
 * Regeln für CSS (siehe PLAN.md 3.4): nur ausblenden, nichts verschieben,
 * was die Seite stört. `HIDE` wird beim Zusammenbauen ersetzt.
 *
 * Status der Selektoren: siehe docs/recon-instagram.md (Prüfdatum je Eintrag).
 */
import type { PlatformConfig } from './types.ts';

/** Erste Pfadsegmente, die kein Benutzername sind. */
const RESERVED = [
  'explore', 'reels', 'reel', 'p', 'tv', 'direct', 'stories', 'accounts', 'about',
  'legal', 'developer', 'web', 'api', 'challenge', 'checkpoint', 'emails', 'session',
  'privacy', 'terms', 'directory', 'oauth', 'nametag', 'lite', 'graphql', 'data',
  'fragment', 'auth_platform', 'notifications', 'your_activity', 'ar', 'threads',
  'qr', 'press', 'topics', 'locations', 'popular', 'meta-verified',
].join('|');

/** Benutzername: Buchstaben, Ziffern, Punkt, Unterstrich. */
const USER = `(?!(?:${RESERVED})/)([A-Za-z0-9._]{1,30})`;
const ID = '([A-Za-z0-9_-]{5,})';

export const instagram: PlatformConfig = {
  id: 'instagram',
  homePath: '/',
  leaveTo: 'home',

  rules: [
    // Konto-Sicherheit: hier niemals eingreifen.
    { kind: 'never_touch', re: /^\/(?:accounts\/(?:login|signup|emailsignup|password|onetap|suspended|disabled|confirm_email|recovery)|challenge|checkpoint|auth_platform|two_factor)(?:\/|$)/ },

    { kind: 'home', re: /^\/$/ },

    // Reels-Feed (Tab) – nur die nackte Liste ist der Feed.
    { kind: 'feed_blocked', feature: 'ig_reels', re: /^\/reels\/?$/ },
    // /reels/<id>/ ist ein einzelnes Reel (so verlinkt Instagram teils auch aus DMs).
    { kind: 'video', re: new RegExp(`^/reels/${ID}/?$`), idGroup: 1 },
    { kind: 'video', re: new RegExp(`^/reel/${ID}(?:/|$)`), idGroup: 1 },
    { kind: 'video', re: new RegExp(`^/${USER}/reel/${ID}(?:/|$)`), authorGroup: 1, idGroup: 2 },
    { kind: 'post', re: new RegExp(`^/(?:p|tv)/${ID}(?:/|$)`), idGroup: 1 },
    { kind: 'post', re: new RegExp(`^/${USER}/p/${ID}(?:/|$)`), authorGroup: 1, idGroup: 2 },

    // Suche & Explore
    { kind: 'search_results', re: /^\/explore\/search\/keyword\/?/ },
    { kind: 'search', re: /^\/explore\/search\/?$/ },
    { kind: 'tag', re: /^\/explore\/(?:tags|locations|audio)\// },
    { kind: 'tag', re: /^\/reels\/audio\// },
    { kind: 'explore', re: /^\/explore\/?/ },

    // Soziales
    { kind: 'dm_thread', re: /^\/direct\/t\/[^/]+/ },
    { kind: 'dm_inbox', re: /^\/direct(?:\/|$)/ },
    { kind: 'stories', re: /^\/stories\// },
    { kind: 'notifications', re: /^\/(?:accounts\/activity|notifications)(?:\/|$)/ },

    // Profile
    { kind: 'profile_videos', re: new RegExp(`^/${USER}/(?:reels|tagged|saved|igtv|clips)/?$`), authorGroup: 1 },
    { kind: 'profile', re: new RegExp(`^/${USER}/?$`), authorGroup: 1 },
  ],


  css: {
    base: '',

    navEntries: {
      // Reels-Tab in der unteren/seitlichen Navigation.
      ig_reels: `
a[href="/reels/"], a[href="/reels"] { HIDE }
/* Hülle des Reels-Tabs mit ausblenden, sonst bleibt in der Leiste eine Lücke.
   Nur Hüllen, die außer Reels-Links nichts verlinken. */
:is(div, span, li):has(> a[href="/reels/"], > a[href="/reels"]):not(:has(a:not([href^="/reels"]))),
:is(div, span, li):has(> * > a[href="/reels/"], > * > a[href="/reels"]):not(:has(a:not([href^="/reels"]))) { HIDE }
`,
    },

    appPrompts: `
/* Links/Buttons, die in die App oder den App Store führen */
a[href^="itms-apps:"], a[href^="itms-appss:"], a[href^="itms:"], a[href*="apps.apple.com"],
a[href^="instagram:"], a[href^="instagram-stories:"], a[href^="fb:"], a[href^="intent:"],
a[href*="itunes.apple.com"],
a[href*="/download/?"], a[href^="https://www.instagram.com/download"], a[href^="/download"],
a[href*="app.link"], a[href*="onelink.me"], a[href*="bnc.lt"], a[href*="adj.st"],
a[href*="app.adjust.com"], a[href*="page.link"] { HIDE }

/* Dialoge/Sheets, deren Zweck "App öffnen" ist */
[role="dialog"]:has(a[href*="apps.apple.com"]),
[role="dialog"]:has(a[href^="instagram:"]),
[role="dialog"]:has(a[href^="itms-apps:"]) { HIDE }

/* Scroll-Sperre aufheben, die solche Dialoge auf <body> setzen */
html:has([role="dialog"] a[href*="apps.apple.com"]) body,
html:has([role="dialog"] a[href^="instagram:"]) body {
  overflow: auto !important;
  position: static !important;
}
`,

    polish: `
html { -webkit-text-size-adjust: 100% !important; }
* { -webkit-tap-highlight-color: transparent !important; }
/* Doppeltipp = Like, nicht Zoom */
article, video, main [role="button"] { touch-action: manipulation; }
/* Scrollen in Sheets/Dialogen soll die Seite nicht mitziehen */
[role="dialog"], [role="dialog"] * { overscroll-behavior: contain; }
/* Kein Auto-Zoom beim Fokussieren (Instagram setzt meist schon maximum-scale=1) */
input, textarea, [contenteditable="true"] { font-size: max(16px, 1em) !important; }
/* Untere Leiste (mobil): Symbole mittig und ohne Lücken aneinanderreihen.
   Leiste = Element, dessen Einträge Home und Explore verlinken (1 oder 2 Hüllen tief),
   mit mindestens 4 Einträgen (schließt äußere Container aus). */
@media (max-width: 767px) {
  div:has(> * > a[href="/"]):has(> * > a[href="/explore/"]):has(> :nth-child(4)), div:has(> * > * > a[href="/"]):has(> * > * > a[href="/explore/"]):has(> :nth-child(4)) {
    justify-content: center !important; gap: 6px !important;
  }
  div:has(> * > a[href="/"]):has(> * > a[href="/explore/"]):has(> :nth-child(4)) > *, div:has(> * > * > a[href="/"]):has(> * > * > a[href="/explore/"]):has(> :nth-child(4)) > * {
    flex: 0 0 60px !important; width: 60px !important; min-width: 0 !important; max-width: 60px !important;
    margin: 0 !important;
  }
}
`,

    route: {
      // Explore: Raster ausblenden, Suchfeld bleibt.
      explore: `
main a[href^="/p/"], main a[href^="/reel/"], main a[href*="/p/"], main a[href*="/reel/"] { HIDE }
main [role="progressbar"], main svg[aria-label="Wird geladen …"], main svg[aria-label="Loading..."] { HIDE }
`,
    },

    // Kachel-Raster (Suche, Hashtags, Orte): ab Kachel N+1 nichts mehr zeigen.
    // Instagram setzt das Raster aus Zeilen à 3 Kacheln zusammen. Die Regel trifft
    // jede Zeile, deren Position > ceil(N/3) ist. Siehe docs/recon-instagram.md.
    gridLimit: `
main div:has(> div > a[href*="/p/"], > div > a[href*="/reel/"]):nth-child(n+ROWS) { HIDE }
`,

    // Scroll-Sperre im Reel-Player (Einzelansicht). Struktur siehe Recon.
    playerLock: `
main div:has(> div video):has(> div + div video) { overflow: hidden !important; overscroll-behavior: contain !important; }
`,

    homeVideos: `
main article:has(video) { HIDE }
`,

    suggestedPosts: `
/* "Vorgeschlagene Beiträge"/"Suggested posts": Instagram markiert den Block
   mit einer Überschrift; alles nach dem Block ist Empfehlung. Siehe Recon. */
main article:has(a[href*="/explore/people/"]) { HIDE }
main div:has(> h2, > div > h2):has(+ article) ~ article { HIDE }
`,
  },

  authorFromDom(doc) {
    // Sucht das am stärksten sichtbare <video> und davon ausgehend nach
    // oben den nächsten Profil-Link der Form /<user>/. Nur lesend.
    const videos = Array.from(doc.querySelectorAll('video'));
    let best: HTMLVideoElement | null = null;
    let bestArea = 0;
    const vh = doc.defaultView?.innerHeight ?? 0;
    const vw = doc.defaultView?.innerWidth ?? 0;
    for (const v of videos) {
      const r = v.getBoundingClientRect();
      const w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
      const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      if (w * h > bestArea) { bestArea = w * h; best = v; }
    }
    let el: Element | null = best;
    const profileRe = new RegExp(`^/${USER}/?$`);
    for (let depth = 0; el && depth < 12; depth++, el = el.parentElement) {
      for (const a of Array.from(el.querySelectorAll('a[href]'))) {
        const href = a.getAttribute('href') || '';
        const m = profileRe.exec(href);
        if (m) return m[1].toLowerCase();
      }
    }
    return null;
  },
};
