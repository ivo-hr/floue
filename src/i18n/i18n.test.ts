import { describe, expect, it } from 'vitest';
import { en } from './en';
import { es } from './es';
import { makeTranslator } from './i18n';

describe('i18n', () => {
  it('Spanish has exactly the same keys as English, none empty', () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
    for (const v of Object.values(es)) expect(v.trim()).not.toBe('');
  });

  it('placeholders match between languages', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(ph(es[key]), key).toEqual(ph(en[key]));
    }
  });

  it('interpolates variables', () => {
    expect(makeTranslator('es')('today.cycleDay', { day: 3 })).toBe('Día 3');
  });
});
