import type { IsoDate } from '../domain/dates';
import {
  DEFAULT_PHASE_COLORS,
  type CustomCategory,
  type CustomSymptom,
  type CycleEvent,
  type DailyLog,
  type Locale,
  type MascotLook,
  type Preferences,
} from '../domain/types';
import {
  hashInput,
  MODEL_VERSION,
  runEngine,
  type CycleModel,
  type EngineInput,
} from '../domain/engine';
import { createBackup, toCsv, type Backup } from './backup';
import { db as defaultDb, type FloueDB } from './db';

export type LogPatch = Partial<Omit<DailyLog, 'date' | 'updatedAt' | 'rev'>>;

/** Array fields of a log that hold toggleable values. */
export type LogListField = 'physical' | 'intimate' | 'mood' | 'customSymptoms' | 'medication';

/** Patch that adds/removes `value` in a list field (pure, used inside modifyLog). */
export function toggleInList(
  current: DailyLog | undefined,
  field: LogListField,
  value: string,
): LogPatch {
  const list = (current?.[field] as string[] | undefined) ?? [];
  const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  const patch: LogPatch = { [field]: next };
  // Discharge details only make sense while discharge is logged.
  if (field === 'intimate' && value === 'discharge' && !next.includes('discharge')) patch.discharge = undefined;
  return patch;
}

export function newId(): string {
  return crypto.randomUUID();
}

export function detectLocale(languages: readonly string[] = navigator.languages ?? []): Locale {
  return languages.some((l) => l.toLowerCase().startsWith('es')) ? 'es' : 'en';
}

export function defaultPreferences(locale: Locale = 'en'): Preferences {
  return {
    id: 'prefs',
    onboarded: false,
    locale,
    weekStart: 'locale',
    mascot: { kind: 'ladybug' },
    palette: 'garden',
    phaseColors: { ...DEFAULT_PHASE_COLORS },
    reducedMotion: 'system',
    updatedAt: Date.now(),
  };
}

export function createRepositories(db: FloueDB = defaultDb) {
  return {
    db,

    async getPrefs(): Promise<Preferences | undefined> {
      return db.prefs.get('prefs');
    },

    async savePrefs(patch: Partial<Omit<Preferences, 'id'>>): Promise<Preferences> {
      return db.transaction('rw', db.prefs, async () => {
        const current = (await db.prefs.get('prefs')) ?? defaultPreferences(detectLocale());
        const next: Preferences = { ...current, ...patch, id: 'prefs', updatedAt: Date.now() };
        await db.prefs.put(next);
        return next;
      });
    },

    /**
     * Merge into the mascot look against the *stored* value (inside one
     * transaction), so quick successive edits never overwrite each other.
     */
    async patchMascot(patch: Partial<MascotLook>): Promise<Preferences> {
      return db.transaction('rw', db.prefs, async () => {
        const current = (await db.prefs.get('prefs')) ?? defaultPreferences(detectLocale());
        const next: Preferences = {
          ...current,
          mascot: { ...current.mascot, ...patch },
          updatedAt: Date.now(),
        };
        await db.prefs.put(next);
        return next;
      });
    },

    async getLog(date: IsoDate): Promise<DailyLog | undefined> {
      return db.dailyLogs.get(date);
    },

    /**
     * Merge fields into the day's log. Passing `undefined` for a field removes
     * it (back to "not recorded"). An empty log is deleted.
     */
    async upsertLog(date: IsoDate, patch: LogPatch): Promise<DailyLog | undefined> {
      return this.modifyLog(date, () => patch);
    },

    /**
     * Read-modify-write inside one transaction, so rapid taps never overwrite
     * each other. `fn` receives the stored log and returns the fields to change.
     */
    async modifyLog(
      date: IsoDate,
      fn: (current: DailyLog | undefined) => LogPatch,
    ): Promise<DailyLog | undefined> {
      return db.transaction('rw', db.dailyLogs, async () => {
        const current = await db.dailyLogs.get(date);
        const patch = fn(current);
        const merged: DailyLog = {
          ...current,
          ...patch,
          date,
          updatedAt: Date.now(),
          rev: (current?.rev ?? 0) + 1,
        };
        for (const key of Object.keys(merged) as (keyof DailyLog)[]) {
          const v = merged[key];
          if (v === undefined || (Array.isArray(v) && v.length === 0) || v === '') delete merged[key];
        }
        const hasData = Object.keys(merged).some((k) => !['date', 'updatedAt', 'rev'].includes(k));
        if (!hasData) {
          await db.dailyLogs.delete(date);
          return undefined;
        }
        await db.dailyLogs.put(merged);
        return merged;
      });
    },

    async addPeriodStart(date: IsoDate, source: CycleEvent['source']): Promise<CycleEvent> {
      const event: CycleEvent = {
        id: newId(),
        type: 'period_start',
        date,
        source,
        updatedAt: Date.now(),
        rev: 1,
      };
      await db.cycleEvents.put(event);
      return event;
    },

    async removePeriodStart(date: IsoDate): Promise<void> {
      await db.cycleEvents.where('date').equals(date).delete();
    },

    async engineInput(today: IsoDate): Promise<EngineInput> {
      const [logs, events, prefs] = await Promise.all([
        db.dailyLogs.toArray(),
        db.cycleEvents.toArray(),
        db.prefs.get('prefs'),
      ]);
      return { logs, events, hint: prefs?.typicalCycleLength, today };
    },

    /**
     * Startup/refresh flow: load snapshot → recompute only when the inputs or
     * the model version changed → persist.
     */
    async refreshModel(today: IsoDate): Promise<CycleModel> {
      const input = await this.engineInput(today);
      const snapshot = await db.modelSnapshots.get('latest');
      if (
        snapshot &&
        snapshot.inputHash === hashInput(input) &&
        snapshot.modelVersion === MODEL_VERSION
      ) {
        return snapshot;
      }
      const fresh = runEngine(input);
      await this.persistModel(fresh);
      return fresh;
    },

    /** Save a computed model as the latest snapshot unless it is unchanged. */
    async persistModel(model: CycleModel): Promise<void> {
      await db.transaction('rw', db.modelSnapshots, async () => {
        const snapshot = await db.modelSnapshots.get('latest');
        if (
          snapshot?.inputHash === model.inputHash &&
          snapshot.modelVersion === model.modelVersion
        )
          return;
        await db.modelSnapshots.put({
          ...model,
          id: 'latest',
          syncRevision: (snapshot?.syncRevision ?? 0) + 1,
        });
      });
    },

    async addCustomSymptom(label: string, category: CustomCategory): Promise<CustomSymptom> {
      const clean = label.trim().slice(0, 40);
      const existing = (await db.customSymptoms.where('category').equals(category).toArray()).find(
        (c) => c.label.toLowerCase() === clean.toLowerCase(),
      );
      if (existing) {
        if (existing.archived) await db.customSymptoms.update(existing.id, { archived: false });
        return { ...existing, archived: false };
      }
      const symptom: CustomSymptom = { id: newId(), label: clean, category, createdAt: Date.now() };
      await db.customSymptoms.put(symptom);
      return symptom;
    },

    /** Archived symptoms stay in past logs but are no longer offered for new days. */
    async setCustomArchived(id: string, archived: boolean): Promise<void> {
      await db.customSymptoms.update(id, { archived });
    },

    /** Removes everything recorded for a date: its log and any period-start marker. */
    async clearDay(date: IsoDate): Promise<void> {
      await db.transaction('rw', db.dailyLogs, db.cycleEvents, async () => {
        await db.dailyLogs.delete(date);
        await db.cycleEvents.where('date').equals(date).delete();
      });
    },

    async exportBackup(): Promise<Backup> {
      const [dailyLogs, cycleEvents, customSymptoms, prefs] = await Promise.all([
        db.dailyLogs.toArray(),
        db.cycleEvents.toArray(),
        db.customSymptoms.toArray(),
        db.prefs.get('prefs'),
      ]);
      return createBackup({ dailyLogs, cycleEvents, customSymptoms, prefs: prefs ?? null });
    },

    async exportCsv(): Promise<string> {
      const [logs, events, customs] = await Promise.all([
        db.dailyLogs.toArray(),
        db.cycleEvents.toArray(),
        db.customSymptoms.toArray(),
      ]);
      return toCsv(logs, events, customs);
    },

    /** Replaces all local data with a validated backup (atomic). */
    async restoreBackup(backup: Backup): Promise<void> {
      await db.transaction(
        'rw',
        [db.dailyLogs, db.cycleEvents, db.customSymptoms, db.prefs, db.modelSnapshots],
        async () => {
          await Promise.all([
            db.dailyLogs.clear(),
            db.cycleEvents.clear(),
            db.customSymptoms.clear(),
            db.prefs.clear(),
            db.modelSnapshots.clear(),
          ]);
          await db.dailyLogs.bulkPut(backup.dailyLogs);
          await db.cycleEvents.bulkPut(backup.cycleEvents);
          await db.customSymptoms.bulkPut(backup.customSymptoms);
          if (backup.prefs) await db.prefs.put({ ...defaultPreferences(), ...backup.prefs, onboarded: true });
        },
      );
    },

    async deleteEverything(): Promise<void> {
      await db.transaction(
        'rw',
        [db.dailyLogs, db.cycleEvents, db.customSymptoms, db.prefs, db.modelSnapshots],
        async () => {
          await Promise.all([
            db.dailyLogs.clear(),
            db.cycleEvents.clear(),
            db.customSymptoms.clear(),
            db.prefs.clear(),
            db.modelSnapshots.clear(),
          ]);
        },
      );
    },
  };
}

export type Repositories = ReturnType<typeof createRepositories>;
export const repo = createRepositories();
