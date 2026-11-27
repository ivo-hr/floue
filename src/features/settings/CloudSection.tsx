import { useEffect, useState } from 'react';
import { useI18n, type Translate } from '../../i18n/i18n';
import { GhostButton, GlassCard, PrimaryButton } from '../../components/ui';
import {
  cloudConfigured,
  deleteAccount,
  deleteCloudData,
  signIn,
  signOut,
  syncNow,
  useCloudStatus,
} from '../../sync/cloud';

function relative(ts: number, now: number, intlLocale: string, t: Translate): string {
  const minutes = Math.round((now - ts) / 60_000);
  if (minutes < 1) return t('cloud.justNow');
  const rtf = new Intl.RelativeTimeFormat(intlLocale, { numeric: 'auto' });
  if (minutes < 60) return rtf.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(-hours, 'hour');
  return rtf.format(-Math.round(hours / 24), 'day');
}

const dangerClass =
  'rounded-full border border-danger/40 bg-white/70 px-4 py-2 text-sm font-bold text-danger transition hover:bg-white disabled:opacity-50';

/**
 * The explicit consent step before Google sign-in (GDPR Art. 9(2)(a)). Also
 * used at the end of onboarding.
 */
export function CloudConsent({
  onContinue,
  onCancel,
  cancelLabel,
  centered = false,
  emphasizeCancel = false,
}: {
  onContinue: () => Promise<void>;
  onCancel: () => void;
  cancelLabel: string;
  /** Centre title, checkbox and buttons (onboarding screens are centred). */
  centered?: boolean;
  /** Show "stay local" as a green button, an equal choice next to blue Google. */
  emphasizeCancel?: boolean;
}) {
  const { t } = useI18n();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className={centered ? 'flex flex-col items-center' : undefined}>
      <h3 className={`mb-2 text-sm font-bold ${centered ? 'text-center' : ''}`}>{t('cloud.consentTitle')}</h3>
      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-left text-sm text-ink">
        <li>{t('cloud.consent1')}</li>
        <li className="font-semibold">{t('cloud.consent2')}</li>
        <li>{t('cloud.consent3')}</li>
        <li>{t('cloud.consent4')}</li>
      </ul>
      <label className="mt-4 flex items-center gap-2 text-left text-sm font-semibold">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-leaf-deep"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        {t('cloud.agree')}
      </label>
      <div className={`mt-4 flex w-full flex-wrap gap-2 ${centered ? 'flex-col items-stretch' : ''}`}>
        <button
          type="button"
          className="gloss-button-blue px-6 py-3 text-base transition active:scale-[0.97] disabled:opacity-50"
          disabled={!agreed || busy}
          onClick={() => {
            setBusy(true);
            void onContinue().finally(() => setBusy(false));
          }}
        >
          {t('cloud.continueGoogle')}
        </button>
        {emphasizeCancel ? (
          <PrimaryButton onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </PrimaryButton>
        ) : (
          <GhostButton onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </GhostButton>
        )}
      </div>
    </div>
  );
}

export function CloudSection() {
  const { t, intlLocale } = useI18n();
  const status = useCloudStatus();
  const [consenting, setConsenting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  if (!cloudConfigured) return null;

  const danger = async (confirmKey: 'cloud.deleteCloudConfirm' | 'cloud.deleteAccountConfirm', fn: () => Promise<void>) => {
    if (!window.confirm(t(confirmKey))) return;
    setBusy(true);
    setActionError(false);
    try {
      await fn();
    } catch {
      setActionError(true);
    } finally {
      setBusy(false);
    }
  };

  const errorText = status.error && t(`cloud.err.${status.error}`);

  return (
    <GlassCard aria-labelledby="cloud-title">
      <h2 id="cloud-title" className="mb-3 font-bold">
        {t('cloud.title')}
      </h2>

      {status.phase === 'connecting' && <p className="text-sm text-ink-soft">{t('cloud.connecting')}</p>}

      {status.phase === 'off' && !consenting && (
        <>
          <p className="text-sm text-ink-soft">{t('cloud.offBody')}</p>
          {errorText && (
            <p role="alert" className="mt-2 text-sm font-semibold text-danger">
              {errorText}
            </p>
          )}
          <PrimaryButton className="mt-4" onClick={() => setConsenting(true)}>
            {t('cloud.turnOn')}
          </PrimaryButton>
        </>
      )}

      {status.phase === 'off' && consenting && (
        <CloudConsent onContinue={signIn} onCancel={() => setConsenting(false)} cancelLabel={t('cloud.cancel')} />
      )}

      {status.phase === 'on' && (
        <div className="flex flex-col gap-3">
          {status.email && <p className="text-sm font-semibold">{t('cloud.signedInAs', { email: status.email })}</p>}
          <p className="text-sm text-ink-soft" aria-live="polite">
            {status.syncing
              ? t('cloud.syncing')
              : status.lastSyncedAt
                ? t('cloud.lastSynced', { when: relative(status.lastSyncedAt, now, intlLocale, t) })
                : t('cloud.neverSynced')}
            {!status.syncing && status.pending > 0 && <> · {t('cloud.pending', { n: status.pending })}</>}
          </p>
          {errorText && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {errorText}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <PrimaryButton disabled={status.syncing || status.error === 'mismatch'} onClick={() => void syncNow()}>
              {t('cloud.syncNow')}
            </PrimaryButton>
            <GhostButton onClick={() => void signOut()}>{t('cloud.signOut')}</GhostButton>
          </div>
          <p className="text-xs text-ink-soft">{t('cloud.signOutHint')}</p>
          {status.error !== 'mismatch' && (
            <div className="mt-1 flex flex-wrap gap-2 border-t border-ink/10 pt-3">
              <button type="button" disabled={busy} className={dangerClass} onClick={() => void danger('cloud.deleteCloudConfirm', deleteCloudData)}>
                {t('cloud.deleteCloud')}
              </button>
              <button type="button" disabled={busy} className={dangerClass} onClick={() => void danger('cloud.deleteAccountConfirm', deleteAccount)}>
                {t('cloud.deleteAccount')}
              </button>
            </div>
          )}
          {actionError && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {t('cloud.deleteFailed')}
            </p>
          )}
        </div>
      )}
    </GlassCard>
  );
}
