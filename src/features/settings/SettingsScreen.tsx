import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type ReactNode } from 'react';
import {
  FACEWEAR,
  HEADWEAR,
  NECKWEAR,
  faceOf,
  neckOf,
  MASCOT_KINDS,
  MASCOT_TINTS,
  PALETTE_IDS,
  PALETTES,
  type Locale,
  type MascotLook,
  type PhaseKey,
  type Preferences,
} from '../../domain/types';
import { repo } from '../../db/repositories';
import { useI18n } from '../../i18n/i18n';
import { Chip, GlassCard } from '../../components/ui';
import { MascotAvatar } from '../mascot/Mascot';
import { mascotName } from '../mascot/greeting';
import { disconnectDevice } from '../../sync/cloud';
import { CloudSection } from './CloudSection';
import { AboutSection } from './AboutSection';
import { NotificationsSection } from './NotificationsSection';
import { disableNotifications, useNotifySettings } from '../../notify/notify';
import { useCloudStatus } from '../../sync/cloud';
import { defaultTempUnit } from '../../domain/recent';
import { VERSION_LABEL } from '../../app/about';
import { DataSection, TrackingSection } from './DataSection';

const SWATCH_PHASES: PhaseKey[] = ['menstruation', 'follicular', 'ovulation', 'luteal'];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <GlassCard>
      <h2 className="mb-3 font-bold">{title}</h2>
      {children}
    </GlassCard>
  );
}

/**
 * A collapsible group of settings cards. Closed, it shows a one-line summary
 * of what's inside; open, its cards appear below it.
 */
function Group({
  id,
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  id: string;
  title: string;
  summary: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="flex flex-col gap-4" aria-labelledby={`group-${id}`} data-testid={`group-${id}`}>
      <button
        type="button"
        id={`group-${id}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="glass puffy flex items-center justify-between gap-3 px-5 py-3.5 text-left transition active:scale-[0.99]"
      >
        <span className="min-w-0">
          <span className="block text-lg font-extrabold">{title}</span>
          <span className="block truncate text-sm text-ink-soft">{summary}</span>
        </span>
        <span className={`text-xl text-ink-soft transition ${open ? 'rotate-90' : ''}`} aria-hidden="true">
          ›
        </span>
      </button>
      {open && children}
    </section>
  );
}

function SubLabel({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-ink-soft">{children}</h3>;
}

/**
 * Head, face and neck items in one dropdown, so the animal and colour stay
 * quick to change. Closed, it shows what the friend is wearing.
 */
function AccessoriesPicker({ look, setLook }: { look: MascotLook; setLook: (patch: Partial<MascotLook>) => void }) {
  const { t } = useI18n();
  const face = faceOf(look);
  const neck = neckOf(look);
  const worn = [
    look.headwear && t(`headwear.${look.headwear}`),
    face && t(`eyewear.${face}`),
    neck && t(`neck.${neck}`),
  ].filter(Boolean);
  // Choosing a face or neck item also clears the flags older looks used.
  const setFace = (f: (typeof FACEWEAR)[number] | undefined) => setLook({ face: f, glasses: undefined, sunglasses: undefined });
  const setNeck = (n: (typeof NECKWEAR)[number] | undefined) => setLook({ neck: n, scarf: undefined });
  return (
    <details className="group mt-4 rounded-2xl bg-mint/40">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <span className="min-w-0">
          <span className="block font-bold">{t('settings.accessories')}</span>
          <span className="block truncate text-sm text-ink-soft">{worn.length ? worn.join(' · ') : t('settings.accessoriesNone')}</span>
        </span>
        <span className="transition group-open:rotate-90" aria-hidden="true">
          ›
        </span>
      </summary>
      <div className="px-4 pb-4">
        <SubLabel>{t('settings.headwear')}</SubLabel>
        <div className="flex flex-wrap gap-2">
          <Chip selected={!look.headwear} onClick={() => setLook({ headwear: undefined })}>
            {t('headwear.none')}
          </Chip>
          {HEADWEAR.map((h) => (
            <Chip key={h} selected={look.headwear === h} onClick={() => setLook({ headwear: h })}>
              {t(`headwear.${h}`)}
            </Chip>
          ))}
        </div>

        <SubLabel>{t('settings.eyewear')}</SubLabel>
        <div className="flex flex-wrap gap-2">
          <Chip selected={!face} onClick={() => setFace(undefined)}>
            {t('eyewear.none')}
          </Chip>
          {FACEWEAR.map((f) => (
            <Chip key={f} selected={face === f} onClick={() => setFace(f)}>
              {t(`eyewear.${f}`)}
            </Chip>
          ))}
        </div>

        <SubLabel>{t('settings.extras')}</SubLabel>
        <div className="flex flex-wrap gap-2">
          <Chip selected={!neck} onClick={() => setNeck(undefined)}>
            {t('neck.none')}
          </Chip>
          {NECKWEAR.map((n) => (
            <Chip key={n} selected={neck === n} onClick={() => setNeck(n)}>
              {t(`neck.${n}`)}
            </Chip>
          ))}
        </div>
      </div>
    </details>
  );
}

export function SettingsScreen({ prefs }: { prefs: Preferences }) {
  const { t } = useI18n();
  const look = prefs.mascot;
  const setLook = (patch: Partial<MascotLook>) => repo.patchMascot(patch);
  const palette = prefs.palette ?? 'garden'; // older installs had no palette id
  const customCount = useLiveQuery(() => repo.db.customSymptoms.filter((c) => !c.archived).count(), []) ?? 0;
  const cloud = useCloudStatus();
  const reminders = useNotifySettings();
  const summaries = {
    look: [mascotName(look, t), t(`palette.${palette}`), t(`settings.theme.${prefs.theme ?? 'system'}`)].join(' · '),
    tracking: t('settings.group.trackingSummary', {
      unit: prefs.tempUnit ?? defaultTempUnit(navigator.languages ?? []),
      count: customCount,
    }),
    data: [
      t(cloud.phase === 'on' ? 'settings.group.cloudOn' : 'settings.group.cloudOff'),
      t(reminders.enabled ? 'settings.group.remindersOn' : 'settings.group.remindersOff'),
    ].join(' · '),
    about: t('about.version', { version: VERSION_LABEL }),
  };

  const deleteAll = async () => {
    if (!window.confirm(t('settings.deleteConfirm'))) return;
    await disconnectDevice(); // stop syncing first; the cloud copy is not touched
    await disableNotifications(); // and remove this device's reminders from the server
    await repo.deleteEverything();
  };

  return (
    <div className="flex flex-col gap-4">
      <Group id="look" title={t('settings.group.look')} summary={summaries.look} defaultOpen>
        <Section title={t('settings.mascot')}>
          <div className="flex items-center gap-4">
            <div className="rounded-3xl bg-white/70 p-1 shadow-inner">
              <MascotAvatar look={look} size={88} cheerOnTap />
            </div>
            <NameInput look={look} onSave={(name) => setLook({ name })} />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {MASCOT_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={look.kind === k}
                aria-label={t(`mascot.${k}`)}
                onClick={() => setLook({ kind: k, tint: undefined })}
                className={`rounded-2xl border p-1.5 transition ${
                  look.kind === k
                    ? 'border-leaf-deep bg-white shadow-[var(--shadow-glow)]'
                    : 'border-white/90 bg-white/50 hover:bg-white/80'
                }`}
              >
                <MascotAvatar look={{ kind: k }} size={40} />
              </button>
            ))}
          </div>

          <SubLabel>{t('settings.mascotColour')}</SubLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('settings.mascotColour')}>
            <button
              type="button"
              aria-pressed={!look.tint}
              aria-label={t('settings.mascotColourDefault')}
              onClick={() => setLook({ tint: undefined })}
              className={`flex size-9 items-center justify-center rounded-full border-2 bg-white/70 text-xs font-bold ${
                !look.tint ? 'border-leaf-deep' : 'border-white'
              }`}
            >
              ✦
            </button>
            {MASCOT_TINTS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={look.tint === c}
                aria-label={c}
                onClick={() => setLook({ tint: c })}
                className={`size-9 rounded-full border-2 shadow-sm ${look.tint === c ? 'border-leaf-deep' : 'border-white'}`}
                style={{ background: c }}
              />
            ))}
          </div>

          <AccessoriesPicker look={look} setLook={setLook} />
        </Section>

        <Section title={t('settings.colours')}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PALETTE_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={palette === id}
                onClick={() => repo.savePrefs({ palette: id, phaseColors: { ...PALETTES[id] } })}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-3 text-left text-sm font-semibold transition ${
                  palette === id
                    ? 'border-leaf-deep bg-white shadow-[var(--shadow-glow)]'
                    : 'border-white/90 bg-white/50 hover:bg-white/80'
                }`}
              >
                <span className="flex gap-1" aria-hidden="true">
                  {SWATCH_PHASES.map((p) => (
                    <svg key={p} viewBox="0 0 12 16" className="h-6 w-4.5">
                      <path d="M 6 15 C 1 11 0.5 6 6 1 C 11.5 6 11 11 6 15 Z" fill={PALETTES[id][p]} stroke="white" />
                    </svg>
                  ))}
                </span>
                {t(`palette.${id}`)}
              </button>
            ))}
          </div>
        </Section>

        <Section title={t('settings.language')}>
          <div className="flex gap-2">
            {(['en', 'es'] as Locale[]).map((l) => (
              <Chip key={l} selected={prefs.locale === l} onClick={() => repo.savePrefs({ locale: l })}>
                {l === 'en' ? 'English' : 'Español'}
              </Chip>
            ))}
          </div>
          <SubLabel>{t('settings.weekStart')}</SubLabel>
          <div className="flex flex-wrap gap-2">
            {(['locale', 'monday', 'sunday'] as const).map((w) => (
              <Chip key={w} selected={prefs.weekStart === w} onClick={() => repo.savePrefs({ weekStart: w })}>
                {t(`settings.weekStart.${w}`)}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title={t('settings.theme')}>
          <div className="flex flex-wrap gap-2">
            {(['system', 'light', 'dark'] as const).map((m) => (
              <Chip key={m} selected={(prefs.theme ?? 'system') === m} onClick={() => repo.savePrefs({ theme: m })}>
                {t(`settings.theme.${m}`)}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title={t('settings.motion')}>
          <div className="flex flex-wrap gap-2">
            {(['system', 'on', 'off'] as const).map((m) => (
              <Chip key={m} selected={prefs.reducedMotion === m} onClick={() => repo.savePrefs({ reducedMotion: m })}>
                {t(`settings.motion.${m}`)}
              </Chip>
            ))}
          </div>
        </Section>
      </Group>

      <Group id="tracking" title={t('settings.group.tracking')} summary={summaries.tracking}>
        <TrackingSection prefs={prefs} />
      </Group>

      <Group id="data" title={t('settings.group.data')} summary={summaries.data}>
        <CloudSection />

        <NotificationsSection prefs={prefs} />

        <DataSection />

        <Section title={t('settings.privacy')}>
          <p className="text-sm text-ink-soft">{t('settings.privacyBody')}</p>
          <button
            type="button"
            onClick={deleteAll}
            className="mt-4 rounded-full border border-danger/40 bg-white/70 px-4 py-2 text-sm font-bold text-danger transition hover:bg-white"
          >
            {t('settings.deleteAll')}
          </button>
        </Section>
      </Group>

      <Group id="about" title={t('settings.group.about')} summary={summaries.about}>
        <AboutSection />
      </Group>
    </div>
  );
}

function NameInput({ look, onSave }: { look: MascotLook; onSave: (name: string | undefined) => void }) {
  const { t } = useI18n();
  const [value, setValue] = useState(look.name ?? '');
  return (
    <label className="flex flex-1 flex-col gap-1">
      <span className="text-xs font-bold uppercase tracking-wide text-ink-soft">{t('settings.mascotName')}</span>
      <input
        type="text"
        maxLength={20}
        value={value}
        placeholder={mascotName({ ...look, name: undefined }, t)}
        onChange={(e) => {
          setValue(e.target.value);
          onSave(e.target.value.trim() || undefined);
        }}
        className="w-full rounded-2xl border border-white bg-white/70 px-4 py-2 font-semibold placeholder:text-ink-soft/70"
      />
    </label>
  );
}
