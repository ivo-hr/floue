import { useState } from 'react';
import { addDays, isIsoDate, todayIso, type IsoDate } from '../../domain/dates';
import { MASCOT_KINDS, type Locale, type MascotKind } from '../../domain/types';
import { repo } from '../../db/repositories';
import { useI18n } from '../../i18n/i18n';
import { Chip, GhostButton, GlassCard, Logo, PrimaryButton } from '../../components/ui';
import { MascotAvatar } from '../mascot/Mascot';
import { cloudConfigured, signIn, useCloudStatus } from '../../sync/cloud';
import { CloudConsent } from '../settings/CloudSection';

export const LENGTH_RANGES: readonly { min: number; max: number }[] = [
  { min: 21, max: 23 },
  { min: 24, max: 28 },
  { min: 29, max: 32 },
  { min: 33, max: 37 },
  { min: 38, max: 45 },
];

interface Props {
  onLocaleChange: (l: Locale) => void;
}

export function Onboarding({ onLocaleChange }: Props) {
  const { t, locale } = useI18n();
  const today = todayIso();
  const [step, setStep] = useState(0);
  const [lastPeriod, setLastPeriod] = useState<IsoDate | ''>('');
  const [range, setRange] = useState<{ min: number; max: number } | undefined>();
  const [mascot, setMascot] = useState<MascotKind>('ladybug');
  const [saving, setSaving] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const cloud = useCloudStatus();
  // Signed in from the welcome screen: sync is already on, so skip the offer.
  const signedIn = cloud.phase === 'on';
  // Right after Google sign-in, the first download decides: an existing
  // garden finishes onboarding by itself (settings arrive with onboarded=true).
  const restoring =
    cloud.phase === 'connecting' || (signedIn && !cloud.lastSyncedAt && !cloud.error);

  const finish = async () => {
    setSaving(true);
    if (lastPeriod && isIsoDate(lastPeriod)) await repo.addPeriodStart(lastPeriod, 'onboarding');
    await repo.savePrefs({
      onboarded: true,
      locale,
      mascot: { kind: mascot },
      typicalCycleLength: range,
    });
  };

  const steps = [
    // 0 — welcome
    <div key="welcome" className="flex flex-col items-center gap-5 text-center">
      <Logo className="size-24 drop-shadow-md" />
      <h1 className="text-3xl font-extrabold">{t('onboarding.welcome')}</h1>
      <p className="text-ink-soft">{t('onboarding.intro')}</p>
      <div className="flex gap-2" role="group" aria-label="Language / Idioma">
        <Chip selected={locale === 'en'} onClick={() => onLocaleChange('en')}>
          English
        </Chip>
        <Chip selected={locale === 'es'} onClick={() => onLocaleChange('es')}>
          Español
        </Chip>
      </div>
      {signedIn && cloud.email && (
        <p role="status" className="rounded-2xl bg-white/70 px-4 py-2 text-sm font-semibold">
          {t('onboarding.signedInNew', { email: cloud.email })}
        </p>
      )}
      <PrimaryButton onClick={() => setStep(1)}>{t('onboarding.start')}</PrimaryButton>
      <p className="text-sm text-ink-soft">{t('onboarding.privacy')}</p>
      {cloudConfigured && !signedIn && (
        <div className="flex w-full flex-col items-center gap-2 border-t border-ink/10 pt-4">
          {cloud.error && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {t(`cloud.err.${cloud.error}`)}
            </p>
          )}
          {signingIn ? (
            <div className="w-full rounded-3xl bg-white/60 p-4">
              <CloudConsent
                centered
                onContinue={() => signIn('/')}
                onCancel={() => setSigningIn(false)}
                cancelLabel={t('cloud.cancel')}
              />
            </div>
          ) : (
            <>
              <p className="text-sm font-semibold text-ink-soft">{t('onboarding.haveAccount')}</p>
              <GhostButton onClick={() => setSigningIn(true)} className="puffy inline-flex items-center gap-2 border border-ink/10 bg-white/70 text-ink">
                <GoogleMark /> {t('onboarding.signInGoogle')}
              </GhostButton>
            </>
          )}
        </div>
      )}
    </div>,

    // 1 — last period
    <div key="last" className="flex flex-col gap-4">
      <h2 className="text-2xl font-extrabold">{t('onboarding.lastPeriod.title')}</h2>
      <p className="text-ink-soft">{t('onboarding.lastPeriod.help')}</p>
      <input
        type="date"
        aria-label={t('onboarding.lastPeriod.title')}
        className="glass w-full px-4 py-3 text-lg font-semibold"
        value={lastPeriod}
        min={addDays(today, -120)}
        max={today}
        onChange={(e) => setLastPeriod(e.target.value)}
      />
      <Nav
        t={t}
        back={() => setStep(0)}
        next={() => setStep(2)}
        nextDisabled={!lastPeriod}
        skipLabel={t('onboarding.lastPeriod.unsure')}
        skip={() => {
          setLastPeriod('');
          setStep(2);
        }}
      />
    </div>,

    // 2 — cycle length hint
    <div key="length" className="flex flex-col gap-4">
      <h2 className="text-2xl font-extrabold">{t('onboarding.length.title')}</h2>
      <p className="text-ink-soft">{t('onboarding.length.help')}</p>
      <div className="flex flex-wrap gap-2">
        {LENGTH_RANGES.map((r) => (
          <Chip key={r.min} selected={range?.min === r.min} onClick={() => setRange(r)}>
            {t('onboarding.length.range', r)}
          </Chip>
        ))}
        <Chip selected={range === undefined} onClick={() => setRange(undefined)}>
          {t('onboarding.length.unknown')}
        </Chip>
      </div>
      <Nav t={t} back={() => setStep(1)} next={() => setStep(3)} />
    </div>,

    // 3 — mascot
    <div key="mascot" className="flex flex-col gap-4">
      <h2 className="text-2xl font-extrabold">{t('onboarding.mascot.title')}</h2>
      <p className="text-ink-soft">{t('onboarding.mascot.help')}</p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {MASCOT_KINDS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={mascot === k}
            onClick={() => setMascot(k)}
            className={`flex flex-col items-center gap-1 rounded-3xl border p-3 text-sm font-semibold transition ${
              mascot === k
                ? 'border-leaf-deep bg-white shadow-[var(--shadow-glow)]'
                : 'border-white/90 bg-white/50 hover:bg-white/80'
            }`}
          >
            <MascotAvatar look={{ kind: k }} />
            {t(`mascot.${k}`)}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <GhostButton onClick={() => setStep(2)}>{t('onboarding.back')}</GhostButton>
        {cloudConfigured && !signedIn ? (
          <PrimaryButton onClick={() => setStep(4)}>{t('onboarding.next')}</PrimaryButton>
        ) : (
          <PrimaryButton onClick={finish} disabled={saving}>
            {t('onboarding.finish')}
          </PrimaryButton>
        )}
      </div>
    </div>,

    // 4 — optional cloud sync (only when this build has a cloud project)
    <div key="sync" className="flex flex-col items-center gap-4 text-center">
      <MascotAvatar look={{ kind: mascot }} size={96} mood="happy" />
      <h2 className="text-2xl font-extrabold">{t('onboarding.sync.title')}</h2>
      <p className="text-ink-soft">{t('onboarding.sync.body')}</p>
      <div className="w-full rounded-3xl bg-white/60 p-4">
        <CloudConsent
          centered
          emphasizeCancel
          onContinue={async () => {
            await finish(); // save first: Google sign-in leaves the page
            await signIn();
          }}
          onCancel={() => void finish()}
          cancelLabel={t('onboarding.sync.skip')}
        />
      </div>
      <p className="text-sm text-ink-soft">{t('onboarding.sync.later')}</p>
      <GhostButton onClick={() => setStep(3)} disabled={saving}>
        {t('onboarding.back')}
      </GhostButton>
    </div>,
  ];

  if (restoring) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <GlassCard className="flex flex-col items-center gap-4 p-8 text-center" role="status" aria-live="polite">
          <Logo className="anim-hover size-24 drop-shadow-md" />
          <p className="text-xl font-extrabold">{t('onboarding.restoring')}</p>
          {cloud.email && <p className="text-sm text-ink-soft">{t('cloud.signedInAs', { email: cloud.email })}</p>}
        </GlassCard>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <GlassCard className="p-6 sm:p-8">{steps[step]}</GlassCard>
      {step > 0 && (
        <ol className="mt-5 flex justify-center gap-2" aria-hidden="true">
          {(cloudConfigured && !signedIn ? [1, 2, 3, 4] : [1, 2, 3]).map((s) => (
            <li key={s} className={`h-2 rounded-full transition-all ${s === step ? 'w-6 bg-leaf-deep' : 'w-2 bg-white'}`} />
          ))}
        </ol>
      )}
    </main>
  );

}

function Nav(p: {
  t: ReturnType<typeof useI18n>['t'];
  back: () => void;
  next: () => void;
  nextDisabled?: boolean;
  skip?: () => void;
  skipLabel?: string;
}) {
  return (
    <div className="mt-2 flex items-center justify-between gap-2">
      <GhostButton onClick={p.back}>{p.t('onboarding.back')}</GhostButton>
      <div className="flex items-center gap-2">
        {p.skip && <GhostButton onClick={p.skip}>{p.skipLabel ?? p.t('onboarding.skip')}</GhostButton>}
        <PrimaryButton onClick={p.next} disabled={p.nextDisabled}>
          {p.t('onboarding.next')}
        </PrimaryButton>
      </div>
    </div>
  );
}

/** Google's "G", drawn inline (no external request). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
