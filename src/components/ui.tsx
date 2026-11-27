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
        'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-[0.97]',
        selected
          ? 'border-leaf-deep bg-white text-ink shadow-[var(--shadow-glow)]'
          : 'border-white/90 bg-white/55 text-ink-soft hover:bg-white/80',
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

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g transform="translate(32 32)">
        {[0, 72, 144, 216, 288].map((a, i) => (
          <ellipse
            key={a}
            rx={9}
            ry={16}
            cy={-14}
            transform={`rotate(${a})`}
            fill={['#f4a6bd', '#a8dcb0', '#ffc39a', '#c9b8ec', '#f4a6bd'][i]}
            stroke="white"
            strokeWidth={2}
          />
        ))}
        <circle r={8} fill="#ffe7b8" stroke="white" strokeWidth={2} />
      </g>
    </svg>
  );
}
