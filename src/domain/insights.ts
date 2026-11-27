import { addDays, compareIso, diffDays, type IsoDate } from './dates';
import type { CycleModel } from './engine';
import { median } from './engine/stats';
import { ovulationFor } from './engine/calendar';
import type { QuickItem } from './recent';
import type { DailyLog } from './types';

// ─── Summary ────────────────────────────────────────────────────────────────

export type Variability = 'consistent' | 'some' | 'variable';

export interface CycleSummary {
  count: number;
  typical?: number;
  min?: number;
  max?: number;
  variability?: Variability;
  periodLength?: number;
}

export function cycleSummary(model: CycleModel): CycleSummary {
  const s = model.stats;
  if (s.count === 0) return { count: 0, periodLength: s.periodLength };
  const mad = (s.mad ?? 0) * 1.4826; // SD-equivalent, as in the engine
  return {
    count: s.count,
    typical: s.weightedMedian !== undefined ? Math.round(s.weightedMedian) : undefined,
    min: s.min,
    max: s.max,
    // Robust spread (MAD) so one unusual cycle doesn't relabel everything.
    variability: s.count < 2 ? undefined : mad <= 2 ? 'consistent' : mad <= 4 ? 'some' : 'variable',
    periodLength: s.periodLength !== undefined ? Math.round(s.periodLength) : undefined,
  };
}

// ─── History ────────────────────────────────────────────────────────────────

export interface HistoryBar {
  start: IsoDate;
  length: number;
  excluded: boolean;
}

export function cycleHistory(model: CycleModel, limit = 12): HistoryBar[] {
  return model.cycles
    .filter((c) => c.complete && c.length !== undefined)
    .map((c) => ({ start: c.start, length: c.length!, excluded: !!c.excluded }))
    .slice(-limit);
}

// ─── Symptom patterns ───────────────────────────────────────────────────────

export type PatternWhen = 'periodStart' | 'beforePeriod' | 'midCycle';

export interface SymptomPattern {
  item: QuickItem;
  when: PatternWhen;
  /** Cycles where it appeared in that window. */
  count: number;
  /** Tracked cycles considered (cycles where any symptom was logged). */
  of: number;
  /** For periodStart: cycle days; for beforePeriod: days before; midCycle: days relative to estimated ovulation. */
  range: [number, number];
}

export const PATTERN_MIN_CYCLES = 3;
export const PATTERN_MIN_SHARE = 0.6;
const WINDOW = 3;

function itemsOf(l: DailyLog): QuickItem[] {
  return [
    ...(l.physical ?? []).map((id) => ({ kind: 'physical' as const, id })),
    ...(l.intimate ?? []).map((id) => ({ kind: 'intimate' as const, id })),
    ...(l.mood ?? []).map((id) => ({ kind: 'mood' as const, id })),
    ...(l.customSymptoms ?? []).map((id) => ({ kind: 'custom' as const, id })),
  ];
}

const keyOf = (i: QuickItem) => `${i.kind}:${i.id}`;

/**
 * Recurring symptoms aligned to the cycle. Only cycles where the user logged
 * at least one symptom count (an untracked cycle is missing data, not "no
 * symptoms"). Observational only — never a cause or a diagnosis.
 */
export function symptomPatterns(model: CycleModel, logs: readonly DailyLog[]): SymptomPattern[] {
  const complete = model.cycles
    .map((c, i) => ({ c, next: model.cycles[i + 1] }))
    .filter(({ c, next }) => c.complete && !c.excluded && next && c.length !== undefined)
    .slice(-12);
  const sorted = [...logs].sort((a, b) => compareIso(a.date, b.date));
  const luteal = model.learned.luteal.estimate;

  type Acc = { item: QuickItem; hits: Record<PatternWhen, { cycles: number; offsets: number[] }> };
  const acc = new Map<string, Acc>();
  let tracked = 0;

  for (const { c, next } of complete) {
    const end = addDays(next!.start, -1);
    const inCycle = sorted.filter((l) => l.date >= c.start && l.date <= end);
    if (!inCycle.some((l) => itemsOf(l).length > 0)) continue;
    tracked++;
    const ovulation = c.ovulation?.date ?? ovulationFor(c.start, c.length!, c.periodLength ?? 5, luteal);
    const seen = new Map<string, Set<PatternWhen>>();
    for (const l of inCycle) {
      const dayIdx = diffDays(c.start, l.date); // 0-based
      const before = diffDays(l.date, next!.start); // 1 = day before
      const fromOv = diffDays(ovulation, l.date);
      for (const item of itemsOf(l)) {
        const k = keyOf(item);
        let a = acc.get(k);
        if (!a) {
          a = {
            item,
            hits: {
              periodStart: { cycles: 0, offsets: [] },
              beforePeriod: { cycles: 0, offsets: [] },
              midCycle: { cycles: 0, offsets: [] },
            },
          };
          acc.set(k, a);
        }
        const whens: [PatternWhen, boolean, number][] = [
          ['periodStart', dayIdx < WINDOW, dayIdx + 1],
          ['beforePeriod', before >= 1 && before <= WINDOW, before],
          ['midCycle', Math.abs(fromOv) <= 2, fromOv],
        ];
        for (const [when, hit, offset] of whens) {
          if (!hit) continue;
          a.hits[when].offsets.push(offset);
          const s = seen.get(k) ?? new Set();
          if (!s.has(when)) {
            s.add(when);
            a.hits[when].cycles++;
          }
          seen.set(k, s);
        }
      }
    }
  }

  if (tracked < PATTERN_MIN_CYCLES) return [];
  const out: SymptomPattern[] = [];
  for (const a of acc.values()) {
    let best: SymptomPattern | undefined;
    for (const when of ['periodStart', 'beforePeriod', 'midCycle'] as PatternWhen[]) {
      const h = a.hits[when];
      if (h.cycles < PATTERN_MIN_CYCLES || h.cycles / tracked < PATTERN_MIN_SHARE) continue;
      if (!best || h.cycles > best.count)
        best = { item: a.item, when, count: h.cycles, of: tracked, range: [Math.min(...h.offsets), Math.max(...h.offsets)] };
    }
    if (best) out.push(best);
  }
  return out.sort((x, y) => y.count / y.of - x.count / x.of);
}

// ─── Changes over time ──────────────────────────────────────────────────────

export type Change =
  | { kind: 'cycleLength'; direction: 'longer' | 'shorter'; recent: number; before: number }
  | { kind: 'periodLength'; direction: 'longer' | 'shorter'; recent: number; before: number }
  | { kind: 'pain'; direction: 'more' | 'less'; recent: number; before: number };

export const CHANGE_RECENT = 3;
const PAIN: readonly string[] = ['cramps', 'pain'];

/**
 * Neutral observations comparing the last 3 complete cycles with the up-to-6
 * before them. Needs at least 3 in each group.
 */
export function changesOverTime(model: CycleModel, logs: readonly DailyLog[]): Change[] {
  const usable = model.cycles.filter((c) => c.complete && !c.excluded && c.length !== undefined);
  if (usable.length < CHANGE_RECENT * 2) return [];
  const recent = usable.slice(-CHANGE_RECENT);
  const before = usable.slice(-CHANGE_RECENT - 6, -CHANGE_RECENT);
  const out: Change[] = [];

  const lr = median(recent.map((c) => c.length!))!;
  const lb = median(before.map((c) => c.length!))!;
  if (Math.abs(lr - lb) >= 3)
    out.push({ kind: 'cycleLength', direction: lr > lb ? 'longer' : 'shorter', recent: Math.round(lr), before: Math.round(lb) });

  const pr = recent.map((c) => c.periodLength).filter((p): p is number => p !== undefined);
  const pb = before.map((c) => c.periodLength).filter((p): p is number => p !== undefined);
  if (pr.length >= 2 && pb.length >= 2) {
    const a = median(pr)!;
    const b = median(pb)!;
    if (Math.abs(a - b) >= 2)
      out.push({ kind: 'periodLength', direction: a > b ? 'longer' : 'shorter', recent: Math.round(a), before: Math.round(b) });
  }

  // Share of tracked cycles with cramps/pain logged; untracked cycles are skipped.
  const painShare = (cycles: typeof usable) => {
    let tracked = 0;
    let withPain = 0;
    for (const c of cycles) {
      const end = addDays(c.start, c.length! - 1);
      const ls = logs.filter((l) => l.date >= c.start && l.date <= end);
      if (!ls.some((l) => itemsOf(l).length > 0)) continue;
      tracked++;
      if (ls.some((l) => l.physical?.some((p) => PAIN.includes(p)))) withPain++;
    }
    return tracked >= 2 ? withPain / tracked : undefined;
  };
  const sr = painShare(recent);
  const sb = painShare(before);
  if (sr !== undefined && sb !== undefined && Math.abs(sr - sb) >= 0.5)
    out.push({ kind: 'pain', direction: sr > sb ? 'more' : 'less', recent: sr, before: sb });

  return out;
}
