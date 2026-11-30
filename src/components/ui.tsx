import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes, ReactNode } from 'react';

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
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; swatch?: string; tone?: Tone; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cx(
        'chip puffy inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-[0.97]',
        tone && 'toned',
        selected
          ? 'border-leaf-deep bg-white text-ink shadow-[var(--shadow-glow)]'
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
    </button>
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
