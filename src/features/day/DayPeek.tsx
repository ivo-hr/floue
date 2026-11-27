import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { repo } from '../../db/repositories';
import { summarizeLog } from './summary';
import { compareIso, formatDate, type IsoDate } from '../../domain/dates';
import type { CalendarDay } from '../../domain/engine';
import type { CycleEvent, DailyLog, PhaseKey } from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { GhostButton, PrimaryButton } from '../../components/ui';

interface Props {
  date: IsoDate;
  today: IsoDate;
  info?: CalendarDay;
  log?: DailyLog;
  events: readonly CycleEvent[];
  colors: Record<PhaseKey, string>;
  onEdit: () => void;
  onClose: () => void;
}

/** Small, non-modal summary of a day, with a way into the full day sheet. */
export function DayPeek({ date, today, info, log, events, colors, onEdit, onClose }: Props) {
  const { t, intlLocale } = useI18n();
  const canEdit = compareIso(date, today) <= 0;
  const isStart = events.some((e) => e.type === 'period_start' && e.date === date);
  const customs = useLiveQuery(() => repo.db.customSymptoms.toArray(), []) ?? [];
  const summary = summarizeLog(log, customs, t);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dateLabel = formatDate(date, intlLocale, { weekday: 'long', day: 'numeric', month: 'long' });
  const sourceLabel = info
    ? info.forecast > 0
      ? t('peek.forecast')
      : t(`source.${info.source}`)
    : undefined;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="peek-title"
      className="glass glass-strong anim-peek fixed inset-x-0 bottom-24 z-30 mx-auto w-[calc(100%-2rem)] max-w-md p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="peek-title" className="font-extrabold first-letter:uppercase">
            {dateLabel}
          </h2>
          {info && (
            <p className="text-sm text-ink-soft">{t('today.cycleDay', { day: info.dayNumber })}</p>
          )}
        </div>
        <GhostButton onClick={onClose} className="-mr-2 -mt-1 px-3 py-1 text-sm" aria-label={t('peek.close')}>
          ✕
        </GhostButton>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {info ? (
          <>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 font-semibold">
              <span className="size-3 rounded-full border border-white" style={{ background: colors[info.phase] }} />
              {t(`phase.${info.phase}`)}
            </span>
            <span className="rounded-full bg-white/50 px-3 py-1 text-ink-soft">{sourceLabel}</span>
          </>
        ) : (
          <span className="text-ink-soft">{t('peek.noInfo')}</span>
        )}
        {isStart && (
          <span className="rounded-full bg-white/70 px-3 py-1 font-semibold">{t('peek.periodStart')}</span>
        )}
      </div>
      {summary.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5 text-sm" aria-label={t('source.observed')}>
          {summary.map((s, i) => (
            <li key={i} className="rounded-full bg-white/80 px-3 py-1 font-semibold">
              {s}
            </li>
          ))}
        </ul>
      )}
      {canEdit && !log && !isStart && (
        <p className="mt-2 text-sm text-ink-soft">{t('peek.nothingLogged')}</p>
      )}

      {canEdit && (
        <PrimaryButton onClick={onEdit} className="mt-3 w-full py-2.5">
          {t('peek.edit')}
        </PrimaryButton>
      )}
    </section>
  );
}
