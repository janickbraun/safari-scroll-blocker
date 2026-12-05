/**
 * Geräte-/Ansichtserkennung (nur lesend: User-Agent, Touch, Bildschirmgröße).
 */

/** Liefert die Seite gerade ihre mobile Version (iPhone-/Android-UA)? */
export function isMobileUserAgent(ua: string): boolean {
  return /\b(iPhone|iPod|Android|Mobile)\b/.test(ua);
}

/**
 * Desktop-Website auf einem Handy: Safari meldet bei „Desktop-Website anfordern“
 * einen Mac-User-Agent, das Gerät hat aber Touch und einen schmalen Bildschirm.
 * (iPads haben eine kürzere Seite ≥ 744 pt und bleiben außen vor.)
 */
export function isDesktopSiteOnPhone(ua: string, maxTouchPoints: number, screenW: number, screenH: number): boolean {
  return /\bMacintosh\b/.test(ua) && maxTouchPoints > 1 && Math.min(screenW, screenH) < 600;
}
