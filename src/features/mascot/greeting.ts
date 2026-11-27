import { toDayNumber, type IsoDate } from '../../domain/dates';
import type { MascotLook, PhaseKey } from '../../domain/types';
import type { MessageKey } from '../../i18n/en';
import type { Translate } from '../../i18n/i18n';

export const GREETINGS_PER_PHASE = 3;

/** The mascot's display name: custom name or the localized species. */
export function mascotName(look: MascotLook, t: Translate): string {
  return look.name?.trim() || t(`mascot.${look.kind}`);
}

/**
 * A gentle line that changes daily. Its mood follows the phase, but it never
 * names the phase or gives health advice.
 */
export function greetingFor(phase: PhaseKey, date: IsoDate, look: MascotLook, t: Translate): string {
  const i = ((toDayNumber(date) % GREETINGS_PER_PHASE) + GREETINGS_PER_PHASE) % GREETINGS_PER_PHASE;
  return t(`greeting.${phase}.${i}` as MessageKey, { name: mascotName(look, t) });
}
