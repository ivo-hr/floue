import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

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
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; swatch?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cx(
        'puffy inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-[0.97]',
        selected
          ? 'border-leaf-deep bg-white text-ink shadow-[var(--shadow-glow)]'
          : 'border-ink/10 bg-mint/70 text-ink-soft hover:bg-white',
        className,
      )}
      {...rest}
    >
      {swatch && (
        <span className="size-3 rounded-full border border-white" style={{ background: swatch }} />
      )}
      {children}
    </button>
  );
}

/** The Floue logo (from design/logo.png, exported to public/logo.webp). */
export function Logo({ className }: { className?: string }) {
  return <img src="/logo.webp" alt="" aria-hidden="true" width={320} height={320} className={className} draggable={false} />;
}
