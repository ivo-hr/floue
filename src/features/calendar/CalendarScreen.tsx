import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDate, toLocalDate, type IsoDate } from '../../domain/dates';
import { pastCycleDays, type CalendarDay } from '../../domain/engine';
import { moodTint } from '../../domain/moodTint';
import type { PhaseKey, Preferences } from '../../domain/types';
import { repo } from '../../db/repositories';
import { resolveWeekStart } from '../../domain/weekStart';
import type { CycleData } from '../../hooks/data';
import { useI18n } from '../../i18n/i18n';
import { Legend } from '../../components/Legend';
import { GhostButton, GlassCard } from '../../components/ui';
import { DayOverlays, useDaySelection } from '../day/DayOverlays';
import { Flower, petalPaint } from '../flower/Flower';
import { monthGrid, shiftMonth, weekdayOrder, yearMonthOf, type YearMonth } from './month';
import { rangeDates, useGridGestures } from './useGridGestures';

interface Props {
  data: CycleData;
  prefs: Preferences;
  today: IsoDate;
}

export function CalendarScreen({ data, prefs, today }: Props) {
  const { t, intlLocale, locale } = useI18n();
  const selection = useDaySelection();
  const [ym, setYm] = useState<YearMonth>(() => yearMonthOf(today));
  // Which way the last month swipe went, for the slide-in (none for the arrows).
  const [monthDir, setMonthDir] = useState<{ ym: YearMonth; dir: 1 | -1 } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const range = useGridGestures(gridRef, {
    today,
    onMonth: (dir) =>
      setYm((m) => {
        const next = shiftMonth(m, dir);
        setMonthDir({ ym: next, dir });
        return next;
      }),
    onSelect: (dates) => (dates.length === 1 ? selection.edit(dates[0]!) : selection.editMany(dates)),
  });
  const inRange = useMemo(() => new Set(range ? rangeDates(range, today) : []), [range, today]);
  // Swiping through days in the day card can cross into another month: follow it.
  useEffect(() => {
    if (selection.selected) setYm((m) => {
      const target = yearMonthOf(selection.selected!);
      return target.year === m.year && target.month === m.month ? m : target;
    });
  }, [selection.selected]);
  const weekStart = resolveWeekStart(prefs.weekStart, locale);
  const cells = useMemo(() => monthGrid(ym, weekStart), [ym, weekStart]);
  const loggedDates = useMemo(() => new Set(data.input.logs.map((l) => l.date)), [data.input.logs]);
  const customs = useLiveQuery(() => repo.db.customSymptoms.toArray(), []);
  // Days with a mood logged take a very soft tint of that mood's colour (blended if several).
  const tints = useMemo(() => {
    const byId = new Map((customs ?? []).map((c) => [c.id, c]));
    const out = new Map<IsoDate, string>();
    for (const l of data.input.logs) {
      const tint = moodTint(l, byId);
      if (tint) out.set(l.date, tint);
    }
    return out;
  }, [data.input.logs, customs]);
  const past = useMemo(() => pastCycleDays(data.calendar, data.model), [data]);

  const monthLabel = new Intl.DateTimeFormat(intlLocale, { month: 'long', year: 'numeric' }).format(
    new Date(ym.year, ym.month - 1, 15),
  );
  const weekdayNames = weekdayOrder(weekStart).map((wd) =>
    // 2026-11-01 is a Sunday; add wd days to get a sample date for that weekday.
    new Intl.DateTimeFormat(intlLocale, { weekday: 'narrow' }).format(new Date(2026, 10, 1 + wd, 12)),
  );
  const isCurrentMonth = ym.year === yearMonthOf(today).year && ym.month === yearMonthOf(today).month;

  return (
    <div className="flex flex-col gap-4">
      <GlassCard className="p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <GhostButton onClick={() => setYm((m) => shiftMonth(m, -1))} aria-label={t('calendar.prevMonth')} className="px-3">
            ‹
          </GhostButton>
          <h2 className="text-lg font-extrabold first-letter:uppercase" aria-live="polite">
            {monthLabel}
          </h2>
          <GhostButton onClick={() => setYm((m) => shiftMonth(m, 1))} aria-label={t('calendar.nextMonth')} className="px-3">
            ›
          </GhostButton>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center" aria-hidden="true">
          {weekdayNames.map((n, i) => (
            <div key={i} className="pb-1 text-xs font-bold uppercase text-ink-soft">
              {n}
            </div>
          ))}
        </div>
        <div
          ref={gridRef}
          aria-describedby="grid-hint"
          data-testid="month-grid"
          className="touch-none select-none [-webkit-touch-callout:none]"
        >
          <p id="grid-hint" className="sr-only">
            {t('calendar.gridHint')}
          </p>
          <div
            key={`${ym.year}-${ym.month}`}
            className={`isolate grid grid-cols-7 gap-1 text-center ${
              monthDir && monthDir.ym.year === ym.year && monthDir.ym.month === ym.month
                ? monthDir.dir === 1
                  ? 'anim-slide-from-below'
                  : 'anim-slide-from-above'
                : ''
            }`}
          >
            {Array.from({ length: cells.length / 7 }, (_, w) => (
              <div className="contents" key={w}>
                {cells.slice(w * 7, w * 7 + 7).map((date, i) => {
                  if (!date) return <div key={`e${w}-${i}`} />;
                  const banded = inRange.has(date);
                  const prev = i > 0 ? cells[w * 7 + i - 1] : undefined;
                  const next = i < 6 ? cells[w * 7 + i + 1] : undefined;
                  return (
                    <DayCell
                      key={date}
                      date={date}
                      info={data.calendar.get(date)}
                      logged={loggedDates.has(date)}
                      tint={tints.get(date)}
                      colors={prefs.phaseColors}
                      selected={selection.selected === date}
                      band={
                        banded
                          ? { start: !prev || !inRange.has(prev), end: !next || !inRange.has(next) }
                          : undefined
                      }
                      onSelect={() => selection.peek(date)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {!isCurrentMonth && (
          <div className="mt-3 text-center">
            <GhostButton onClick={() => setYm(yearMonthOf(today))} className="text-sm">
              {t('calendar.today')}
            </GhostButton>
          </div>
        )}
      </GlassCard>

      <Legend colors={prefs.phaseColors} showForecast showEvidence={[...data.calendar.values()].some((d) => d.evidence)} />

      <section aria-labelledby="garden-title">
        <h2 id="garden-title" className="mb-2 px-1 text-lg font-extrabold">
          {t('calendar.garden')}
        </h2>
        {past.length === 0 ? (
          <GlassCard className="text-sm text-ink-soft">{t('calendar.gardenEmpty')}</GlassCard>
        ) : (
          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {past.map((c) => {
              const start = formatDate(c.start, intlLocale, { day: 'numeric', month: 'short' });
              return (
                <li key={c.start} className="snap-start">
                  <button
                    type="button"
                    onClick={() => {
                      setYm(yearMonthOf(c.start));
                      selection.peek(c.start);
                    }}
                    aria-label={t('calendar.showCycle', { date: start, days: c.length })}
                    className="glass flex w-28 flex-col items-center gap-1 p-2 text-center transition active:scale-[0.97]"
                  >
                    <Flower
                      days={c.days}
                      colors={prefs.phaseColors}
                      interactive={false}
                      loggedDates={loggedDates}
                      className="size-24"
                    />
                    <span className="text-sm font-extrabold">{t('calendar.cycleLength', { days: c.length })}</span>
                    <span className="text-xs text-ink-soft">{start}</span>
                    {c.excluded && (
                      <span className="text-[10px] leading-tight text-ink-soft">{t('calendar.unusual')}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <DayOverlays selection={selection} data={data} today={today} colors={prefs.phaseColors} />
    </div>
  );
}

function DayCell({
  date,
  info,
  logged,
  tint,
  colors,
  selected,
  band,
  onSelect,
}: {
  date: IsoDate;
  info?: CalendarDay;
  logged: boolean;
  /** Soft mood colour for the day, if a mood was logged. */
  tint?: string;
  colors: Record<PhaseKey, string>;
  selected: boolean;
  /** Part of a multi-day selection: a highlighter band, rounded where it starts and ends in each row. */
  band?: { start: boolean; end: boolean };
  onSelect: () => void;
}) {
  const { t, intlLocale } = useI18n();
  const day = toLocalDate(date).getDate();
  const label = [
    formatDate(date, intlLocale, { weekday: 'long', day: 'numeric', month: 'long' }),
    info && t(`phase.${info.phase}`),
    info && (info.forecast > 0 ? t('peek.forecast') : t(`source.${info.source}`)),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="relative" data-date={date} data-in-range={band ? true : undefined}>
      {band && (
        <span
          aria-hidden="true"
          data-testid="range-band"
          className={`absolute inset-y-1 -z-10 bg-leaf/30 ${band.start ? 'left-0 rounded-l-full' : '-left-0.5'} ${
            band.end ? 'right-0 rounded-r-full' : '-right-0.5'
          }`}
        />
      )}
      <button
        type="button"
        onClick={onSelect}
        aria-label={label}
        aria-pressed={selected}
        aria-current={info?.isToday ? 'date' : undefined}
        data-phase={info?.phase}
        data-forecast={info?.forecast}
        data-mood-tint={tint}
        className={`relative isolate flex w-full flex-col items-center rounded-2xl py-1.5 transition ${
          selected ? 'bg-white shadow-sm' : 'hover:bg-white/60'
        }`}
      >
        {tint && (
          <span
            className="absolute inset-0 -z-10 rounded-2xl"
            style={{ background: `color-mix(in srgb, ${tint} var(--mood-tint, 18%), transparent)` }}
            aria-hidden="true"
          />
        )}
        <span
          className={`flex size-7 items-center justify-center rounded-full text-sm font-bold ${
            info?.isToday ? 'ring-2 ring-leaf-deep' : ''
          } ${info?.isFuture ? 'text-ink-soft' : ''}`}
        >
          {day}
        </span>
        <PetalMarker info={info} colors={colors} logged={logged} />
        {logged && (
          <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-ink-soft" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

/** A small puffy petal with a rounded top, matching the flower. */
const MARKER_PATH = 'M 6 15 C 2.6 12.4 1 9.2 1 6.2 A 5 5 0 0 1 11 6.2 C 11 9.2 9.4 12.4 6 15 Z';

function PetalMarker({
  info,
  colors,
  logged,
}: {
  info?: CalendarDay;
  colors: Record<PhaseKey, string>;
  logged: boolean;
}) {
  if (!info) return <span className="h-4" aria-hidden="true" />;
  const paint = petalPaint(colors[info.phase], info.source === 'estimated', logged);
  const opacity = info.forecast > 0 ? Math.max(0.35, 0.85 - 0.18 * info.forecast) : 1;
  return (
    <svg viewBox="0 0 12 16" className="h-4 w-3" aria-hidden="true" style={{ opacity }}>
      <path
        d={MARKER_PATH}
        fill={paint.fill}
        fillOpacity={paint.filled ? 1 : 0.5}
        stroke={paint.stroke}
        strokeWidth={paint.dotted ? 1.2 : 1}
        strokeDasharray={paint.dotted ? '0 2.3' : undefined}
        strokeLinecap="round"
        data-filled={paint.filled}
      />
      {paint.filled && <ellipse cx={4.6} cy={5.2} rx={1.3} ry={2} fill="white" opacity={0.55} />}
      {info.evidence && (
        <path d="M 0 -5 C 0.6 -1.2 1.2 -0.6 5 0 C 1.2 0.6 0.6 1.2 0 5 C -0.6 1.2 -1.2 0.6 -5 0 C -1.2 -0.6 -0.6 -1.2 0 -5 Z" transform="translate(6 8) scale(0.7)" fill="white" stroke="#e0a400" strokeWidth={0.5} />
      )}
    </svg>
  );
}
