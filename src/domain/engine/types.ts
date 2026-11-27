import type { IsoDate } from '../dates';
import type { CycleEvent, DailyLog, PhaseKey } from '../types';
import type { OvulationEvidence } from './evidence';
import type { Accuracy, LutealModel } from './learning';

export type { OvulationEvidence, Accuracy, LutealModel };

export interface EngineInput {
  logs: readonly DailyLog[];
  events: readonly CycleEvent[];
  /** Rough range from onboarding; a weak prior only. */
  hint?: { min: number; max: number };
  today: IsoDate;
}

export interface Cycle {
  start: IsoDate;
  /** Length in days; undefined for the ongoing cycle. */
  length?: number;
  /** Observed bleeding length, when logged. */
  periodLength?: number;
  complete: boolean;
  /** Kept for history but excluded from central estimates. */
  excluded?: 'too_short' | 'too_long';
  /** LH/BBT-based ovulation estimate for this cycle, when available. */
  ovulation?: OvulationEvidence;
}

export interface CycleStats {
  /** Number of complete, non-excluded cycles used. */
  count: number;
  mean?: number;
  median?: number;
  weightedMedian?: number;
  min?: number;
  max?: number;
  stdDev?: number;
  /** Median absolute deviation (raw). */
  mad?: number;
  /** Days per cycle (positive = getting longer). Only when count ≥ 4. */
  trend?: number;
  periodLength?: number;
}

export type Confidence = 'low' | 'medium' | 'high';
/** 'evidence' = next period projected from this cycle's LH/BBT-based ovulation + personal luteal length. */
export type EstimateSource = 'personal' | 'hint' | 'population' | 'evidence';

export interface Predictions {
  cycleLength: { estimate: number; spread: number; source: EstimateSource };
  nextStart: { date: IsoDate; earliest: IsoDate; latest: IsoDate };
  periodLength: { estimate: number; source: 'personal' | 'population' };
  /** Statistically estimated — never a confirmation of ovulation. */
  ovulation: { date: IsoDate; start: IsoDate; end: IsoDate; evidence?: OvulationEvidence };
  fertile: { start: IsoDate; end: IsoDate };
  confidence: Confidence;
  basedOnCycles: number;
}

export type DaySource = 'observed' | 'estimated' | 'test';

export interface DayInfo {
  date: IsoDate;
  dayNumber: number;
  phase: PhaseKey;
  source: DaySource;
  isToday: boolean;
  isFuture: boolean;
  /** Set on ovulation-window days whose estimate is backed by LH/BBT data. */
  evidence?: OvulationEvidence;
}

export interface CurrentCycle {
  start: IsoDate;
  dayNumber: number;
  phase: PhaseKey;
  isLate: boolean;
  daysLate: number;
  /** The last recorded start is too old to describe a current cycle. */
  stale: boolean;
}

export interface CycleModel {
  modelVersion: string;
  inputHash: string;
  computedAt: number;
  cycles: Cycle[];
  stats: CycleStats;
  current: CurrentCycle | null;
  predictions: Predictions | null;
  timeline: DayInfo[];
  /** Parameters learned from the user's own history. */
  learned: { luteal: LutealModel };
  /** Walk-forward check of how past predictions performed. */
  accuracy: Accuracy;
}
