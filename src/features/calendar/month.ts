import { fromDayNumber, toDayNumber, weekday, type IsoDate } from '../../domain/dates';
import type { WeekStartDay } from '../../domain/weekStart';

export interface YearMonth {
  year: number;
  /** 1–12 */
  month: number;
}

export function yearMonthOf(date: IsoDate): YearMonth {
  return { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) };
}

export function shiftMonth({ year, month }: YearMonth, delta: number): YearMonth {
  const idx = year * 12 + (month - 1) + delta;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

export function firstOfMonth({ year, month }: YearMonth): IsoDate {
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export function daysInMonth({ year, month }: YearMonth): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Cells for a month grid: leading/trailing nulls pad to whole weeks. */
export function monthGrid(ym: YearMonth, weekStart: WeekStartDay): (IsoDate | null)[] {
  const first = firstOfMonth(ym);
  const lead = (weekday(first) - weekStart + 7) % 7;
  const n = daysInMonth(ym);
  const start = toDayNumber(first);
  const cells: (IsoDate | null)[] = Array.from({ length: lead }, () => null);
  for (let i = 0; i < n; i++) cells.push(fromDayNumber(start + i));
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Weekday indexes (0 = Sunday) in display order. */
export function weekdayOrder(weekStart: WeekStartDay): number[] {
  return Array.from({ length: 7 }, (_, i) => (i + weekStart) % 7);
}
