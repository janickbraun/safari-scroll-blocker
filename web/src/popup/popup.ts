/**
 * Popup: Einstellungen + Pause mit Hürde (PLAN.md 5).
 * Schreibt ausschließlich in browser.storage.local; Content Scripts reagieren
 * über storage.onChanged ohne Neuladen.
 */
import { STORAGE_KEYS, type PingReply } from '../core/messages.ts';
import {
  isPaused, mergeSettings, mergeState, pauseWaitSeconds, startPause,
  type Settings, type State,
} from '../core/settings.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

let settings: Settings;
let state: State;

async function load(): Promise<void> {
  const raw = await browser.storage.local.get([STORAGE_KEYS.settings, STORAGE_KEYS.state]);
  settings = mergeSettings(raw[STORAGE_KEYS.settings]);
  state = mergeState(raw[STORAGE_KEYS.state]);
}

function getPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);
}

function setPath(obj: Record<string, unknown>, path: string, value: unknown): void {
  const keys = path.split('.');
  let o: Record<string, unknown> = obj;
  for (const k of keys.slice(0, -1)) o = o[k] as Record<string, unknown>;
  o[keys[keys.length - 1]] = value;
}

function renderSettings(): void {
  for (const input of Array.from(document.querySelectorAll<HTMLInputElement>('input[data-key]'))) {
    const v = getPath(settings, input.dataset.key!);
    if (input.type === 'checkbox') input.checked = !!v;
    else input.value = String(v ?? '');
  }
}

function bindSettings(): void {
  for (const input of Array.from(document.querySelectorAll<HTMLInputElement>('input[data-key]'))) {
    input.addEventListener('change', async () => {
      let value: unknown;
      if (input.type === 'checkbox') value = input.checked;
      else if (input.type === 'number') value = Math.max(0, Math.min(300, Math.round(Number(input.value) || 0)));
      else value = input.value.trim().replace(/^@/, '');
      setPath(settings as unknown as Record<string, unknown>, input.dataset.key!, value);
      await browser.storage.local.set({ [STORAGE_KEYS.settings]: settings });
    });
  }
}

// ---------- Status für den aktuellen Tab ----------
async function renderStatus(): Promise<void> {
  const el = $('status');
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error('kein Tab');
    const reply = await browser.tabs.sendMessage<PingReply>(tab.id, { type: 'ping' });
    if (!reply) throw new Error('keine Antwort');
    const name = reply.platform === 'instagram' ? 'Instagram' : 'TikTok';
    if (!reply.enabled) {
      el.textContent = `${name}: ausgeschaltet`;
      el.className = 'status warn';
    } else if (reply.paused) {
      el.textContent = `${name}: aktiv, Sperren pausiert`;
      el.className = 'status warn';
    } else {
      el.textContent = `Aktiv auf diesem Tab (${name})`;
      el.className = 'status ok';
    }
  } catch {
    el.textContent = 'Nicht aktiv auf diesem Tab. Auf instagram.com/tiktok.com: Website-Zugriff „Immer erlauben“.';
    el.className = 'status';
  }
}

// ---------- Pause ----------
let countdown: ReturnType<typeof setInterval> | undefined;

function showPane(id: 'pause-idle' | 'pause-wait' | 'pause-choose' | 'pause-active'): void {
  for (const p of ['pause-idle', 'pause-wait', 'pause-choose', 'pause-active']) $(p).hidden = p !== id;
}

function renderPause(): void {
  if (countdown) { clearInterval(countdown); countdown = undefined; }
  if (isPaused(state, Date.now()) && state.pauseUntil) {
    $('pause-until').textContent = new Date(state.pauseUntil).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    showPane('pause-active');
  } else {
    const wait = pauseWaitSeconds(settings, state, Date.now());
    $('pause-start').textContent = `Pausieren … (${wait} s warten)`;
    showPane('pause-idle');
  }
}

function startCountdown(): void {
  let left = pauseWaitSeconds(settings, state, Date.now());
  $('pause-count').textContent = String(left);
  showPane('pause-wait');
  countdown = setInterval(() => {
    left -= 1;
    $('pause-count').textContent = String(Math.max(0, left));
    if (left <= 0) {
      clearInterval(countdown);
      countdown = undefined;
      showChoices();
    }
  }, 1000);
}

function showChoices(): void {
  const row = $('pause-options');
  row.replaceChildren();
  for (const min of settings.general.pauseOptionsMin) {
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = `${min} min`;
    b.addEventListener('click', async () => {
      state = startPause(state, min, Date.now());
      await browser.storage.local.set({ [STORAGE_KEYS.state]: state });
      renderPause();
    });
    row.append(b);
  }
  showPane('pause-choose');
}

function bindPause(): void {
  $('pause-start').addEventListener('click', startCountdown);
  $('pause-cancel').addEventListener('click', renderPause);
  $('pause-cancel2').addEventListener('click', renderPause);
  $('pause-end').addEventListener('click', async () => {
    state = { ...state, pauseUntil: null };
    await browser.storage.local.set({ [STORAGE_KEYS.state]: state });
    renderPause();
  });
}

void (async () => {
  await load();
  renderSettings();
  bindSettings();
  bindPause();
  renderPause();
  void renderStatus();
})();
