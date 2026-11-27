import type { IsoDate } from '../domain/dates';
import {
  DEFAULT_PHASE_COLORS,
  type CycleEvent,
  type DailyLog,
  type Locale,
  type Preferences,
} from '../domain/types';
import {
  hashInput,
  MODEL_VERSION,
  runEngine,
  type CycleModel,
  type EngineInput,
} from '../domain/engine';
import { db as defaultDb, type FloueDB } from './db';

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

    async getLog(date: IsoDate): Promise<DailyLog | undefined> {
      return db.dailyLogs.get(date);
    },

    /**
     * Merge fields into the day's log. Passing `undefined` for a field removes
     * it (back to "not recorded"). An empty log is deleted.
     */
    async upsertLog(
      date: IsoDate,
      patch: Partial<Omit<DailyLog, 'date' | 'updatedAt' | 'rev'>>,
    ): Promise<DailyLog | undefined> {
      return db.transaction('rw', db.dailyLogs, async () => {
        const current = await db.dailyLogs.get(date);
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
