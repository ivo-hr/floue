import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { MascotLook, PhaseKey } from '../../domain/types';
import { repo } from '../../db/repositories';
import { useI18n } from '../../i18n/i18n';
import { pickGreetingLine } from './greeting';
import { MascotAvatar, useCheer } from './Mascot';

/** How long to hold the pill to (un)favourite its line. */
export const LONG_PRESS_MS = 500;
/** Moving further than this while holding is a scroll, not a long press. */
const MOVE_TOLERANCE = 10;

/**
 * What the garden friend is up to: a fresh line on every visit, another one on
 * tap. Lines react to the flower's mood, the time, the species, the outfit and
 * the calendar. Press and hold to make the current line a favourite (pink
 * outline and a tiny heart); favourites come up twice as often when they fit.
 * Hold again to remove it.
 */
export function GreetingPill({
  phase,
  look,
  now,
  favourites = [],
  cheer = false,
}: {
  phase: PhaseKey;
  look: MascotLook;
  now: Date;
  /** Favourite lines, as stored in preferences. */
  favourites?: readonly string[];
  /** Smile ^‿^ (e.g. right after logging). */
  cheer?: boolean;
}) {
  const { t, locale } = useI18n();
  const context = { phase, look, now, favourites };
  const [line, setLine] = useState(() => pickGreetingLine(locale, context, t));
  const [taps, setTaps] = useState(0);
  const tapCheer = useCheer(taps, 1400);
  const favourite = favourites.includes(line.template);

  // A new language, phase, friend or outfit deserves a fitting line.
  const contextKey = `${locale}|${phase}|${JSON.stringify(look)}`;
  const firstKey = useRef(contextKey);
  useEffect(() => {
    if (firstKey.current === contextKey) return;
    firstKey.current = contextKey;
    setLine((prev) => pickGreetingLine(locale, context, t, prev.text));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextKey]);

  // Long press: a timer that a release, a scroll or leaving the pill cancels.
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  const held = useRef(false);
  const cancel = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    start.current = null;
  };
  useEffect(() => cancel, []);

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    held.current = false;
    start.current = { x: e.clientX, y: e.clientY };
    const template = line.template;
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      held.current = true;
      navigator.vibrate?.(15);
      setTaps((n) => n + 1); // a little smile
      void repo.toggleFavouriteGreeting(template);
    }, LONG_PRESS_MS);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > MOVE_TOLERANCE) cancel();
  };

  return (
    <button
      type="button"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()} // the long press is ours, not the browser's menu
      onClick={() => {
        if (held.current) {
          held.current = false; // the release after a long press isn't a tap
          return;
        }
        setLine((prev) => pickGreetingLine(locale, context, t, prev.text));
        setTaps((n) => n + 1);
      }}
      className={`glass relative -mt-1 flex touch-manipulation select-none items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-left text-sm font-semibold transition [-webkit-touch-callout:none] active:scale-[0.98] ${
        favourite ? 'ring-2 ring-[#f9a8c8]' : ''
      }`}
      data-testid="greeting"
      data-favourite={favourite || undefined}
    >
      <span className="shrink-0 rounded-full bg-white/80">
        <MascotAvatar look={look} size={32} mood={cheer || tapCheer ? 'happy' : 'idle'} />
      </span>
      <span key={line.text} className="anim-peek" aria-live="polite">
        {line.text}
      </span>
      {favourite && (
        <svg viewBox="-12 -12 24 24" className="absolute -right-1 -top-1 size-4 drop-shadow-sm" aria-hidden="true" data-testid="greeting-heart">
          <path d="M 0 8 C -13 0 -10.5 -10 0 -4.5 C 10.5 -10 13 0 0 8 Z" fill="#ff6f9a" stroke="white" strokeWidth={2.5} strokeLinejoin="round" />
        </svg>
      )}
      <span className="sr-only">
        {favourite ? `${t('today.greetingFavourite')}. ` : ''}
        {t('today.greetingMore')} {t('today.greetingHold')}
      </span>
    </button>
  );
}
