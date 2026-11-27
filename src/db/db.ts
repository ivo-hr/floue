import Dexie, { type EntityTable } from 'dexie';
import type { CustomSymptom, CycleEvent, DailyLog, Preferences } from '../domain/types';
import type { CycleModel } from '../domain/engine';

export interface ModelSnapshot extends CycleModel {
  id: 'latest';
  /** Increases whenever the snapshot is rewritten; used by sync (M6). */
  syncRevision: number;
}

export class FloueDB extends Dexie {
  dailyLogs!: EntityTable<DailyLog, 'date'>;
  cycleEvents!: EntityTable<CycleEvent, 'id'>;
  customSymptoms!: EntityTable<CustomSymptom, 'id'>;
  prefs!: EntityTable<Preferences, 'id'>;
  modelSnapshots!: EntityTable<ModelSnapshot, 'id'>;

  constructor(name = 'floue') {
    super(name);
    // Schema v1. Future changes: add this.version(2).stores({...}).upgrade(tx => ...).
    this.version(1).stores({
      dailyLogs: 'date, updatedAt',
      cycleEvents: 'id, date, type',
      customSymptoms: 'id, category',
      prefs: 'id',
      modelSnapshots: 'id',
    });
  }
}

export const db = new FloueDB();
