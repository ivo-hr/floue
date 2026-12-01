import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import type { IsoDate } from '../../domain/dates';
import { recentSymptoms, type QuickItem } from '../../domain/recent';
import { FLOWS, type DailyLog } from '../../domain/types';
import { repo, toggleInList, type LogListField } from '../../db/repositories';
import { useI18n } from '../../i18n/i18n';
import { Chip, GlassCard, toneScope, type Tone } from '../../components/ui';
import { FLOW_SWATCH } from '../day/DaySheet';
import { MoodIcon } from '../day/MoodIcon';

/** Custom symptoms take the tone of the category they belong to. */
function toneOf(item: QuickItem, customCategory: Map<string, string>): Tone {
  if (item.kind !== 'custom') return item.kind;
  const c = customCategory.get(item.id);
  return c === 'mood' || c === 'intimate' ? c : 'physical';
}

const FIELD: Record<QuickItem['kind'], LogListField> = {
  physical: 'physical',
  intimate: 'intimate',
  mood: 'mood',
  custom: 'customSymptoms',
};

/** One-tap logging for today: flow plus the symptoms used most often. */
export function QuickLog({ today, logs }: { today: IsoDate; logs: readonly DailyLog[] }) {
  const { t } = useI18n();
  const customs = useLiveQuery(() => repo.db.customSymptoms.toArray(), []) ?? [];
  const todayLog = logs.find((l) => l.date === today);
  const recent = useMemo(() => {
    const active = new Set(customs.filter((c) => !c.archived).map((c) => c.id));
    return recentSymptoms(logs, today, 6, active);
  }, [logs, today, customs]);
  const customLabel = new Map(customs.map((c) => [c.id, c.label]));
  const customCategory = new Map(customs.map((c) => [c.id, c.category]));
  const customFace = new Map(customs.flatMap((c) => (c.category === 'mood' && c.icon ? [[c.id, c.icon] as const] : [])));
  const faceOf = (item: QuickItem) =>
    item.kind === 'mood' ? item.id : item.kind === 'custom' ? customFace.get(item.id) : undefined;
  const flowScope = toneScope('flow');

  const label = (item: QuickItem) =>
    item.kind === 'custom' ? customLabel.get(item.id) ?? '' : t(`${item.kind}.${item.id}` as 'mood.happy');
  const isOn = (item: QuickItem) =>
    ((todayLog?.[FIELD[item.kind]] as string[] | undefined) ?? []).includes(item.id);

  return (
    <GlassCard className="w-full" data-testid="quick-log">
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-ink-soft">{t('today.quickFlow')}</h2>
      <div className={`flex flex-wrap gap-2 ${flowScope.className}`} style={flowScope.style}>
        {FLOWS.map((f) => (
          <Chip
            key={f}
            swatch={FLOW_SWATCH[f]}
            selected={todayLog?.flow === f}
            className="px-3 py-1.5"
            onClick={() => repo.upsertLog(today, { flow: todayLog?.flow === f ? undefined : f })}
          >
            {t(`flow.${f}`)}
          </Chip>
        ))}
      </div>
      {recent.length > 0 && (
        <>
          <h2 className="mb-2 mt-4 text-sm font-bold uppercase tracking-wide text-ink-soft">
            {t('today.quickSymptoms')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {recent.map((item) => (
              <Chip
                key={`${item.kind}:${item.id}`}
                selected={isOn(item)}
                tone={toneOf(item, customCategory)}
                className={faceOf(item) ? 'py-1 pl-1' : 'px-3 py-1.5'}
                onClick={() => repo.modifyLog(today, (cur) => toggleInList(cur, FIELD[item.kind], item.id))}
              >
                {faceOf(item) && <MoodIcon mood={faceOf(item)!} size={22} />}
                {label(item)}
              </Chip>
            ))}
          </div>
        </>
      )}
    </GlassCard>
  );
}
