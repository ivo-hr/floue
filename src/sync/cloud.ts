import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { liveQuery } from 'dexie';
import { useSyncExternalStore } from 'react';
import { db } from '../db/db';
import { AccountMismatchError, createSyncEngine, type SyncEngine } from './engine';
import { supabaseRemote } from './supabaseRemote';

/**
 * Optional cloud sync (M6). Nothing here runs, and no request leaves the
 * device, until the person turns sync on in Settings. The Supabase library
 * itself is only downloaded at that point.
 */

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
export const cloudConfigured = Boolean(URL_ && KEY);

/** Remembers that sync is on, so the next app start reconnects. */
// Keys keep the app's former name (Floue) so existing devices stay signed in and syncing.
const ENABLED_FLAG = 'floue.cloud';
const AUTO_DELAY = 4000;
const STALE_AFTER = 5 * 60_000;
const RETRY = [30_000, 120_000, 300_000];

export type CloudError = 'offline' | 'mismatch' | 'signin' | 'failed';

export interface CloudStatus {
  phase: 'off' | 'connecting' | 'on';
  email?: string;
  syncing: boolean;
  lastSyncedAt?: number;
  pending: number;
  error?: CloudError;
}

// ─── Tiny store for React ────────────────────────────────────────────────────

let status: CloudStatus = { phase: 'off', syncing: false, pending: 0 };
const listeners = new Set<() => void>();
function set(patch: Partial<CloudStatus>) {
  status = { ...status, ...patch };
  for (const l of listeners) l();
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function useCloudStatus(): CloudStatus {
  return useSyncExternalStore(subscribe, () => status);
}

// ─── Client & session ───────────────────────────────────────────────────────

let client: SupabaseClient | null = null;
let engine: SyncEngine | null = null;
let userId: string | null = null;
let started = false;

export async function getClient(): Promise<SupabaseClient> {
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js');
    client = createClient(URL_!, KEY!, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'floue-auth',
      },
    });
  }
  return client;
}

function flag(on: boolean) {
  try {
    if (on) localStorage.setItem(ENABLED_FLAG, '1');
    else localStorage.removeItem(ENABLED_FLAG);
  } catch {
    /* storage unavailable: sync just won't auto-reconnect */
  }
}
function flagOn(): boolean {
  try {
    return localStorage.getItem(ENABLED_FLAG) === '1';
  } catch {
    return false;
  }
}

/** Removes the OAuth leftovers (?code=…, ?error=…) from the address bar. */
function cleanUrl() {
  const url = new URL(window.location.href);
  let dirty = false;
  for (const p of ['code', 'error', 'error_code', 'error_description', 'state']) {
    if (url.searchParams.has(p)) {
      url.searchParams.delete(p);
      dirty = true;
    }
  }
  if (url.hash.includes('error')) {
    url.hash = '';
    dirty = true;
  }
  if (dirty) window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
}

/** Call once at app start. Does nothing unless sync was turned on before. */
export async function initCloud(): Promise<void> {
  if (!cloudConfigured || started) return;
  const params = new URLSearchParams(window.location.search);
  const returning = params.has('code') || params.has('error') || window.location.hash.includes('error=');
  if (!returning && !flagOn()) return;
  started = true;
  set({ phase: 'connecting' });
  try {
    const c = await getClient();
    const signInFailed = params.has('error') || window.location.hash.includes('error=');
    const { data } = await c.auth.getSession(); // also finishes the Google redirect
    cleanUrl();
    c.auth.onAuthStateChange((_event, session) => {
      // Never await Supabase calls inside this callback (library deadlock).
      setTimeout(() => void onSession(session), 0);
    });
    await onSession(data.session);
    if (!data.session && signInFailed) set({ error: 'signin' });
  } catch {
    cleanUrl();
    set({ phase: 'off', error: 'signin' });
  }
}

async function onSession(session: Session | null) {
  if (!session) {
    if (userId) stopAuto();
    userId = null;
    engine = null;
    set({ phase: 'off', email: undefined, syncing: false });
    return;
  }
  if (session.user.id === userId) return; // token refresh etc.
  userId = session.user.id;
  engine = createSyncEngine(db, supabaseRemote(await getClient(), session.user.id));
  flag(true);
  set({ phase: 'on', email: session.user.email, error: undefined, lastSyncedAt: (await db.syncState.get('sync'))?.lastSyncedAt });
  startAuto();
  schedule(0);
}

// ─── Automatic sync ─────────────────────────────────────────────────────────

let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;
let again = false;
let failures = 0;
let pendingSub: { unsubscribe(): void } | null = null;

function schedule(delay: number) {
  clearTimeout(timer);
  timer = setTimeout(() => void run(), delay);
}

const onOnline = () => schedule(0);
const onVisible = () => {
  if (document.visibilityState === 'visible' && Date.now() - (status.lastSyncedAt ?? 0) > STALE_AFTER) schedule(0);
};

function startAuto() {
  window.addEventListener('online', onOnline);
  document.addEventListener('visibilitychange', onVisible);
  pendingSub?.unsubscribe();
  pendingSub = liveQuery(() => db.pending.count()).subscribe((count) => {
    set({ pending: count });
    if (count > 0 && !running && status.error !== 'mismatch') schedule(AUTO_DELAY);
  });
}

function stopAuto() {
  clearTimeout(timer);
  window.removeEventListener('online', onOnline);
  document.removeEventListener('visibilitychange', onVisible);
  pendingSub?.unsubscribe();
  pendingSub = null;
}

async function run(): Promise<void> {
  if (!engine) return;
  if (running) {
    again = true;
    return running;
  }
  if (!navigator.onLine) {
    set({ error: 'offline' });
    return;
  }
  const current = engine;
  running = (async () => {
    set({ syncing: true });
    try {
      await current.sync();
      failures = 0;
      set({ error: undefined, lastSyncedAt: Date.now() });
    } catch (e) {
      if (e instanceof AccountMismatchError) {
        set({ error: 'mismatch' });
        return;
      }
      set({ error: navigator.onLine ? 'failed' : 'offline' });
      schedule(RETRY[Math.min(failures++, RETRY.length - 1)]!);
    } finally {
      set({ syncing: false });
    }
  })();
  try {
    await running;
  } finally {
    running = null;
    if (again) {
      again = false;
      schedule(0);
    }
  }
}

// ─── Actions for the Settings screen ────────────────────────────────────────

/** Records consent and leaves for Google's sign-in page; comes back to `returnTo`. */
export async function signIn(returnTo: '/' | '/settings' = '/settings'): Promise<void> {
  const state = await db.syncState.get('sync');
  await db.syncState.put({
    ...(state ?? { id: 'sync', deviceId: crypto.randomUUID(), cursor: 0, initialDone: false }),
    consentAt: Date.now(),
  });
  flag(true);
  set({ error: undefined, phase: 'connecting' });
  const c = await getClient();
  const { error } = await c.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}${returnTo}`, queryParams: { prompt: 'select_account' } },
  });
  if (error) set({ phase: 'off', error: 'signin' });
}

export async function syncNow(): Promise<void> {
  failures = 0;
  clearTimeout(timer);
  await run();
}

/** Signs out on this device. Local data stays; cloud data stays. */
export async function signOut(): Promise<void> {
  flag(false);
  stopAuto();
  if (client) await client.auth.signOut({ scope: 'local' });
  await onSession(null);
  set({ error: undefined });
}

/** Deletes every synced record in the cloud (the account stays), then signs out. */
export async function deleteCloudData(): Promise<void> {
  if (!client || !userId) return;
  stopAuto();
  await running;
  await supabaseRemote(client, userId).deleteCloudData();
  await createSyncEngine(db, supabaseRemote(client, userId)).unbind();
  await signOut();
}

/** Deletes the cloud account and everything in it, then signs out. */
export async function deleteAccount(): Promise<void> {
  if (!client || !userId) return;
  stopAuto();
  await running;
  await supabaseRemote(client, userId).deleteAccount();
  await createSyncEngine(db, supabaseRemote(client, userId)).unbind();
  await signOut();
}

/** Used before wiping this device: stop syncing and forget the session. */
export async function disconnectDevice(): Promise<void> {
  if (status.phase === 'off' && !client) return;
  await signOut();
}
