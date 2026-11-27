import { MASCOT_KINDS, type Locale, type Preferences } from '../../domain/types';
import { repo } from '../../db/repositories';
import { useI18n } from '../../i18n/i18n';
import { Chip, GlassCard } from '../../components/ui';
import { MascotAvatar } from '../mascot/Mascot';

export function SettingsScreen({ prefs }: { prefs: Preferences }) {
  const { t } = useI18n();

  const deleteAll = async () => {
    if (window.confirm(t('settings.deleteConfirm'))) await repo.deleteEverything();
  };

  return (
    <div className="flex flex-col gap-4">
      <GlassCard>
        <h2 className="mb-3 font-bold">{t('settings.language')}</h2>
        <div className="flex gap-2">
          {(['en', 'es'] as Locale[]).map((l) => (
            <Chip key={l} selected={prefs.locale === l} onClick={() => repo.savePrefs({ locale: l })}>
              {l === 'en' ? 'English' : 'Español'}
            </Chip>
          ))}
        </div>
      </GlassCard>

      <GlassCard>
        <h2 className="mb-3 font-bold">{t('settings.mascot')}</h2>
        <div className="flex flex-wrap gap-2">
          {MASCOT_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={prefs.mascot.kind === k}
              aria-label={t(`mascot.${k}`)}
              onClick={() => repo.savePrefs({ mascot: { kind: k } })}
              className={`rounded-2xl border p-1.5 transition ${
                prefs.mascot.kind === k
                  ? 'border-leaf-deep bg-white shadow-[var(--shadow-glow)]'
                  : 'border-white/90 bg-white/50 hover:bg-white/80'
              }`}
            >
              <MascotAvatar kind={k} size={44} />
            </button>
          ))}
        </div>
      </GlassCard>

      <GlassCard>
        <h2 className="mb-3 font-bold">{t('settings.motion')}</h2>
        <div className="flex flex-wrap gap-2">
          {(['system', 'on', 'off'] as const).map((m) => (
            <Chip
              key={m}
              selected={prefs.reducedMotion === m}
              onClick={() => repo.savePrefs({ reducedMotion: m })}
            >
              {t(`settings.motion.${m}`)}
            </Chip>
          ))}
        </div>
      </GlassCard>

      <GlassCard>
        <h2 className="mb-2 font-bold">{t('settings.privacy')}</h2>
        <p className="text-sm text-ink-soft">{t('settings.privacyBody')}</p>
        <button
          type="button"
          onClick={deleteAll}
          className="mt-4 rounded-full border border-[#c2416a]/40 bg-white/70 px-4 py-2 text-sm font-bold text-[#a3284f] transition hover:bg-white"
        >
          {t('settings.deleteAll')}
        </button>
      </GlassCard>

      <p className="px-2 text-center text-sm text-ink-soft">{t('settings.moreSoon')}</p>
    </div>
  );
}
