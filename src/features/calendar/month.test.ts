import { describe, expect, it } from 'vitest';
import { daysInMonth, monthGrid, shiftMonth, weekdayOrder } from './month';

describe('month grid', () => {
  it('pads November 2026 correctly for Monday and Sunday starts', () => {
    // 1 Nov 2026 is a Sunday.
    const mon = monthGrid({ year: 2026, month: 11 }, 1);
    expect(mon.slice(0, 7)).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(mon.length % 7).toBe(0);
    const sun = monthGrid({ year: 2026, month: 11 }, 0);
    expect(sun[0]).toBe('2026-11-01');
  });

  it('handles leap years and month shifts', () => {
    expect(daysInMonth({ year: 2028, month: 2 })).toBe(29);
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });

  it('orders weekdays', () => {
    expect(weekdayOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });
});
