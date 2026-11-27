import { describe, expect, it } from 'vitest';
import { addDays, type IsoDate } from './dates';
import { runEngine } from './engine';
import { changesOverTime, cycleHistory, cycleSummary, symptomPatterns } from './insights';
import type { DailyLog } from './types';

const log = (date: IsoDate, patch: Partial<DailyLog>): DailyLog => ({ date, updatedAt: 0, rev: 1, ...patch });

function build(lengths: number[], perCycle?: (start: IsoDate, next: IsoDate, i: number) => DailyLog[], periodLen = 4) {
  const starts: IsoDate[] = ['2025-06-01'];
  for (const l of lengths) starts.push(addDays(starts[starts.length - 1]!, l));
  const byDate = new Map<string, DailyLog>();
  const put = (l: DailyLog) => byDate.set(l.date, { ...byDate.get(l.date), ...l, updatedAt: 0, rev: 1 } as DailyLog);
  starts.forEach((s, i) => {
    for (let d = 0; d < periodLen; d++) put(log(addDays(s, d), { flow: 'medium' }));
    if (perCycle && starts[i + 1]) perCycle(s, starts[i + 1]!, i).forEach(put);
  });
  const logs = [...byDate.values()];
  const model = runEngine({ logs, events: [], today: addDays(starts[starts.length - 1]!, 2) });
  return { model, logs };
}

describe('summary and history', () => {
  it('describes consistency with robust spread', () => {
    const { model } = build([29, 30, 29, 30, 45, 29]);
    const s = cycleSummary(model);
    expect(s).toMatchObject({ count: 6, min: 29, max: 45, variability: 'consistent', periodLength: 4 });
    expect(cycleSummary(build([24, 33, 27, 38, 30]).model).variability).toBe('variable');
  });

  it('lists complete cycles, flagging unusual ones', () => {
    const { model } = build([30, 95, 30]);
    const h = cycleHistory(model);
    expect(h.map((b) => b.length)).toEqual([30, 95, 30]);
    expect(h[1]!.excluded).toBe(true);
  });
});

describe('symptom patterns', () => {
  it('finds headaches in the days before the period, with counts', () => {
    const { model, logs } = build([30, 30, 30, 30, 30], (_s, next, i) =>
      i === 2 ? [log(addDays(next, -10), { mood: ['calm'] })] : [log(addDays(next, -2), { physical: ['headache'] })],
    );
    const p = symptomPatterns(model, logs);
    expect(p[0]).toMatchObject({ item: { kind: 'physical', id: 'headache' }, when: 'beforePeriod', count: 4, of: 5, range: [2, 2] });
  });

  it('cramps at the start of the period', () => {
    const { model, logs } = build([28, 28, 28], (s) => [log(s, { physical: ['cramps'] }), log(addDays(s, 1), { physical: ['cramps'] })]);
    expect(symptomPatterns(model, logs)[0]).toMatchObject({ when: 'periodStart', count: 3, of: 3, range: [1, 2] });
  });

  it('untracked cycles do not count as "no symptom" and too few cycles give nothing', () => {
    const { model, logs } = build([30, 30, 30, 30, 30], (_s, next, i) =>
      i < 3 ? [log(addDays(next, -1), { physical: ['acne'] })] : [],
    );
    // 3 tracked cycles, all with acne → pattern 3/3, the 2 untracked cycles are ignored.
    expect(symptomPatterns(model, logs)[0]).toMatchObject({ count: 3, of: 3 });
    const few = build([30, 30], (_s, next) => [log(addDays(next, -1), { physical: ['acne'] })]);
    expect(symptomPatterns(few.model, few.logs)).toEqual([]);
  });

  it('requires the pattern in at least 60% of tracked cycles', () => {
    const { model, logs } = build([30, 30, 30, 30, 30], (_s, next, i) =>
      [log(addDays(next, -8), { mood: ['happy'] }), ...(i < 2 ? [log(addDays(next, -1), { physical: ['bloating'] })] : [])],
    );
    expect(symptomPatterns(model, logs).some((p) => p.item.id === 'bloating')).toBe(false);
  });
});

describe('changes over time', () => {
  it('notices longer recent cycles and more frequent pain', () => {
    const { model, logs } = build([28, 28, 28, 28, 33, 33, 34], (s, _n, i) =>
      i >= 4 ? [log(addDays(s, 1), { physical: ['cramps'] })] : [log(addDays(s, 10), { mood: ['calm'] })],
    );
    const c = changesOverTime(model, logs);
    expect(c).toContainEqual({ kind: 'cycleLength', direction: 'longer', recent: 33, before: 28 });
    expect(c.find((x) => x.kind === 'pain')).toMatchObject({ direction: 'more' });
  });

  it('stays quiet without enough history or real change', () => {
    expect(changesOverTime(build([28, 29, 28]).model, [])).toEqual([]);
    expect(changesOverTime(build([28, 29, 28, 29, 28, 29]).model, [])).toEqual([]);
  });
});
