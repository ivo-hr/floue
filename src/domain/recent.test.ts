import { describe, expect, it } from 'vitest';
import type { DailyLog } from './types';
import { BBT_LIMITS, defaultTempUnit, knownMedications, recentSymptoms, stepValue } from './recent';

const log = (date: string, patch: Partial<DailyLog>): DailyLog => ({ date, updatedAt: 0, rev: 1, ...patch });

describe('recent symptoms', () => {
  const logs = [
    log('2026-11-01', { physical: ['cramps', 'bloating'], mood: ['calm'] }),
    log('2026-11-02', { physical: ['cramps'], customSymptoms: ['c1'] }),
    log('2026-11-20', { physical: ['headache'], customSymptoms: ['c1', 'gone'] }),
    log('2026-01-01', { physical: ['acne'] }), // outside the window
  ];

  it('ranks by frequency, then recency, within the window', () => {
    expect(recentSymptoms(logs, '2026-11-27', 3)).toEqual([
      { kind: 'custom', id: 'c1' }, // 2×, most recent on the 20th
      { kind: 'physical', id: 'cramps' }, // 2×
      { kind: 'physical', id: 'headache' },
    ]);
    expect(recentSymptoms(logs, '2026-11-27').some((i) => i.id === 'acne')).toBe(false);
  });

  it('skips archived custom symptoms', () => {
    const r = recentSymptoms(logs, '2026-11-27', 10, new Set(['c1']));
    expect(r.some((i) => i.id === 'gone')).toBe(false);
  });
});

describe('inputs', () => {
  it('remembers medication names, most recent first', () => {
    expect(
      knownMedications([
        log('2026-11-01', { medication: ['Ibuprofen'] }),
        log('2026-11-05', { medication: ['Iron', 'Ibuprofen '] }),
        log('2026-11-03', { medication: ['Vitamin D'] }),
      ]),
    ).toEqual(['Ibuprofen', 'Iron', 'Vitamin D']); // tie on 11-05 keeps first-seen order
  });

  it('defaults to Fahrenheit only where it is customary', () => {
    expect(defaultTempUnit(['en-US'])).toBe('F');
    expect(defaultTempUnit(['es-ES'])).toBe('C');
    expect(defaultTempUnit(['en-GB'])).toBe('C');
  });

  it('steps and clamps without float noise', () => {
    expect(stepValue(36.5, 0.05, BBT_LIMITS.C)).toBe(36.55);
    expect(stepValue(39.99, 0.05, BBT_LIMITS.C)).toBe(40);
    expect(stepValue(0.2, -0.5, { min: 0, max: 16 })).toBe(0);
  });
});
