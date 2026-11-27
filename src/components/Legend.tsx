import type { PhaseKey } from '../domain/types';
import { useI18n } from '../i18n/i18n';
import { GlassCard } from './ui';
import { petalPaint, vivid } from '../features/flower/Flower';

const SAMPLE = 'M 6 15 C 2.6 12.4 1 9.2 1 6.2 A 5 5 0 0 1 11 6.2 C 11 9.2 9.4 12.4 6 15 Z';

const LEGEND_PHASES: PhaseKey[] = ['menstruation', 'follicular', 'ovulation', 'luteal'];

export function Legend({
  colors,
  showForecast = false,
  showEvidence = false,
}: {
  colors: Record<PhaseKey, string>;
  showForecast?: boolean;
  showEvidence?: boolean;
}) {
  const { t } = useI18n();
  return (
    <GlassCard className="w-full text-sm">
      <h2 className="sr-only">{t('legend.title')}</h2>
      <ul className="flex flex-wrap gap-x-4 gap-y-2">
        {LEGEND_PHASES.map((p) => (
          <li key={p} className="flex items-center gap-2">
            <span className="size-3.5 rounded-full border border-white shadow-sm" style={{ background: vivid(colors[p]) }} />
            {t(`phase.${p}`)}
          </li>
        ))}
      </ul>
      <p className="mt-2 flex flex-wrap items-center gap-x-1 text-xs text-ink-soft">
        <svg viewBox="0 0 12 16" className="h-4 w-3" aria-hidden="true">
          <path d={SAMPLE} fill={vivid(colors.menstruation)} stroke="white" />
        </svg>
        {t('legend.observed')} ·
        <svg viewBox="0 0 12 16" className="h-4 w-3" aria-hidden="true">
          <path d={SAMPLE} fill={colors.menstruation} fillOpacity={0.5} stroke={petalPaint(colors.menstruation, true, false).stroke} strokeWidth={1.2} strokeDasharray="0 2.3" strokeLinecap="round" />
        </svg>
        {t('legend.estimated')}
        {showForecast && <> · {t('legend.forecast')}</>}
        {showEvidence && <> · {t('legend.evidence')}</>}
      </p>
    </GlassCard>
  );
}
