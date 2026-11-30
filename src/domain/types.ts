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
export const PHYSICAL: readonly PhysicalSymptom[] = ['cramps', 'pain', 'bloating', 'headache', 'breastTenderness', 'acne'];
export type IntimateObservation = 'sensitivity' | 'discharge' | 'dryness' | 'other';
export const INTIMATE: readonly IntimateObservation[] = ['sensitivity', 'discharge', 'dryness', 'other'];
/** Optional detail when discharge is logged. Never treated as proof of ovulation. */
export type DischargeType = 'sticky' | 'creamy' | 'watery' | 'eggWhite' | 'unusual';
export const DISCHARGE_TYPES: readonly DischargeType[] = ['sticky', 'creamy', 'watery', 'eggWhite', 'unusual'];
export type Mood = 'happy' | 'calm' | 'sad' | 'anxious' | 'irritable' | 'other';
export const MOODS: readonly Mood[] = ['happy', 'calm', 'sad', 'anxious', 'irritable', 'other'];
export type Energy = 'low' | 'normal' | 'high';
export const ENERGIES: readonly Energy[] = ['low', 'normal', 'high'];
export type LhResult = 'negative' | 'positive' | 'invalid';
export const LH_RESULTS: readonly LhResult[] = ['negative', 'positive', 'invalid'];
export type TempUnit = 'C' | 'F';
/** Categories that can hold custom symptoms. */
export type CustomCategory = 'physical' | 'intimate' | 'mood';

/**
 * A day's observations. Every field is optional: an absent field means
 * "not recorded", which is NOT the same as a negative observation.
 */
export interface DailyLog {
  date: IsoDate;
  flow?: Flow;
  physical?: PhysicalSymptom[];
  intimate?: IntimateObservation[];
  discharge?: DischargeType;
  mood?: Mood[];
  energy?: Energy;
  bbt?: { value: number; unit: TempUnit };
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
  category: CustomCategory;
  createdAt: number;
  /** Last change (archive toggles); falls back to createdAt. Used by sync. */
  updatedAt?: number;
  archived?: boolean;
}

export type PhaseKey = 'menstruation' | 'follicular' | 'ovulation' | 'luteal' | 'late';

export const MASCOT_KINDS = [
  'ladybug',
  'bee',
  'caterpillar',
  'butterfly',
  'beetle',
  'snail',
  'frog',
  'dragonfly',
  'hedgehog',
  'shellduck',
] as const;
export type MascotKind = (typeof MASCOT_KINDS)[number];

export type Locale = 'en' | 'es';

export const HEADWEAR = ['bow', 'clip', 'crown', 'hat', 'beanie', 'headphones'] as const;
export type Headwear = (typeof HEADWEAR)[number];

export interface MascotLook {
  kind: MascotKind;
  /** Main body colour; undefined = the character's own colour. */
  tint?: string;
  headwear?: Headwear;
  /** Round glasses. Mutually exclusive with sunglasses in the UI. */
  glasses?: boolean;
  /** Sporty wrap-around sunglasses. */
  sunglasses?: boolean;
  scarf?: boolean;
  /** Custom name; undefined = localized species name. */
  name?: string;
}

// 'floue' is the stored id of the default palette (shown as "Petalli"); kept for saved preferences.
export const PALETTE_IDS = ['floue', 'garden', 'sunset', 'ocean', 'meadow', 'contrast'] as const;
export type PaletteId = (typeof PALETTE_IDS)[number];

export interface Preferences {
  id: 'prefs';
  onboarded: boolean;
  locale: Locale;
  weekStart: 'locale' | 'monday' | 'sunday';
  mascot: MascotLook;
  /** Chosen preset; phaseColors mirrors it so rendering never needs a lookup. */
  palette?: PaletteId;
  phaseColors: Record<PhaseKey, string>;
  reducedMotion: 'system' | 'on' | 'off';
  /** Colour theme; undefined = follow the system. */
  theme?: 'system' | 'light' | 'dark';
  /** Unit for new temperature entries; undefined = by locale. */
  tempUnit?: TempUnit;
  /** Rough range given during onboarding. Used only as a weak prior. */
  typicalCycleLength?: { min: number; max: number };
  updatedAt: number;
}

/** Curated palettes. Every phase gets an equally gentle colour — none is "good" or "bad". */
export const PALETTES: Record<PaletteId, Record<PhaseKey, string>> = {
  /** Taken from the logo's balloon petals. */
  floue: { menstruation: '#f792b8', follicular: '#9fdcae', ovulation: '#fcc08f', luteal: '#b4b6f5', late: '#dfe3ea' },
  garden: { menstruation: '#f4a6bd', follicular: '#a8dcb0', ovulation: '#ffc39a', luteal: '#c9b8ec', late: '#dfe3ea' },
  sunset: { menstruation: '#f6a0a0', follicular: '#ffe08a', ovulation: '#ffb27a', luteal: '#e7a6d2', late: '#e6e0dc' },
  ocean: { menstruation: '#f5a9b8', follicular: '#9ad4e6', ovulation: '#fcd38d', luteal: '#a9b6f0', late: '#dde4ea' },
  meadow: { menstruation: '#eb9fb0', follicular: '#c4e38f', ovulation: '#f9d272', luteal: '#b9a3e3', late: '#e2e4dc' },
  contrast: { menstruation: '#d9486f', follicular: '#3f9a5a', ovulation: '#e07b24', luteal: '#7b5cc4', late: '#8a8f99' },
};

export const DEFAULT_PHASE_COLORS: Record<PhaseKey, string> = PALETTES.floue;

export const MASCOT_TINTS = ['#e8505b', '#f49ac1', '#8fb8ff', '#b49af0', '#ffd25e', '#7fd1a7', '#ffa36c'] as const;
