import { describe, expect, it } from 'vitest';
import type { CurrentCycle, Predictions } from '../domain/engine';
import { ALL_MESSAGES, notificationFor, type NotifyKind } from './messages';
import { computeSchedule, DEFAULT_TYPES, isMilestone, loggingStreak } from './schedule';

const predictions = {
  cycleLength: { estimate: 28, spread: 2, source: 'personal' },
  nextStart: { date: '2026-12-20', earliest: '2026-12-18', latest: '2026-12-22' },
  periodLength: { estimate: 5, source: 'personal' },
  ovulation: { date: '2026-12-06', start: '2026-12-05', end: '2026-12-07' },
  fertile: { start: '2026-12-01', end: '2026-12-07' },
  confidence: 'high',
  basedOnCycles: 6,
} as Predictions;
const current = { start: '2026-11-22', dayNumber: 6, phase: 'follicular', isLate: false, daysLate: 0, stale: false } as CurrentCycle;

describe('notification schedule', () => {
  const now = new Date(2026, 10, 27, 12); // Nov 27, noon

  it('schedules the five kinds at 9:00 local, for two cycles', () => {
    const items = computeSchedule(predictions, current, DEFAULT_TYPES, now);
    const first = items.slice(0, 5).map((i) => [i.kind, i.date]);
    expect(first).toEqual([
      ['fertile', '2026-12-01'],
      ['ovulation', '2026-12-06'],
      ['prePeriod', '2026-12-17'],
      ['period', '2026-12-20'],
      ['late', '2026-12-23'],
    ]);
    expect(items).toHaveLength(10);
    expect(items[0]!.at.getHours()).toBe(9);
    expect(items.find((i) => i.kind === 'period' && i.date === '2027-01-17')).toBeDefined();
  });

  it('respects the switches and never schedules the past', () => {
    const items = computeSchedule(predictions, current, { ...DEFAULT_TYPES, ovulation: false, late: false }, now);
    expect(items.map((i) => i.kind)).not.toContain('fertile');
    expect(items.map((i) => i.kind)).not.toContain('late');
    const later = computeSchedule(predictions, current, DEFAULT_TYPES, new Date(2026, 11, 20, 10));
    expect(later.find((i) => i.date === '2026-12-20')).toBeUndefined(); // 9:00 already passed
  });

  it('schedules nothing without a usable prediction', () => {
    expect(computeSchedule(null, current, DEFAULT_TYPES, now)).toEqual([]);
    expect(computeSchedule(predictions, { ...current, stale: true }, DEFAULT_TYPES, now)).toEqual([]);
  });

  it('counts logging streaks ending today', () => {
    const dates = new Set(['2026-11-25', '2026-11-26', '2026-11-27', '2026-11-20']);
    expect(loggingStreak(dates, '2026-11-27')).toBe(3);
    expect(loggingStreak(dates, '2026-11-28')).toBe(0);
    expect(isMilestone(3)).toBe(true);
    expect(isMilestone(4)).toBe(false);
  });
});

describe('notification messages', () => {
  const kinds: NotifyKind[] = ['prePeriod', 'period', 'late', 'fertile', 'ovulation', 'streak'];

  it('has several lines per kind and language, each from the garden friend', () => {
    for (const locale of ['en', 'es'] as const) {
      for (const kind of kinds) {
        const pool = ALL_MESSAGES[locale][kind];
        expect(pool.length).toBeGreaterThanOrEqual(3);
        for (const line of pool) expect(line).toContain('{name}');
        if (kind === 'streak') for (const line of pool) expect(line).toContain('{days}');
      }
    }
  });

  it('labels fertility alerts as estimates, and fertile-window ones as not contraception', () => {
    for (const line of ALL_MESSAGES.en.fertile) expect(line).toMatch(/estimate.*not contraception/i);
    for (const line of ALL_MESSAGES.es.fertile) expect(line).toMatch(/estimaci.*no (es )?un anticonceptivo/i);
    for (const line of ALL_MESSAGES.en.ovulation) expect(line).toMatch(/estimate/i);
    for (const line of ALL_MESSAGES.es.ovulation) expect(line).toMatch(/estima/i);
  });

  it('cycles between options and fills in the friend', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++)
      seen.add(notificationFor('period', { locale: 'en', name: 'Pip', kind: 'frog' }).body);
    expect(seen.size).toBeGreaterThan(1);
    const n = notificationFor('streak', { locale: 'es', name: 'Lola', kind: 'bee', days: 7, random: () => 0 });
    expect(n.title).toBe('Lola 🐝');
    expect(n.body).toContain('7');
    expect(n.body).toContain('Lola');
  });
});
