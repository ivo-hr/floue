import { afterEach, describe, expect, it } from 'vitest';
import { PetalliDB } from '../db/db';
import { createRepositories } from '../db/repositories';
import { createBackup } from '../db/backup';
import { aadFor, decryptJson, deriveKeys, encryptJson, generateDataKey, recordIdFor } from './crypto';
import { AccountMismatchError, createSyncEngine } from './engine';
import { latestWins, mergeLog } from './merge';
import { MemoryRemote } from './remote';

describe('crypto', () => {
  it('round-trips and binds ciphertext to its row', async () => {
    const keys = await deriveKeys(generateDataKey(), 1);
    const aad = aadFor('u1', 'rid', 'daily_log', 1);
    const { ciphertext, iv } = await encryptJson(keys, aad, { flow: 'light' });
    expect(ciphertext).not.toContain('light');
    expect(await decryptJson(keys, aad, ciphertext, iv)).toEqual({ flow: 'light' });
    await expect(decryptJson(keys, aadFor('u2', 'rid', 'daily_log', 1), ciphertext, iv)).rejects.toThrow();
    const other = await deriveKeys(generateDataKey(), 1);
    await expect(decryptJson(other, aad, ciphertext, iv)).rejects.toThrow();
  });

  it('uses fresh IVs and stable opaque ids', async () => {
    const keys = await deriveKeys(generateDataKey(), 1);
    const a = await encryptJson(keys, 'x', 1);
    const b = await encryptJson(keys, 'x', 1);
    expect(a.iv).not.toBe(b.iv);
    const id = await recordIdFor(keys, 'daily_log:2026-11-27');
    expect(id).toBe(await recordIdFor(keys, 'daily_log:2026-11-27'));
    expect(id).not.toContain('2026');
    expect(id).not.toBe(await recordIdFor(keys, 'daily_log:2026-11-28'));
  });
});

describe('merge rules', () => {
  it('keeps the latest edit of each field', () => {
    const m = mergeLog({ flow: 'light' }, { flow: 10, mood: 5 }, { mood: ['happy'] }, { mood: 20 });
    expect(m.fields).toEqual({ flow: 'light', mood: ['happy'] });
    expect(m.localAhead).toBe(true);
    expect(m.changedLocal).toBe(true);
  });

  it('lets a newer "cleared" beat an older value', () => {
    const m = mergeLog({ flow: 'heavy' }, { flow: 10 }, null, { flow: 30 });
    expect(m.fields).toBeNull();
    expect(m.localAhead).toBe(false);
  });

  it('breaks exact ties the same way on both sides', () => {
    const a = mergeLog({ energy: 'low' }, { energy: 5 }, { energy: 'high' }, { energy: 5 });
    const b = mergeLog({ energy: 'high' }, { energy: 5 }, { energy: 'low' }, { energy: 5 });
    expect(a.fields).toEqual(b.fields);
  });

  it('latest wins for whole records, deletion wins ties', () => {
    expect(latestWins(undefined, true, 1, false)).toBe('remote');
    expect(latestWins(5, false, 9, false)).toBe('remote');
    expect(latestWins(9, false, 5, true)).toBe('local');
    expect(latestWins(5, true, 5, false)).toBe('local');
    expect(latestWins(5, false, 5, false)).toBe('same');
  });
});

let n = 0;
const dbs: PetalliDB[] = [];
function device(remote: MemoryRemote) {
  const db = new PetalliDB(`sync-test-${++n}`);
  dbs.push(db);
  return { db, repo: createRepositories(db), engine: createSyncEngine(db, remote) };
}
afterEach(async () => {
  for (const db of dbs.splice(0)) await db.delete();
});
const tick = () => new Promise((r) => setTimeout(r, 3));

describe('sync engine', () => {
  it('uploads encrypted rows and lets a second device join', async () => {
    const cloud = new MemoryRemote();
    const a = device(cloud);
    await a.repo.savePrefs({ onboarded: true, mascot: { kind: 'bee' } });
    await a.repo.addPeriodStart('2026-11-01', 'user');
    await a.repo.upsertLog('2026-11-02', { flow: 'heavy', notes: 'secret note' });
    expect((await a.engine.sync()).pushed).toBe(3);
    expect(await a.db.pending.count()).toBe(0);
    for (const row of cloud.rows.values()) {
      expect(row.ciphertext).not.toContain('secret');
      expect(row.recordId).not.toContain('2026');
    }

    const b = device(cloud);
    await b.repo.savePrefs({ onboarded: true, mascot: { kind: 'beetle' }, locale: 'es' });
    await b.repo.addPeriodStart('2026-11-01', 'onboarding');
    await b.engine.sync();
    expect((await b.repo.getLog('2026-11-02'))?.notes).toBe('secret note');
    // Joining device adopts the account's settings.
    expect((await b.repo.getPrefs())?.mascot.kind).toBe('bee');
    expect(await b.db.cycleEvents.count()).toBe(2);

    await a.engine.sync();
    expect(await a.db.cycleEvents.count()).toBe(2);
  });

  it('merges different fields edited on two devices', async () => {
    const cloud = new MemoryRemote();
    const a = device(cloud);
    const b = device(cloud);
    await a.engine.sync();
    await b.engine.sync();
    await a.repo.upsertLog('2026-11-10', { flow: 'light' });
    await tick();
    await b.repo.upsertLog('2026-11-10', { mood: ['calm'] });
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.sync();
    for (const d of [a, b]) {
      const log = await d.repo.getLog('2026-11-10');
      expect(log?.flow).toBe('light');
      expect(log?.mood).toEqual(['calm']);
    }
  });

  it('propagates clears and deletions', async () => {
    const cloud = new MemoryRemote();
    const a = device(cloud);
    const b = device(cloud);
    await a.repo.upsertLog('2026-11-12', { flow: 'medium', energy: 'low' });
    await a.repo.addPeriodStart('2026-11-12', 'user');
    await a.engine.sync();
    await b.engine.sync();
    await tick();
    await b.repo.upsertLog('2026-11-12', { energy: undefined });
    await b.repo.removePeriodStart('2026-11-12');
    await b.engine.sync();
    await a.engine.sync();
    expect(await a.repo.getLog('2026-11-12')).toMatchObject({ flow: 'medium' });
    expect((await a.repo.getLog('2026-11-12'))?.energy).toBeUndefined();
    expect(await a.db.cycleEvents.count()).toBe(0);

    await tick();
    await a.repo.clearDay('2026-11-12');
    await a.engine.sync();
    await b.engine.sync();
    expect(await b.repo.getLog('2026-11-12')).toBeUndefined();
  });

  it('recovers when another device writes between pull and push', async () => {
    const cloud = new MemoryRemote();
    const a = device(cloud);
    const b = device(cloud);
    await a.repo.upsertLog('2026-11-15', { flow: 'light' });
    await a.engine.sync();
    await b.engine.sync();

    await a.repo.upsertLog('2026-11-15', { mood: ['happy'] });
    await tick();
    await b.repo.upsertLog('2026-11-15', { sleepHours: 7 });
    let raced = false;
    cloud.beforeUpdate = () => {
      if (raced) return;
      raced = true;
      return b.engine.sync().then(() => undefined); // B writes first, so A must conflict
    };
    await a.engine.sync();
    cloud.beforeUpdate = undefined;
    await b.engine.sync();
    await a.engine.sync();
    for (const d of [a, b]) {
      expect(await d.repo.getLog('2026-11-15')).toMatchObject({ flow: 'light', mood: ['happy'], sleepHours: 7 });
    }
    expect(raced).toBe(true);
  });

  it('ignores rows that fail authentication', async () => {
    const cloud = new MemoryRemote();
    const a = device(cloud);
    await a.repo.upsertLog('2026-11-20', { flow: 'light' });
    await a.engine.sync();
    const row = [...cloud.rows.values()][0]!;
    row.ciphertext = row.ciphertext.slice(0, -4) + 'AAAA';
    row.serverRev += 1000;
    const b = device(cloud);
    const res = await b.engine.sync();
    expect(res.skipped).toBe(1);
    expect(await b.repo.getLog('2026-11-20')).toBeUndefined();
  });

  it('refuses to mix data from two accounts', async () => {
    const one = new MemoryRemote('user-1');
    const db = new PetalliDB(`sync-test-${++n}`);
    dbs.push(db);
    await createSyncEngine(db, one).sync();
    await expect(createSyncEngine(db, new MemoryRemote('user-2')).sync()).rejects.toBeInstanceOf(
      AccountMismatchError,
    );
  });

  it('a restored backup becomes the newest version everywhere', async () => {
    const cloud = new MemoryRemote();
    const a = device(cloud);
    const b = device(cloud);
    await a.repo.upsertLog('2026-10-01', { flow: 'light' });
    const backup = await a.repo.exportBackup();
    await a.repo.upsertLog('2026-10-02', { flow: 'heavy' });
    await a.engine.sync();
    await b.engine.sync();
    expect(await b.repo.getLog('2026-10-02')).toBeDefined();

    await tick();
    await b.repo.restoreBackup(createBackup({ ...backup, prefs: null }));
    await b.engine.sync();
    await a.engine.sync();
    expect(await a.repo.getLog('2026-10-01')).toMatchObject({ flow: 'light' });
    expect(await a.repo.getLog('2026-10-02')).toBeUndefined();
  });

  it('starts fresh after unbinding', async () => {
    const cloud = new MemoryRemote();
    const a = device(cloud);
    await a.repo.upsertLog('2026-11-01', { flow: 'light' });
    await a.engine.sync();
    await cloud.deleteCloudData();
    await a.engine.unbind();
    await a.engine.sync();
    expect(cloud.rows.size).toBe(1);
  });
});
