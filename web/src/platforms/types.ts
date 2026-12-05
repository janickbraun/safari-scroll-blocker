/**
 * Gemeinsame Typen für Plattform-Konfigurationen.
 *
 * Alles, was sich bei Website-Updates ändern kann (URL-Muster, Selektoren),
 * steht NICHT hier, sondern in instagram.config.ts / tiktok.config.ts.
 */

export type PlatformId = 'instagram' | 'tiktok';

export type RouteKind =
  | 'home'
  | 'feed_blocked' // Endlos-Feed (Reels, Für dich, …) – wird verlassen, falls die Sperre aktiv ist
  | 'explore' // Instagram-Explore: Suchfeld ja, Raster nein
  | 'video' // Einzelnes Video/Reel
  | 'post' // Einzelner Beitrag (kann Video enthalten)
  | 'profile'
  | 'profile_videos'
  | 'search'
  | 'search_results'
  | 'tag'
  | 'dm_inbox'
  | 'dm_thread'
  | 'stories'
  | 'notifications'
  | 'friends_feed'
  | 'never_touch' // Login, Checkpoint, … – die Erweiterung macht hier gar nichts
  | 'other';

/** Name einer Sperr-Funktion, die über die Einstellungen an/aus geschaltet wird. */
export type FeedFeature =
  | 'ig_reels'
  | 'tt_foryou'
  | 'tt_following'
  | 'tt_explore'
  | 'tt_live'
  | 'tt_friends';

export interface Route {
  kind: RouteKind;
  /** Pfad ohne Query, immer mit führendem Slash. */
  path: string;
  /** ID des Videos/Beitrags bei video/post. */
  mediaId?: string;
  /** Benutzername (ohne @), wenn aus der URL ablesbar. */
  author?: string;
  /** Bei feed_blocked: welche Einstellung die Sperre steuert. */
  feature?: FeedFeature;
  /** Suchbegriff o. Ä. vorhanden (Suchergebnis statt leerer Suche). */
  hasQuery?: boolean;
}

export interface RouteRule {
  kind: RouteKind;
  /** Wird gegen den Pfad (ohne Query) geprüft. */
  re: RegExp;
  feature?: FeedFeature;
  /** Gruppennummer der Medien-ID im Regex. */
  idGroup?: number;
  /** Gruppennummer des Benutzernamens im Regex. */
  authorGroup?: number;
  /** Kind, wenn ein Query-Parameter (siehe queryParam) gesetzt ist. */
  kindWithQuery?: RouteKind;
  queryParam?: string;
}

/**
 * CSS-Bausteine. Jeder Baustein ist reiner CSS-Text. Der Platzhalter
 * `HIDE` wird beim Zusammenbauen durch die Ausblend-Deklaration ersetzt
 * (im Debug-Modus durch einen sichtbaren Umriss).
 */
export interface PlatformCss {
  /** Immer aktiv, solange die Plattform aktiviert ist. */
  base: string;
  /** Ausblenden von App-Bannern, Sheets und Deep-Link-Auslösern. */
  appPrompts: string;
  /** Kosmetischer Feinschliff. */
  polish: string;
  /**
   * Desktop-Website auf dem Handy („Desktop-Website anfordern“) wie eine
   * Handy-App anordnen. Nur aktiv, wenn core/device.ts das erkennt.
   */
  phoneLayout?: string;
  /**
   * Sichtbare Vergrößerung der Tab-Leisten-Einträge im Handy-Layout. Der Platzhalter
   * `NAVZOOM` in phoneLayout wird durch diesen Wert geteilt durch den Seitenzoom ersetzt,
   * damit die Leiste bei jedem Seitenzoom gleich groß bleibt und ins Bild passt.
   */
  phoneNavZoom?: number;
  /**
   * Gesperrter Feed bei leaveTo 'hide': Feed-Inhalt ausblenden, Navigation
   * (Suche, Nachrichten, Profil) bleibt bedienbar.
   */
  feedHidden?: string;
  /** Navigationseinträge zu gesperrten Feeds (pro Feature). */
  navEntries: Partial<Record<FeedFeature, string>>;
  /** Abhängig von der aktuellen Route (z. B. Explore-Raster ausblenden). */
  route: Partial<Record<RouteKind, string>>;
  /**
   * Raster nach N Kacheln (Einstellung searchGridLimit) abschneiden.
   * Platzhalter: `LIMIT1` = N+1 (erste verborgene Kachel), `ROWS` = erste
   * verborgene Zeile bei 3er-Zeilen (ceil(N/3)+1).
   */
  gridLimit: string;
  /** Scroll-Sperre des Video-Players (Einzelansicht). */
  playerLock: string;
  /** Instagram: Videos im Home-Feed ausblenden. */
  homeVideos?: string;
  /** Instagram: Vorgeschlagene Beiträge im Home-Feed ausblenden. */
  suggestedPosts?: string;
}

export interface PlatformConfig {
  id: PlatformId;
  /** Startpfad, auf den gesperrte Routen umgeleitet werden (Instagram). */
  homePath: string;
  /**
   * Zusätzliche Auslöser, die per JavaScript die App/den App Store öffnen
   * (CSS-Selektorliste). Taps darauf werden abgefangen (core/app-guard.ts).
   * Links mit App-/App-Store-Zielen und Knöpfe wie „App öffnen“ erkennt der
   * Klick-Schutz ohnehin.
   */
  appTriggers?: string;
  /**
   * Was mit gesperrten Feeds passiert:
   * 'home' = location.replace(homePath) (Instagram);
   * 'hide' = auf der Seite bleiben und den Feed per CSS (css.feedHidden) ausblenden (TikTok).
   */
  leaveTo: 'home' | 'hide';
  /** Erste passende Regel gewinnt. */
  rules: RouteRule[];
  css: PlatformCss;
  /**
   * Liest (nur lesend!) den Autor des gerade sichtbaren Videos aus dem DOM.
   * Wird für "Wischen im Profil erlaubt" gebraucht, wenn die URL den Autor nicht enthält.
   */
  authorFromDom?: (doc: Document) => string | null;
}
