import { diffDays } from '../dates';
import { computeStats, median } from './stats';
import { estimateCycleLength, LUTEAL_ESTIMATE } from './predict';
import type { Cycle } from './types';

/** Plausible luteal lengths; anything outside is treated as noisy evidence. */
export const LUTEAL_RANGE = { min: 7, max: 19 } as const;
/** Pseudo-cycles of weight given to the 14-day prior while personal data is scarce. */
export const LUTEAL_PRIOR_WEIGHT = 2;
const MAD_TO_SD = 1.4826;

export interface LutealModel {
  estimate: number;
  /** Half-width (days) of the uncertainty around the estimate. */
  spread: number;
  samples: number;
  source: 'personal' | 'default';
}

/** Luteal lengths (next start − evidence-based ovulation) from complete cycles. */
export function lutealSamples(cycles: readonly Cycle[]): number[] {
  const out: number[] = [];
  cycles.forEach((c, i) => {
    const next = cycles[i + 1];
    if (!c.complete || !c.ovulation || !next || c.excluded) return;
    const luteal = diffDays(c.ovulation.date, next.start);
    if (luteal >= LUTEAL_RANGE.min && luteal <= LUTEAL_RANGE.max) out.push(luteal);
  });
  return out;
}

export function lutealModel(samples: readonly number[]): LutealModel {
  const n = samples.length;
  if (n === 0) return { estimate: LUTEAL_ESTIMATE, spread: 2, samples: 0, source: 'default' };
  const med = median(samples)!;
  const estimate = Math.round((med * n + LUTEAL_ESTIMATE * LUTEAL_PRIOR_WEIGHT) / (n + LUTEAL_PRIOR_WEIGHT));
  const mad = (median(samples.map((v) => Math.abs(v - med))) ?? 0) * MAD_TO_SD;
  const spread = Math.max(1, Math.ceil(Math.max(mad, 2 / Math.sqrt(n))));
  return { estimate, spread, samples: n, source: 'personal' };
}

export interface Accuracy {
  /** Number of past cycles that could be checked against a prediction. */
  evaluated: number;
  /** actual − predicted length, oldest first (positive = arrived later). */
  errors: number[];
  /** Max |error| over the most recent (up to 3) checks. */
  recentWithin?: number;
  recentCount: number;
}

/**
 * Walk-forward backtest: each complete cycle is predicted using only the
 * cycles before it, exactly as the engine would have at the time. Fully
 * reproducible from history — no stored prediction log needed.
 */
export function backtest(cycles: readonly Cycle[], hint?: { min: number; max: number }): Accuracy {
  const errors: number[] = [];
  const usable = cycles.filter((c) => c.complete && !c.excluded && c.length !== undefined);
  for (let i = 1; i < usable.length; i++) {
    const prior = computeStats(usable.slice(0, i));
    const predicted = estimateCycleLength(prior, hint).estimate;
    errors.push(usable[i]!.length! - predicted);
  }
  const recent = errors.slice(-3);
  return {
    evaluated: errors.length,
    errors,
    recentCount: recent.length,
    recentWithin: recent.length ? Math.max(...recent.map(Math.abs)) : undefined,
  };
}

/** 80th percentile of absolute errors over the last 6 checks (calibrated spread). */
export function calibratedSpread(acc: Accuracy): number | undefined {
  if (acc.evaluated < 3) return undefined;
  const abs = acc.errors.slice(-6).map(Math.abs).sort((a, b) => a - b);
  return abs[Math.min(abs.length - 1, Math.ceil(abs.length * 0.8) - 1)];
}
