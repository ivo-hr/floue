import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { formatDate, type IsoDate } from '../../domain/dates';
import {
  BBT_LIMITS,
  SLEEP_LIMITS,
  defaultTempUnit,
  knownMedications,
  stepValue,
} from '../../domain/recent';
import {
  CUSTOM_MOOD_ICONS,
  DISCHARGE_TYPES,
  ENERGIES,
  FLOWS,
  INTIMATE,
  LH_RESULTS,
  MOODS,
  PHYSICAL,
  type CustomCategory,
  type CustomMoodIcon,
  type CustomSymptom,
  type DailyLog,
  type Flow,
  type TempUnit,
} from '../../domain/types';
import { repo, toggleInList, type LogListField, type LogPatch } from '../../db/repositories';
import { usePrefs } from '../../hooks/data';
import { useI18n } from '../../i18n/i18n';
import { toneScope, type Tone, Chip, GhostButton } from '../../components/ui';
import { MoodIcon } from './MoodIcon';
import { MoodFacePicker } from './MoodFacePicker';

interface Props {
  date: IsoDate;
  dayNumber?: number;
  onClose: () => void;
}

export const FLOW_SWATCH: Record<Flow, string> = {
  none: '#ffffff',
  spotting: '#fbd3df',
  light: '#f7b7c9',
  medium: '#f08fab',
  heavy: '#e0668a',
};

/** Full daily tracking sheet. Every control saves immediately; every category is optional. */
export function DaySheet({ date, dayNumber, onClose }: Props) {
  const { t, intlLocale } = useI18n();
  const prefs = usePrefs();
  // null = no log yet, undefined = still loading.
  const logResult = useLiveQuery(async () => (await repo.getLog(date)) ?? null, [date]);
  const log = logResult ?? undefined;
  const loaded = logResult !== undefined;
  const isStart = useLiveQuery(
    async () => (await repo.db.cycleEvents.where('date').equals(date).count()) > 0,
    [date],
  );
  const customs = useLiveQuery(() => repo.db.customSymptoms.toArray(), []) ?? [];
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

  const patch = (p: LogPatch) => repo.upsertLog(date, p);
  const toggle = (field: LogListField, value: string) =>
    repo.modifyLog(date, (cur) => toggleInList(cur, field, value));
  const has = (field: LogListField, value: string) =>
    ((log?.[field] as string[] | undefined) ?? []).includes(value);

  const togglePeriodStart = async () => {
    if (isStart) await repo.removePeriodStart(date);
    else await repo.addPeriodStart(date, 'user');
  };
  const clearDay = async () => {
    if (window.confirm(t('day.clearDayConfirm'))) await repo.clearDay(date);
  };

  const tempUnit: TempUnit = prefs?.tempUnit ?? defaultTempUnit(navigator.languages ?? []);
  const moreHasData =
    !!log &&
    (log.bbt !== undefined ||
      log.lhTest !== undefined ||
      !!log.medication?.length ||
      log.sleepHours !== undefined ||
      log.sexualActivity !== undefined ||
      !!log.notes);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center" role="presentation">
      <div className="absolute inset-0 bg-ink/20 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="day-sheet-title"
        tabIndex={-1}
        className="glass glass-strong relative z-10 m-0 flex max-h-[88dvh] w-full max-w-lg flex-col rounded-b-none outline-none sm:m-4 sm:rounded-b-[var(--radius-glass)]"
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-4">
          <div>
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-ink/15 sm:hidden" aria-hidden="true" />
            <h2 id="day-sheet-title" className="text-xl font-extrabold first-letter:uppercase">
              {title}
            </h2>
          </div>
          <GhostButton onClick={onClose} className="-mr-2 mt-3">
            {t('day.close')}
          </GhostButton>
        </div>

        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <Section id="flow" title={t('day.flow')}>
            <div className="flex flex-wrap gap-2">
              {FLOWS.map((f) => (
                <Chip
                  key={f}
                  swatch={FLOW_SWATCH[f]}
                  selected={log?.flow === f}
                  onClick={() => patch({ flow: log?.flow === f ? undefined : f })}
                >
                  {t(`flow.${f}`)}
                </Chip>
              ))}
            </div>
            {log?.flow === undefined && <p className="mt-2 text-sm text-ink-soft">{t('day.notRecorded')}</p>}
            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-2xl bg-mint/60 p-3">
              <input
                type="checkbox"
                className="mt-1 size-5 accent-leaf-deep"
                checked={!!isStart}
                onChange={togglePeriodStart}
              />
              <span>
                <span className="block font-semibold">{t('day.periodStarted')}</span>
                <span className="block text-sm text-ink-soft">{t('day.periodStartedHint')}</span>
              </span>
            </label>
          </Section>

          <Section id="physical" title={t('section.physical')}>
            <div className="flex flex-wrap gap-2">
              {PHYSICAL.map((s) => (
                <Chip key={s} selected={has('physical', s)} onClick={() => toggle('physical', s)}>
                  {t(`physical.${s}`)}
                </Chip>
              ))}
              <CustomChips category="physical" customs={customs} log={log} onToggle={(id) => toggle('customSymptoms', id)} />
              <AddCustom category="physical" onAdded={(id) => toggle('customSymptoms', id)} />
            </div>
          </Section>

          <Section id="intimate" title={t('section.intimate')}>
            <div className="flex flex-wrap gap-2">
              {INTIMATE.map((s) => (
                <Chip key={s} selected={has('intimate', s)} onClick={() => toggle('intimate', s)}>
                  {t(`intimate.${s}`)}
                </Chip>
              ))}
              <CustomChips category="intimate" customs={customs} log={log} onToggle={(id) => toggle('customSymptoms', id)} />
              <AddCustom category="intimate" onAdded={(id) => toggle('customSymptoms', id)} />
            </div>
            {has('intimate', 'discharge') && (
              <div className="mt-3 rounded-2xl bg-mint/50 p-3">
                <p className="mb-2 text-sm font-semibold text-ink-soft">{t('day.dischargeType')}</p>
                <div className="flex flex-wrap gap-2">
                  {DISCHARGE_TYPES.map((d) => (
                    <Chip
                      key={d}
                      className="px-3 py-1.5 text-xs"
                      selected={log?.discharge === d}
                      onClick={() => patch({ discharge: log?.discharge === d ? undefined : d })}
                    >
                      {t(`discharge.${d}`)}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </Section>

          <Section id="mood" title={t('section.mood')}>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <Chip key={m} selected={has('mood', m)} onClick={() => toggle('mood', m)} className="pl-1.5">
                  <MoodIcon mood={m} size={26} />
                  {t(`mood.${m}`)}
                </Chip>
              ))}
              <CustomChips category="mood" customs={customs} log={log} onToggle={(id) => toggle('customSymptoms', id)} />
              <AddCustom category="mood" customs={customs} onAdded={(id) => toggle('customSymptoms', id)} />
            </div>
          </Section>

          <Section id="energy" title={t('section.energy')}>
            <div className="flex flex-wrap gap-2">
              {ENERGIES.map((e) => (
                <Chip key={e} selected={log?.energy === e} onClick={() => patch({ energy: log?.energy === e ? undefined : e })}>
                  {t(`energy.${e}`)}
                </Chip>
              ))}
            </div>
          </Section>

          <details className="group mt-5 rounded-2xl bg-mint/40" open={moreHasData || undefined}>
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl px-4 py-3 font-bold">
              {t('section.more')}
              <span className="transition group-open:rotate-90" aria-hidden="true">
                ›
              </span>
            </summary>
            <div className="px-4 pb-4">
              <Field label={t('day.bbt')} hint={t('day.bbtHelp')} tone="tests">
                <Stepper
                  label={t('day.bbt')}
                  value={log?.bbt?.value}
                  unit={`°${log?.bbt?.unit ?? tempUnit}`}
                  limits={BBT_LIMITS[log?.bbt?.unit ?? tempUnit]}
                  decimals={2}
                  onChange={(v) => patch({ bbt: v === undefined ? undefined : { value: v, unit: log?.bbt?.unit ?? tempUnit } })}
                />
              </Field>

              <Field label={t('day.lh')} hint={log?.lhTest === 'positive' ? t('day.lhNote') : undefined} tone="tests">
                <div className="flex flex-wrap gap-2">
                  {LH_RESULTS.map((r) => (
                    <Chip key={r} selected={log?.lhTest === r} onClick={() => patch({ lhTest: log?.lhTest === r ? undefined : r })}>
                      {t(`lh.${r}`)}
                    </Chip>
                  ))}
                </div>
              </Field>

              <Field label={t('day.medication')} tone="meds">
                <Medication log={log} onToggle={(name) => toggle('medication', name)} />
              </Field>

              <Field label={t('day.sleep')} tone="sleep">
                <Stepper
                  label={t('day.sleep')}
                  value={log?.sleepHours}
                  unit="h"
                  limits={SLEEP_LIMITS}
                  decimals={1}
                  onChange={(v) => patch({ sleepHours: v })}
                />
              </Field>

              <Field label={t('day.sex')} tone="sex">
                <div className="flex flex-wrap gap-2">
                  <Chip
                    selected={!!log?.sexualActivity}
                    onClick={() => patch({ sexualActivity: log?.sexualActivity ? undefined : {} })}
                  >
                    {t('sex.logged')}
                  </Chip>
                  {log?.sexualActivity &&
                    ([true, false] as const).map((p) => (
                      <Chip
                        key={String(p)}
                        selected={log.sexualActivity?.protected === p}
                        onClick={() =>
                          patch({ sexualActivity: { protected: log.sexualActivity?.protected === p ? undefined : p } })
                        }
                      >
                        {t(p ? 'sex.protected' : 'sex.unprotected')}
                      </Chip>
                    ))}
                </div>
              </Field>

              <Field label={t('day.notes')} tone="notes">
                {loaded && <Notes key={date} initial={log?.notes ?? ''} onSave={(notes) => patch({ notes })} />}
              </Field>
            </div>
          </details>

          {(log || isStart) && (
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={clearDay}
                className="rounded-full px-4 py-2 text-sm font-semibold text-danger hover:bg-white/70"
              >
                {t('day.clearDay')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const SECTION_TONE: Record<string, Tone> = {
  flow: 'flow',
  physical: 'physical',
  intimate: 'intimate',
  mood: 'mood',
  energy: 'energy',
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const tone = SECTION_TONE[id];
  const scope = tone ? toneScope(tone) : undefined;
  return (
    <section
      className={`mt-5 first:mt-1 ${scope?.className ?? ''}`}
      style={scope?.style}
      aria-labelledby={`sec-${id}`}
    >
      <h3 id={`sec-${id}`} className="mb-2 text-sm font-bold uppercase tracking-wide text-ink-soft">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  tone,
  children,
}: {
  label: string;
  hint?: string;
  tone?: Tone;
  children: ReactNode;
}) {
  const scope = tone ? toneScope(tone) : undefined;
  return (
    <div
      className={`mt-4 first:mt-0 ${scope?.className ?? ''}`}
      style={scope?.style}
      role="group"
      aria-label={label}
    >
      <p className="mb-1.5 text-sm font-bold">{label}</p>
      {children}
      {hint && <p className="mt-1.5 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

function CustomChips({
  category,
  customs,
  log,
  onToggle,
}: {
  category: CustomCategory;
  customs: readonly CustomSymptom[];
  log?: DailyLog;
  onToggle: (id: string) => void;
}) {
  const selected = new Set(log?.customSymptoms ?? []);
  // Deleted ones still show on days where they were logged, so history stays editable.
  const visible = customs.filter((c) => c.category === category && (!c.archived || selected.has(c.id)));
  return (
    <>
      {visible.map((c) => (
        <Chip
          key={c.id}
          selected={selected.has(c.id)}
          onClick={() => onToggle(c.id)}
          className={c.category === 'mood' && c.icon ? 'pl-1.5' : undefined}
        >
          {c.category === 'mood' && c.icon && <MoodIcon mood={c.icon} size={26} />}
          {c.label}
        </Chip>
      ))}
    </>
  );
}

/**
 * The "+ Add" chip, which opens a small form for a custom entry. Custom moods
 * also pick a face. The field uses a 16px font so phones don't zoom in on it,
 * and the form has its own close button.
 */
function AddCustom({
  category,
  customs = [],
  onAdded,
}: {
  category: CustomCategory;
  customs?: readonly CustomSymptom[];
  onAdded: (id: string) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [icon, setIcon] = useState<CustomMoodIcon>('loved');
  const openForm = () => {
    // Start on a face no other mood is using yet.
    const used = new Set(customs.filter((c) => !c.archived && c.icon).map((c) => c.icon));
    setIcon(CUSTOM_MOOD_ICONS.find((f) => !used.has(f)) ?? 'loved');
    setOpen(true);
  };
  const isMood = category === 'mood';
  const close = () => {
    (document.activeElement as HTMLElement | null)?.blur?.(); // drop the keyboard
    setValue('');
    setOpen(false);
  };
  const submit = async () => {
    if (!value.trim()) return close();
    const s = await repo.addCustomSymptom(value, category, isMood ? icon : undefined);
    onAdded(s.id);
    close();
  };
  if (!open)
    return (
      <Chip onClick={openForm} className="border-dashed">
        + {t('day.addCustom')}
      </Chip>
    );
  return (
    <form
      className="flex w-full flex-col gap-2 rounded-2xl bg-mint/50 p-2"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="flex items-center gap-1.5">
        {isMood && <MoodIcon mood={icon} size={32} />}
        <input
          autoFocus
          maxLength={40}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), close())}
          placeholder={t(isMood ? 'day.customMoodPlaceholder' : 'day.customPlaceholder')}
          aria-label={t(isMood ? 'day.customMoodPlaceholder' : 'day.customPlaceholder')}
          enterKeyHint="done"
          className="min-w-0 flex-1 rounded-full border border-leaf-deep bg-white px-3 py-1.5 text-base"
        />
        <button type="submit" className="gloss-button shrink-0 px-3 py-1.5 text-sm">
          {t('day.add')}
        </button>
        <button
          type="button"
          onClick={close}
          aria-label={t('day.cancel')}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-white/70"
        >
          ✕
        </button>
      </div>
      {isMood && <MoodFacePicker value={icon} onChange={setIcon} size={28} />}
    </form>
  );
}

function Stepper({
  label,
  value,
  unit,
  limits,
  decimals,
  onChange,
}: {
  label: string;
  value?: number;
  unit: string;
  limits: { min: number; max: number; step: number; start: number };
  decimals: number;
  onChange: (v: number | undefined) => void;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<string | null>(null);
  if (value === undefined)
    return (
      <Chip onClick={() => onChange(limits.start)} className="border-dashed">
        + {t('day.set')}
      </Chip>
    );
  const btn = 'flex size-9 items-center justify-center rounded-full border border-ink/10 bg-mint text-lg font-bold shadow-sm active:scale-95';
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={btn} aria-label={`${t('day.decrease')} ${label}`} onClick={() => onChange(stepValue(value, -limits.step, limits, decimals))}>
        −
      </button>
      <label className="flex items-baseline gap-1 rounded-2xl border border-ink/15 bg-white px-3 py-1.5">
        <input
          type="number"
          inputMode="decimal"
          aria-label={label}
          className="w-16 bg-transparent text-center text-lg font-bold outline-none"
          min={limits.min}
          max={limits.max}
          step={limits.step}
          value={draft ?? String(value)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const n = Number(draft?.replace(',', '.'));
            if (draft !== null && Number.isFinite(n) && n >= limits.min && n <= limits.max)
              onChange(Number(n.toFixed(decimals)));
            setDraft(null);
          }}
        />
        <span className="text-sm text-ink-soft">{unit}</span>
      </label>
      <button type="button" className={btn} aria-label={`${t('day.increase')} ${label}`} onClick={() => onChange(stepValue(value, limits.step, limits, decimals))}>
        +
      </button>
      <button
        type="button"
        className="ml-1 rounded-full px-2 py-1 text-sm text-ink-soft hover:bg-white/70"
        aria-label={t('day.remove', { name: label })}
        onClick={() => onChange(undefined)}
      >
        ✕
      </button>
    </div>
  );
}

function Medication({ log, onToggle }: { log?: DailyLog; onToggle: (name: string) => void }) {
  const { t } = useI18n();
  const [value, setValue] = useState('');
  const allLogs = useLiveQuery(() => repo.db.dailyLogs.toArray(), []) ?? [];
  const today = log?.medication ?? [];
  const suggestions = knownMedications(allLogs).filter((m) => !today.includes(m)).slice(0, 6);
  const add = (name: string) => {
    const n = name.trim().slice(0, 60);
    if (n && !today.includes(n)) onToggle(n);
    setValue('');
  };
  return (
    <div className="flex flex-col gap-2">
      {today.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {today.map((m) => (
            <Chip key={m} selected onClick={() => onToggle(m)} aria-label={t('day.remove', { name: m })}>
              {m} <span aria-hidden="true">✕</span>
            </Chip>
          ))}
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add(value);
        }}
      >
        <input
          value={value}
          maxLength={60}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t('day.medicationPlaceholder')}
          aria-label={t('day.medicationPlaceholder')}
          className="min-w-0 flex-1 rounded-full border border-ink/15 bg-white px-4 py-2 text-base"
        />
        <button type="submit" className="gloss-button px-4 py-2 text-sm">
          {t('day.add')}
        </button>
      </form>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((m) => (
            <Chip key={m} className="px-3 py-1.5 text-xs" onClick={() => add(m)}>
              + {m}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}

function Notes({ initial, onSave }: { initial: string; onSave: (notes: string | undefined) => void }) {
  const { t } = useI18n();
  const [value, setValue] = useState(initial);
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(value);
  const dirty = useRef(false);
  const flush = () => {
    window.clearTimeout(timer.current);
    if (dirty.current) {
      dirty.current = false;
      onSave(latest.current.trim() ? latest.current : undefined);
    }
  };
  useEffect(() => () => flush(), []); // save pending text on close
  return (
    <textarea
      value={value}
      rows={3}
      maxLength={2000}
      onChange={(e) => {
        setValue(e.target.value);
        latest.current = e.target.value;
        dirty.current = true;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(flush, 500);
      }}
      onBlur={flush}
      placeholder={t('day.notesPlaceholder')}
      aria-label={t('day.notes')}
      className="w-full rounded-2xl border border-ink/15 bg-white px-4 py-3 text-base"
    />
  );
}

