import type { PhaseKey } from '../domain/types';
import { useI18n } from '../i18n/i18n';
import { GlassCard } from './ui';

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
            <span className="size-3.5 rounded-full border border-white" style={{ background: colors[p] }} />
            {t(`phase.${p}`)}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-soft">
        {t('legend.observed')} · {t('legend.estimated')}
        {showForecast && <> · {t('legend.forecast')}</>}
        {showEvidence && <> · {t('legend.evidence')}</>}
      </p>
    </GlassCard>
  );
}
