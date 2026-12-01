import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { todayIso } from '../../domain/dates';
import { defaultTempUnit } from '../../domain/recent';
import type { CustomSymptom, Preferences, TempUnit } from '../../domain/types';
import { BackupError, parseBackup } from '../../db/backup';
import { repo } from '../../db/repositories';
import { useI18n } from '../../i18n/i18n';
import { Chip, GlassCard } from '../../components/ui';
import { MoodIcon } from '../day/MoodIcon';
import { showUndo } from '../../components/Toast';
import { MoodFacePicker } from '../day/MoodFacePicker';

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
  // Deleted ones are kept only for the days that logged them.
  const active = customs.filter((c) => !c.archived);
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
      {active.length === 0 ? (
        <p className="text-sm text-ink-soft">{t('settings.customEmpty')}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {active
            .sort((a, b) => a.category.localeCompare(b.category) || a.label.localeCompare(b.label))
            .map((c) => (
              <CustomRow key={c.id} custom={c} category={t(sectionKey[c.category])} />
            ))}
        </ul>
      )}
    </GlassCard>
  );
}

/** One custom symptom: delete it, and for moods, change its face. */
function CustomRow({ custom: c, category }: { custom: CustomSymptom; category: string }) {
  const { t } = useI18n();
  const [picking, setPicking] = useState(false);
  const isMood = c.category === 'mood';
  const remove = async () => {
    await repo.deleteCustomSymptom(c.id);
    showUndo(t('toast.customDeleted', { name: c.label }), () => repo.updateCustom(c.id, { archived: false }));
  };
  return (
    <li className="rounded-2xl bg-white/60 px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          {isMood && (
            <button
              type="button"
              onClick={() => setPicking((p) => !p)}
              aria-expanded={picking}
              aria-label={t('settings.changeFace', { name: c.label })}
              className={`shrink-0 rounded-full ${c.icon ? '' : 'flex size-7 items-center justify-center border border-dashed border-ink/30 text-ink-soft'}`}
            >
              {c.icon ? <MoodIcon mood={c.icon} size={28} /> : '+'}
            </button>
          )}
          <span className="min-w-0 font-semibold">
            {c.label}
            <span className="ml-2 text-xs font-normal text-ink-soft">{category}</span>
          </span>
        </span>
        <button
          type="button"
          className="shrink-0 rounded-full px-3 py-1 text-sm font-semibold text-danger hover:bg-white"
          onClick={() => void remove()}
          aria-label={`${t('settings.delete')} ${c.label}`}
        >
          {t('settings.delete')}
        </button>
      </div>
      {isMood && picking && (
        <div className="mt-2">
          <MoodFacePicker
            value={c.icon}
            size={28}
            onChange={(icon) => {
              void repo.setCustomIcon(c.id, icon);
              setPicking(false);
            }}
          />
        </div>
      )}
    </li>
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
