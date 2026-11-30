import { isIsoDate } from '../domain/dates';
import type { CustomSymptom, CycleEvent, DailyLog, Preferences } from '../domain/types';

// Stored identifier from when the app was called Floue: kept so existing backups still import.
export const BACKUP_FORMAT = 'floue-backup';
export const BACKUP_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  dailyLogs: DailyLog[];
  cycleEvents: CycleEvent[];
  customSymptoms: CustomSymptom[];
  prefs: Preferences | null;
}

export function createBackup(
  data: Omit<Backup, 'format' | 'version' | 'exportedAt'>,
  now = new Date(),
): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

export class BackupError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Validates an untrusted backup file. Throws BackupError on anything suspicious. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('not json');
  }
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT) throw new BackupError('wrong format');
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION)
    throw new BackupError('unsupported version');
  const { dailyLogs, cycleEvents, customSymptoms, prefs } = raw;
  if (!Array.isArray(dailyLogs) || !Array.isArray(cycleEvents) || !Array.isArray(customSymptoms))
    throw new BackupError('missing tables');
  for (const l of dailyLogs) if (!isObj(l) || !isIsoDate(l.date)) throw new BackupError('bad log');
  for (const e of cycleEvents)
    if (!isObj(e) || typeof e.id !== 'string' || !isIsoDate(e.date) || e.type !== 'period_start')
      throw new BackupError('bad event');
  for (const c of customSymptoms)
    if (!isObj(c) || typeof c.id !== 'string' || typeof c.label !== 'string')
      throw new BackupError('bad custom symptom');
  if (prefs !== null && (!isObj(prefs) || prefs.id !== 'prefs')) throw new BackupError('bad prefs');
  return raw as unknown as Backup;
}

/** RFC 4180 field quoting; also neutralizes spreadsheet formula injection. */
export function csvField(value: unknown): string {
  if (value === undefined || value === null) return '';
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const CSV_COLUMNS = [
  'date',
  'period_start',
  'flow',
  'physical',
  'intimate',
  'discharge',
  'mood',
  'energy',
  'bbt',
  'bbt_unit',
  'lh_test',
  'medication',
  'sleep_hours',
  'sexual_activity',
  'protected',
  'custom_symptoms',
  'notes',
] as const;

/** One row per date that has a log or a period start, oldest first. Values are stable English keys. */
export function toCsv(
  logs: readonly DailyLog[],
  events: readonly CycleEvent[],
  customs: readonly CustomSymptom[],
): string {
  const starts = new Set(events.filter((e) => e.type === 'period_start').map((e) => e.date));
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const dates = [...new Set([...byDate.keys(), ...starts])].sort();
  const label = new Map(customs.map((c) => [c.id, c.label]));
  const join = (a?: readonly string[]) => (a && a.length ? a.join('; ') : undefined);
  const rows = dates.map((date) => {
    const l = byDate.get(date);
    const sex = l?.sexualActivity;
    return [
      date,
      starts.has(date) ? 'yes' : undefined,
      l?.flow,
      join(l?.physical),
      join(l?.intimate),
      l?.discharge,
      join(l?.mood),
      l?.energy,
      l?.bbt?.value,
      l?.bbt?.unit,
      l?.lhTest,
      join(l?.medication),
      l?.sleepHours,
      sex ? 'yes' : undefined,
      sex?.protected === undefined ? undefined : sex.protected ? 'yes' : 'no',
      join(l?.customSymptoms?.map((id) => label.get(id) ?? id)),
      l?.notes,
    ]
      .map(csvField)
      .join(',');
  });
  return [CSV_COLUMNS.join(','), ...rows].join('\r\n') + '\r\n';
}
