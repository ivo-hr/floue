import { useEffect, useRef, useState } from 'react';
import type { MascotLook, PhaseKey } from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { pickGreeting } from './greeting';
import { MascotAvatar, useCheer } from './Mascot';

/**
 * What the garden friend is up to: a fresh line on every visit, another one on
 * tap. Lines react to the flower's mood, the time, the species, the outfit and
 * the calendar.
 */
export function GreetingPill({
  phase,
  look,
  now,
  cheer = false,
}: {
  phase: PhaseKey;
  look: MascotLook;
  now: Date;
  /** Smile ^‿^ (e.g. right after logging). */
  cheer?: boolean;
}) {
  const { t, locale } = useI18n();
  const context = { phase, look, now };
  const [line, setLine] = useState(() => pickGreeting(locale, context, t));
  const [taps, setTaps] = useState(0);
  const tapCheer = useCheer(taps, 1400);

  // A new language, phase, friend or outfit deserves a fitting line.
  const contextKey = `${locale}|${phase}|${JSON.stringify(look)}`;
  const firstKey = useRef(contextKey);
  useEffect(() => {
    if (firstKey.current === contextKey) return;
    firstKey.current = contextKey;
    setLine((prev) => pickGreeting(locale, context, t, prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextKey]);

  return (
    <button
      type="button"
      onClick={() => {
        setLine((prev) => pickGreeting(locale, context, t, prev));
        setTaps((n) => n + 1);
      }}
      className="glass -mt-1 flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-left text-sm font-semibold transition active:scale-[0.98]"
      data-testid="greeting"
    >
      <span className="shrink-0 rounded-full bg-white/80">
        <MascotAvatar look={look} size={32} mood={cheer || tapCheer ? 'happy' : 'idle'} />
      </span>
      <span key={line} className="anim-peek" aria-live="polite">
        {line}
      </span>
      <span className="sr-only">{t('today.greetingMore')}</span>
    </button>
  );
}
