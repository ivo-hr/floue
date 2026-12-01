import { beforeEach, describe, expect, it } from 'vitest';
import { PetalliDB } from './db';
import { createRepositories, detectLocale, toggleInList } from './repositories';

let repo: ReturnType<typeof createRepositories>;

beforeEach(async () => {
  const db = new PetalliDB(`test-${crypto.randomUUID()}`);
  repo = createRepositories(db);
});

describe('repositories', () => {
  it('creates and patches preferences', async () => {
    expect(await repo.getPrefs()).toBeUndefined();
    const p = await repo.savePrefs({ onboarded: true, mascot: { kind: 'bee' } });
    expect(p.onboarded).toBe(true);
    expect((await repo.getPrefs())?.mascot.kind).toBe('bee');
  });

  it('concurrent mascot edits merge instead of overwriting each other', async () => {
    await repo.savePrefs({ onboarded: true });
    await Promise.all([
      repo.patchMascot({ headwear: 'crown' }),
      repo.patchMascot({ glasses: true }),
      repo.patchMascot({ name: 'Lola' }),
    ]);
    expect((await repo.getPrefs())?.mascot).toEqual({ kind: 'ladybug', headwear: 'crown', glasses: true, name: 'Lola' });
  });

  it('upserts logs, keeps other fields and bumps the revision', async () => {
    await repo.upsertLog('2026-11-27', { flow: 'medium' });
    const l = await repo.upsertLog('2026-11-27', { notes: 'hi' });
    expect(l).toMatchObject({ flow: 'medium', notes: 'hi', rev: 2 });
  });

  it('concurrent toggles do not lose updates', async () => {
    await Promise.all([
      repo.modifyLog('2026-11-27', (c) => toggleInList(c, 'physical', 'cramps')),
      repo.modifyLog('2026-11-27', (c) => toggleInList(c, 'physical', 'acne')),
      repo.modifyLog('2026-11-27', (c) => toggleInList(c, 'mood', 'calm')),
    ]);
    const l = await repo.getLog('2026-11-27');
    expect(l?.physical?.sort()).toEqual(['acne', 'cramps']);
    expect(l?.mood).toEqual(['calm']);
  });

  it('un-logging discharge also clears its type', async () => {
    await repo.upsertLog('2026-11-27', { intimate: ['discharge', 'dryness'], discharge: 'creamy' });
    await repo.modifyLog('2026-11-27', (c) => toggleInList(c, 'intimate', 'discharge'));
    const l = await repo.getLog('2026-11-27');
    expect(l?.intimate).toEqual(['dryness']);
    expect(l?.discharge).toBeUndefined();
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

  it('custom symptoms dedupe by label and can be deleted and revived', async () => {
    const a = await repo.addCustomSymptom('Back pain ', 'physical');
    await repo.upsertLog('2026-11-27', { customSymptoms: [a.id] });
    await repo.deleteCustomSymptom(a.id);
    // Deleting only removes it from the options: the day keeps it.
    expect((await repo.getLog('2026-11-27'))?.customSymptoms).toEqual([a.id]);
    expect(await repo.db.customSymptoms.get(a.id)).toMatchObject({ label: 'Back pain', archived: true });
    const b = await repo.addCustomSymptom('back pain', 'physical');
    expect(b.id).toBe(a.id);
    expect((await repo.db.customSymptoms.get(a.id))?.archived).toBe(false);
    const c = await repo.addCustomSymptom('Back pain', 'mood');
    expect(c.id).not.toBe(a.id);
  });

  it('custom moods keep a face; other categories never get one', async () => {
    const m = await repo.addCustomSymptom('Glowy', 'mood', 'loved');
    expect(m.icon).toBe('loved');
    await repo.setCustomIcon(m.id, 'cozy');
    expect((await repo.db.customSymptoms.get(m.id))?.icon).toBe('cozy');
    // Re-adding with another face revives it with that face.
    await repo.deleteCustomSymptom(m.id);
    const again = await repo.addCustomSymptom('glowy', 'mood', 'sleepy');
    expect(again).toMatchObject({ id: m.id, icon: 'sleepy', archived: false });
    const p = await repo.addCustomSymptom('Knee', 'physical', 'loved');
    expect(p.icon).toBeUndefined();
  });

  it('clearDay removes the log and period marker for that date only', async () => {
    await repo.upsertLog('2026-11-27', { flow: 'heavy', notes: 'x' });
    await repo.upsertLog('2026-11-28', { flow: 'light' });
    await repo.addPeriodStart('2026-11-27', 'user');
    await repo.clearDay('2026-11-27');
    expect(await repo.getLog('2026-11-27')).toBeUndefined();
    expect(await repo.db.cycleEvents.count()).toBe(0);
    expect(await repo.getLog('2026-11-28')).toBeDefined();
  });

  it('exports and restores a full backup', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'es' });
    await repo.upsertLog('2026-11-27', { flow: 'medium', mood: ['calm'] });
    await repo.addPeriodStart('2026-11-27', 'user');
    await repo.addCustomSymptom('Back pain', 'physical');
    const backup = await repo.exportBackup();

    await repo.deleteEverything();
    await repo.upsertLog('2026-01-01', { flow: 'light' }); // replaced by restore
    await repo.restoreBackup(backup);

    expect(await repo.getLog('2026-11-27')).toMatchObject({ flow: 'medium', mood: ['calm'] });
    expect(await repo.getLog('2026-01-01')).toBeUndefined();
    expect((await repo.getPrefs())?.locale).toBe('es');
    expect(await repo.db.customSymptoms.count()).toBe(1);
    expect(await repo.exportCsv()).toContain('2026-11-27,yes,medium');
  });

  it('detects Spanish from browser languages', () => {
    expect(detectLocale(['es-ES', 'en'])).toBe('es');
    expect(detectLocale(['en-GB'])).toBe('en');
  });
});
