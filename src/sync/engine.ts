import type { CustomSymptom, CycleEvent, DailyLog, Preferences } from '../domain/types';
import type { PetalliDB, PendingChange, SyncKey, SyncKind, SyncState } from '../db/db';
import { markPending, newId } from '../db/repositories';
import {
  aadFor,
  decryptJson,
  deriveKeys,
  encryptJson,
  generateDataKey,
  recordIdFor,
  type SyncKeys,
} from './crypto';
import { effectiveTimes, fieldsOf, latestWins, mergeLog, type LogFields } from './merge';
import type { OutgoingRecord, RemoteRecord, RemoteStore } from './remote';

/** What travels inside each encrypted row. */
interface Payload {
  v: 1;
  kind: SyncKind;
  key: SyncKey;
  /** Record contents; null = deleted (or, for a day, every field cleared). */
  data: unknown;
  /** Whole-record edit time (events, custom symptoms, settings). */
  updatedAt?: number;
  /** Per-field edit times (daily logs). */
  fieldTimes?: Record<string, number>;
}

export interface SyncResult {
  pulled: number;
  pushed: number;
  /** Rows that could not be decrypted or verified and were ignored. */
  skipped: number;
}

/** This device's data belongs to a different cloud account. */
export class AccountMismatchError extends Error {
  constructor() {
    super('account-mismatch');
  }
}

const PAGE = 500;
const INSERT_CHUNK = 100;
/**
 * Revisions come from one global sequence, and concurrent writers can commit
 * slightly out of order. Re-reading a short window behind the cursor catches
 * those rows; rows already merged at the same revision are skipped cheaply.
 */
const OVERLAP = 200;
const MAX_ROUNDS = 4;

export function createSyncEngine(db: PetalliDB, remote: RemoteStore) {
  let keys: SyncKeys | null = null;

  async function getState(): Promise<SyncState> {
    return (
      (await db.syncState.get('sync')) ?? {
        id: 'sync',
        deviceId: newId(),
        cursor: 0,
        initialDone: false,
      }
    );
  }

  /** Fetches (or creates, on the very first device) the account's data key. */
  async function loadKeys(): Promise<SyncKeys> {
    if (keys) return keys;
    let stored = await remote.getDataKey();
    if (!stored) {
      const created = await remote.createDataKey(generateDataKey(), 1);
      stored = await remote.getDataKey();
      if (!stored) throw new Error(created ? 'key-not-readable' : 'key-missing');
    }
    keys = await deriveKeys(stored.key, stored.version);
    return keys;
  }

  /** Queues every local record for upload (first sync of this device with an account). */
  async function enqueueAll(): Promise<void> {
    await db.transaction('rw', [db.dailyLogs, db.logMeta, db.cycleEvents, db.customSymptoms, db.prefs, db.pending], async () => {
      const dates = new Set([
        ...(await db.dailyLogs.toCollection().primaryKeys()),
        ...(await db.logMeta.toCollection().primaryKeys()),
      ]);
      for (const d of dates) await markPending(db, 'daily_log', d);
      for (const id of await db.cycleEvents.toCollection().primaryKeys()) await markPending(db, 'cycle_event', id);
      for (const id of await db.customSymptoms.toCollection().primaryKeys())
        await markPending(db, 'custom_symptom', id);
      if (await db.prefs.get('prefs')) await markPending(db, 'prefs', 'prefs');
    });
  }

  /** Binds this device to the signed-in account, or refuses a different one. */
  async function ensureBound(): Promise<SyncState> {
    const state = await getState();
    if (state.boundUserId && state.boundUserId !== remote.userId) throw new AccountMismatchError();
    if (!state.boundUserId) {
      const fresh: SyncState = { ...state, boundUserId: remote.userId, cursor: 0, initialDone: false };
      await db.transaction('rw', db.syncState, db.syncRecords, async () => {
        await db.syncRecords.clear();
        await db.syncState.put(fresh);
      });
      await enqueueAll();
      return fresh;
    }
    await db.syncState.put(state);
    return state;
  }

  // ─── Pull ──────────────────────────────────────────────────────────────────

  async function decode(k: SyncKeys, rec: RemoteRecord): Promise<Payload | null> {
    try {
      const p = await decryptJson<Payload>(
        k,
        aadFor(remote.userId, rec.recordId, rec.kind, rec.keyVersion),
        rec.ciphertext,
        rec.iv,
      );
      if (p?.v !== 1 || p.kind !== rec.kind || typeof p.key !== 'string') return null;
      if (!p.key.startsWith(`${p.kind}:`)) return null;
      if ((await recordIdFor(k, p.key)) !== rec.recordId) return null;
      return p;
    } catch {
      return null;
    }
  }

  async function applyRemote(p: Payload, serverRev: number, initial: boolean): Promise<void> {
    const localId = p.key.slice(p.kind.length + 1);
    await db.transaction(
      'rw',
      [db.dailyLogs, db.logMeta, db.cycleEvents, db.customSymptoms, db.prefs, db.pending, db.syncRecords],
      async () => {
        const pending = await db.pending.get(p.key);
        let localAhead = false;

        if (p.kind === 'daily_log') {
          const local = await db.dailyLogs.get(localId);
          const meta = await db.logMeta.get(localId);
          const m = mergeLog(
            fieldsOf(local),
            effectiveTimes(local, meta),
            (p.data as LogFields | null) ?? null,
            p.fieldTimes ?? {},
          );
          if (m.changedLocal) {
            if (m.fields)
              await db.dailyLogs.put({
                ...(m.fields as Partial<DailyLog>),
                date: localId,
                updatedAt: Date.now(),
                rev: (local?.rev ?? 0) + 1,
              });
            else await db.dailyLogs.delete(localId);
          }
          await db.logMeta.put({ date: localId, fieldTimes: m.times });
          localAhead = m.localAhead;
        } else if (p.kind === 'cycle_event' || p.kind === 'custom_symptom') {
          const table = p.kind === 'cycle_event' ? db.cycleEvents : db.customSymptoms;
          const local = (await table.get(localId)) as CycleEvent | CustomSymptom | undefined;
          const localTime =
            pending?.deletedAt ??
            (local ? (local.updatedAt ?? (local as CustomSymptom).createdAt) : undefined);
          const winner = latestWins(localTime, !local, p.updatedAt ?? 0, p.data === null);
          if (winner === 'remote') {
            if (p.data === null) await table.delete(localId);
            else await table.put(p.data as CycleEvent & CustomSymptom);
          }
          localAhead = winner === 'local';
        } else if (p.kind === 'prefs' && p.data) {
          const remotePrefs = p.data as Preferences;
          const local = await db.prefs.get('prefs');
          // A device joining an account adopts the account's settings once.
          const winner = initial ? 'remote' : latestWins(local?.updatedAt, false, p.updatedAt ?? 0, false);
          if (winner === 'remote')
            await db.prefs.put({ ...local, ...remotePrefs, id: 'prefs', onboarded: true });
          localAhead = winner === 'local';
        }

        if (localAhead) {
          if (!pending) await markPending(db, p.kind, localId);
        } else if (pending) {
          await db.pending.delete(p.key);
        }
        await db.syncRecords.put({ key: p.key, serverRev });
      },
    );
  }

  async function pullAll(k: SyncKeys, state: SyncState, fromStart: boolean) {
    let after = fromStart ? 0 : Math.max(0, state.cursor - OVERLAP);
    let maxRev = state.cursor;
    let pulled = 0;
    let skipped = 0;
    for (;;) {
      const page = await remote.pull(after, PAGE);
      for (const rec of page) {
        after = rec.serverRev;
        maxRev = Math.max(maxRev, rec.serverRev);
        const p = await decode(k, rec);
        if (!p) {
          skipped++;
          continue;
        }
        const known = await db.syncRecords.get(p.key);
        if (known?.serverRev === rec.serverRev) continue;
        await applyRemote(p, rec.serverRev, !state.initialDone);
        pulled++;
      }
      if (page.length < PAGE) break;
    }
    state.cursor = maxRev;
    state.initialDone = true;
    await db.syncState.put(state);
    return { pulled, skipped };
  }

  // ─── Push ──────────────────────────────────────────────────────────────────

  async function payloadFor(entry: PendingChange): Promise<Payload | null> {
    const base = { v: 1 as const, kind: entry.kind, key: entry.key };
    switch (entry.kind) {
      case 'daily_log': {
        const log = await db.dailyLogs.get(entry.localId);
        const meta = await db.logMeta.get(entry.localId);
        return { ...base, data: fieldsOf(log), fieldTimes: effectiveTimes(log, meta) };
      }
      case 'cycle_event': {
        const e = await db.cycleEvents.get(entry.localId);
        return { ...base, data: e ?? null, updatedAt: e?.updatedAt ?? entry.deletedAt ?? entry.changedAt };
      }
      case 'custom_symptom': {
        const c = await db.customSymptoms.get(entry.localId);
        return {
          ...base,
          data: c ?? null,
          updatedAt: c ? (c.updatedAt ?? c.createdAt) : (entry.deletedAt ?? entry.changedAt),
        };
      }
      case 'prefs': {
        const prefs = await db.prefs.get('prefs');
        return prefs ? { ...base, data: prefs, updatedAt: prefs.updatedAt } : null;
      }
    }
  }

  /** Clears a pending entry only if nothing changed since it was read. */
  async function settle(entry: PendingChange, serverRev: number) {
    await db.transaction('rw', db.pending, db.syncRecords, async () => {
      await db.syncRecords.put({ key: entry.key, serverRev });
      const current = await db.pending.get(entry.key);
      if (current?.stamp === entry.stamp) await db.pending.delete(entry.key);
    });
  }

  async function pushAll(k: SyncKeys, deviceId: string) {
    const entries = await db.pending.toArray();
    const inserts: { entry: PendingChange; rec: OutgoingRecord }[] = [];
    const updates: { entry: PendingChange; rec: OutgoingRecord; baseRev: number }[] = [];
    for (const entry of entries) {
      const payload = await payloadFor(entry);
      if (!payload) {
        await db.pending.delete(entry.key);
        continue;
      }
      const recordId = await recordIdFor(k, entry.key);
      const { ciphertext, iv } = await encryptJson(
        k,
        aadFor(remote.userId, recordId, entry.kind, k.version),
        payload,
      );
      const rec: OutgoingRecord = {
        recordId,
        kind: entry.kind,
        ciphertext,
        iv,
        keyVersion: k.version,
        deleted: payload.data === null,
      };
      const baseRev = (await db.syncRecords.get(entry.key))?.serverRev ?? 0;
      if (baseRev === 0) inserts.push({ entry, rec });
      else updates.push({ entry, rec, baseRev });
    }

    let pushed = 0;
    let conflicts = 0;
    let insertConflicts = 0;
    for (let i = 0; i < inserts.length; i += INSERT_CHUNK) {
      const chunk = inserts.slice(i, i + INSERT_CHUNK);
      const done = new Map(
        (await remote.insert(chunk.map((c) => c.rec), deviceId)).map((r) => [r.recordId, r.serverRev]),
      );
      for (const { entry, rec } of chunk) {
        const rev = done.get(rec.recordId);
        if (rev === undefined) {
          conflicts++;
          insertConflicts++;
        } else {
          await settle(entry, rev);
          pushed++;
        }
      }
    }
    for (const { entry, rec, baseRev } of updates) {
      const rev = await remote.update(rec, baseRev, deviceId);
      if (rev === null) conflicts++;
      else {
        await settle(entry, rev);
        pushed++;
      }
    }
    return { pushed, conflicts, insertConflicts };
  }

  // ─── Public API ────────────────────────────────────────────────────────────

  return {
    /** Pull → merge → push, repeating while another device wrote in between. */
    async sync(): Promise<SyncResult> {
      const state = await ensureBound();
      const k = await loadKeys();
      const total: SyncResult = { pulled: 0, pushed: 0, skipped: 0 };
      let fromStart = false;
      for (let round = 0; round < MAX_ROUNDS; round++) {
        const pull = await pullAll(k, state, fromStart);
        total.pulled += pull.pulled;
        total.skipped = pull.skipped;
        const push = await pushAll(k, state.deviceId);
        total.pushed += push.pushed;
        if (push.conflicts === 0) {
          state.lastSyncedAt = Date.now();
          await db.syncState.put(state);
          return total;
        }
        // A row we thought was new already exists in the cloud: re-read everything.
        fromStart = push.insertConflicts > 0;
      }
      throw new Error('sync-conflict');
    },

    async pendingCount(): Promise<number> {
      return db.pending.count();
    },

    /**
     * Forgets the link to the cloud account (after its data was deleted), so a
     * later sign-in starts fresh. Local data is kept.
     */
    async unbind(): Promise<void> {
      keys = null;
      await db.transaction('rw', db.syncState, db.syncRecords, async () => {
        const state = await getState();
        await db.syncRecords.clear();
        await db.syncState.put({
          id: 'sync',
          deviceId: state.deviceId,
          cursor: 0,
          initialDone: false,
          consentAt: state.consentAt,
        });
      });
    },
  };
}

export type SyncEngine = ReturnType<typeof createSyncEngine>;
