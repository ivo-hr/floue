import { describe, expect, it } from 'vitest';
import { localeWeekStart, resolveWeekStart } from './weekStart';

describe('week start', () => {
  it('follows regional conventions', () => {
    expect(localeWeekStart('en-US')).toBe(0);
    expect(localeWeekStart('es-ES')).toBe(1);
    expect(localeWeekStart('en-GB')).toBe(1);
  });

  it('respects an explicit preference', () => {
    expect(resolveWeekStart('sunday', 'es', ['es-ES'])).toBe(0);
    expect(resolveWeekStart('monday', 'en', ['en-US'])).toBe(1);
    expect(resolveWeekStart('locale', 'es', ['en-US', 'es-ES'])).toBe(1);
  });
});
