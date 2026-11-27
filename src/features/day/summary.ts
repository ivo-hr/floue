import type { CustomSymptom, DailyLog } from '../../domain/types';
import type { Translate } from '../../i18n/i18n';

/** Human-readable list of what was logged on a day (for the peek card and history). */
export function summarizeLog(
  log: DailyLog | undefined,
  customs: readonly CustomSymptom[],
  t: Translate,
): string[] {
  if (!log) return [];
  const out: string[] = [];
  const label = new Map(customs.map((c) => [c.id, c.label]));
  if (log.flow) out.push(`${t('day.flow')}: ${t(`flow.${log.flow}`)}`);
  log.physical?.forEach((s) => out.push(t(`physical.${s}`)));
  log.intimate?.forEach((s) =>
    out.push(
      s === 'discharge' && log.discharge
        ? `${t('intimate.discharge')} (${t(`discharge.${log.discharge}`)})`
        : t(`intimate.${s}`),
    ),
  );
  log.mood?.forEach((m) => out.push(t(`mood.${m}`)));
  log.customSymptoms?.forEach((id) => {
    const l = label.get(id);
    if (l) out.push(l);
  });
  if (log.energy) out.push(`${t('section.energy')}: ${t(`energy.${log.energy}`)}`);
  if (log.bbt) out.push(`${log.bbt.value} °${log.bbt.unit}`);
  if (log.lhTest) out.push(`${t('day.lh')}: ${t(`lh.${log.lhTest}`)}`);
  log.medication?.forEach((m) => out.push(`💊 ${m}`));
  if (log.sleepHours !== undefined) out.push(`${t('day.sleep')}: ${t('day.sleepHours', { hours: log.sleepHours })}`);
  if (log.sexualActivity) out.push(t('day.sex'));
  if (log.notes) out.push(`📝 ${log.notes.length > 40 ? `${log.notes.slice(0, 40)}…` : log.notes}`);
  return out;
}
