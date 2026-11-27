import { beforeEach, describe, expect, it } from 'vitest';
import { FloueDB } from './db';
import { createRepositories, detectLocale } from './repositories';

let repo: ReturnType<typeof createRepositories>;

beforeEach(async () => {
  const db = new FloueDB(`test-${crypto.randomUUID()}`);
  repo = createRepositories(db);
});

describe('repositories', () => {
  it('creates and patches preferences', async () => {
    expect(await repo.getPrefs()).toBeUndefined();
    const p = await repo.savePrefs({ onboarded: true, mascot: { kind: 'bee' } });
    expect(p.onboarded).toBe(true);
    expect((await repo.getPrefs())?.mascot.kind).toBe('bee');
  });

  it('upserts logs, keeps other fields and bumps the revision', async () => {
    await repo.upsertLog('2026-11-27', { flow: 'medium' });
    const l = await repo.upsertLog('2026-11-27', { notes: 'hi' });
    expect(l).toMatchObject({ flow: 'medium', notes: 'hi', rev: 2 });
  });

  it('removing every field deletes the log (back to "not recorded")', async () => {
    await repo.upsertLog('2026-11-27', { flow: 'light' });
    const l = await repo.upsertLog('2026-11-27', { flow: undefined });
    expect(l).toBeUndefined();
    expect(await repo.getLog('2026-11-27')).toBeUndefined();
  });

  it('stores "no flow" as an explicit observation', async () => {
    await repo.upsertLog('2026-11-27', { flow: 'none' });
    expect((await repo.getLog('2026-11-27'))?.flow).toBe('none');
  });

  it('refreshModel persists a snapshot and only recomputes when inputs change', async () => {
    await repo.addPeriodStart('2026-11-12', 'onboarding');
    const a = await repo.refreshModel('2026-11-27');
    expect(a.current?.dayNumber).toBe(16);
    const snap1 = await repo.db.modelSnapshots.get('latest');
    const b = await repo.refreshModel('2026-11-27');
    expect(b.computedAt).toBe(a.computedAt);
    expect((await repo.db.modelSnapshots.get('latest'))?.syncRevision).toBe(snap1?.syncRevision);
    await repo.upsertLog('2026-11-27', { flow: 'heavy' });
    const c = await repo.refreshModel('2026-11-27');
    expect(c.current?.dayNumber).toBe(1);
    expect((await repo.db.modelSnapshots.get('latest'))?.syncRevision).toBe(2);
  });

  it('deleteEverything wipes all tables', async () => {
    await repo.savePrefs({ onboarded: true });
    await repo.upsertLog('2026-11-27', { flow: 'light' });
    await repo.deleteEverything();
    expect(await repo.getPrefs()).toBeUndefined();
    expect(await repo.db.dailyLogs.count()).toBe(0);
  });

  it('detects Spanish from browser languages', () => {
    expect(detectLocale(['es-ES', 'en'])).toBe('es');
    expect(detectLocale(['en-GB'])).toBe('en');
  });
});
