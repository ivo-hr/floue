import { addDays, diffDays, type IsoDate } from '../dates';
import type { OvulationEvidence } from './evidence';
import type { Accuracy, LutealModel } from './learning';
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

export interface PredictOptions {
  /** Personal luteal length; defaults to the 14-day prior. */
  luteal?: LutealModel;
  /** LH/BBT-based ovulation estimate in the current cycle. */
  evidence?: OvulationEvidence;
  /** Backtest of past predictions, used to calibrate spread and confidence. */
  accuracy?: Accuracy;
  calibratedSpread?: number;
}

const DOWNGRADE: Record<Confidence, Confidence> = { high: 'medium', medium: 'low', low: 'low' };

export function predict(
  stats: CycleStats,
  lastStart: IsoDate,
  hint?: { min: number; max: number },
  opts: PredictOptions = {},
): Predictions {
  const lutealLength = opts.luteal?.estimate ?? LUTEAL_ESTIMATE;
  const cycleLength = estimateCycleLength(stats, hint);
  // Calibration: never claim less uncertainty than past errors justify.
  if (opts.calibratedSpread !== undefined)
    cycleLength.spread = Math.max(cycleLength.spread, opts.calibratedSpread);
  let confidence = confidenceFor(stats.count, cycleLength.spread);
  const acc = opts.accuracy;
  if (acc && acc.evaluated >= 3) {
    const recent = acc.errors.slice(-6);
    const hits = recent.filter((e) => Math.abs(e) <= cycleLength.spread).length;
    if (hits / recent.length < 0.6) confidence = DOWNGRADE[confidence];
  }

  const ev = opts.evidence;
  if (ev) {
    // Predictive mode: the luteal phase is usually the more stable half, so
    // once ovulation is estimated from the user's own data we project from it.
    const luteal = opts.luteal ?? { estimate: LUTEAL_ESTIMATE, spread: 2, samples: 0, source: 'default' as const };
    const estimate = diffDays(lastStart, addDays(ev.date, luteal.estimate));
    cycleLength.estimate = estimate;
    cycleLength.spread = luteal.spread;
    cycleLength.source = 'evidence';
    confidence = luteal.samples >= 2 && luteal.spread <= 1 ? 'high' : 'medium';
  }
  const next = addDays(lastStart, cycleLength.estimate);

  const periodEstimate = stats.periodLength !== undefined ? Math.round(stats.periodLength) : undefined;
  const periodLength = {
    estimate: periodEstimate ?? POPULATION_PRIOR.periodLength,
    source: periodEstimate !== undefined ? ('personal' as const) : ('population' as const),
  };

  // Anchor on the NEXT period (personal luteal length), never on a fixed cycle day.
  const half = ev ? 1 : confidence === 'low' ? 3 : 2;
  let ovulationDate = ev ? ev.date : addDays(next, -lutealLength);
  const earliestAllowed = addDays(lastStart, periodLength.estimate);
  if (!ev && diffDays(earliestAllowed, ovulationDate) < 0) ovulationDate = earliestAllowed;
  let ovStart = addDays(ovulationDate, -half);
  if (!ev && diffDays(earliestAllowed, ovStart) < 0) ovStart = earliestAllowed;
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
    ovulation: { date: ovulationDate, start: ovStart, end: ovEnd, ...(ev ? { evidence: ev } : {}) },
    fertile: { start: fertileStart, end: addDays(ovulationDate, 1) },
    confidence,
    basedOnCycles: stats.count,
  };
}
