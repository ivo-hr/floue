import type { IsoDate } from './dates';

export type Flow = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
export const FLOWS: readonly Flow[] = ['none', 'spotting', 'light', 'medium', 'heavy'];

export type PhysicalSymptom =
  | 'cramps'
  | 'pain'
  | 'bloating'
  | 'headache'
  | 'breastTenderness'
  | 'acne';
export type IntimateObservation = 'sensitivity' | 'discharge' | 'dryness' | 'other';
export type Mood = 'happy' | 'calm' | 'sad' | 'anxious' | 'irritable' | 'other';
export type Energy = 'low' | 'normal' | 'high';
export type LhResult = 'negative' | 'positive' | 'invalid';

/**
 * A day's observations. Every field is optional: an absent field means
 * "not recorded", which is NOT the same as a negative observation.
 */
export interface DailyLog {
  date: IsoDate;
  flow?: Flow;
  physical?: PhysicalSymptom[];
  intimate?: IntimateObservation[];
  mood?: Mood[];
  energy?: Energy;
  bbt?: { value: number; unit: 'C' | 'F' };
  lhTest?: LhResult;
  medication?: string[];
  sleepHours?: number;
  sexualActivity?: { protected?: boolean };
  customSymptoms?: string[];
  notes?: string;
  updatedAt: number;
  rev: number;
}

export type CycleEventType = 'period_start';

export interface CycleEvent {
  id: string;
  type: CycleEventType;
  date: IsoDate;
  /** Who reported it. Statistical estimates never live here. */
  source: 'onboarding' | 'user';
  updatedAt: number;
  rev: number;
}

export interface CustomSymptom {
  id: string;
  label: string;
  category: string;
  createdAt: number;
  archived?: boolean;
}

export type PhaseKey = 'menstruation' | 'follicular' | 'ovulation' | 'luteal' | 'late';

export const MASCOT_KINDS = ['ladybug', 'bee', 'caterpillar', 'butterfly', 'beetle'] as const;
export type MascotKind = (typeof MASCOT_KINDS)[number];

export type Locale = 'en' | 'es';

export interface Preferences {
  id: 'prefs';
  onboarded: boolean;
  locale: Locale;
  weekStart: 'locale' | 'monday' | 'sunday';
  mascot: { kind: MascotKind; tint?: string };
  phaseColors: Record<PhaseKey, string>;
  reducedMotion: 'system' | 'on' | 'off';
  /** Rough range given during onboarding. Used only as a weak prior. */
  typicalCycleLength?: { min: number; max: number };
  updatedAt: number;
}

export const DEFAULT_PHASE_COLORS: Record<PhaseKey, string> = {
  menstruation: '#f4a6bd',
  follicular: '#a8dcb0',
  ovulation: '#ffc39a',
  luteal: '#c9b8ec',
  late: '#dfe3ea',
};
