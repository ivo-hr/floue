import type { Locale, Preferences } from './types';

/** 0 = Sunday, 1 = Monday. */
export type WeekStartDay = 0 | 1;

interface LocaleWithWeekInfo {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
}

/** First day of week for a BCP-47 tag, using Intl week info where the browser has it. */
export function localeWeekStart(tag: string): WeekStartDay {
  try {
    const loc = new Intl.Locale(tag) as Intl.Locale & LocaleWithWeekInfo;
    const info = loc.getWeekInfo?.() ?? loc.weekInfo;
    if (info) return info.firstDay === 7 ? 0 : 1;
  } catch {
    /* fall through */
  }
  // Fallback: Sunday for US/CA/MX-style regions, Monday elsewhere.
  return /-(US|CA|MX|BR|JP|PH|IL)\b/i.test(tag) ? 0 : 1;
}

export function resolveWeekStart(
  pref: Preferences['weekStart'],
  appLocale: Locale,
  browserTags: readonly string[] = typeof navigator !== 'undefined' ? navigator.languages ?? [] : [],
): WeekStartDay {
  if (pref === 'monday') return 1;
  if (pref === 'sunday') return 0;
  // Prefer a browser tag of the same language (it carries the region).
  const tag = browserTags.find((t) => t.toLowerCase().startsWith(appLocale)) ?? appLocale;
  return localeWeekStart(tag);
}
