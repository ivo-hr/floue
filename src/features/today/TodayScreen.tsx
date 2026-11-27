import { useMemo, useState } from 'react';
import { compareIso, formatDate, todayIso, type IsoDate } from '../../domain/dates';
import type { Preferences } from '../../domain/types';
import { repo } from '../../db/repositories';
import { useNow, type CycleData } from '../../hooks/data';
import { useI18n } from '../../i18n/i18n';
import { Legend } from '../../components/Legend';
import { GlassCard, PrimaryButton } from '../../components/ui';
import { DayOverlays, useDaySelection } from '../day/DayOverlays';
import { Flower, FlowerSeed } from '../flower/Flower';
import { MascotAvatar, isSleepyHour, useCheer } from '../mascot/Mascot';
import { greetingFor } from '../mascot/greeting';
import { QuickLog } from './QuickLog';

interface Props {
  data: CycleData;
  prefs: Preferences;
  today: IsoDate;
}

export function TodayScreen({ data, prefs, today }: Props) {
  const { t, intlLocale } = useI18n();
  const now = useNow();
  const selection = useDaySelection();
  const { current, predictions, timeline } = data.model;
  const fmt = (d: IsoDate) => formatDate(d, intlLocale, { day: 'numeric', month: 'short' });

  const hasFlower = current && !current.stale && timeline.length > 0;
  // The garden friend smiles ^‿^ for a moment whenever today's entry changes.
  const todayLog = data.input.logs.find((l) => l.date === today);
  const loggedDates = useMemo(() => new Set(data.input.logs.map((l) => l.date)), [data.input.logs]);
  const cheer = useCheer(todayLog?.updatedAt ?? 0);
  const sleepy = isSleepyHour(now);

  return (
    <div className="flex flex-col items-center gap-5">
      {hasFlower ? (
        <>
          <Flower
            className="w-full max-w-[440px] drop-shadow-sm"
            days={timeline}
            loggedDates={loggedDates}
            colors={prefs.phaseColors}
            selectedDate={selection.selected ?? undefined}
            onSelectDay={(d) => selection.peek(d.date)}
            mascot={{ look: prefs.mascot, mood: cheer ? 'happy' : sleepy ? 'sleeping' : 'idle' }}
            centerTitle={t('today.cycleDay', { day: current.dayNumber })}
            centerSubtitle={t(`phase.${current.phase}`)}
          />

          <p
            className="glass -mt-1 flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-semibold"
            data-testid="greeting"
          >
            <span className="rounded-full bg-white/80">
              <MascotAvatar look={prefs.mascot} size={32} mood={cheer ? 'happy' : 'idle'} cheerOnTap />
            </span>
            {greetingFor(current.phase, today, prefs.mascot, t)}
          </p>

          <PrimaryButton onClick={() => selection.edit(today)}>{t('today.logToday')}</PrimaryButton>

          <QuickLog today={today} logs={data.input.logs} />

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
              {predictions.ovulation.evidence && (
                <p className="mt-1 text-sm text-ink-soft" data-testid="evidence-basis">
                  <span aria-hidden="true">✦ </span>
                  {t('today.basedOnEvidence', {
                    source: t(
                      `evidence.source.${
                        predictions.ovulation.evidence.sources.length > 1
                          ? 'both'
                          : predictions.ovulation.evidence.sources[0]!
                      }`,
                    ),
                  })}
                </p>
              )}
              {data.model.accuracy.recentCount >= 2 && data.model.accuracy.recentWithin !== undefined && (
                <p className="mt-1 text-sm font-semibold" data-testid="accuracy">
                  {data.model.accuracy.recentWithin === 0
                    ? t('today.accuracyExact', { count: data.model.accuracy.recentCount })
                    : data.model.accuracy.recentWithin === 1
                      ? t('today.accuracy1', { count: data.model.accuracy.recentCount })
                      : t('today.accuracy', {
                        count: data.model.accuracy.recentCount,
                        days: data.model.accuracy.recentWithin,
                      })}
                </p>
              )}
              {compareIso(predictions.fertile.end, today) >= 0 && (
                <p className="mt-3 rounded-2xl bg-mint/60 px-3 py-2 text-sm" data-testid="fertile">
                  <span className="font-semibold">
                    {t('today.fertile', {
                      start: fmt(predictions.fertile.start),
                      end: fmt(predictions.fertile.end),
                    })}
                  </span>{' '}
                  <span className="text-ink-soft">{t('today.fertileNote')}</span>
                </p>
              )}
              <p className="mt-3 text-xs text-ink-soft">
                {predictions.basedOnCycles > 0
                  ? t('today.estimateNote', { count: predictions.basedOnCycles })
                  : t('today.estimateNote0')}
              </p>
            </GlassCard>
          )}

          <Legend colors={prefs.phaseColors} showEvidence={timeline.some((d) => d.evidence)} />
        </>
      ) : (
        <Seed prefs={prefs} stale={!!current?.stale} />
      )}

      <DayOverlays selection={selection} data={data} today={today} colors={prefs.phaseColors} />
    </div>
  );
}

function Seed({ prefs, stale }: { prefs: Preferences; stale: boolean }) {
  const { t } = useI18n();
  const today = todayIso();
  const [date, setDate] = useState<IsoDate>(today);
  return (
    <>
      <FlowerSeed className="w-full max-w-[320px]" mascot={prefs.mascot} />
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
