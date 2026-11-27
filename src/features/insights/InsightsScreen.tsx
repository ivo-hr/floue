import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, type ReactNode } from 'react';
import { formatDate, type IsoDate } from '../../domain/dates';
import {
  changesOverTime,
  cycleHistory,
  cycleSummary,
  symptomPatterns,
  type SymptomPattern,
} from '../../domain/insights';
import { repo } from '../../db/repositories';
import type { CycleData } from '../../hooks/data';
import { useI18n, type Translate } from '../../i18n/i18n';
import type { MessageKey } from '../../i18n/en';
import { GlassCard } from '../../components/ui';
import { MoodIcon } from '../day/MoodIcon';
import { CycleLengthChart } from './CycleLengthChart';

function Card({ title, children, testId }: { title: string; children: ReactNode; testId?: string }) {
  return (
    <GlassCard data-testid={testId}>
      <h2 className="mb-3 font-bold">{title}</h2>
      {children}
    </GlassCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/70 px-3 py-2">
      <p className="text-xs font-semibold text-ink-soft">{label}</p>
      <p className="text-lg font-extrabold">{value}</p>
    </div>
  );
}

export function InsightsScreen({ data }: { data: CycleData }) {
  const { t, intlLocale } = useI18n();
  const { model, input } = data;
  const customs = useLiveQuery(() => repo.db.customSymptoms.toArray(), []) ?? [];
  const summary = useMemo(() => cycleSummary(model), [model]);
  const history = useMemo(() => cycleHistory(model), [model]);
  const patterns = useMemo(() => symptomPatterns(model, input.logs), [model, input.logs]);
  const changes = useMemo(() => changesOverTime(model, input.logs), [model, input.logs]);
  const fmt = (d: IsoDate) => formatDate(d, intlLocale, { day: 'numeric', month: 'short' });
  const customLabel = new Map(customs.map((c) => [c.id, c.label]));
  const p = model.predictions;

  return (
    <div className="flex flex-col gap-4">
      <Card title={t('insights.summary')} testId="insights-summary">
        {summary.count === 0 ? (
          <p className="text-sm text-ink-soft">{t('insights.empty')}</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Stat label={t('insights.typical')} value={t('insights.days', { n: summary.typical! })} />
              <Stat label={t('insights.range')} value={t('insights.rangeValue', { min: summary.min!, max: summary.max! })} />
              <Stat
                label={t('insights.period')}
                value={summary.periodLength !== undefined ? t('insights.days', { n: summary.periodLength }) : '–'}
              />
            </div>
            {summary.variability && <p className="mt-3">{t(`insights.variability.${summary.variability}`)}</p>}
            <p className="mt-1 text-xs text-ink-soft">{t('insights.basedOn', { count: summary.count })}</p>
          </>
        )}
      </Card>

      {history.length >= 2 && (
        <Card title={t('insights.history')} testId="insights-history">
          {summary.typical !== undefined && (
            <p className="-mt-2 mb-2 text-xs text-ink-soft">{t('insights.historySub', { n: summary.typical })}</p>
          )}
          <CycleLengthChart bars={history} typical={summary.typical} />
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer font-semibold text-leaf-deep">{t('insights.table')}</summary>
            <table className="mt-2 w-full text-left">
              <thead>
                <tr className="text-xs text-ink-soft">
                  <th className="py-1 font-semibold">{t('insights.tableStart')}</th>
                  <th className="py-1 text-right font-semibold">{t('insights.tableLength')}</th>
                </tr>
              </thead>
              <tbody>
                {[...history].reverse().map((b) => (
                  <tr key={b.start} className="border-t border-ink/10">
                    <td className="py-1">{fmt(b.start)}</td>
                    <td className="py-1 text-right font-semibold">
                      {b.length}
                      {b.excluded && <span className="ml-1 text-xs font-normal text-ink-soft">*</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {history.some((b) => b.excluded) && <p className="mt-1 text-xs text-ink-soft">* {t('insights.barUnusual')}</p>}
          </details>
        </Card>
      )}

      <Card title={t('insights.patterns')} testId="insights-patterns">
        {patterns.length === 0 ? (
          <p className="text-sm text-ink-soft">{t('insights.patternsEmpty')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {patterns.slice(0, 8).map((pt) => (
              <PatternRow key={`${pt.item.kind}:${pt.item.id}`} pattern={pt} t={t} customLabel={customLabel} />
            ))}
          </ul>
        )}
        {patterns.length > 0 && <p className="mt-3 text-xs text-ink-soft">{t('insights.patternNote')}</p>}
      </Card>

      {changes.length > 0 && (
        <Card title={t('insights.changes')} testId="insights-changes">
          <ul className="flex flex-col gap-2">
            {changes.map((c) => (
              <li key={c.kind} className="rounded-2xl bg-white/70 px-3 py-2">
                {t(`insights.change.${c.kind}.${c.direction}` as MessageKey, { recent: c.recent, before: c.before })}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-soft">{t('insights.changesNote')}</p>
        </Card>
      )}

      {p && (
        <Card title={t('insights.confidence')} testId="insights-confidence">
          <p className="font-semibold">{t(`confidence.${p.confidence}`)}</p>
          <p className="text-sm text-ink-soft">
            {t('insights.confidenceBody', { earliest: fmt(p.nextStart.earliest), latest: fmt(p.nextStart.latest) })}
          </p>
          {model.accuracy.evaluated > 0 && (
            <>
              <p className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-wide text-ink-soft">
                {t('insights.recentChecks')}
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {model.accuracy.errors.slice(-6).map((e, i) => (
                  <li key={i} className="rounded-full bg-white/70 px-3 py-1 text-sm font-semibold">
                    {e === 0
                      ? t('insights.err.onTime')
                      : e > 0
                        ? t('insights.err.later', { n: e })
                        : t('insights.err.earlier', { n: -e })}
                  </li>
                ))}
              </ul>
            </>
          )}
          {model.learned.luteal.samples > 0 && (
            <p className="mt-3 text-sm">
              {t('insights.luteal', { n: model.learned.luteal.samples, days: model.learned.luteal.estimate })}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}

function PatternRow({
  pattern,
  t,
  customLabel,
}: {
  pattern: SymptomPattern;
  t: Translate;
  customLabel: ReadonlyMap<string, string>;
}) {
  const { item, when, count, of, range } = pattern;
  const name =
    item.kind === 'custom' ? customLabel.get(item.id) ?? '' : t(`${item.kind}.${item.id}` as MessageKey);
  const whenText = t(`insights.when.${when}`);
  const sentence =
    item.kind === 'mood'
      ? t('insights.patternMood', { mood: name.toLocaleLowerCase(), when: whenText })
      : t('insights.pattern', { symptom: name, when: whenText });
  const rangeText = range[0] === range[1] ? String(range[0]) : `${range[0]}–${range[1]}`;
  return (
    <li className="rounded-2xl bg-white/70 px-3 py-2">
      <div className="flex items-center gap-2">
        {item.kind === 'mood' && <MoodIcon mood={item.id} size={22} />}
        <p className="font-semibold">{sentence}</p>
      </div>
      <details className="mt-1 text-sm">
        <summary className="cursor-pointer text-leaf-deep">{t('insights.details')}</summary>
        <p className="mt-1 text-ink-soft">{t(`insights.detail.${when}`, { range: rangeText, count, of })}</p>
      </details>
    </li>
  );
}
