import { describe, expect, it } from 'vitest';
import { addDays, type IsoDate } from '../dates';
import type { DailyLog } from '../types';
import { detectBbtShift, ovulationEvidence, toCelsius } from './evidence';

const start = '2026-10-01';
const temps = (values: (number | null)[], unit: 'C' | 'F' = 'C', from: IsoDate = start): DailyLog[] =>
  values.flatMap((v, i) =>
    v === null ? [] : [{ date: addDays(from, i), bbt: { value: v, unit }, updatedAt: 0, rev: 1 }],
  );
const lh = (date: IsoDate): DailyLog => ({ date, lhTest: 'positive', updatedAt: 0, rev: 1 });

// Low phase ~36.4, shift on index 14 (2026-10-15).
const curve: (number | null)[] = [36.4, 36.5, 36.3, 36.4, 36.45, 36.4, 36.35, 36.4, 36.5, 36.4, 36.45, 36.4, 36.5, 36.4, 36.6, 36.65, 36.75, 36.8, 36.8];

describe('BBT 3-over-6', () => {
  it('detects the first day of a sustained rise', () => {
    expect(detectBbtShift(temps(curve), start, '2026-10-28')).toBe('2026-10-15');
  });

  it('requires the third high to be ≥0.2 °C above the coverline', () => {
    const weak = [...curve.slice(0, 14), 36.55, 36.6, 36.65, 36.6];
    expect(detectBbtShift(temps(weak), start, '2026-10-28')).toBeUndefined();
  });

  it('gaps in the 6+3 window break the rule', () => {
    const gappy = [...curve];
    gappy[11] = null;
    gappy[15] = null;
    expect(detectBbtShift(temps(gappy), start, '2026-10-28')).toBeUndefined();
  });

  it('works in Fahrenheit', () => {
    const f = curve.map((c) => Math.round(((c! * 9) / 5 + 32) * 10) / 10);
    expect(detectBbtShift(temps(f, 'F'), start, '2026-10-28')).toBe('2026-10-15');
    expect(toCelsius({ value: 98.6, unit: 'F' })).toBeCloseTo(37);
  });
});

describe('ovulation evidence', () => {
  it('LH positive → ovulation estimated the day after', () => {
    expect(ovulationEvidence([lh('2026-10-13')], start, '2026-10-30')).toEqual({
      date: '2026-10-14',
      sources: ['lh'],
      lhDate: '2026-10-13',
    });
  });

  it('ignores LH positives in the first days of the cycle', () => {
    expect(ovulationEvidence([lh('2026-10-03')], start, '2026-10-30')).toBeUndefined();
  });

  it('BBT shift → ovulation estimated the day before the rise', () => {
    expect(ovulationEvidence(temps(curve), start, '2026-10-30')?.date).toBe('2026-10-14');
  });

  it('agreeing LH and BBT are combined', () => {
    const e = ovulationEvidence([...temps(curve), lh('2026-10-12')], start, '2026-10-30');
    expect(e).toMatchObject({ date: '2026-10-13', sources: ['lh', 'bbt'] });
    expect(e?.conflict).toBeUndefined();
  });

  it('conflicting signals prefer the temperature shift and are flagged', () => {
    const e = ovulationEvidence([...temps(curve), lh('2026-10-06')], start, '2026-10-30');
    expect(e).toMatchObject({ date: '2026-10-14', conflict: true });
  });
});
