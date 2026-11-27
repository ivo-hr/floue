import { addDays, diffDays, toDayNumber, type IsoDate } from '../dates';
import type { DailyLog } from '../types';

/**
 * Evidence that helps *estimate* when ovulation happened in a cycle.
 * Calendar data, LH tests and BBT shifts can never confirm ovulation; these
 * only make the estimate more personal and narrower.
 */
export interface OvulationEvidence {
  /** Estimated ovulation day. */
  date: IsoDate;
  sources: ('lh' | 'bbt')[];
  /** First positive LH test used. */
  lhDate?: IsoDate;
  /** First day of the sustained temperature rise. */
  bbtShiftDate?: IsoDate;
  /** LH and BBT disagreed by more than MAX_AGREEMENT_DAYS; BBT was preferred. */
  conflict?: boolean;
}

/** Ignore LH positives in the first days of a cycle (usually during bleeding). */
export const LH_MIN_CYCLE_INDEX = 5;
export const MAX_AGREEMENT_DAYS = 3;
/** 3-over-6 rule threshold for the 3rd high temperature, in °C. */
export const BBT_RISE_C = 0.2;

export function toCelsius(bbt: NonNullable<DailyLog['bbt']>): number {
  return bbt.unit === 'F' ? ((bbt.value - 32) * 5) / 9 : bbt.value;
}

/**
 * Classic 3-over-6 rule: the first day d where d, d+1, d+2 are all above the
 * highest of the 6 previous consecutive readings, and d+2 is at least 0.2 °C
 * higher. Requires 9 consecutive daily readings; gaps break the rule.
 */
export function detectBbtShift(
  logs: readonly DailyLog[],
  start: IsoDate,
  end: IsoDate,
): IsoDate | undefined {
  const temps = new Map<number, number>();
  for (const l of logs)
    if (l.bbt && l.date >= start && l.date <= end) temps.set(toDayNumber(l.date), toCelsius(l.bbt));
  const s = toDayNumber(start);
  const e = toDayNumber(end);
  for (let d = s + 6; d + 2 <= e; d++) {
    const prev: number[] = [];
    for (let k = d - 6; k < d; k++) {
      const v = temps.get(k);
      if (v === undefined) break;
      prev.push(v);
    }
    if (prev.length < 6) continue;
    const highs = [temps.get(d), temps.get(d + 1), temps.get(d + 2)];
    if (highs.some((v) => v === undefined)) continue;
    const coverline = Math.max(...prev);
    const [h1, h2, h3] = highs as number[];
    if (h1! > coverline && h2! > coverline && h3! - coverline >= BBT_RISE_C - 1e-9) {
      return addDays(start, d - s);
    }
  }
  return undefined;
}

export function firstPositiveLh(
  logs: readonly DailyLog[],
  start: IsoDate,
  end: IsoDate,
): IsoDate | undefined {
  const minDate = addDays(start, LH_MIN_CYCLE_INDEX);
  return logs
    .filter((l) => l.lhTest === 'positive' && l.date >= minDate && l.date <= end)
    .map((l) => l.date)
    .sort()[0];
}

/** Combine LH and BBT evidence for one cycle (start..end inclusive). */
export function ovulationEvidence(
  logs: readonly DailyLog[],
  start: IsoDate,
  end: IsoDate,
): OvulationEvidence | undefined {
  const lhDate = firstPositiveLh(logs, start, end);
  const bbtShiftDate = detectBbtShift(logs, start, end);
  const fromLh = lhDate && addDays(lhDate, 1);
  const fromBbt = bbtShiftDate && addDays(bbtShiftDate, -1);

  if (fromLh && fromBbt) {
    const gap = diffDays(fromLh, fromBbt);
    if (Math.abs(gap) <= MAX_AGREEMENT_DAYS) {
      return { date: addDays(fromLh, Math.floor(gap / 2)), sources: ['lh', 'bbt'], lhDate, bbtShiftDate };
    }
    // A temperature shift indicates ovulation already happened; LH only that it may follow.
    return { date: fromBbt, sources: ['lh', 'bbt'], lhDate, bbtShiftDate, conflict: true };
  }
  if (fromLh) return { date: fromLh, sources: ['lh'], lhDate };
  if (fromBbt) return { date: fromBbt, sources: ['bbt'], bbtShiftDate };
  return undefined;
}
