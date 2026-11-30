import type { Locale, MascotLook, PhaseKey } from '../../domain/types';
import type { Translate } from '../../i18n/i18n';
import { greetingsEn } from './greetings/en';
import { greetingsEs } from './greetings/es';
import type { GreetingBank, OutfitKey, Season, TimeOfDay } from './greetings/types';

export const GREETING_BANKS: Record<Locale, GreetingBank> = { en: greetingsEn, es: greetingsEs };

/** The mascot's display name: custom name or the localized species. */
export function mascotName(look: MascotLook, t: Translate): string {
  return look.name?.trim() || t(`mascot.${look.kind}`);
}

export function timeOfDay(date: Date): TimeOfDay {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 18) return 'afternoon';
  if (h >= 18 && h < 22) return 'evening';
  return 'night';
}

/** Meteorological seasons, northern hemisphere (Petalli's audience is in Europe for now). */
export function seasonOf(date: Date): Season {
  const m = date.getMonth();
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

export function outfitOf(look: MascotLook): OutfitKey[] {
  const keys: OutfitKey[] = [];
  if (look.headwear) keys.push(look.headwear);
  if (look.sunglasses) keys.push('sunglasses');
  else if (look.glasses) keys.push('glasses');
  if (look.scarf) keys.push('scarf');
  return keys;
}

export interface GreetingContext {
  phase: PhaseKey;
  now: Date;
  look: MascotLook;
}

interface Pool {
  lines: readonly string[];
  weight: number;
}

/**
 * Which groups of lines fit right now, and how likely each is. The flower's
 * mood leads; time of day, species, outfit and the calendar add variety. At
 * night the friend is asleep, so night lines dominate.
 */
export function greetingPools(bank: GreetingBank, ctx: GreetingContext): Pool[] {
  const tod = timeOfDay(ctx.now);
  const mmdd = `${String(ctx.now.getMonth() + 1).padStart(2, '0')}-${String(ctx.now.getDate()).padStart(2, '0')}`;
  const weekday = ctx.now.getDay();
  const pools: Pool[] = [
    { lines: bank.phase[ctx.phase], weight: tod === 'night' ? 2 : 6 },
    { lines: bank.time[tod], weight: tod === 'night' ? 8 : 2.5 },
    { lines: bank.species[ctx.look.kind] ?? [], weight: 1.5 },
    { lines: bank.season[seasonOf(ctx.now)], weight: 1.2 },
  ];
  for (const key of outfitOf(ctx.look)) pools.push({ lines: bank.outfit[key], weight: 0.8 });
  if (weekday === 0 || weekday === 6) pools.push({ lines: bank.weekend, weight: 1.2 });
  const holiday = bank.holiday[mmdd];
  if (holiday) pools.push({ lines: holiday, weight: 6 });
  return pools.filter((p) => p.lines.length > 0);
}

/**
 * Picks a line for the context, never repeating `previous` when another line
 * fits. `random` is injectable for tests.
 */
export function pickGreeting(
  locale: Locale,
  ctx: GreetingContext,
  t: Translate,
  previous?: string,
  random: () => number = Math.random,
): string {
  const pools = greetingPools(GREETING_BANKS[locale], ctx);
  const name = mascotName(ctx.look, t);
  const total = pools.reduce((sum, p) => sum + p.weight, 0);
  for (let attempt = 0; attempt < 8; attempt++) {
    let r = random() * total;
    const pool = pools.find((p) => (r -= p.weight) < 0) ?? pools[0]!;
    const line = pool.lines[Math.floor(random() * pool.lines.length)]!.replaceAll('{name}', name);
    if (line !== previous) return line;
  }
  return pools[0]!.lines[0]!.replaceAll('{name}', name);
}
