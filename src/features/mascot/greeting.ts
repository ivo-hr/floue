import { faceOf, neckOf, type Locale, type MascotLook, type PhaseKey } from '../../domain/types';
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
  const face = faceOf(look);
  const neck = neckOf(look);
  if (look.headwear) keys.push(look.headwear);
  if (face) keys.push(face);
  if (neck) keys.push(neck);
  return keys;
}

export interface GreetingContext {
  phase: PhaseKey;
  now: Date;
  look: MascotLook;
  /** Favourite lines (as written in the bank, with {name}). */
  favourites?: readonly string[];
}

/** A favourite line is this many times as likely as it would otherwise be. */
export const FAVOURITE_BOOST = 2;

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

export interface GreetingLine {
  /** The line as written in the bank, with {name}: what favourites store. */
  template: string;
  /** The line as shown, with the friend's name filled in. */
  text: string;
}

/**
 * Picks a line for the context, never repeating `previous` (shown text) when
 * another line fits. Each line gets its group's weight shared out evenly;
 * favourites count FAVOURITE_BOOST times. Favourites only ever compete within
 * groups that fit right now (outfit, time of day, phase…). `random` is
 * injectable for tests.
 */
export function pickGreetingLine(
  locale: Locale,
  ctx: GreetingContext,
  t: Translate,
  previous?: string,
  random: () => number = Math.random,
): GreetingLine {
  const pools = greetingPools(GREETING_BANKS[locale], ctx);
  const name = mascotName(ctx.look, t);
  const favourites = new Set(ctx.favourites);
  const candidates = pools.flatMap((p) =>
    p.lines.map((template) => ({
      template,
      weight: (p.weight / p.lines.length) * (favourites.has(template) ? FAVOURITE_BOOST : 1),
    })),
  );
  const total = candidates.reduce((sum, c) => sum + c.weight, 0);
  const fill = (template: string): GreetingLine => ({ template, text: template.replaceAll('{name}', name) });
  for (let attempt = 0; attempt < 8; attempt++) {
    let r = random() * total;
    const pick = candidates.find((c) => (r -= c.weight) < 0) ?? candidates[candidates.length - 1]!;
    const line = fill(pick.template);
    if (line.text !== previous) return line;
  }
  return fill(candidates[0]!.template);
}

/** Like pickGreetingLine, but only the text. */
export function pickGreeting(
  locale: Locale,
  ctx: GreetingContext,
  t: Translate,
  previous?: string,
  random: () => number = Math.random,
): string {
  return pickGreetingLine(locale, ctx, t, previous, random).text;
}
