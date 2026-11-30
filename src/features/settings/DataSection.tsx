import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { todayIso } from '../../domain/dates';
import { defaultTempUnit } from '../../domain/recent';
import type { Preferences, TempUnit } from '../../domain/types';
import { BackupError, parseBackup } from '../../db/backup';
import { repo } from '../../db/repositories';
import { useI18n } from '../../i18n/i18n';
import { Chip, GlassCard } from '../../components/ui';

/** Saves a file locally via an object URL; nothing leaves the device. */
export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function TrackingSection({ prefs }: { prefs: Preferences }) {
  const { t } = useI18n();
  const customs = useLiveQuery(() => repo.db.customSymptoms.toArray(), []) ?? [];
  const unit: TempUnit = prefs.tempUnit ?? defaultTempUnit(navigator.languages ?? []);
  const sectionKey = { physical: 'section.physical', intimate: 'section.intimate', mood: 'section.mood' } as const;

  return (
    <GlassCard>
      <h2 className="mb-3 font-bold">{t('settings.tempUnit')}</h2>
      <div className="flex gap-2">
        {(['C', 'F'] as const).map((u) => (
          <Chip key={u} selected={unit === u} onClick={() => repo.savePrefs({ tempUnit: u })}>
            °{u}
          </Chip>
        ))}
      </div>

      <h2 className="mb-2 mt-5 font-bold">{t('settings.customSymptoms')}</h2>
      {customs.length === 0 ? (
        <p className="text-sm text-ink-soft">{t('settings.customEmpty')}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {customs
            .sort((a, b) => a.category.localeCompare(b.category) || a.label.localeCompare(b.label))
            .map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 rounded-2xl bg-white/60 px-3 py-2">
                <span className={c.archived ? 'text-ink-soft line-through' : 'font-semibold'}>
                  {c.label}
                  <span className="ml-2 text-xs font-normal text-ink-soft">{t(sectionKey[c.category])}</span>
                </span>
                <button
                  type="button"
                  className="rounded-full px-3 py-1 text-sm font-semibold text-leaf-deep hover:bg-white"
                  onClick={() => repo.setCustomArchived(c.id, !c.archived)}
                  aria-label={`${t(c.archived ? 'settings.show' : 'settings.hide')} ${c.label}`}
                >
                  {t(c.archived ? 'settings.show' : 'settings.hide')}
                </button>
              </li>
            ))}
        </ul>
      )}
    </GlassCard>
  );
}

export function DataSection() {
  const { t } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const stamp = todayIso();

  const exportJson = async () => {
    const backup = await repo.exportBackup();
    downloadFile(`petalli-backup-${stamp}.json`, JSON.stringify(backup, null, 2), 'application/json');
  };
  const exportCsv = async () => {
    // BOM so spreadsheet apps detect UTF-8 (accents, emoji).
    downloadFile(`petalli-${stamp}.csv`, '﻿' + (await repo.exportCsv()), 'text/csv;charset=utf-8');
  };
  const onFile = async (file: File) => {
    setStatus(null);
    try {
      const backup = parseBackup(await file.text());
      if (!window.confirm(t('settings.importConfirm'))) return;
      await repo.restoreBackup(backup);
      setStatus({ ok: true, msg: t('settings.importDone') });
    } catch (e) {
      if (!(e instanceof BackupError)) console.error(e);
      setStatus({ ok: false, msg: t('settings.importError') });
    }
  };

  const btn = 'rounded-full border border-white bg-white/70 px-4 py-2 text-sm font-bold transition hover:bg-white';
  return (
    <GlassCard>
      <h2 className="mb-2 font-bold">{t('settings.data')}</h2>
      <p className="text-sm text-ink-soft">{t('settings.dataBody')}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={exportJson}>
          {t('settings.exportJson')}
        </button>
        <button type="button" className={btn} onClick={exportCsv}>
          {t('settings.exportCsv')}
        </button>
        <button type="button" className={btn} onClick={() => fileRef.current?.click()}>
          {t('settings.import')}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          data-testid="restore-input"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void onFile(f);
          }}
        />
      </div>
      {status && (
        <p role="status" className={`mt-2 text-sm font-semibold ${status.ok ? 'text-leaf-deep' : 'text-danger'}`}>
          {status.msg}
        </p>
      )}
    </GlassCard>
  );
}
