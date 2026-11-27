import type { Cycle, CycleStats } from './types';

export const RECENCY_DECAY = 0.85;
export const WEIGHTED_WINDOW = 12;

export function median(values: readonly number[]): number | undefined {
  if (values.length === 0) return undefined;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/**
 * Weighted median. `values` are ordered oldest → newest; newer values weigh
 * more (weight = decay^age).
 */
export function weightedMedian(
  values: readonly number[],
  decay = RECENCY_DECAY,
  window = WEIGHTED_WINDOW,
): number | undefined {
  const recent = values.slice(-window);
  if (recent.length === 0) return undefined;
  const pairs = recent
    .map((v, i) => ({ v, w: decay ** (recent.length - 1 - i) }))
    .sort((a, b) => a.v - b.v);
  const total = pairs.reduce((sum, p) => sum + p.w, 0);
  let acc = 0;
  for (const p of pairs) {
    acc += p.w;
    if (acc >= total / 2 - 1e-9) return p.v;
  }
  return pairs[pairs.length - 1]!.v;
}

/** Least-squares slope of values against their index. */
export function slope(values: readonly number[]): number {
  const n = values.length;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  values.forEach((y, x) => {
    num += (x - meanX) * (y - meanY);
    den += (x - meanX) ** 2;
  });
  return den === 0 ? 0 : num / den;
}

export function computeStats(cycles: readonly Cycle[]): CycleStats {
  const lengths = cycles
    .filter((c) => c.complete && !c.excluded && c.length !== undefined)
    .map((c) => c.length!);
  // The ongoing cycle's bleeding may not be over yet, so only complete cycles count.
  const periodLengths = cycles
    .filter((c) => c.complete)
    .map((c) => c.periodLength)
    .filter((p): p is number => p !== undefined);

  const stats: CycleStats = { count: lengths.length, periodLength: median(periodLengths) };
  if (lengths.length === 0) return stats;

  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const med = median(lengths)!;
  stats.mean = mean;
  stats.median = med;
  stats.weightedMedian = weightedMedian(lengths);
  stats.min = Math.min(...lengths);
  stats.max = Math.max(...lengths);
  stats.stdDev = Math.sqrt(lengths.reduce((s, v) => s + (v - mean) ** 2, 0) / lengths.length);
  stats.mad = median(lengths.map((v) => Math.abs(v - med)));
  if (lengths.length >= 4) stats.trend = slope(lengths.slice(-WEIGHTED_WINDOW));
  return stats;
}
