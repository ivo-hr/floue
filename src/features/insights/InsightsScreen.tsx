import { useI18n } from '../../i18n/i18n';
import { GlassCard } from '../../components/ui';

/** Placeholder — personal insights arrive in Milestone 5. */
export function InsightsScreen() {
  const { t } = useI18n();
  return (
    <GlassCard className="text-center text-ink-soft">
      <p>{t('insights.comingSoon')}</p>
    </GlassCard>
  );
}
