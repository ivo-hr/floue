import { addDays, diffDays, type IsoDate } from '../dates';
import type { Confidence, CycleStats, EstimateSource, Predictions } from './types';

/**
 * General-population fallback used ONLY when there is no personal history and
 * no onboarding hint. Always paired with a wide spread and "low" confidence.
 */
export const POPULATION_PRIOR = { cycleLength: 28, spread: 7, periodLength: 5 } as const;
/** Typical luteal length used by calendar methods (estimate only). */
export const LUTEAL_ESTIMATE = 14;
const MAD_TO_SD = 1.4826;

export function estimateCycleLength(
  stats: CycleStats,
  hint?: { min: number; max: number },
): { estimate: number; spread: number; source: EstimateSource } {
  const priorCenter = hint ? (hint.min + hint.max) / 2 : POPULATION_PRIOR.cycleLength;
  const priorSpread = hint ? Math.max((hint.max - hint.min) / 2, 2) : POPULATION_PRIOR.spread;

  if (stats.count === 0 || stats.weightedMedian === undefined) {
    return {
      estimate: Math.round(priorCenter),
      spread: Math.ceil(priorSpread),
      source: hint ? 'hint' : 'population',
    };
  }
  const robust = (stats.mad ?? 0) * MAD_TO_SD;
  // The prior's influence on uncertainty shrinks as personal cycles accumulate.
  const shrunkPrior = priorSpread / (stats.count + 1);
  return {
    estimate: Math.round(stats.weightedMedian),
    spread: Math.max(1, Math.ceil(Math.max(robust, shrunkPrior))),
    source: 'personal',
  };
}

export function confidenceFor(count: number, spread: number): Confidence {
  if (count < 3 || spread > 4) return 'low';
  if (count >= 6 && spread <= 2) return 'high';
  return 'medium';
}

export function predict(
  stats: CycleStats,
  lastStart: IsoDate,
  hint?: { min: number; max: number },
): Predictions {
  const cycleLength = estimateCycleLength(stats, hint);
  const confidence = confidenceFor(stats.count, cycleLength.spread);
  const next = addDays(lastStart, cycleLength.estimate);

  const periodEstimate = stats.periodLength !== undefined ? Math.round(stats.periodLength) : undefined;
  const periodLength = {
    estimate: periodEstimate ?? POPULATION_PRIOR.periodLength,
    source: periodEstimate !== undefined ? ('personal' as const) : ('population' as const),
  };

  // Anchor on the NEXT period, not on a fixed cycle day.
  const half = confidence === 'low' ? 3 : 2;
  let ovulationDate = addDays(next, -LUTEAL_ESTIMATE);
  const earliestAllowed = addDays(lastStart, periodLength.estimate);
  if (diffDays(earliestAllowed, ovulationDate) < 0) ovulationDate = earliestAllowed;
  let ovStart = addDays(ovulationDate, -half);
  if (diffDays(earliestAllowed, ovStart) < 0) ovStart = earliestAllowed;
  const ovEnd = addDays(ovulationDate, half);

  let fertileStart = addDays(ovulationDate, -5);
  if (diffDays(lastStart, fertileStart) < 0) fertileStart = lastStart;

  return {
    cycleLength,
    nextStart: {
      date: next,
      earliest: addDays(next, -cycleLength.spread),
      latest: addDays(next, cycleLength.spread),
    },
    periodLength,
    ovulation: { date: ovulationDate, start: ovStart, end: ovEnd },
    fertile: { start: fertileStart, end: addDays(ovulationDate, 1) },
    confidence,
    basedOnCycles: stats.count,
  };
}
