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
/** Faces a custom mood can wear, each in its own colour (none repeats a built-in mood). */
export const CUSTOM_MOOD_ICONS = [
  'loved',
  'excited',
  'silly',
  'confident',
  'sleepy',
  'overwhelmed',
  'teary',
  'angry',
  'grateful',
  'meh',
  'cozy',
] as const;
export type CustomMoodIcon = (typeof CUSTOM_MOOD_ICONS)[number];
export type MoodFace = Mood | CustomMoodIcon;
/**
 * One colour per mood face: the face's fill, and the soft tint a day takes in
 * the calendar when that mood is logged. All distinct.
 */
export const MOOD_COLORS: Record<MoodFace, string> = {
  happy: '#ffe08a',
  calm: '#bfe8cf',
  sad: '#bcd6f5',
  anxious: '#d9ccf5',
  irritable: '#ffc7a8',
  other: '#f7c6d6',
  loved: '#ff8fb1',
  excited: '#ffad5c',
  silly: '#d4ec7e',
  confident: '#7fd8cf',
  sleepy: '#cfc8dc',
  overwhelmed: '#a3aef2',
  teary: '#97e2f2',
  angry: '#f07a6e',
  grateful: '#f1d6a8',
  meh: '#c5cc93',
  cozy: '#c99f7b',
};
export const isCustomMoodIcon = (v: unknown): v is CustomMoodIcon =>
  typeof v === 'string' && (CUSTOM_MOOD_ICONS as readonly string[]).includes(v);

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
  /** Last change (delete, face); falls back to createdAt. Used by sync. */
  updatedAt?: number;
  /**
   * Deleted from the options (the field keeps its old name). Days that logged
   * it keep it, with its label.
   */
  archived?: boolean;
  /** Custom moods only: the face shown next to it, which also tints the calendar. */
  icon?: CustomMoodIcon;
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

export const HEADWEAR = [
  'bow',
  'clip',
  'crown',
  'hat',
  'beanie',
  'headphones',
  'sunhat',
  'witch',
  'tiara',
  'halo',
  'sprout',
  'propeller',
] as const;
export type Headwear = (typeof HEADWEAR)[number];

/** Glasses and masks: one at a time, so they never clash. */
export const FACEWEAR = [
  'glasses',
  'sunglasses',
  'heartShades',
  'aviators',
  'monocle',
  'goggles',
  'masquerade',
  'heroMask',
  'sleepMask',
  'moustache',
  'blush',
  'bandana',
] as const;
export type Facewear = (typeof FACEWEAR)[number];

export const NECKWEAR = [
  'scarf',
  'locket',
  'pearls',
  'bowtie',
  'tie',
  'lei',
  'bell',
  'medal',
  'daisyChain',
  'camera',
  'cape',
  'cowl',
] as const;
export type Neckwear = (typeof NECKWEAR)[number];

export interface MascotLook {
  kind: MascotKind;
  /** Main body colour; undefined = the character's own colour. */
  tint?: string;
  headwear?: Headwear;
  face?: Facewear;
  neck?: Neckwear;
  /** @deprecated From older looks; read through faceOf(). Cleared when a face item is chosen. */
  glasses?: boolean;
  /** @deprecated From older looks; read through faceOf(). */
  sunglasses?: boolean;
  /** @deprecated From older looks; read through neckOf(). */
  scarf?: boolean;
  /** Custom name; undefined = localized species name. */
  name?: string;
}

/** The face item, including looks saved before `face` existed (glasses/sunglasses flags). */
export function faceOf(look: MascotLook): Facewear | undefined {
  if (look.face) return look.face;
  if (look.sunglasses) return 'sunglasses';
  if (look.glasses) return 'glasses';
  return undefined;
}

/** The neck item, including looks saved before `neck` existed (scarf flag). */
export function neckOf(look: MascotLook): Neckwear | undefined {
  return look.neck ?? (look.scarf ? 'scarf' : undefined);
}

// 'floue' is the stored id of the default palette (shown as "Petalli"); kept for saved preferences.
export const PALETTE_IDS = ['floue', 'garden', 'sunset', 'ocean', 'meadow', 'sakura', 'aforne', 'contrast'] as const;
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
  /**
   * Garden-friend lines marked as favourites (long press), as written in the
   * greeting bank with {name}. Each is twice as likely when it fits.
   */
  favouriteGreetings?: string[];
  /** Pills always shown first in Quick log, as "kind:id" ("mood:calm", "custom:<id>"). */
  pinnedQuick?: string[];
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
  /** Cherry blossom: all pinks, told apart by depth and hue (rose, blossom, coral, mauve). */
  sakura: { menstruation: '#e5789c', follicular: '#f9c9d8', ovulation: '#f6a597', luteal: '#d3a0d4', late: '#eee2e7' },
  /** Paella: red pepper, green beans, saffron rice, prawn; late is the pale rice. */
  aforne: { menstruation: '#e96a5c', follicular: '#b3d38a', ovulation: '#f7cd55', luteal: '#f39f6b', late: '#ece3cf' },
  contrast: { menstruation: '#d9486f', follicular: '#3f9a5a', ovulation: '#e07b24', luteal: '#7b5cc4', late: '#8a8f99' },
};

export const DEFAULT_PHASE_COLORS: Record<PhaseKey, string> = PALETTES.floue;

export const MASCOT_TINTS = ['#e8505b', '#f49ac1', '#8fb8ff', '#b49af0', '#ffd25e', '#7fd1a7', '#ffa36c'] as const;
