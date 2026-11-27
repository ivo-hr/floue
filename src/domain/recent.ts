import { diffDays, type IsoDate } from './dates';
import type { DailyLog, IntimateObservation, Mood, PhysicalSymptom, TempUnit } from './types';

export type QuickItem =
  | { kind: 'physical'; id: PhysicalSymptom }
  | { kind: 'intimate'; id: IntimateObservation }
  | { kind: 'mood'; id: Mood }
  | { kind: 'custom'; id: string };

export const RECENT_WINDOW_DAYS = 90;

/** The symptoms the user logs most often (recent window), most frequent first. */
export function recentSymptoms(
  logs: readonly DailyLog[],
  today: IsoDate,
  limit = 6,
  activeCustomIds?: ReadonlySet<string>,
): QuickItem[] {
  const counts = new Map<string, { item: QuickItem; n: number; last: IsoDate }>();
  const bump = (item: QuickItem, date: IsoDate) => {
    const key = `${item.kind}:${item.id}`;
    const cur = counts.get(key);
    if (cur) {
      cur.n++;
      if (date > cur.last) cur.last = date;
    } else counts.set(key, { item, n: 1, last: date });
  };
  for (const l of logs) {
    const age = diffDays(l.date, today);
    if (age < 0 || age > RECENT_WINDOW_DAYS) continue;
    l.physical?.forEach((id) => bump({ kind: 'physical', id }, l.date));
    l.intimate?.forEach((id) => bump({ kind: 'intimate', id }, l.date));
    l.mood?.forEach((id) => bump({ kind: 'mood', id }, l.date));
    l.customSymptoms?.forEach((id) => {
      if (!activeCustomIds || activeCustomIds.has(id)) bump({ kind: 'custom', id }, l.date);
    });
  }
  return [...counts.values()]
    .sort((a, b) => b.n - a.n || b.last.localeCompare(a.last))
    .slice(0, limit)
    .map((c) => c.item);
}

/** Distinct medication names, most recently used first. */
export function knownMedications(logs: readonly DailyLog[]): string[] {
  const seen = new Map<string, IsoDate>();
  for (const l of logs)
    for (const m of l.medication ?? []) {
      const key = m.trim();
      if (key && (!seen.has(key) || l.date > seen.get(key)!)) seen.set(key, l.date);
    }
  return [...seen.entries()].sort((a, b) => b[1].localeCompare(a[1])).map(([m]) => m);
}

export function defaultTempUnit(browserTags: readonly string[]): TempUnit {
  return browserTags[0] && /-(US|LR|MM)\b/i.test(browserTags[0]) ? 'F' : 'C';
}

export const BBT_LIMITS: Record<TempUnit, { min: number; max: number; step: number; start: number }> = {
  C: { min: 34, max: 40, step: 0.05, start: 36.5 },
  F: { min: 93, max: 104, step: 0.1, start: 97.7 },
};

export const SLEEP_LIMITS = { min: 0, max: 16, step: 0.5, start: 7.5 } as const;

/** Round to the step and clamp, avoiding float noise like 36.550000001. */
export function stepValue(value: number, delta: number, limits: { min: number; max: number }, decimals = 2) {
  const v = Math.min(limits.max, Math.max(limits.min, value + delta));
  return Number(v.toFixed(decimals));
}
