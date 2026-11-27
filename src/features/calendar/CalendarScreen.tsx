import { useI18n } from '../../i18n/i18n';
import { GlassCard } from '../../components/ui';

/** Placeholder — the monthly calendar arrives in Milestone 2. */
export function CalendarScreen() {
  const { t } = useI18n();
  return (
    <GlassCard className="text-center text-ink-soft">
      <p>{t('calendar.comingSoon')}</p>
    </GlassCard>
  );
}
