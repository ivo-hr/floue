import Dexie, { type EntityTable } from 'dexie';
import type { CustomSymptom, CycleEvent, DailyLog, Preferences } from '../domain/types';
import type { CycleModel } from '../domain/engine';

export interface ModelSnapshot extends CycleModel {
  id: 'latest';
  /** Increases whenever the snapshot is rewritten. */
  syncRevision: number;
}

/** Kinds of records that sync. The model snapshot is derived and never synced. */
export type SyncKind = 'daily_log' | 'cycle_event' | 'custom_symptom' | 'prefs';

/** Local key of a syncable record: `${kind}:${localId}`. */
export type SyncKey = `${SyncKind}:${string}`;

/**
 * Per-field edit times of a day's log. Kept even after the log itself is
 * deleted, so "cleared on this phone" can win over an older value elsewhere.
 */
export interface LogMeta {
  date: string;
  fieldTimes: Record<string, number>;
}

/** A local change not yet uploaded. One row per record, overwritten on each change. */
export interface PendingChange {
  key: SyncKey;
  kind: SyncKind;
  localId: string;
  changedAt: number;
  /** Unique per change, so an upload only clears the entry it actually sent. */
  stamp: string;
  /** Set when the record was deleted locally (tombstone time). */
  deletedAt?: number;
}

/** Last server revision this device has merged for a record (optimistic concurrency). */
export interface SyncRecord {
  key: SyncKey;
  serverRev: number;
}

export interface SyncState {
  id: 'sync';
  /** Random per-install id; tells devices apart in the cloud rows. */
  deviceId: string;
  /** The cloud account this device's data belongs to. Survives sign-out. */
  boundUserId?: string;
  /** Highest server revision pulled so far. */
  cursor: number;
  /** True once the first full download for the bound account has finished. */
  initialDone: boolean;
  lastSyncedAt?: number;
  /** When the person agreed to the cloud-sync notice. */
  consentAt?: number;
}

export class PetalliDB extends Dexie {
  dailyLogs!: EntityTable<DailyLog, 'date'>;
  cycleEvents!: EntityTable<CycleEvent, 'id'>;
  customSymptoms!: EntityTable<CustomSymptom, 'id'>;
  prefs!: EntityTable<Preferences, 'id'>;
  modelSnapshots!: EntityTable<ModelSnapshot, 'id'>;
  logMeta!: EntityTable<LogMeta, 'date'>;
  pending!: EntityTable<PendingChange, 'key'>;
  syncRecords!: EntityTable<SyncRecord, 'key'>;
  syncState!: EntityTable<SyncState, 'id'>;

  // 'floue' is the app's former name; renaming the database would orphan everyone's local data.
  constructor(name = 'floue') {
    super(name);
    this.version(1).stores({
      dailyLogs: 'date, updatedAt',
      cycleEvents: 'id, date, type',
      customSymptoms: 'id, category',
      prefs: 'id',
      modelSnapshots: 'id',
    });
    // v2 (M6): cloud sync bookkeeping. Existing data is untouched; field
    // times fall back to each log's updatedAt until it is edited again.
    this.version(2).stores({
      logMeta: 'date',
      pending: 'key',
      syncRecords: 'key',
      syncState: 'id',
    });
  }
}

export const db = new PetalliDB();
