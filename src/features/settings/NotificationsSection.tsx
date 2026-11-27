import { useState } from 'react';
import type { Preferences } from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { GhostButton, GlassCard, Switch } from '../../components/ui';
import { mascotName } from '../mascot/greeting';
import {
  disableNotifications,
  enableNotifications,
  notifyConfigured,
  notifySupport,
  permission,
  setNotifyType,
  testNotification,
  useNotifySettings,
} from '../../notify/notify';
import type { NotifyTypes } from '../../notify/schedule';

const TYPES: (keyof NotifyTypes)[] = ['prePeriod', 'period', 'late', 'ovulation', 'streak'];

/** Settings → Notifications: one master switch that reveals the five kinds, plus a test. */
export function NotificationsSection({ prefs }: { prefs: Preferences }) {
  const { t, locale } = useI18n();
  const settings = useNotifySettings();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<'denied' | 'failed' | null>(null);

  if (!notifyConfigured) return null;
  const support = notifySupport();
  const name = mascotName(prefs.mascot, t);

  const toggleMaster = async (on: boolean) => {
    setProblem(null);
    setBusy(true);
    try {
      if (!on) await disableNotifications();
      else {
        const result = await enableNotifications(); // asks permission: must follow the tap directly
        if (result === 'denied') setProblem('denied');
        else if (result !== 'ok') setProblem('failed');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard aria-labelledby="notify-title">
      <h2 id="notify-title" className="mb-1 font-bold">
        {t('notify.title')}
      </h2>
      <p className="mb-3 text-sm text-ink-soft">{t('notify.body', { name })}</p>

      {support === 'ios-install' ? (
        <p role="note" className="rounded-2xl bg-white/60 p-3 text-sm">
          {t('notify.iosInstall')}
        </p>
      ) : support === 'unsupported' ? (
        <p role="note" className="text-sm text-ink-soft">
          {t('notify.unsupported')}
        </p>
      ) : (
        <>
          <Switch
            checked={settings.enabled && permission() === 'granted'}
            onChange={(on) => void toggleMaster(on)}
            label={t('notify.master')}
            disabled={busy}
          />
          {problem && (
            <p role="alert" className="mt-1 text-sm font-semibold text-danger">
              {t(problem === 'denied' ? 'notify.denied' : 'notify.failed')}
            </p>
          )}

          {settings.enabled && permission() === 'granted' && (
            <div className="mt-2 flex flex-col border-t border-ink/10 pt-2" data-testid="notify-types">
              {TYPES.map((type) => (
                <Switch
                  key={type}
                  checked={settings.types[type]}
                  onChange={(on) => setNotifyType(type, on)}
                  label={t(`notify.type.${type}`)}
                  hint={t(`notify.hint.${type}`)}
                />
              ))}
              <GhostButton
                className="puffy mt-3 self-start border border-ink/10 bg-white/70 text-ink"
                onClick={() => void testNotification({ look: prefs.mascot, name, locale })}
              >
                🔔 {t('notify.test')}
              </GhostButton>
            </div>
          )}

          <p className="mt-3 text-xs text-ink-soft">{t('notify.privacy')}</p>
        </>
      )}
    </GlassCard>
  );
}
