import { describe, expect, it } from 'vitest';
import { addDays, type IsoDate } from '../dates';
import type { DailyLog } from '../types';
import { runEngine } from './index';
import { buildCalendar, ovulationFor, pastCycleDays } from './calendar';

const bleed = (start: IsoDate, len = 4): DailyLog[] =>
  Array.from({ length: len }, (_, i) => ({
    date: addDays(start, i),
    flow: 'medium' as const,
    updatedAt: 0,
    rev: 1,
  }));

const logs = [...bleed('2026-08-01'), ...bleed('2026-08-31'), ...bleed('2026-10-02'), ...bleed('2026-11-01')];
const today = '2026-11-10';
const model = runEngine({ logs, events: [], today });
const cal = buildCalendar(model, logs, today);

describe('buildCalendar', () => {
  it('estimates past cycles retrospectively from their real length', () => {
    // Cycle 2026-08-31 → 2026-10-02 is 32 days: ovulation ≈ day 32 − 14 = day 19.
    expect(ovulationFor('2026-08-31', 32, 4)).toBe('2026-09-18');
    expect(cal.get('2026-09-18')).toMatchObject({ phase: 'ovulation', forecast: 0, dayNumber: 19 });
    expect(cal.get('2026-09-01')).toMatchObject({ phase: 'menstruation', source: 'observed' });
    expect(cal.get('2026-09-10')).toMatchObject({ phase: 'follicular', source: 'estimated' });
    expect(cal.get('2026-09-28')).toMatchObject({ phase: 'luteal' });
  });

  it('includes the current cycle and marks today', () => {
    expect(cal.get(today)).toMatchObject({ isToday: true, forecast: 0, cycleStart: '2026-11-01' });
  });

  it('forecasts three cycles ahead with increasing forecast index', () => {
    const len = model.predictions!.cycleLength.estimate;
    const next = model.predictions!.nextStart.date;
    expect(cal.get(next)).toMatchObject({ phase: 'menstruation', forecast: 1, dayNumber: 1 });
    expect(cal.get(addDays(next, len))).toMatchObject({ forecast: 2, dayNumber: 1 });
    expect(cal.get(addDays(next, 2 * len))).toMatchObject({ forecast: 3 });
    expect(cal.get(addDays(next, 3 * len))).toBeUndefined();
  });

  it('says nothing about dates before the first known period', () => {
    expect(cal.get('2026-07-15')).toBeUndefined();
  });

  it('lists past cycles newest first', () => {
    const past = pastCycleDays(cal, model);
    expect(past.map((p) => p.start)).toEqual(['2026-10-02', '2026-08-31', '2026-08-01']);
    expect(past[0]!.days).toHaveLength(30);
  });

  it('forecasts start after the late days when a period is late', () => {
    const late = runEngine({ logs: bleed('2026-10-01'), events: [], hint: { min: 28, max: 30 }, today: '2026-11-05' });
    const c = buildCalendar(late, bleed('2026-10-01'), '2026-11-05');
    expect(c.get('2026-11-05')).toMatchObject({ phase: 'late', forecast: 0 });
    expect(c.get('2026-11-06')).toMatchObject({ phase: 'menstruation', forecast: 1 });
  });
});
