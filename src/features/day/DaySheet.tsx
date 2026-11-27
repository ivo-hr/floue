import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef } from 'react';
import { formatDate, type IsoDate } from '../../domain/dates';
import { FLOWS, type Flow } from '../../domain/types';
import { repo } from '../../db/repositories';
import { useI18n } from '../../i18n/i18n';
import { Chip, GhostButton } from '../../components/ui';

interface Props {
  date: IsoDate;
  dayNumber?: number;
  onClose: () => void;
}

const FLOW_SWATCH: Record<Flow, string> = {
  none: '#ffffff',
  spotting: '#fbd3df',
  light: '#f7b7c9',
  medium: '#f08fab',
  heavy: '#e0668a',
};

/** Daily tracking sheet. M1: flow + period start. Other categories arrive in M3. */
export function DaySheet({ date, dayNumber, onClose }: Props) {
  const { t, intlLocale } = useI18n();
  const log = useLiveQuery(() => repo.getLog(date), [date]);
  const isStart = useLiveQuery(
    async () => (await repo.db.cycleEvents.where('date').equals(date).count()) > 0,
    [date],
  );
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  const dateLabel = formatDate(date, intlLocale, { weekday: 'long', day: 'numeric', month: 'long' });
  const title = dayNumber ? t('day.title', { day: dayNumber, date: dateLabel }) : dateLabel;

  const setFlow = (flow: Flow | undefined) => repo.upsertLog(date, { flow });
  const togglePeriodStart = async () => {
    if (isStart) await repo.removePeriodStart(date);
    else await repo.addPeriodStart(date, 'user');
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center" role="presentation">
      <div className="absolute inset-0 bg-ink/20 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="day-sheet-title"
        tabIndex={-1}
        className="glass glass-strong relative z-10 m-0 w-full max-w-lg rounded-b-none p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] outline-none sm:m-4 sm:rounded-b-[var(--radius-glass)]"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-ink/15 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <h2 id="day-sheet-title" className="text-xl font-extrabold first-letter:uppercase">
            {title}
          </h2>
          <GhostButton onClick={onClose} className="-mr-2 -mt-1">
            {t('day.close')}
          </GhostButton>
        </div>

        <section className="mt-5" aria-labelledby="flow-label">
          <h3 id="flow-label" className="mb-2 text-sm font-bold uppercase tracking-wide text-ink-soft">
            {t('day.flow')}
          </h3>
          <div className="flex flex-wrap gap-2">
            {FLOWS.map((f) => (
              <Chip
                key={f}
                swatch={FLOW_SWATCH[f]}
                selected={log?.flow === f}
                onClick={() => setFlow(log?.flow === f ? undefined : f)}
              >
                {t(`flow.${f}`)}
              </Chip>
            ))}
          </div>
          {log?.flow === undefined && (
            <p className="mt-2 text-sm text-ink-soft">{t('day.notRecorded')}</p>
          )}
        </section>

        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl bg-white/50 p-3">
          <input
            type="checkbox"
            className="mt-1 size-5 accent-[#3f8a5c]"
            checked={!!isStart}
            onChange={togglePeriodStart}
          />
          <span>
            <span className="block font-semibold">{t('day.periodStarted')}</span>
            <span className="block text-sm text-ink-soft">{t('day.periodStartedHint')}</span>
          </span>
        </label>

        <p className="mt-5 text-sm text-ink-soft">{t('day.moreSoon')}</p>
      </div>
    </div>
  );
}
