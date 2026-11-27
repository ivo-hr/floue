import { describe, expect, it } from 'vitest';
import { addDays, type IsoDate } from '../dates';
import type { CycleEvent, DailyLog, Flow } from '../types';
import { buildCycles, detectPeriodStarts, runEngine } from './index';
import { median, weightedMedian } from './stats';

const log = (date: IsoDate, flow: Flow): DailyLog => ({ date, flow, updatedAt: 0, rev: 1 });
const event = (date: IsoDate, source: CycleEvent['source'] = 'user'): CycleEvent => ({
  id: date,
  type: 'period_start',
  date,
  source,
  updatedAt: 0,
  rev: 1,
});

/** Bleeding logs for periods starting at each date. */
function periods(starts: IsoDate[], len = 5): DailyLog[] {
  return starts.flatMap((s) => Array.from({ length: len }, (_, i) => log(addDays(s, i), 'medium')));
}

/** Consecutive starts with the given cycle lengths. */
function startsFrom(first: IsoDate, lengths: number[]): IsoDate[] {
  const out = [first];
  for (const l of lengths) out.push(addDays(out[out.length - 1]!, l));
  return out;
}

describe('statistics helpers', () => {
  it('median', () => {
    expect(median([30, 26, 28])).toBe(28);
    expect(median([26, 28, 30, 32])).toBe(29);
    expect(median([])).toBeUndefined();
  });

  it('weighted median favours recent cycles', () => {
    // Older cycles were 26; the 3 most recent are 33.
    expect(weightedMedian([26, 26, 26, 26, 33, 33, 33])).toBe(33);
    expect(median([26, 26, 26, 26, 33, 33, 33])).toBe(26);
  });
});

describe('period start detection', () => {
  it('derives starts from bleeding after a gap; spotting alone never starts a period', () => {
    const logs = [
      ...periods(['2026-09-01', '2026-09-30']),
      log('2026-09-15', 'spotting'),
    ];
    expect(detectPeriodStarts(logs, [])).toEqual(['2026-09-01', '2026-09-30']);
  });

  it('explicit starts win over nearby derived starts', () => {
    const logs = periods(['2026-10-02']);
    expect(detectPeriodStarts(logs, [event('2026-10-01', 'onboarding')])).toEqual(['2026-10-01']);
  });

  it('an explicit start with no logged bleeding does not create a phantom start a few days later', () => {
    const logs = [log('2026-10-07', 'light')];
    expect(detectPeriodStarts(logs, [event('2026-10-01')])).toEqual(['2026-10-01']);
  });

  it('flags implausible cycle lengths but keeps them as history', () => {
    const cycles = buildCycles(['2026-01-01', '2026-01-10', '2026-02-08'], []);
    expect(cycles[0]!.excluded).toBe('too_short');
    expect(cycles[1]!.excluded).toBeUndefined();
    expect(cycles[2]!.complete).toBe(false);
  });
});

describe('runEngine', () => {
  it('returns no current cycle without any data (no fabricated precision)', () => {
    const m = runEngine({ logs: [], events: [], today: '2026-11-27' });
    expect(m.current).toBeNull();
    expect(m.predictions).toBeNull();
    expect(m.timeline).toEqual([]);
  });

  it('onboarding only: uses the hint as a weak prior with low confidence', () => {
    const m = runEngine({
      logs: [],
      events: [event('2026-11-12', 'onboarding')],
      hint: { min: 30, max: 34 },
      today: '2026-11-27',
    });
    expect(m.current?.dayNumber).toBe(16);
    expect(m.predictions?.cycleLength).toEqual({ estimate: 32, spread: 2, source: 'hint' });
    expect(m.predictions?.confidence).toBe('low');
    expect(m.predictions?.nextStart.date).toBe('2026-12-14');
    expect(m.timeline).toHaveLength(32);
  });

  it('no history and no hint: population prior is wide and low confidence', () => {
    const m = runEngine({ logs: [], events: [event('2026-11-12')], today: '2026-11-27' });
    expect(m.predictions?.cycleLength.source).toBe('population');
    expect(m.predictions?.cycleLength.spread).toBe(7);
    expect(m.predictions?.confidence).toBe('low');
  });

  it('learns a long personal cycle instead of assuming 28 days', () => {
    const starts = startsFrom('2026-01-01', [35, 36, 35, 34, 35, 35, 36]);
    const today = addDays(starts[starts.length - 1]!, 3);
    const m = runEngine({ logs: periods(starts), events: [], today });
    expect(m.stats.count).toBe(7);
    expect(m.predictions?.cycleLength.estimate).toBe(35);
    expect(m.predictions?.confidence).toBe('high');
    // Ovulation is estimated from the next period, not fixed at day 14.
    const ovDay = m.timeline.find((d) => d.date === m.predictions!.ovulation.date)!.dayNumber;
    expect(ovDay).toBe(22);
  });

  it('handles short cycles', () => {
    const starts = startsFrom('2026-03-01', [22, 23, 22, 22]);
    const m = runEngine({ logs: periods(starts, 4), events: [], today: addDays(starts[4]!, 1) });
    expect(m.predictions?.cycleLength.estimate).toBe(22);
    expect(m.predictions?.periodLength).toEqual({ estimate: 4, source: 'personal' });
    const phases = new Set(m.timeline.map((d) => d.phase));
    expect(phases).toEqual(new Set(['menstruation', 'follicular', 'ovulation', 'luteal']));
  });

  it('irregular cycles widen uncertainty and lower confidence', () => {
    const starts = startsFrom('2026-01-01', [24, 38, 29, 45, 27, 33]);
    const m = runEngine({ logs: periods(starts), events: [], today: addDays(starts[6]!, 2) });
    expect(m.predictions!.cycleLength.spread).toBeGreaterThan(4);
    expect(m.predictions!.confidence).toBe('low');
  });

  it('adapts when cycle length changes', () => {
    const starts = startsFrom('2025-06-01', [27, 27, 28, 27, 32, 32, 33, 32]);
    const m = runEngine({ logs: periods(starts), events: [], today: addDays(starts[8]!, 1) });
    expect(m.predictions!.cycleLength.estimate).toBeGreaterThanOrEqual(32);
    expect(m.stats.trend).toBeGreaterThan(0);
  });

  it('marks late days and extends the timeline', () => {
    const m = runEngine({
      logs: [],
      events: [event('2026-10-20')],
      hint: { min: 28, max: 30 },
      today: '2026-11-22', // day 34, estimate 29
    });
    expect(m.current).toMatchObject({ dayNumber: 34, isLate: true, daysLate: 5, phase: 'late' });
    expect(m.timeline).toHaveLength(34);
    expect(m.timeline.filter((d) => d.phase === 'late')).toHaveLength(5);
  });

  it('distinguishes observed from estimated days', () => {
    const m = runEngine({
      logs: [log('2026-11-20', 'heavy'), log('2026-11-21', 'medium')],
      events: [],
      today: '2026-11-21',
    });
    const [d1, d2, d3] = m.timeline;
    expect(d1).toMatchObject({ phase: 'menstruation', source: 'observed' });
    expect(d2).toMatchObject({ phase: 'menstruation', source: 'observed', isToday: true });
    expect(d3).toMatchObject({ phase: 'menstruation', source: 'estimated', isFuture: true });
  });

  it('ends the period early when "no flow" is logged', () => {
    const m = runEngine({
      logs: [log('2026-11-20', 'heavy'), log('2026-11-21', 'light'), log('2026-11-22', 'none')],
      events: [],
      today: '2026-11-22',
    });
    expect(m.timeline[2]!.phase).toBe('follicular');
  });

  it('is deterministic and hash-stable', () => {
    const input = { logs: periods(['2026-10-01', '2026-10-30']), events: [], today: '2026-11-05' };
    const a = runEngine(input, 1);
    const b = runEngine(input, 1);
    expect(a).toEqual(b);
    const c = runEngine({ ...input, today: '2026-11-06' }, 1);
    expect(c.inputHash).not.toBe(a.inputHash);
  });

  it('stops drawing a current cycle when the last start is very old', () => {
    const m = runEngine({ logs: [], events: [event('2026-01-01')], today: '2026-11-27' });
    expect(m.current?.stale).toBe(true);
    expect(m.timeline).toEqual([]);
  });
});
