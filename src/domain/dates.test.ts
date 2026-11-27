import { describe, expect, it } from 'vitest';
import { addDays, dateRange, diffDays, isIsoDate, todayIso, weekday } from './dates';

describe('dates', () => {
  it('validates ISO dates including leap years', () => {
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2025-02-29')).toBe(false);
    expect(isIsoDate('2025-13-01')).toBe(false);
    expect(isIsoDate('25-01-01')).toBe(false);
  });

  it('adds days across month, year and DST boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); // EU DST change
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('computes differences and ranges', () => {
    expect(diffDays('2026-10-30', '2026-11-27')).toBe(28);
    expect(dateRange('2026-11-29', '2026-12-02')).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ]);
  });

  it('knows weekdays', () => {
    expect(weekday('2026-11-27')).toBe(5); // Friday
    expect(weekday('1969-12-28')).toBe(0); // Sunday, before epoch
  });

  it('uses the local calendar for today', () => {
    expect(todayIso(new Date(2026, 10, 27, 23, 59))).toBe('2026-11-27');
  });
});
