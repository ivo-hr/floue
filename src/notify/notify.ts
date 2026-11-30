import { useSyncExternalStore } from 'react';
import type { CurrentCycle, Predictions } from '../domain/engine';
import type { Locale, MascotLook } from '../domain/types';
import { cloudConfigured, getClient } from '../sync/cloud';
import { notificationFor, type NotifyKind } from './messages';
import { computeSchedule, DEFAULT_TYPES, type NotifyTypes } from './schedule';
import { b64url, encryptPushPayload, fromB64url } from './webpush';

/**
 * Notifications (Web Push).
 *
 * - The device computes when each alert is due and writes the message in the
 *   garden friend's voice.
 * - Each message is encrypted on the device for this browser's push
 *   subscription (RFC 8291), so the server stores only opaque bytes and a time.
 * - A scheduled Supabase function delivers due messages through the browser
 *   vendor's push service (Google, Apple, Mozilla, Microsoft).
 * - Devices are registered with a random id + secret: not linked to the
 *   Google account or to cloud sync.
 */

const VAPID_PUBLIC = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
export const notifyConfigured = cloudConfigured && Boolean(VAPID_PUBLIC);

// localStorage keys keep the app's former name (Floue) so existing devices keep their settings.
const SETTINGS_KEY = 'floue.notify';
const DEVICE_KEY = 'floue.pushDevice';
const SCHEDULE_KEY = 'floue.pushScheduleHash';
const STREAK_KEY = 'floue.streakCelebrated';

export interface NotifySettings {
  enabled: boolean;
  types: NotifyTypes;
}

// ─── Small, failure-tolerant storage helpers (per device) ───────────────────

function read<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}
function write(key: string, value: unknown) {
  try {
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

// ─── Settings store ─────────────────────────────────────────────────────────

let settings: NotifySettings = {
  enabled: false,
  types: { ...DEFAULT_TYPES },
  ...read<NotifySettings>(SETTINGS_KEY),
};
const listeners = new Set<() => void>();
function setSettings(next: NotifySettings) {
  settings = next;
  write(SETTINGS_KEY, next);
  for (const l of listeners) l();
}
export function useNotifySettings(): NotifySettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => settings,
  );
}
export function getNotifySettings(): NotifySettings {
  return settings;
}

// ─── Platform support ───────────────────────────────────────────────────────

export type Support = 'ok' | 'ios-install' | 'unsupported';

function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * - Android and desktop browsers: supported in the browser.
 * - iPhone/iPad (iOS 16.4+): only once Petalli is added to the Home Screen.
 */
export function notifySupport(): Support {
  const hasApis = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (isIos() && !isStandalone()) return 'ios-install';
  return hasApis ? 'ok' : 'unsupported';
}

export function permission(): NotificationPermission | 'unsupported' {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

// ─── Service worker & subscription ──────────────────────────────────────────

async function registration(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  return navigator.serviceWorker.ready;
}

function device(): { id: string; secret: string } {
  let d = read<{ id: string; secret: string }>(DEVICE_KEY);
  if (!d) {
    d = { id: crypto.randomUUID(), secret: b64url(crypto.getRandomValues(new Uint8Array(32))) };
    write(DEVICE_KEY, d);
  }
  return d;
}

async function rpc(fn: string, args: Record<string, unknown>) {
  const client = await getClient();
  const { data, error } = await client.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data;
}

export type EnableResult = 'ok' | 'denied' | 'unsupported' | 'failed';

/**
 * Turns notifications on. Must be called straight from a tap: iOS and Safari
 * only show the permission prompt in response to a user gesture.
 */
export async function enableNotifications(): Promise<EnableResult> {
  if (!notifyConfigured || notifySupport() !== 'ok') return 'unsupported';
  const result = await Notification.requestPermission();
  if (result !== 'granted') return 'denied';
  try {
    const reg = await registration();
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(VAPID_PUBLIC!) }));
    const d = device();
    await rpc('push_register', { p_device: d.id, p_secret: d.secret, p_endpoint: sub.endpoint });
    write(SCHEDULE_KEY, undefined); // force a fresh upload
    setSettings({ ...settings, enabled: true });
    return 'ok';
  } catch {
    return 'failed';
  }
}

/** Turns notifications off and deletes this device's reminders from the server. */
export async function disableNotifications(): Promise<void> {
  setSettings({ ...settings, enabled: false });
  write(SCHEDULE_KEY, undefined);
  try {
    const reg = await navigator.serviceWorker?.getRegistration('/');
    await (await reg?.pushManager.getSubscription())?.unsubscribe();
  } catch {
    /* best effort */
  }
  const d = read<{ id: string; secret: string }>(DEVICE_KEY);
  if (d && notifyConfigured) {
    try {
      await rpc('push_unregister', { p_device: d.id, p_secret: d.secret });
    } catch {
      /* offline: the server drops dead subscriptions on its next delivery */
    }
  }
  write(DEVICE_KEY, undefined);
}

export function setNotifyType(type: keyof NotifyTypes, on: boolean) {
  setSettings({ ...settings, types: { ...settings.types, [type]: on } });
}

// ─── Scheduling ─────────────────────────────────────────────────────────────

export interface ScheduleInput {
  predictions: Predictions | null;
  current: CurrentCycle | null;
  look: MascotLook;
  name: string;
  locale: Locale;
}

/**
 * Uploads this device's upcoming alerts, encrypted. Skips the upload when
 * nothing relevant changed since the last one.
 */
export async function syncSchedule(input: ScheduleInput, now = new Date()): Promise<void> {
  if (!notifyConfigured || !settings.enabled || permission() !== 'granted') return;
  const alerts = computeSchedule(input.predictions, input.current, settings.types, now);
  const hash = JSON.stringify([alerts.map((a) => [a.kind, a.date]), input.locale, input.name, input.look.kind]);
  if (read<string>(SCHEDULE_KEY) === hash) return;

  const reg = await registration();
  const sub = await reg.pushManager.getSubscription();
  const keys = sub?.toJSON().keys;
  if (!sub || !keys?.p256dh || !keys.auth) return;
  const items = await Promise.all(
    alerts.map(async (a) => {
      const content = notificationFor(a.kind, { locale: input.locale, name: input.name, kind: input.look.kind });
      const body = await encryptPushPayload(
        { p256dh: keys.p256dh!, auth: keys.auth! },
        new TextEncoder().encode(JSON.stringify(content)),
      );
      return { send_at: a.at.toISOString(), body: b64url(body) };
    }),
  );
  const d = device();
  await rpc('push_set_schedule', { p_device: d.id, p_secret: d.secret, p_items: items });
  write(SCHEDULE_KEY, hash);
}

// ─── Notifications shown right away (on this device) ────────────────────────

/*
 * KNOWN ISSUE (reported 2026-11-30, not yet diagnosed): on desktop web (PC),
 * notifications don't appear, including the test. Works on phones. Likely
 * causes, most likely first, with a suggested fix for each:
 *
 * 1. The OS hides them. On Windows, Chrome and Edge hand notifications to the
 *    system; if the browser is off in Settings → System → Notifications, or
 *    Do Not Disturb / Focus is on, showNotification() still resolves and
 *    nothing appears (macOS: System Settings → Notifications → <browser>).
 *    We can't detect this from the page. Fix: after "Send a test
 *    notification", show a hint like "Didn't see it? Check your system's
 *    notification settings for this browser."
 *
 * 2. A repeated tag replaces silently. Every alert of a kind shares
 *    `petalli-<kind>`, and with the same tag desktop Chrome swaps the old
 *    notification in place without a new pop-up. Fix: pass `renotify: true`
 *    in showNow() and in public/sw.js (not in TS's lib types yet, so spread it
 *    in as `{ renotify: true } as NotificationOptions`), and give tests a
 *    unique tag, e.g. `${c.tag}-test-${Date.now()}`.
 *
 * 3. The browser has push turned off. Brave (and some Opera/Vivaldi setups)
 *    disable push services, so pushManager.subscribe() throws and
 *    enableNotifications() returns a bare 'failed'. Fix: in its catch, keep the
 *    error (AbortError / NotAllowedError → "this browser has push turned off";
 *    Brave: brave://settings/privacy → "Use Google services for push
 *    messaging") and console.warn it, instead of swallowing it.
 *
 * To diagnose: DevTools → Application → Service workers (is /sw.js active?)
 * and Console while toggling the switch and pressing the test button.
 */

async function showNow(kind: NotifyKind, opts: { look: MascotLook; name: string; locale: Locale; days?: number }) {
  const c = notificationFor(kind, { locale: opts.locale, name: opts.name, kind: opts.look.kind, days: opts.days });
  const reg = await registration();
  await reg.showNotification(c.title, {
    body: c.body,
    tag: c.tag,
    icon: '/icon-192.png',
    data: { url: c.url },
  });
}

const TEST_KINDS: NotifyKind[] = ['prePeriod', 'period', 'late', 'fertile', 'ovulation', 'streak'];

/** Shows a random example notification on this device. */
export async function testNotification(opts: { look: MascotLook; name: string; locale: Locale }): Promise<void> {
  const kind = TEST_KINDS[Math.floor(Math.random() * TEST_KINDS.length)]!;
  await showNow(kind, { ...opts, days: 7 });
}

/** Celebrates a logging-streak milestone once per day and length. */
export async function celebrateStreak(
  days: number,
  today: string,
  opts: { look: MascotLook; name: string; locale: Locale },
): Promise<boolean> {
  if (!settings.enabled || !settings.types.streak || permission() !== 'granted') return false;
  const key = `${today}:${days}`;
  if (read<string>(STREAK_KEY) === key) return false;
  write(STREAK_KEY, key);
  await showNow('streak', { ...opts, days });
  return true;
}
