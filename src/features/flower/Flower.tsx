import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { formatDate, type IsoDate } from '../../domain/dates';
import type { DayInfo } from '../../domain/engine';
import type { MascotLook, PhaseKey } from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { MascotFigure, type MascotMood } from '../mascot/Mascot';
import { FLYING } from '../mascot/characters';
import { CENTER, INNER_RADIUS, OUTER_RADIUS, VIEWBOX, petalAngle, petalPath } from './geometry';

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
}

/** Mix a hex colour towards the ink colour (for outlines). */
export function darken(hex: string, amount = 0.35): string {
  const ink = [0x3d, 0x3a, 0x4f];
  const n = parseInt(hex.replace('#', ''), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mixed = rgb.map((c, i) => Math.round(c + (ink[i]! - c) * amount));
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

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
}: FlowerProps) {
  const { t, intlLocale } = useI18n();
  const uid = useId().replace(/:/g, '');
  const count = days.length;
  const path = useMemo(() => petalPath(count), [count]);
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
        <linearGradient id={`gloss-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="white" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="white" stopOpacity="0.12" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`heart-${uid}`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.6" stopColor="#ffe7b8" />
          <stop offset="1" stopColor="#ffd08a" />
        </radialGradient>
        <filter id={`shadow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#3d3a4f" floodOpacity="0.15" />
        </filter>
      </defs>

      <g filter={`url(#shadow-${uid})`}>
        {days.map((d, i) => {
          const color = colors[d.phase];
          const estimated = d.source === 'estimated';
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
                <path
                  d={path}
                  fill={color}
                  fillOpacity={estimated ? 0.5 : 1}
                  stroke={estimated ? darken(color) : 'white'}
                  strokeOpacity={estimated ? 0.7 : 1}
                  strokeWidth={estimated ? 1.4 : 1.6}
                  strokeDasharray={estimated ? '3 3' : undefined}
                  transform={interactive && d.isToday ? 'scale(1.04)' : undefined}
                />
                <path
                  d={path}
                  fill={`url(#gloss-${uid})`}
                  transform={`${interactive && d.isToday ? 'scale(1.04) ' : ''}scale(0.62 0.9)`}
                  pointerEvents="none"
                />
                {selected && (
                  <path d={path} fill="none" stroke="#3d3a4f" strokeWidth={2.2} strokeOpacity={0.8} />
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
      <circle cx={CENTER} cy={CENTER} r={INNER_RADIUS + 4} fill={`url(#heart-${uid})`} stroke="white" strokeWidth={3} />
      <ellipse cx={CENTER - 14} cy={CENTER - 30} rx={24} ry={10} fill="white" opacity={0.55} />
      {centerTitle && (
        <text x={CENTER} y={CENTER + 4} textAnchor="middle" fontSize={30} fontWeight={800} fill="#3d3a4f">
          {centerTitle}
        </text>
      )}
      {centerSubtitle && (
        <text x={CENTER} y={CENTER + 26} textAnchor="middle" fontSize={13} fontWeight={600} fill="#6b6880">
          {centerSubtitle}
        </text>
      )}

      {mascot && mascotIndex >= 0 && (
        <g transform={`translate(${CENTER} ${CENTER})`} pointerEvents="none">
          <g
            className="mascot-move"
            style={{ transform: `rotate(${mascotAngle}deg) translate(0px, ${-mascotRadius}px)` }}
          >
            <MascotFigure
              look={mascot.look}
              mood={mascot.mood === 'sleeping' ? 'sleeping' : crawling ? 'crawling' : 'idle'}
              scale={1.35}
            />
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
          <MascotFigure look={mascot} scale={1.4} mood="idle" />
        </g>
      )}
    </svg>
  );
}
