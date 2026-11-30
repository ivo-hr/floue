import type { ReactNode } from 'react';
import { useI18n } from '../i18n/i18n';
import type { MessageKey } from '../i18n/en';
import type { Route } from './router';

const ITEMS: { to: Route; label: MessageKey; icon: ReactNode }[] = [
  {
    to: '/',
    label: 'nav.today',
    icon: (
      <g>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={12} cy={6.5} rx={3} ry={4.6} transform={`rotate(${a} 12 12)`} />
        ))}
        <circle cx={12} cy={12} r={2.6} fill="white" />
      </g>
    ),
  },
  {
    to: '/calendar',
    label: 'nav.calendar',
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <rect x={3.5} y={5} width={17} height={15} rx={4} />
        <path d="M8 3v4M16 3v4M3.5 10h17" />
      </g>
    ),
  },
  {
    to: '/insights',
    label: 'nav.insights',
    icon: (
      <path d="M12 2.5l2.3 5.6 5.9.5-4.5 3.9 1.4 5.8L12 15.2l-5.1 3.1 1.4-5.8-4.5-3.9 5.9-.5z" />
    ),
  },
  {
    to: '/settings',
    label: 'nav.settings',
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
        <circle cx={16} cy={7} r={2.2} />
        <circle cx={10} cy={17} r={2.2} />
      </g>
    ),
  },
];

export function BottomNav({ route, navigate }: { route: Route; navigate: (r: Route) => void }) {
  const { t } = useI18n();
  return (
    <nav
      aria-label="Petalli"
      className="glass glass-strong fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex w-[calc(100%-2rem)] max-w-md justify-around rounded-full px-2 py-1.5"
    >
      {ITEMS.map((item) => {
        const active = route === item.to;
        return (
          <a
            key={item.to}
            href={item.to}
            aria-current={active ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate(item.to);
            }}
            className={`flex min-w-16 flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
              active ? 'bg-white text-leaf-deep shadow-sm' : 'text-ink-soft hover:text-ink'
            }`}
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true">
              {item.icon}
            </svg>
            {t(item.label)}
          </a>
        );
      })}
    </nav>
  );
}
