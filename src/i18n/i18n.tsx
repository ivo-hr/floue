import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Locale } from '../domain/types';
import { en, type MessageKey } from './en';
import { es } from './es';

export const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, es };

export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function makeTranslator(locale: Locale): Translate {
  const dict = dictionaries[locale];
  return (key, vars) => {
    const template = dict[key] ?? en[key] ?? key;
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, (m, name: string) =>
      name in vars ? String(vars[name]) : m,
    );
  };
}

interface I18nValue {
  locale: Locale;
  /** BCP-47 tag for Intl formatting. */
  intlLocale: string;
  t: Translate;
}

const I18nContext = createContext<I18nValue>({
  locale: 'en',
  intlLocale: 'en',
  t: makeTranslator('en'),
});

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18nValue>(
    () => ({ locale, intlLocale: locale, t: makeTranslator(locale) }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
