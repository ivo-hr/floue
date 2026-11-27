import type { SyncKind } from '../db/db';

/** One encrypted row as stored in the cloud. */
export interface RemoteRecord {
  recordId: string;
  kind: SyncKind;
  ciphertext: string;
  iv: string;
  keyVersion: number;
  deleted: boolean;
  serverRev: number;
}

export type OutgoingRecord = Omit<RemoteRecord, 'serverRev'>;

/**
 * The cloud as the sync engine sees it. Implemented by Supabase in the app
 * and by an in-memory fake in tests.
 */
export interface RemoteStore {
  readonly userId: string;
  /** The account's data key (base64) or null if none was created yet. */
  getDataKey(): Promise<{ key: string; version: number } | null>;
  /** Creates the data key; returns false if another device created one first. */
  createDataKey(key: string, version: number): Promise<boolean>;
  /** Rows with serverRev > afterRev, oldest first. */
  pull(afterRev: number, limit: number): Promise<RemoteRecord[]>;
  /** Inserts new rows; rows that already exist are skipped. Returns the inserted ones. */
  insert(records: OutgoingRecord[], deviceId: string): Promise<{ recordId: string; serverRev: number }[]>;
  /**
   * Updates a row only if it is still at `baseRev`.
   * Returns the new revision, or null if someone else changed it first.
   */
  update(record: OutgoingRecord, baseRev: number, deviceId: string): Promise<number | null>;
  deleteCloudData(): Promise<void>;
  deleteAccount(): Promise<void>;
}

/** In-memory cloud for tests: same semantics as the SQL schema (global revision counter). */
export class MemoryRemote implements RemoteStore {
  static rev = 0;
  rows = new Map<string, RemoteRecord & { deviceId: string }>();
  key: { key: string; version: number } | null = null;
  /** Called before each update; lets tests simulate a concurrent writer. */
  beforeUpdate?: (recordId: string) => void | Promise<void>;

  constructor(readonly userId = 'user-1') {}

  async getDataKey() {
    return this.key;
  }

  async createDataKey(key: string, version: number) {
    if (this.key) return false;
    this.key = { key, version };
    return true;
  }

  async pull(afterRev: number, limit: number) {
    return [...this.rows.values()]
      .filter((r) => r.serverRev > afterRev)
      .sort((a, b) => a.serverRev - b.serverRev)
      .slice(0, limit)
      .map(({ deviceId: _d, ...r }) => ({ ...r }));
  }

  async insert(records: OutgoingRecord[], deviceId: string) {
    const out: { recordId: string; serverRev: number }[] = [];
    for (const r of records) {
      if (this.rows.has(r.recordId)) continue;
      const serverRev = ++MemoryRemote.rev;
      this.rows.set(r.recordId, { ...r, serverRev, deviceId });
      out.push({ recordId: r.recordId, serverRev });
    }
    return out;
  }

  async update(record: OutgoingRecord, baseRev: number, deviceId: string) {
    await this.beforeUpdate?.(record.recordId);
    const row = this.rows.get(record.recordId);
    if (!row || row.serverRev !== baseRev) return null;
    const serverRev = ++MemoryRemote.rev;
    this.rows.set(record.recordId, { ...record, serverRev, deviceId });
    return serverRev;
  }

  async deleteCloudData() {
    this.rows.clear();
  }

  async deleteAccount() {
    this.rows.clear();
    this.key = null;
  }
}
