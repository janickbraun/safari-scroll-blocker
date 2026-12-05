/** Nachrichten zwischen Content Script, Popup und Background. */
import type { NavContext } from './policy.ts';
import type { PlatformId, RouteKind } from '../platforms/types.ts';

export type ToBackground =
  | { type: 'hello' }
  | { type: 'ctx'; ctx: NavContext }
  | { type: 'css'; css: string }
  | { type: 'leaveToStart' };

export interface HelloReply {
  tabId: number | null;
  ctx: NavContext | null;
}

export type ToContent = { type: 'ping' };

export interface PingReply {
  platform: PlatformId;
  route: RouteKind;
  enabled: boolean;
  paused: boolean;
}

export const STORAGE_KEYS = {
  settings: 'settings',
  state: 'state',
  /** Zuletzt gesehene TikTok-Ansicht: true = mobile Website, false = Desktop-Website. */
  tiktokMobile: 'tt:mobile',
} as const;
