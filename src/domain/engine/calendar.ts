import { addDays, compareIso, diffDays, type IsoDate } from '../dates';
import type { DailyLog, PhaseKey } from '../types';
import { isBleeding } from './cycles';
import { LUTEAL_ESTIMATE, POPULATION_PRIOR } from './predict';
import type { CycleModel, DayInfo, OvulationEvidence } from './types';

export const FORECAST_CYCLES = 3;

export interface CalendarDay extends DayInfo {
  /** 0 = past or current cycle; 1..n = nth forecast cycle (fainter as n grows). */
  forecast: number;
  cycleStart: IsoDate;
}

export type CalendarMap = ReadonlyMap<IsoDate, CalendarDay>;

interface CycleShape {
  start: IsoDate;
  length: number;
  periodLength: number;
  /** Estimated ovulation day (absolute date) and half-width of the window. */
  ovulation: IsoDate;
  half: number;
  evidence?: OvulationEvidence;
}

/** Ovulation estimate anchored on the cycle's end, never inside the period. */
export function ovulationFor(
  start: IsoDate,
  length: number,
  periodLength: number,
  luteal: number = LUTEAL_ESTIMATE,
): IsoDate {
  const anchored = addDays(start, length - luteal);
  const earliest = addDays(start, periodLength);
  return compareIso(anchored, earliest) < 0 ? earliest : anchored;
}

function phaseOf(i: number, date: IsoDate, s: CycleShape): PhaseKey {
  if (i < s.periodLength) return 'menstruation';
  const fromOv = diffDays(s.ovulation, date);
  if (Math.abs(fromOv) <= s.half) return 'ovulation';
  return fromOv < 0 ? 'follicular' : 'luteal';
}

function fillCycle(
  out: Map<IsoDate, CalendarDay>,
  shape: CycleShape,
  logsByDate: ReadonlyMap<IsoDate, DailyLog>,
  today: IsoDate,
  forecast: number,
) {
  for (let i = 0; i < shape.length; i++) {
    const date = addDays(shape.start, i);
    const phase = phaseOf(i, date, shape);
    const log = logsByDate.get(date);
    const observed =
      isBleeding(log?.flow) || (log?.flow === 'spotting' && phase === 'menstruation');
    const day: CalendarDay = {
      date,
      dayNumber: i + 1,
      phase: observed ? 'menstruation' : phase,
      source: observed ? 'observed' : 'estimated',
      isToday: date === today,
      isFuture: compareIso(date, today) > 0,
      forecast,
      cycleStart: shape.start,
    };
    if (shape.evidence && day.phase === 'ovulation') day.evidence = shape.evidence;
    out.set(date, day);
  }
}

/**
 * Phase information for every date we can say something about: past cycles
 * (estimated retrospectively from their real length), the current cycle, and
 * `horizon` forecast cycles.
 */
export function buildCalendar(
  model: CycleModel,
  logs: readonly DailyLog[],
  today: IsoDate,
  horizon = FORECAST_CYCLES,
): CalendarMap {
  const out = new Map<IsoDate, CalendarDay>();
  const logsByDate = new Map(logs.map((l) => [l.date, l]));
  const defaultPeriod = model.predictions?.periodLength.estimate ?? POPULATION_PRIOR.periodLength;
  const luteal = model.learned.luteal.estimate;

  for (const c of model.cycles) {
    if (!c.complete || c.length === undefined) continue;
    if (c.excluded) {
      // Implausible length (probably a missed log): show only what was observed.
      for (let i = 0; i < Math.min(c.length, 15); i++) {
        const date = addDays(c.start, i);
        if (!isBleeding(logsByDate.get(date)?.flow)) continue;
        out.set(date, {
          date,
          dayNumber: i + 1,
          phase: 'menstruation',
          source: 'observed',
          isToday: date === today,
          isFuture: false,
          forecast: 0,
          cycleStart: c.start,
        });
      }
      continue;
    }
    const periodLength = c.periodLength ?? defaultPeriod;
    fillCycle(
      out,
      {
        start: c.start,
        length: c.length,
        periodLength,
        ovulation: c.ovulation?.date ?? ovulationFor(c.start, c.length, periodLength, luteal),
        half: c.ovulation ? 1 : 2,
        evidence: c.ovulation,
      },
      logsByDate,
      today,
      0,
    );
  }

  const { current, predictions, timeline } = model;
  if (!current || current.stale || !predictions) return out;

  for (const d of timeline) out.set(d.date, { ...d, forecast: 0, cycleStart: current.start });

  const length = predictions.cycleLength.estimate;
  const periodLength = predictions.periodLength.estimate;
  let start = addDays(current.start, timeline.length);
  for (let k = 1; k <= horizon; k++) {
    fillCycle(
      out,
      {
        start,
        length,
        periodLength,
        ovulation: ovulationFor(start, length, periodLength, luteal),
        half: predictions.confidence === 'low' ? 3 : 2,
      },
      logsByDate,
      today,
      k,
    );
    start = addDays(start, length);
  }
  return out;
}

/** Past complete cycles, newest first, with their days (for mini flowers). */
export function pastCycleDays(calendar: CalendarMap, model: CycleModel): {
  start: IsoDate;
  length: number;
  excluded?: string;
  days: CalendarDay[];
}[] {
  return model.cycles
    .filter((c) => c.complete && c.length !== undefined)
    .map((c) => {
      const days: CalendarDay[] = [];
      for (let i = 0; i < c.length!; i++) {
        const date = addDays(c.start, i);
        days.push(
          calendar.get(date) ?? {
            date,
            dayNumber: i + 1,
            phase: 'late',
            source: 'estimated',
            isToday: false,
            isFuture: false,
            forecast: 0,
            cycleStart: c.start,
          },
        );
      }
      return { start: c.start, length: c.length!, excluded: c.excluded, days };
    })
    .reverse();
}
