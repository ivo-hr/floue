import type { SupabaseClient } from '@supabase/supabase-js';
import type { SyncKind } from '../db/db';
import type { OutgoingRecord, RemoteRecord, RemoteStore } from './remote';

interface Row {
  record_id: string;
  kind: SyncKind;
  ciphertext: string;
  iv: string;
  key_version: number;
  deleted: boolean;
  server_rev: number;
}

const COLUMNS = 'record_id,kind,ciphertext,iv,key_version,deleted,server_rev';

function fail(error: { message: string; code?: string } | null): void {
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
}

/** The Supabase tables from supabase/migrations/0001_init.sql, behind RemoteStore. */
export function supabaseRemote(client: SupabaseClient, userId: string): RemoteStore {
  const records = () => client.from('encrypted_records');
  const toRow = (r: OutgoingRecord, deviceId: string) => ({
    user_id: userId,
    record_id: r.recordId,
    kind: r.kind,
    ciphertext: r.ciphertext,
    iv: r.iv,
    key_version: r.keyVersion,
    deleted: r.deleted,
    device_id: deviceId,
  });

  return {
    userId,

    async getDataKey() {
      const { data, error } = await client
        .from('user_keys')
        .select('data_key,key_version')
        .eq('user_id', userId)
        .maybeSingle<{ data_key: string; key_version: number }>();
      fail(error);
      return data ? { key: data.data_key, version: data.key_version } : null;
    },

    async createDataKey(key, version) {
      const { error } = await client.from('user_keys').insert({ user_id: userId, data_key: key, key_version: version });
      if (error?.code === '23505') return false; // another device was first
      fail(error);
      return true;
    },

    async pull(afterRev, limit) {
      const { data, error } = await records()
        .select(COLUMNS)
        .eq('user_id', userId)
        .gt('server_rev', afterRev)
        .order('server_rev', { ascending: true })
        .limit(limit)
        .returns<Row[]>();
      fail(error);
      return (data ?? []).map(
        (r): RemoteRecord => ({
          recordId: r.record_id,
          kind: r.kind,
          ciphertext: r.ciphertext,
          iv: r.iv,
          keyVersion: r.key_version,
          deleted: r.deleted,
          serverRev: Number(r.server_rev),
        }),
      );
    },

    async insert(batch, deviceId) {
      if (batch.length === 0) return [];
      const { data, error } = await records()
        .upsert(
          batch.map((r) => toRow(r, deviceId)),
          { onConflict: 'user_id,record_id', ignoreDuplicates: true },
        )
        .select('record_id,server_rev')
        .returns<Pick<Row, 'record_id' | 'server_rev'>[]>();
      fail(error);
      return (data ?? []).map((r) => ({ recordId: r.record_id, serverRev: Number(r.server_rev) }));
    },

    async update(record, baseRev, deviceId) {
      const { user_id: _u, record_id: _r, ...changes } = toRow(record, deviceId);
      const { data, error } = await records()
        .update(changes)
        .eq('user_id', userId)
        .eq('record_id', record.recordId)
        .eq('server_rev', baseRev)
        .select('server_rev')
        .returns<Pick<Row, 'server_rev'>[]>();
      fail(error);
      const row = data?.[0];
      return row ? Number(row.server_rev) : null;
    },

    async deleteCloudData() {
      fail((await client.rpc('delete_my_cloud_data')).error);
    },

    async deleteAccount() {
      fail((await client.rpc('delete_my_account')).error);
    },
  };
}
