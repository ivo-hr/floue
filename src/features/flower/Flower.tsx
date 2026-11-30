import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { formatDate, type IsoDate } from '../../domain/dates';
import type { DayInfo } from '../../domain/engine';
import type { MascotLook, PhaseKey } from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { MascotFigure, type MascotMood } from '../mascot/Mascot';
import { FLYING } from '../mascot/characters';
import { ENTER_MS, LEAVE_MS, onMascotHop, travelOf } from '../mascot/hop';
import { CENTER, INNER_RADIUS, OUTER_RADIUS, VIEWBOX, petalAngle, petalHighlight, petalPath } from './geometry';

export interface FlowerProps {
  days: readonly DayInfo[];
  colors: Record<PhaseKey, string>;
  selectedDate?: IsoDate;
  onSelectDay?: (day: DayInfo) => void;
  mascot?: { look: MascotLook; mood?: Exclude<MascotMood, 'crawling'> };
  /** false = decorative thumbnail (no buttons, hidden from assistive tech). */
  interactive?: boolean;
  centerTitle?: string;
  centerSubtitle?: string;
  className?: string;
  /** Days with anything logged: their petals are filled with colour. */
  loggedDates?: ReadonlySet<IsoDate>;
}

/** Mix a hex colour towards the ink colour (for outlines). */
export function darken(hex: string, amount = 0.35): string {
  const ink = [0x3f, 0x30, 0x46];
  const n = parseInt(hex.replace('#', ''), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mixed = rgb.map((c, i) => Math.round(c + (ink[i]! - c) * amount));
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * The "you logged this" version of a phase colour: more saturated and a touch
 * deeper, so manual entries pop next to the soft estimated petals.
 */
export function vivid(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  if (max - min < 0.1) return hex; // near-greys (e.g. "late") stay calm
  const s2 = Math.min(1, s * 1.2 + 0.12);
  const l2 = Math.max(0, l - 0.07);
  const q = l2 < 0.5 ? l2 * (1 + s2) : l2 + s2 - l2 * s2;
  const p = 2 * l2 - q;
  const hue = (t: number) => {
    const x = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return `#${[hue(h + 1 / 3), hue(h), hue(h - 1 / 3)]
    .map((c) => Math.round(c * 255).toString(16).padStart(2, '0'))
    .join('')}`;
}

/**
 * How a petal is painted:
 * - filled (vivid colour + shine) when the person logged anything that day;
 * - dotted outline whenever the phase itself is estimated (no period data),
 *   even if the day is filled.
 */
export function petalPaint(color: string, estimated: boolean, logged: boolean) {
  const filled = !estimated || logged;
  const fill = filled ? vivid(color) : color;
  return {
    filled,
    dotted: estimated,
    fill,
    fillOpacity: filled ? 1 : 0.45,
    stroke: estimated ? darken(fill, filled ? 0.25 : 0.3) : 'white',
  };
}

/** Friendly dotted outline for estimated petals: round dots, not dashes. */
export const ESTIMATE_DOTS = { strokeDasharray: '0 5.5', strokeLinecap: 'round' as const, strokeWidth: 2.6 };

/** Keeps rotation continuous so the mascot walks the short way round. */
function useContinuousAngle(target: number): number {
  const prev = useRef(target);
  const delta = ((((target - prev.current) % 360) + 540) % 360) - 180;
  const next = prev.current + delta;
  useEffect(() => {
    prev.current = next;
  }, [next]);
  return next;
}

export function Flower({
  days,
  colors,
  selectedDate,
  onSelectDay,
  mascot,
  centerTitle,
  centerSubtitle,
  className,
  interactive = true,
  loggedDates,
}: FlowerProps) {
  const { t, intlLocale } = useI18n();
  const uid = useId().replace(/:/g, '');
  const count = days.length;
  const path = useMemo(() => petalPath(count), [count]);
  const shine = useMemo(() => petalHighlight(count), [count]);
  const petalRefs = useRef<(SVGGElement | null)[]>([]);

  const todayIndex = days.findIndex((d) => d.isToday);
  const selectedIndex = days.findIndex((d) => d.date === selectedDate);
  const [focusIndex, setFocusIndex] = useState(Math.max(0, todayIndex));
  useEffect(() => {
    if (selectedIndex >= 0) setFocusIndex(selectedIndex);
  }, [selectedIndex]);

  // The mascot walks to the selected petal and back to today.
  const mascotIndex = selectedIndex >= 0 ? selectedIndex : todayIndex;
  const mascotAngle = useContinuousAngle(mascotIndex >= 0 ? petalAngle(mascotIndex, count) : 0);
  const flying = mascot ? FLYING.has(mascot.look.kind) : false;
  const [crawling, setCrawling] = useState(false);
  const firstAngle = useRef(true);
  useEffect(() => {
    if (firstAngle.current) {
      firstAngle.current = false;
      return;
    }
    setCrawling(true);
    const id = window.setTimeout(() => setCrawling(false), 1200);
    return () => window.clearTimeout(id);
  }, [mascotAngle]);
  const mascotRadius = flying ? OUTER_RADIUS * 0.86 : OUTER_RADIUS * 0.74;

  // Arrival when the flower appears, and "pop out and back" on request.
  const travel = mascot ? travelOf(mascot.look.kind) : 'crawl';
  const [trip, setTrip] = useState<{ stage: 'enter' | 'leave' | 'idle'; n: number }>(() => ({
    stage: interactive ? 'enter' : 'idle',
    n: 0,
  }));
  useEffect(() => {
    if (trip.stage === 'idle') return;
    const ms = trip.stage === 'enter' ? ENTER_MS[travel] : LEAVE_MS[travel];
    const id = window.setTimeout(
      () => setTrip((cur) => ({ stage: cur.stage === 'leave' ? 'enter' : 'idle', n: cur.n + 1 })),
      ms,
    );
    return () => window.clearTimeout(id);
  }, [trip, travel]);
  useEffect(() => {
    if (!interactive) return;
    return onMascotHop(() => setTrip((cur) => (cur.stage === 'idle' ? { stage: 'leave', n: cur.n + 1 } : cur)));
  }, [interactive]);
  const travelling = trip.stage !== 'idle';

  const onKeyDown = (e: KeyboardEvent<SVGGElement>, i: number) => {
    let next: number | undefined;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % count;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + count) % count;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = count - 1;
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectDay?.(days[i]!);
      return;
    }
    if (next !== undefined) {
      e.preventDefault();
      setFocusIndex(next);
      petalRefs.current[next]?.focus();
    }
  };

  const label = (d: DayInfo) =>
    [
      t('today.cycleDay', { day: d.dayNumber }),
      formatDate(d.date, intlLocale, { weekday: 'long', day: 'numeric', month: 'long' }),
      t(`phase.${d.phase}`),
      t(`source.${d.source}`),
    ].join(', ');

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      className={className}
      role={interactive ? 'group' : undefined}
      aria-hidden={interactive ? undefined : true}
      aria-label={
        interactive && centerTitle ? `${centerTitle} ${centerSubtitle ?? ''}`.trim() : undefined
      }
    >
      <defs>
        {/* Balloon shading: light near the tip, a soft rim towards the centre. */}
        <radialGradient id={`gloss-${uid}`} cx="0.5" cy="0.12" r="0.95">
          <stop offset="0" stopColor="white" stopOpacity="0.55" />
          <stop offset="0.35" stopColor="white" stopOpacity="0.12" />
          <stop offset="0.75" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="#3a2b3b" stopOpacity="0.14" />
        </radialGradient>
        <radialGradient id={`heart-${uid}`} cx="0.38" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="0.45" stopColor="#fde9b0" />
          <stop offset="1" stopColor="#fbd27e" />
        </radialGradient>
        <filter id={`shadow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#3f3046" floodOpacity="0.15" />
        </filter>
      </defs>

      <g filter={`url(#shadow-${uid})`}>
        {days.map((d, i) => {
          const color = colors[d.phase];
          const estimated = d.source === 'estimated';
          const paint = petalPaint(color, estimated, loggedDates?.has(d.date) ?? false);
          const selected = i === selectedIndex;
          const a11y = interactive
            ? {
                role: 'button',
                tabIndex: i === focusIndex ? 0 : -1,
                'aria-label': label(d),
                'aria-pressed': selected,
                'aria-current': d.isToday ? ('date' as const) : undefined,
                onClick: () => onSelectDay?.(d),
                onKeyDown: (e: KeyboardEvent<SVGGElement>) => onKeyDown(e, i),
              }
            : {};
          const angle = petalAngle(i, count);
          return (
            <g
              key={d.date}
              ref={(el) => {
                petalRefs.current[i] = el;
              }}
              transform={`translate(${CENTER} ${CENTER}) rotate(${angle})`}
              {...a11y}
              data-phase={d.phase}
              data-source={d.source}
              className={
                interactive
                  ? 'cursor-pointer outline-none [&:focus-visible_.focus-ring]:opacity-100'
                  : undefined
              }
            >
              <g className={interactive ? 'anim-petal' : undefined} style={{ animationDelay: `${i * 18}ms` }}>
                {interactive && d.isToday && (
                  <path
                    d={path}
                    fill="none"
                    stroke="white"
                    strokeWidth={7}
                    className="anim-today"
                    transform="scale(1.04)"
                  />
                )}
                <g transform={interactive && d.isToday ? 'scale(1.04)' : undefined}>
                  <path
                    d={path}
                    fill={paint.fill}
                    fillOpacity={paint.fillOpacity}
                    style={paint.filled ? undefined : { fillOpacity: 'var(--estimate-opacity)' }}
                    stroke={paint.stroke}
                    strokeOpacity={paint.dotted ? 0.8 : 1}
                    {...(paint.dotted ? ESTIMATE_DOTS : { strokeWidth: 1.8 })}
                    data-filled={paint.filled}
                    data-testid="petal-shape"
                  />
                  <path
                    d={path}
                    fill={`url(#gloss-${uid})`}
                    opacity={paint.filled ? 1 : 0.5}
                    pointerEvents="none"
                  />
                  {paint.filled && (
                    <ellipse
                      {...shine}
                      fill="white"
                      opacity={0.6}
                      transform={`rotate(-12 ${shine.cx} ${shine.cy})`}
                      pointerEvents="none"
                    />
                  )}
                </g>
                {selected && (
                  <path d={path} fill="none" stroke="#3f3046" strokeWidth={2.2} strokeOpacity={0.8} />
                )}
                {d.evidence && (
                  <path
                    d="M 0 -5 C 0.6 -1.2 1.2 -0.6 5 0 C 1.2 0.6 0.6 1.2 0 5 C -0.6 1.2 -1.2 0.6 -5 0 C -1.2 -0.6 -0.6 -1.2 0 -5 Z"
                    transform={`translate(0 ${-(OUTER_RADIUS - 16)}) scale(1.4)`}
                    fill="white"
                    stroke="#e0a400"
                    strokeWidth={0.6}
                    data-testid="evidence-sparkle"
                    pointerEvents="none"
                  />
                )}
                {interactive && (
                  <path
                    d={path}
                    fill="none"
                    stroke="#3f8a5c"
                    strokeWidth={3}
                    className="focus-ring opacity-0"
                    pointerEvents="none"
                  />
                )}
              </g>
            </g>
          );
        })}
      </g>

      {/* Heart of the flower */}
      <circle cx={CENTER} cy={CENTER} r={INNER_RADIUS + 6} fill={`url(#heart-${uid})`} stroke="white" strokeWidth={3} />
      <ellipse cx={CENTER - 16} cy={CENTER - 36} rx={22} ry={11} fill="white" opacity={0.6} transform={`rotate(-18 ${CENTER - 16} ${CENTER - 36})`} />
      {centerTitle && (
        <text x={CENTER} y={CENTER + 4} textAnchor="middle" fontSize={30} fontWeight={800} fill="#3f3046">
          {centerTitle}
        </text>
      )}
      {centerSubtitle && (
        <text x={CENTER} y={CENTER + 26} textAnchor="middle" fontSize={13} fontWeight={600} fill="#6c5f72">
          {centerSubtitle}
        </text>
      )}

      {mascot && mascotIndex >= 0 && (
        <g transform={`translate(${CENTER} ${CENTER})`} pointerEvents="none">
          <g
            className="mascot-move"
            style={{ transform: `rotate(${mascotAngle}deg) translate(0px, ${-mascotRadius}px)` }}
          >
            <g
              key={trip.n}
              className={travelling ? `mascot-${trip.stage}-${travel}` : undefined}
              data-testid="mascot-trip"
              data-stage={trip.stage}
            >
              <MascotFigure
                look={mascot.look}
                mood={
                  travelling
                    ? travel === 'crawl'
                      ? 'crawling'
                      : 'happy'
                    : mascot.mood === 'sleeping'
                      ? 'sleeping'
                      : crawling
                        ? 'crawling'
                        : (mascot.mood ?? 'idle')
                }
                scale={1.69}
              />
            </g>
          </g>
        </g>
      )}
    </svg>
  );
}

/** Shown before any period has been logged. */
export function FlowerSeed({ mascot, className }: { mascot?: MascotLook; className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true">
      <ellipse cx={200} cy={300} rx={110} ry={22} fill="#b98e6a" opacity={0.25} />
      <path d="M 200 300 C 200 260 198 230 200 200" stroke="#5fae7b" strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M 200 235 C 170 230 150 205 152 185 C 178 186 198 205 200 235 Z" fill="#a8dcb0" stroke="#5fae7b" strokeWidth={2} />
      <path d="M 200 220 C 228 214 248 190 246 170 C 220 172 202 192 200 220 Z" fill="#a8dcb0" stroke="#5fae7b" strokeWidth={2} />
      <circle cx={200} cy={190} r={14} fill="#f4a6bd" stroke="white" strokeWidth={3} />
      <ellipse cx={196} cy={185} rx={5} ry={3} fill="white" opacity={0.6} />
      {mascot && (
        <g transform="translate(160 288) rotate(-70)">
          <MascotFigure look={mascot} scale={1.75} mood="idle" />
        </g>
      )}
    </svg>
  );
}
