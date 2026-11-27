import { addDays, toLocalDate, type IsoDate } from '../domain/dates';
import type { CurrentCycle, Predictions } from '../domain/engine';
import type { NotifyKind } from './messages';

/** The five switches in Settings. "ovulation" covers both fertile-window and ovulation-day alerts. */
export interface NotifyTypes {
  prePeriod: boolean;
  period: boolean;
  late: boolean;
  ovulation: boolean;
  streak: boolean;
}

export const DEFAULT_TYPES: NotifyTypes = {
  prePeriod: true,
  period: true,
  late: true,
  ovulation: true,
  streak: true,
};

/** Alerts are delivered from this local hour. */
export const ALERT_HOUR = 9;
/** How many cycles ahead to schedule (in case the app isn't opened for a while). */
const CYCLES_AHEAD = 2;

export interface ScheduledAlert {
  kind: Exclude<NotifyKind, 'streak'>;
  date: IsoDate;
  /** Local ALERT_HOUR on `date`. */
  at: Date;
}

function at(date: IsoDate): Date {
  const d = toLocalDate(date);
  d.setHours(ALERT_HOUR, 0, 0, 0);
  return d;
}

/**
 * Future cycle alerts for the next couple of cycles. Recomputed whenever the
 * model changes: logging a period start moves (or removes) pending alerts.
 */
export function computeSchedule(
  predictions: Predictions | null,
  current: CurrentCycle | null,
  types: NotifyTypes,
  now: Date,
): ScheduledAlert[] {
  if (!predictions || !current || current.stale) return [];
  const length = Math.max(15, Math.round(predictions.cycleLength.estimate));
  const out: ScheduledAlert[] = [];
  const push = (kind: ScheduledAlert['kind'], date: IsoDate) => {
    const when = at(date);
    if (when.getTime() > now.getTime()) out.push({ kind, date, at: when });
  };
  for (let c = 0; c < CYCLES_AHEAD; c++) {
    const shift = c * length;
    const start = addDays(predictions.nextStart.date, shift);
    if (types.prePeriod) push('prePeriod', addDays(start, -3));
    if (types.period) push('period', start);
    if (types.late) push('late', addDays(start, 3));
    if (types.ovulation) {
      push('fertile', addDays(predictions.fertile.start, shift));
      push('ovulation', addDays(predictions.ovulation.date, shift));
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** Consecutive days with something logged, ending today (0 if nothing today). */
export function loggingStreak(loggedDates: ReadonlySet<IsoDate>, today: IsoDate): number {
  let n = 0;
  while (loggedDates.has(addDays(today, -n))) n++;
  return n;
}

export const STREAK_MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365] as const;

export function isMilestone(streak: number): boolean {
  return (STREAK_MILESTONES as readonly number[]).includes(streak);
}
