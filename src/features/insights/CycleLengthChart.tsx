import { useState } from 'react';
import { formatDate } from '../../domain/dates';
import type { HistoryBar } from '../../domain/insights';
import { useI18n } from '../../i18n/i18n';

/** Single-series colour, validated ≥3:1 against the card surface (dataviz validator). */
export const BAR_COLOR = '#8a72cf';
const UNUSUAL_COLOR = '#a3a8b3';

const W = 340;
const H = 190;
// Right gutter holds the typical-length label so it never collides with bar values.
const PAD = { top: 22, right: 26, bottom: 26, left: 28 };

/** Cycle lengths as petal-topped columns from a zero baseline, with the typical length as a reference line. */
export function CycleLengthChart({ bars, typical }: { bars: readonly HistoryBar[]; typical?: number }) {
  const { t, intlLocale } = useI18n();
  const [active, setActive] = useState<number | null>(null);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const maxVal = Math.max(...bars.map((b) => b.length), typical ?? 0);
  const yMax = Math.ceil((maxVal + 2) / 10) * 10;
  const ticks = Array.from({ length: yMax / 10 + 1 }, (_, i) => i * 10);
  const y = (v: number) => PAD.top + innerH - (v / yMax) * innerH;
  const band = innerW / bars.length;
  const barW = Math.min(24, band - 4);
  const x = (i: number) => PAD.left + band * i + (band - barW) / 2;

  // Selective labels: the latest, the shortest and the longest.
  const lengths = bars.map((b) => b.length);
  const labelled = new Set([bars.length - 1, lengths.indexOf(Math.min(...lengths)), lengths.indexOf(Math.max(...lengths))]);

  const fmt = (d: string) => formatDate(d, intlLocale, { day: 'numeric', month: 'short' });
  const describe = (b: HistoryBar) =>
    `${t('insights.bar', { date: fmt(b.start), n: b.length })}${b.excluded ? ` (${t('insights.barUnusual')})` : ''}`;

  /** Column with a petal-rounded top and a square base. */
  const petal = (i: number, v: number) => {
    const x0 = x(i);
    const top = y(v);
    const base = y(0);
    const r = Math.min(barW / 2, 8, base - top);
    return `M ${x0} ${base} L ${x0} ${top + r} Q ${x0} ${top} ${x0 + barW / 2} ${top} Q ${x0 + barW} ${top} ${x0 + barW} ${top + r} L ${x0 + barW} ${base} Z`;
  };

  const tip = active !== null ? bars[active] : undefined;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('insights.history')}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="stroke-ink/10" strokeWidth={1} />
            <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" fontSize={10} className="fill-ink-soft">
              {v}
            </text>
          </g>
        ))}

        {bars.map((b, i) => (
          <g
            key={b.start}
            tabIndex={0}
            role="img"
            aria-label={describe(b)}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            onClick={() => setActive(i)}
            className="cursor-pointer outline-none"
            data-testid="history-bar"
          >
            {/* Hit target taller and wider than the mark. */}
            <rect x={PAD.left + band * i} y={PAD.top} width={band} height={innerH} fill="transparent" />
            <path
              d={petal(i, b.length)}
              fill={b.excluded ? UNUSUAL_COLOR : BAR_COLOR}
              opacity={active === null || active === i ? 1 : 0.55}
            />
            {labelled.has(i) && (
              <text x={x(i) + barW / 2} y={y(b.length) - 5} textAnchor="middle" fontSize={10} fontWeight={700} className="fill-ink">
                {b.length}
              </text>
            )}
            {(i === 0 || i === bars.length - 1 || bars.length <= 6) && (
              <text x={x(i) + barW / 2} y={H - 8} textAnchor="middle" fontSize={9} className="fill-ink-soft">
                {formatDate(b.start, intlLocale, { month: 'short' })}
              </text>
            )}
          </g>
        ))}

        {typical !== undefined && (
          <g pointerEvents="none">
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(typical)}
              y2={y(typical)}
              className="stroke-ink"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              opacity={0.7}
            />
            <text x={W - PAD.right + 4} y={y(typical) + 3.5} textAnchor="start" fontSize={10} fontWeight={700} className="fill-ink">
              {typical}
            </text>
          </g>
        )}
      </svg>

      {tip && active !== null && (
        <div
          role="status"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-xl bg-ink px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg"
          style={{
            left: `${((x(active) + barW / 2) / W) * 100}%`,
            top: `${(y(tip.length) / H) * 100}%`,
            marginTop: -8,
          }}
        >
          {describe(tip)}
        </div>
      )}
    </div>
  );
}
