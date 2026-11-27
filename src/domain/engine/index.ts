import { addDays, compareIso, diffDays, type IsoDate } from '../dates';
import type { DailyLog, PhaseKey } from '../types';
import { buildCycles, detectPeriodStarts, isBleeding } from './cycles';
import { ovulationEvidence } from './evidence';
import { backtest, calibratedSpread, lutealModel, lutealSamples } from './learning';
import { predict } from './predict';
import { computeStats } from './stats';
import type { CurrentCycle, CycleModel, DayInfo, EngineInput, Predictions } from './types';

export * from './types';
export { detectPeriodStarts, buildCycles } from './cycles';
export { computeStats } from './stats';
export { predict } from './predict';
export { ovulationEvidence, detectBbtShift } from './evidence';
export { backtest, lutealModel } from './learning';

/**
 * Bump on any algorithm change. Snapshots are caches: a version mismatch
 * simply triggers recomputation from the observation history (the
 * "migration" for every algorithm version so far).
 */
export const MODEL_VERSION = '1.0.0';
/** After this many days without a new start, we stop drawing a "current" cycle. */
export const STALE_AFTER_DAYS = 100;

/** FNV-1a hash of the inputs that affect the model (for skipping recomputation). */
export function hashInput(input: EngineInput): string {
  const parts = [
    MODEL_VERSION,
    input.today,
    input.hint ? `${input.hint.min}-${input.hint.max}` : '',
    ...[...input.events].sort((a, b) => compareIso(a.date, b.date)).map((e) => `${e.type}@${e.date}`),
    ...[...input.logs]
      .sort((a, b) => compareIso(a.date, b.date))
      .map((l) => `${l.date}:${l.flow ?? ''}:${l.lhTest ?? ''}:${l.bbt ? `${l.bbt.value}${l.bbt.unit}` : ''}`),
  ];
  let h = 0x811c9dc5;
  const str = parts.join('|');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function currentPeriodLength(
  start: IsoDate,
  today: IsoDate,
  logsByDate: ReadonlyMap<IsoDate, DailyLog>,
  estimate: number,
): number {
  // Find the observed bleeding run from the start (one-day gaps allowed).
  let lastBleed: number | undefined;
  for (let i = 0; i < 15; i++) {
    const log = logsByDate.get(addDays(start, i));
    if (isBleeding(log?.flow)) lastBleed = i;
    else if (lastBleed !== undefined && i - lastBleed > 1) break;
    else if (lastBleed === undefined && i > 1) break;
  }
  if (lastBleed === undefined) return estimate;
  const observed = lastBleed + 1;
  const ended = diffDays(addDays(start, lastBleed), today) > 1 ||
    logsByDate.get(addDays(start, lastBleed + 1))?.flow === 'none';
  return ended ? observed : Math.max(estimate, observed);
}

export function buildTimeline(
  start: IsoDate,
  today: IsoDate,
  p: Predictions,
  logsByDate: ReadonlyMap<IsoDate, DailyLog>,
): DayInfo[] {
  const daysSoFar = diffDays(start, today) + 1;
  const total = Math.max(p.cycleLength.estimate, daysSoFar);
  const periodLen = currentPeriodLength(start, today, logsByDate, p.periodLength.estimate);

  const days: DayInfo[] = [];
  for (let i = 0; i < total; i++) {
    const date = addDays(start, i);
    const log = logsByDate.get(date);
    let phase: PhaseKey;
    if (i >= p.cycleLength.estimate) phase = 'late';
    else if (i < periodLen) phase = 'menstruation';
    else if (compareIso(date, p.ovulation.start) >= 0 && compareIso(date, p.ovulation.end) <= 0)
      phase = 'ovulation';
    else if (compareIso(date, p.ovulation.start) < 0) phase = 'follicular';
    else phase = 'luteal';

    const observed = isBleeding(log?.flow) || (log?.flow === 'spotting' && phase === 'menstruation');
    const day: DayInfo = {
      date,
      dayNumber: i + 1,
      phase: observed ? 'menstruation' : phase,
      source: observed ? 'observed' : 'estimated',
      isToday: date === today,
      isFuture: compareIso(date, today) > 0,
    };
    if (p.ovulation.evidence && day.phase === 'ovulation') day.evidence = p.ovulation.evidence;
    days.push(day);
  }
  return days;
}

/** Pure, deterministic: same input → same model (except `computedAt`). */
export function runEngine(input: EngineInput, now: number = Date.now()): CycleModel {
  const starts = detectPeriodStarts(input.logs, input.events).filter(
    (s) => compareIso(s, input.today) <= 0,
  );
  const cycles = buildCycles(starts, input.logs);
  cycles.forEach((c, i) => {
    const next = cycles[i + 1];
    const end = next ? addDays(next.start, -1) : input.today;
    const ev = ovulationEvidence(input.logs, c.start, end);
    if (ev) c.ovulation = ev;
  });
  const stats = computeStats(cycles);
  const luteal = lutealModel(lutealSamples(cycles));
  const accuracy = backtest(cycles, input.hint);
  const base = {
    modelVersion: MODEL_VERSION,
    inputHash: hashInput(input),
    computedAt: now,
    cycles,
    stats,
    learned: { luteal },
    accuracy,
  };

  const lastStart = starts[starts.length - 1];
  if (!lastStart) return { ...base, current: null, predictions: null, timeline: [] };

  const predictions = predict(stats, lastStart, input.hint, {
    luteal,
    evidence: cycles[cycles.length - 1]?.ovulation,
    accuracy,
    calibratedSpread: calibratedSpread(accuracy),
  });
  const dayNumber = diffDays(lastStart, input.today) + 1;
  if (dayNumber > STALE_AFTER_DAYS) {
    const current: CurrentCycle = {
      start: lastStart,
      dayNumber,
      phase: 'late',
      isLate: true,
      daysLate: dayNumber - predictions.cycleLength.estimate,
      stale: true,
    };
    return { ...base, current, predictions, timeline: [] };
  }

  const logsByDate = new Map(input.logs.map((l) => [l.date, l]));
  const timeline = buildTimeline(lastStart, input.today, predictions, logsByDate);
  const todayInfo = timeline.find((d) => d.isToday)!;
  const daysLate = Math.max(0, dayNumber - predictions.cycleLength.estimate);
  return {
    ...base,
    current: {
      start: lastStart,
      dayNumber,
      phase: todayInfo.phase,
      isLate: daysLate > 0,
      daysLate,
      stale: false,
    },
    predictions,
    timeline,
  };
}
export { buildCalendar, pastCycleDays, FORECAST_CYCLES, type CalendarDay, type CalendarMap } from './calendar';
