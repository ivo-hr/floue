import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { useLongPress } from './useLongPress';

/**
 * Soft colour coding for logging pills, so each kind of entry is easy to spot.
 * Tints are mixed with the surface colour, so they work in light and dark.
 */
export const TONES = {
  flow: '#f2809c',
  physical: '#fb9f63',
  intimate: '#b49af0',
  mood: '#ffc93d',
  energy: '#6fcf86',
  tests: '#6fb2f0',
  sex: '#e47fd2',
  meds: '#4fc4b6',
  sleep: '#8c97f0',
  notes: '#c6ab8e',
} as const;
export type Tone = keyof typeof TONES;

/** Spread on any container: chips inside it take that tone. */
export function toneScope(tone: Tone): { className: string; style: CSSProperties } {
  return { className: 'toned', style: { '--tone': TONES[tone] } as CSSProperties };
}

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export function GlassCard({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('glass p-5', className)} {...rest} />;
}

export function PrimaryButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cx(
        'gloss-button px-6 py-3 text-base transition active:scale-[0.97] disabled:opacity-50',
        className,
      )}
      {...rest}
    />
  );
}

export function GhostButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cx(
        'rounded-full px-4 py-2 font-semibold text-ink-soft transition hover:bg-white/60 active:scale-[0.97]',
        className,
      )}
      {...rest}
    />
  );
}

export function Chip({
  selected,
  className,
  children,
  swatch,
  tone,
  style,
  pinned,
  partial,
  onLongPress,
  onClick,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
  /** Some of several edited days have it: drawn half-filled, read as "mixed". */
  partial?: boolean;
  swatch?: string;
  tone?: Tone;
  /** Shows a tiny pin (pinned to Quick log). */
  pinned?: boolean;
  /** Press and hold; the click after a hold is ignored. */
  onLongPress?: () => void;
  children: ReactNode;
}) {
  const { swallowClick, ...hold } = useLongPress(onLongPress);
  return (
    <button
      type="button"
      aria-pressed={partial && !selected ? 'mixed' : selected}
      data-pinned={pinned || undefined}
      onClick={(e) => {
        if (swallowClick?.()) return;
        onClick?.(e);
      }}
      {...hold}
      className={cx(
        'chip puffy relative inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-[0.97]',
        onLongPress && 'touch-manipulation select-none [-webkit-touch-callout:none]',
        tone && 'toned',
        selected
          ? 'border-leaf-deep bg-white text-ink shadow-[var(--shadow-glow)]'
          : partial
            ? 'chip-partial border-dashed border-leaf-deep text-ink'
            : 'border-ink/10 bg-mint/70 text-ink-soft hover:bg-white',
        className,
      )}
      style={tone ? ({ '--tone': TONES[tone], ...style } as CSSProperties) : style}
      {...rest}
    >
      {swatch && (
        <span className="size-3 rounded-full border border-white" style={{ background: swatch }} />
      )}
      {children}
      {pinned && <PinBadge />}
    </button>
  );
}

/** A tiny pin in a pill's corner: this pill is pinned to Quick log. */
export function PinBadge() {
  return (
    <svg viewBox="-12 -12 24 24" className="absolute -right-1 -top-1 size-4 drop-shadow-sm" aria-hidden="true" data-testid="pin">
      <circle r={10.5} fill="#4f9e6e" stroke="white" strokeWidth={2.5} />
      <path d="M -2.6 -5.2 h 5.2 l -0.8 3.6 l 2.4 2 h -8.4 l 2.4 -2 z M 0 0.4 v 5" fill="white" stroke="white" strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** The Petalli logo (from design/logo.png, exported to public/logo.webp). */
export function Logo({ className }: { className?: string }) {
  return <img src="/logo.webp" alt="" aria-hidden="true" width={320} height={320} className={className} draggable={false} />;
}

/** An on/off switch with its label (role="switch"). */
export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-2xl px-1 py-2 text-left transition disabled:opacity-50"
    >
      <span className="flex flex-col">
        <span className="text-sm font-semibold">{label}</span>
        {hint && <span className="text-xs text-ink-soft">{hint}</span>}
      </span>
      <span
        aria-hidden="true"
        className={cx(
          'puffy relative h-7 w-12 shrink-0 rounded-full border transition',
          checked ? 'border-leaf-deep bg-leaf-deep' : 'border-ink/15 bg-mint',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 size-5.5 rounded-full bg-white shadow transition-all',
            checked ? 'left-[1.45rem]' : 'left-0.5',
          )}
          style={{ background: '#ffffff' }}
        />
      </span>
    </button>
  );
}
