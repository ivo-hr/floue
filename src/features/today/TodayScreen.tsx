import { useState } from 'react';
import { formatDate, todayIso, type IsoDate } from '../../domain/dates';
import type { CycleModel, DayInfo } from '../../domain/engine';
import type { PhaseKey, Preferences } from '../../domain/types';
import { repo } from '../../db/repositories';
import { useNow } from '../../hooks/data';
import { useI18n } from '../../i18n/i18n';
import { GlassCard, PrimaryButton } from '../../components/ui';
import { DaySheet } from '../day/DaySheet';
import { Flower, FlowerSeed } from '../flower/Flower';
import { isSleepyHour } from '../mascot/Mascot';

interface Props {
  model: CycleModel;
  prefs: Preferences;
  today: IsoDate;
}

export function TodayScreen({ model, prefs, today }: Props) {
  const { t, intlLocale } = useI18n();
  const now = useNow();
  const [selected, setSelected] = useState<{ date: IsoDate; dayNumber?: number } | null>(null);
  const { current, predictions, timeline } = model;
  const fmt = (d: IsoDate) => formatDate(d, intlLocale, { day: 'numeric', month: 'short' });

  const hasFlower = current && !current.stale && timeline.length > 0;

  return (
    <div className="flex flex-col items-center gap-5">
      {hasFlower ? (
        <>
          <Flower
            className="w-full max-w-[440px] drop-shadow-sm"
            days={timeline}
            colors={prefs.phaseColors}
            selectedDate={selected?.date}
            onSelectDay={(d: DayInfo) => setSelected({ date: d.date, dayNumber: d.dayNumber })}
            mascot={{
              kind: prefs.mascot.kind,
              tint: prefs.mascot.tint,
              mood: isSleepyHour(now) ? 'sleeping' : 'idle',
            }}
            centerTitle={t('today.cycleDay', { day: current.dayNumber })}
            centerSubtitle={t(`phase.${current.phase}`)}
          />

          <PrimaryButton
            onClick={() => setSelected({ date: today, dayNumber: current.dayNumber })}
            className="-mt-2"
          >
            {t('today.logToday')}
          </PrimaryButton>

          {current.isLate && (
            <GlassCard className="w-full text-sm" role="status">
              {current.daysLate === 1
                ? t('today.late.note1')
                : t('today.late.note', { days: current.daysLate })}
            </GlassCard>
          )}

          {predictions && (
            <GlassCard className="w-full">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-bold">{t('today.nextPeriod')}</h2>
                <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-bold text-ink-soft">
                  {t(`confidence.${predictions.confidence}`)}
                </span>
              </div>
              <p className="mt-1 text-lg font-semibold">
                {t('today.nextPeriodRange', {
                  date: fmt(predictions.nextStart.date),
                  earliest: fmt(predictions.nextStart.earliest),
                  latest: fmt(predictions.nextStart.latest),
                })}
              </p>
              <p className="mt-3 text-xs text-ink-soft">
                {predictions.basedOnCycles > 0
                  ? t('today.estimateNote', { count: predictions.basedOnCycles })
                  : t('today.estimateNote0')}
              </p>
            </GlassCard>
          )}

          <Legend colors={prefs.phaseColors} />
        </>
      ) : (
        <Seed prefs={prefs} stale={!!current?.stale} />
      )}

      {selected && (
        <DaySheet
          date={selected.date}
          dayNumber={selected.dayNumber}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function Seed({ prefs, stale }: { prefs: Preferences; stale: boolean }) {
  const { t } = useI18n();
  const today = todayIso();
  const [date, setDate] = useState<IsoDate>(today);
  return (
    <>
      <FlowerSeed className="w-full max-w-[320px]" mascot={prefs.mascot.kind} />
      <GlassCard className="flex w-full flex-col gap-3 text-center">
        <h2 className="text-xl font-extrabold">{t(stale ? 'today.stale.title' : 'today.seed.title')}</h2>
        <p className="text-ink-soft">{t(stale ? 'today.stale.body' : 'today.seed.body')}</p>
        <input
          type="date"
          aria-label={t('day.periodStarted')}
          className="mx-auto rounded-2xl border border-white bg-white/70 px-4 py-2 font-semibold"
          value={date}
          max={today}
          onChange={(e) => setDate(e.target.value || today)}
        />
        <PrimaryButton className="self-center" onClick={() => repo.addPeriodStart(date, 'user')}>
          {t('today.seed.action')}
        </PrimaryButton>
      </GlassCard>
    </>
  );
}

const LEGEND_PHASES: PhaseKey[] = ['menstruation', 'follicular', 'ovulation', 'luteal'];

function Legend({ colors }: { colors: Record<PhaseKey, string> }) {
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
      </p>
    </GlassCard>
  );
}
