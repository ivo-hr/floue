import { diffDays, toDayNumber, type IsoDate } from '../dates';
import type { CycleEvent, DailyLog, Flow } from '../types';
import type { Cycle } from './types';

/** Days without bleeding needed before new bleeding counts as a new period. */
export const MIN_GAP_DAYS = 10;
/** Explicit starts override derived starts within this many days. */
export const EXPLICIT_MERGE_DAYS = 3;
export const MIN_PLAUSIBLE_CYCLE = 15;
export const MAX_PLAUSIBLE_CYCLE = 90;

const BLEEDING: ReadonlySet<Flow> = new Set(['light', 'medium', 'heavy']);

export function isBleeding(flow: Flow | undefined): boolean {
  return flow !== undefined && BLEEDING.has(flow);
}

/**
 * Period starts = explicit user/onboarding events + starts derived from logged
 * bleeding (spotting alone never starts a period).
 */
export function detectPeriodStarts(
  logs: readonly DailyLog[],
  events: readonly CycleEvent[],
): IsoDate[] {
  const explicit = [
    ...new Set(events.filter((e) => e.type === 'period_start').map((e) => e.date)),
  ].sort();

  const bleedDays = [
    ...new Set([...logs.filter((l) => isBleeding(l.flow)).map((l) => l.date), ...explicit]),
  ].sort();

  const derived: IsoDate[] = [];
  let prev: number | undefined;
  for (const day of bleedDays) {
    const n = toDayNumber(day);
    if (prev === undefined || n - prev > MIN_GAP_DAYS) derived.push(day);
    prev = n;
  }

  const merged = new Set<IsoDate>(explicit);
  for (const d of derived) {
    const nearExplicit = explicit.some((e) => Math.abs(diffDays(d, e)) <= EXPLICIT_MERGE_DAYS);
    if (!nearExplicit) merged.add(d);
  }
  return [...merged].sort();
}

/** Bleeding length from `start`, allowing a single unlogged/dry day inside the run. */
export function observedPeriodLength(
  start: IsoDate,
  bleedDayNumbers: ReadonlySet<number>,
  limit: number,
): number | undefined {
  const s = toDayNumber(start);
  if (!bleedDayNumbers.has(s)) return undefined;
  let last = s;
  for (let d = s + 1; d < s + limit; d++) {
    if (bleedDayNumbers.has(d)) last = d;
    else if (d - last > 1) break;
  }
  return last - s + 1;
}

export function buildCycles(starts: readonly IsoDate[], logs: readonly DailyLog[]): Cycle[] {
  const bleed = new Set(logs.filter((l) => isBleeding(l.flow)).map((l) => toDayNumber(l.date)));
  return starts.map((start, i) => {
    const next = starts[i + 1];
    const length = next ? diffDays(start, next) : undefined;
    const cycle: Cycle = {
      start,
      complete: next !== undefined,
      periodLength: observedPeriodLength(start, bleed, Math.min(length ?? 15, 15)),
    };
    if (length !== undefined) {
      cycle.length = length;
      if (length < MIN_PLAUSIBLE_CYCLE) cycle.excluded = 'too_short';
      else if (length > MAX_PLAUSIBLE_CYCLE) cycle.excluded = 'too_long';
    }
    return cycle;
  });
}
