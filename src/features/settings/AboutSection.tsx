import { useI18n } from '../../i18n/i18n';
import { GlassCard, Logo } from '../../components/ui';
import { AUTHOR, DEDICATION, REPO_URL, VERSION_LABEL } from '../../app/about';

/** Settings → About: version, where to reach the author, and a dedication. */
export function AboutSection() {
  const { t } = useI18n();
  return (
    <GlassCard aria-labelledby="about-title" className="flex flex-col items-center gap-3 text-center">
      <Logo className="size-16 drop-shadow-sm" />
      <div>
        <h2 id="about-title" className="text-lg font-extrabold">
          {t('settings.about')}
        </h2>
        <p className="text-sm text-ink-soft" data-testid="app-version">
          {t('about.version', { version: VERSION_LABEL })}
        </p>
      </div>
      <p className="text-sm text-ink-soft">{t('about.contact')}</p>
      <a
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="puffy inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/70 px-4 py-2 text-sm font-bold text-ink transition hover:bg-white"
      >
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true" fill="currentColor">
          <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
        </svg>
        {t('about.repo')}
      </a>
      <p className="text-xs text-ink-soft">{t('about.madeBy', { name: AUTHOR })}</p>
      <p className="mt-1 text-base font-bold" lang="es" data-testid="dedication">
        {DEDICATION}
      </p>
    </GlassCard>
  );
}
