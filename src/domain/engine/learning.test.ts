import { describe, expect, it } from 'vitest';
import { addDays, type IsoDate } from '../dates';
import type { DailyLog } from '../types';
import { buildCalendar } from './calendar';
import { runEngine } from './index';
import { backtest, calibratedSpread, lutealModel } from './learning';

const log = (date: IsoDate, patch: Partial<DailyLog>): DailyLog => ({ date, updatedAt: 0, rev: 1, ...patch });
const bleed = (start: IsoDate, len = 4) =>
  Array.from({ length: len }, (_, i) => log(addDays(start, i), { flow: 'medium' }));

/** Cycles with given lengths; each gets a positive LH test `lutealDays + 1` days before the next start. */
function history(first: IsoDate, lengths: number[], lutealDays?: number) {
  const starts = [first];
  for (const l of lengths) starts.push(addDays(starts[starts.length - 1]!, l));
  const logs = starts.flatMap((s) => bleed(s));
  if (lutealDays !== undefined)
    starts.slice(1).forEach((next) => logs.push(log(addDays(next, -(lutealDays + 1)), { lhTest: 'positive' })));
  return { starts, logs };
}

describe('luteal model', () => {
  it('defaults to the 14-day prior without evidence', () => {
    expect(lutealModel([])).toMatchObject({ estimate: 14, source: 'default' });
  });

  it('shrinks toward 14 while samples are few, then follows the person', () => {
    expect(lutealModel([11]).estimate).toBe(13); // (11 + 28) / 3
    expect(lutealModel([11, 11, 11, 11, 11, 11, 11, 11]).estimate).toBe(12); // (88 + 28) / 10
    expect(lutealModel([11, 11, 11, 11, 11, 11, 11, 11]).spread).toBe(1);
  });
});

describe('personal luteal learning in the engine', () => {
  it('learns an 11-day luteal phase from LH tests and moves the ovulation estimate', () => {
    const { starts, logs } = history('2026-01-01', [30, 30, 30, 30, 30, 30, 30, 30], 11);
    const today = addDays(starts[8]!, 2);
    const m = runEngine({ logs, events: [], today });
    expect(m.learned.luteal).toMatchObject({ samples: 8, estimate: 12, source: 'personal' });
    // Calendar-mode ovulation estimate: next start − 12 (not − 14).
    expect(m.predictions!.ovulation.date).toBe(addDays(m.predictions!.nextStart.date, -12));
    // Past cycles are drawn with their own evidence-backed windows (±1 day).
    const cal = buildCalendar(m, logs, today);
    const ovDay = m.cycles[2]!.ovulation!.date;
    expect(cal.get(ovDay)).toMatchObject({ phase: 'ovulation' });
    expect(cal.get(ovDay)?.evidence?.sources).toEqual(['lh']);
    expect(cal.get(addDays(ovDay, 2))?.phase).toBe('luteal');
  });

  it('becomes predictive mid-cycle once the current cycle has evidence', () => {
    const { starts, logs } = history('2026-01-01', [30, 30, 30, 30], 11);
    const cur = starts[4]!;
    logs.push(log(addDays(cur, 20), { lhTest: 'positive' })); // a later-than-usual surge
    const today = addDays(cur, 21);
    const m = runEngine({ logs, events: [], today });
    const p = m.predictions!;
    expect(p.cycleLength.source).toBe('evidence');
    expect(p.ovulation.date).toBe(addDays(cur, 21));
    // next = ovulation + learned luteal (n=4 → (44+28)/6 = 12)
    expect(p.nextStart.date).toBe(addDays(cur, 21 + 12));
    expect(p.ovulation.end).toBe(addDays(p.ovulation.date, 1)); // narrower window
    const marked = m.timeline.filter((d) => d.evidence);
    expect(marked.length).toBeGreaterThan(0);
    expect(marked.every((d) => d.phase === 'ovulation')).toBe(true);
  });
});

describe('accuracy and calibration', () => {
  it('walk-forward backtest reports recent errors', () => {
    const { logs, starts } = history('2026-01-01', [28, 29, 28, 30, 28]);
    const m = runEngine({ logs, events: [], today: addDays(starts[5]!, 1) });
    expect(m.accuracy.evaluated).toBe(4);
    expect(m.accuracy.recentCount).toBe(3);
    expect(m.accuracy.recentWithin).toBeLessThanOrEqual(2);
  });

  it('widens the range and lowers confidence when past predictions missed', () => {
    const { logs, starts } = history('2025-06-01', [28, 28, 35, 28, 21, 28, 34, 28]);
    const m = runEngine({ logs, events: [], today: addDays(starts[8]!, 1) });
    const acc = backtest(m.cycles);
    expect(calibratedSpread(acc)).toBeGreaterThanOrEqual(6);
    expect(m.predictions!.cycleLength.spread).toBeGreaterThanOrEqual(6);
    expect(m.predictions!.confidence).toBe('low');
  });

  it('BBT readings change the input hash (model recomputes)', () => {
    const base = { logs: bleed('2026-11-01'), events: [], today: '2026-11-20' };
    const a = runEngine(base);
    const b = runEngine({ ...base, logs: [...base.logs, log('2026-11-15', { bbt: { value: 36.6, unit: 'C' } })] });
    expect(a.inputHash).not.toBe(b.inputHash);
  });
});
