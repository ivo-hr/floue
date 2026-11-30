import type { Facewear, Headwear, MascotKind, Neckwear, PhaseKey } from '../../../domain/types';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type OutfitKey = Headwear | Facewear | Neckwear;

/**
 * Everything a garden friend can say, grouped by the context it fits.
 * Lines may contain {name}. They are gentle and decorative: they never name
 * the phase and never give health advice.
 */
export interface GreetingBank {
  /** The flower's mood: cosy, sunny, sparkly, gentle, patient. */
  phase: Record<PhaseKey, readonly string[]>;
  time: Record<TimeOfDay, readonly string[]>;
  species: Record<MascotKind, readonly string[]>;
  outfit: Record<OutfitKey, readonly string[]>;
  weekend: readonly string[];
  season: Record<Season, readonly string[]>;
  /** Keyed by MM-DD. */
  holiday: Readonly<Record<string, readonly string[]>>;
}
