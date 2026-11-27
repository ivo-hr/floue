import { useEffect } from 'react';
import type { IsoDate } from '../domain/dates';
import type { Preferences } from '../domain/types';
import type { CycleData } from '../hooks/data';
import { useI18n } from '../i18n/i18n';
import { mascotName } from '../features/mascot/greeting';
import { celebrateStreak, syncSchedule, useNotifySettings } from './notify';
import { isMilestone, loggingStreak } from './schedule';

/**
 * Keeps this device's reminders on the server in step with the cycle model,
 * and celebrates logging streaks. Does nothing unless notifications are on.
 */
export function useNotifications(data: CycleData | undefined, prefs: Preferences, today: IsoDate) {
  const { t, locale } = useI18n();
  const settings = useNotifySettings();
  const name = mascotName(prefs.mascot, t);
  const model = data?.model;

  useEffect(() => {
    if (!model || !settings.enabled) return;
    const id = window.setTimeout(() => {
      void syncSchedule({
        predictions: model.predictions,
        current: model.current,
        look: prefs.mascot,
        name,
        locale,
      }).catch(() => {
        /* retried on the next change or app start */
      });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [model?.inputHash, model, settings, prefs.mascot, name, locale]);

  const logs = data?.input.logs;
  const todayStamp = logs?.find((l) => l.date === today)?.updatedAt;
  useEffect(() => {
    if (!logs || !settings.enabled || !settings.types.streak || todayStamp === undefined) return;
    const streak = loggingStreak(new Set(logs.map((l) => l.date)), today);
    if (isMilestone(streak)) void celebrateStreak(streak, today, { look: prefs.mascot, name, locale }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayStamp, today, settings.enabled, settings.types.streak]);
}
