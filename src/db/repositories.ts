import type { IsoDate } from '../domain/dates';
import {
  DEFAULT_PHASE_COLORS,
  type CustomCategory,
  type CustomSymptom,
  type CustomMoodIcon,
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
import { db as defaultDb, type PetalliDB, type SyncKind } from './db';

export type LogPatch = Partial<Omit<DailyLog, 'date' | 'updatedAt' | 'rev'>>;

/** A day's log and period-start markers at one moment, for undo. */
export interface DaySnapshot {
  date: IsoDate;
  log?: DailyLog;
  events: CycleEvent[];
}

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

const LOG_SYSTEM_FIELDS = ['date', 'updatedAt', 'rev'];

/** Fields of a log that hold observations (everything except bookkeeping). */
export function logFields(log: Partial<DailyLog> | undefined): string[] {
  return log ? Object.keys(log).filter((k) => !LOG_SYSTEM_FIELDS.includes(k)) : [];
}

export function newId(): string {
  return crypto.randomUUID();
}

/** Records a local change for the next upload (call inside the write transaction). */
export async function markPending(
  db: PetalliDB,
  kind: SyncKind,
  localId: string,
  deletedAt?: number,
): Promise<void> {
  await db.pending.put({
    key: `${kind}:${localId}`,
    kind,
    localId,
    changedAt: Date.now(),
    stamp: newId(),
    ...(deletedAt !== undefined && { deletedAt }),
  });
}

/** Stamps the edit time of the given log fields (call inside the write transaction). */
export async function touchLogFields(
  db: PetalliDB,
  date: string,
  fields: readonly string[],
  at: number,
): Promise<void> {
  if (fields.length === 0) return;
  const meta = (await db.logMeta.get(date)) ?? { date, fieldTimes: {} };
  for (const f of fields) meta.fieldTimes[f] = at;
  await db.logMeta.put(meta);
}

/** Every table, for whole-database operations. */
export function allTables(db: PetalliDB) {
  return [
    db.dailyLogs,
    db.cycleEvents,
    db.customSymptoms,
    db.prefs,
    db.modelSnapshots,
    db.logMeta,
    db.pending,
    db.syncRecords,
    db.syncState,
  ];
}

/** Deletes the period starts on a date, leaving tombstones for sync (inside a transaction). */
async function deleteEventsOn(db: PetalliDB, date: string): Promise<void> {
  const events = await db.cycleEvents.where('date').equals(date).toArray();
  const now = Date.now();
  for (const e of events) {
    await db.cycleEvents.delete(e.id);
    await markPending(db, 'cycle_event', e.id, now);
  }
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
    palette: 'floue',
    phaseColors: { ...DEFAULT_PHASE_COLORS },
    reducedMotion: 'system',
    updatedAt: Date.now(),
  };
}

export function createRepositories(db: PetalliDB = defaultDb) {
  return {
    db,

    async getPrefs(): Promise<Preferences | undefined> {
      return db.prefs.get('prefs');
    },

    async savePrefs(patch: Partial<Omit<Preferences, 'id'>>): Promise<Preferences> {
      return db.transaction('rw', db.prefs, db.pending, async () => {
        const current = (await db.prefs.get('prefs')) ?? defaultPreferences(detectLocale());
        const next: Preferences = { ...current, ...patch, id: 'prefs', updatedAt: Date.now() };
        await db.prefs.put(next);
        await markPending(db, 'prefs', 'prefs');
        return next;
      });
    },

    /**
     * Merge into the mascot look against the *stored* value (inside one
     * transaction), so quick successive edits never overwrite each other.
     */
    async patchMascot(patch: Partial<MascotLook>): Promise<Preferences> {
      return db.transaction('rw', db.prefs, db.pending, async () => {
        const current = (await db.prefs.get('prefs')) ?? defaultPreferences(detectLocale());
        const next: Preferences = {
          ...current,
          mascot: { ...current.mascot, ...patch },
          updatedAt: Date.now(),
        };
        await db.prefs.put(next);
        await markPending(db, 'prefs', 'prefs');
        return next;
      });
    },

    /** Adds or removes a favourite garden-friend line. Returns whether it is now a favourite. */
    async toggleFavouriteGreeting(template: string): Promise<boolean> {
      return db.transaction('rw', db.prefs, db.pending, async () => {
        const current = (await db.prefs.get('prefs')) ?? defaultPreferences(detectLocale());
        const list = current.favouriteGreetings ?? [];
        const on = !list.includes(template);
        const next: Preferences = {
          ...current,
          favouriteGreetings: on ? [...list, template] : list.filter((l) => l !== template),
          updatedAt: Date.now(),
        };
        await db.prefs.put(next);
        await markPending(db, 'prefs', 'prefs');
        return on;
      });
    },

    /**
     * Pins or unpins a pill in Quick log ("physical:cramps", "custom:<id>").
     * Returns whether it is now pinned.
     */
    async togglePin(key: string): Promise<boolean> {
      return db.transaction('rw', db.prefs, db.pending, async () => {
        const current = (await db.prefs.get('prefs')) ?? defaultPreferences(detectLocale());
        const list = current.pinnedQuick ?? [];
        const on = !list.includes(key);
        await db.prefs.put({
          ...current,
          pinnedQuick: on ? [...list, key] : list.filter((k) => k !== key),
          updatedAt: Date.now(),
        });
        await markPending(db, 'prefs', 'prefs');
        return on;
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
     * Each changed field gets its own edit time, for per-field sync merging.
     */
    async modifyLog(
      date: IsoDate,
      fn: (current: DailyLog | undefined) => LogPatch,
    ): Promise<DailyLog | undefined> {
      return db.transaction('rw', db.dailyLogs, db.logMeta, db.pending, async () => {
        const current = await db.dailyLogs.get(date);
        const patch = fn(current);
        const now = Date.now();
        const merged: DailyLog = {
          ...current,
          ...patch,
          date,
          updatedAt: now,
          rev: (current?.rev ?? 0) + 1,
        };
        for (const key of Object.keys(merged) as (keyof DailyLog)[]) {
          const v = merged[key];
          if (v === undefined || (Array.isArray(v) && v.length === 0) || v === '') delete merged[key];
        }
        const changed = [...new Set([...logFields(current), ...logFields(merged)])].filter((f) => {
          const k = f as keyof DailyLog;
          return JSON.stringify(current?.[k]) !== JSON.stringify(merged[k]);
        });
        if (changed.length > 0) {
          await touchLogFields(db, date, changed, now);
          await markPending(db, 'daily_log', date);
        }
        if (logFields(merged).length === 0) {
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
      await db.transaction('rw', db.cycleEvents, db.pending, async () => {
        await db.cycleEvents.put(event);
        await markPending(db, 'cycle_event', event.id);
      });
      return event;
    },

    async removePeriodStart(date: IsoDate): Promise<void> {
      await db.transaction('rw', db.cycleEvents, db.pending, () => deleteEventsOn(db, date));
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

    /**
     * Adds a custom symptom. Re-adding one with the same name brings back the
     * old entry (deleted or not), so its past days line up with the new ones.
     * Custom moods can carry a face.
     */
    async addCustomSymptom(label: string, category: CustomCategory, icon?: CustomMoodIcon): Promise<CustomSymptom> {
      const clean = label.trim().slice(0, 40);
      const face = category === 'mood' ? icon : undefined;
      const existing = (await db.customSymptoms.where('category').equals(category).toArray()).find(
        (c) => c.label.toLowerCase() === clean.toLowerCase(),
      );
      if (existing) {
        const changes: Partial<CustomSymptom> = {};
        if (existing.archived) changes.archived = false;
        if (face && existing.icon !== face) changes.icon = face;
        if (Object.keys(changes).length) await this.updateCustom(existing.id, changes);
        return { ...existing, ...changes };
      }
      const now = Date.now();
      const symptom: CustomSymptom = {
        id: newId(),
        label: clean,
        category,
        createdAt: now,
        updatedAt: now,
        ...(face ? { icon: face } : {}),
      };
      await db.transaction('rw', db.customSymptoms, db.pending, async () => {
        await db.customSymptoms.put(symptom);
        await markPending(db, 'custom_symptom', symptom.id);
      });
      return symptom;
    },

    /**
     * Deletes a custom symptom from the options. Days that logged it keep it
     * (with its name and face), so the record stays intact.
     */
    async deleteCustomSymptom(id: string): Promise<void> {
      await this.updateCustom(id, { archived: true });
    },

    /** Changes the face of a custom mood. */
    async setCustomIcon(id: string, icon: CustomMoodIcon | undefined): Promise<void> {
      await this.updateCustom(id, { icon });
    },

    async updateCustom(id: string, changes: Partial<Pick<CustomSymptom, 'archived' | 'icon'>>): Promise<void> {
      await db.transaction('rw', db.customSymptoms, db.pending, async () => {
        await db.customSymptoms.update(id, { ...changes, updatedAt: Date.now() });
        await markPending(db, 'custom_symptom', id);
      });
    },

    /** What some days hold right now, so a change to them can be undone. */
    async snapshotDays(dates: readonly IsoDate[]): Promise<DaySnapshot[]> {
      return Promise.all(
        dates.map(async (date) => ({
          date,
          log: await db.dailyLogs.get(date),
          events: await db.cycleEvents.where('date').equals(date).toArray(),
        })),
      );
    },

    /**
     * Puts days back as they were in a snapshot (undo). Goes through the
     * normal edit path, so sync sees the restored fields as fresh edits.
     */
    async restoreDays(snapshots: readonly DaySnapshot[]): Promise<void> {
      for (const snap of snapshots) {
        await this.modifyLog(snap.date, (current) => {
          const patch: LogPatch = {};
          for (const f of new Set([...logFields(current), ...logFields(snap.log)])) {
            (patch as Record<string, unknown>)[f] = snap.log?.[f as keyof DailyLog];
          }
          return patch;
        });
        const now = await db.cycleEvents.where('date').equals(snap.date).count();
        if (snap.events.length > 0 && now === 0) await this.addPeriodStart(snap.date, snap.events[0]!.source);
        if (snap.events.length === 0 && now > 0) await this.removePeriodStart(snap.date);
      }
    },

    /** Removes everything recorded for a date: its log and any period-start marker. */
    async clearDay(date: IsoDate): Promise<void> {
      await db.transaction('rw', [db.dailyLogs, db.cycleEvents, db.logMeta, db.pending], async () => {
        const log = await db.dailyLogs.get(date);
        if (log) {
          await touchLogFields(db, date, logFields(log), Date.now());
          await markPending(db, 'daily_log', date);
          await db.dailyLogs.delete(date);
        }
        await deleteEventsOn(db, date);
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

    /**
     * Replaces all local data with a validated backup (atomic). With sync on,
     * the restored copy becomes the newest version everywhere: what it
     * contains wins, and anything it lacks is deleted in the cloud too.
     */
    async restoreBackup(backup: Backup): Promise<void> {
      await db.transaction(
        'rw',
        [db.dailyLogs, db.cycleEvents, db.customSymptoms, db.prefs, db.modelSnapshots, db.logMeta, db.pending],
        async () => {
          const [oldLogs, oldEvents, oldCustoms] = await Promise.all([
            db.dailyLogs.toArray(),
            db.cycleEvents.toArray(),
            db.customSymptoms.toArray(),
          ]);
          await Promise.all([
            db.dailyLogs.clear(),
            db.cycleEvents.clear(),
            db.customSymptoms.clear(),
            db.prefs.clear(),
            db.modelSnapshots.clear(),
          ]);
          const now = Date.now();
          const events = backup.cycleEvents.map((e) => ({ ...e, updatedAt: now }));
          const customs = backup.customSymptoms.map((c) => ({ ...c, updatedAt: now }));
          await db.dailyLogs.bulkPut(backup.dailyLogs);
          await db.cycleEvents.bulkPut(events);
          await db.customSymptoms.bulkPut(customs);
          if (backup.prefs)
            await db.prefs.put({ ...defaultPreferences(), ...backup.prefs, onboarded: true, updatedAt: now });

          const fieldsByDate = new Map<string, Set<string>>();
          for (const l of [...oldLogs, ...backup.dailyLogs]) {
            const set = fieldsByDate.get(l.date) ?? new Set<string>();
            for (const f of logFields(l)) set.add(f);
            fieldsByDate.set(l.date, set);
          }
          for (const [date, fields] of fieldsByDate) {
            await touchLogFields(db, date, [...fields], now);
            await markPending(db, 'daily_log', date);
          }
          const keptEvents = new Set(events.map((e) => e.id));
          for (const e of events) await markPending(db, 'cycle_event', e.id);
          for (const e of oldEvents) if (!keptEvents.has(e.id)) await markPending(db, 'cycle_event', e.id, now);
          const keptCustoms = new Set(customs.map((c) => c.id));
          for (const c of customs) await markPending(db, 'custom_symptom', c.id);
          for (const c of oldCustoms)
            if (!keptCustoms.has(c.id)) await markPending(db, 'custom_symptom', c.id, now);
          if (backup.prefs) await markPending(db, 'prefs', 'prefs');
        },
      );
    },

    /**
     * Wipes this device, including sync bookkeeping. The cloud copy (if any)
     * is untouched; deleting it is a separate, explicit action.
     */
    async deleteEverything(): Promise<void> {
      await db.transaction('rw', allTables(db), async () => {
        await Promise.all(allTables(db).map((t) => t.clear()));
      });
    },
  };
}

export type Repositories = ReturnType<typeof createRepositories>;
export const repo = createRepositories();
