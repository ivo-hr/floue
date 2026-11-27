import type { ReactNode } from 'react';
import type { MascotKind } from '../../domain/types';

/**
 * Mascot artwork. Each character is drawn facing "up" (−y) in a ~32×32 box
 * centred on (0,0), so it can be rotated to crawl along any petal.
 */
export interface CharacterProps {
  tint?: string;
  sleeping: boolean;
}

function Eyes({ y, dx = 2.4, sleeping }: { y: number; dx?: number; sleeping: boolean }) {
  if (sleeping) {
    return (
      <g stroke="#2b2838" strokeWidth={0.9} strokeLinecap="round" fill="none">
        <path d={`M ${-dx - 1} ${y} q 1 0.9 2 0`} />
        <path d={`M ${dx - 1} ${y} q 1 0.9 2 0`} />
      </g>
    );
  }
  return (
    <g>
      <circle cx={-dx} cy={y} r={1.3} fill="white" />
      <circle cx={dx} cy={y} r={1.3} fill="white" />
      <circle cx={-dx} cy={y - 0.3} r={0.65} fill="#2b2838" />
      <circle cx={dx} cy={y - 0.3} r={0.65} fill="#2b2838" />
    </g>
  );
}

function Legs({ color = '#2b2838', spread = 9 }: { color?: string; spread?: number }) {
  return (
    <g stroke={color} strokeWidth={1.2} strokeLinecap="round">
      {[-4, 1, 6].map((y) => (
        <g key={y}>
          <line x1={-5} y1={y} x2={-spread} y2={y + 2} />
          <line x1={5} y1={y} x2={spread} y2={y + 2} />
        </g>
      ))}
    </g>
  );
}

function Ladybug({ tint = '#e8505b', sleeping }: CharacterProps) {
  return (
    <g>
      <Legs />
      <g stroke="#2b2838" strokeWidth={0.9} strokeLinecap="round" fill="none">
        <path d="M -2 -12 q -2 -4 -4 -5" />
        <path d="M 2 -12 q 2 -4 4 -5" />
      </g>
      <circle cx={0} cy={-9.5} r={5} fill="#2b2838" />
      <ellipse cx={0} cy={1.5} rx={9.5} ry={10.5} fill={tint} />
      <line x1={0} y1={-8.5} x2={0} y2={12} stroke="#2b2838" strokeWidth={0.9} />
      <g fill="#2b2838">
        <circle cx={-4.5} cy={-2.5} r={1.8} />
        <circle cx={4.5} cy={-1} r={1.6} />
        <circle cx={-4} cy={5.5} r={1.5} />
        <circle cx={4.8} cy={6.5} r={1.8} />
      </g>
      <ellipse cx={-3.5} cy={-4} rx={2.8} ry={1.6} fill="white" opacity={0.45} />
      <Eyes y={-10.5} dx={2.1} sleeping={sleeping} />
    </g>
  );
}

function Bee({ tint = '#ffd25e', sleeping }: CharacterProps) {
  return (
    <g>
      <g className={sleeping ? undefined : 'anim-wing'} fill="#d9f1ff" stroke="#9bc9e6" strokeWidth={0.6} opacity={0.9}>
        <ellipse cx={-7.5} cy={-2} rx={5.5} ry={3.5} transform="rotate(-25 -7.5 -2)" />
        <ellipse cx={7.5} cy={-2} rx={5.5} ry={3.5} transform="rotate(25 7.5 -2)" />
      </g>
      <ellipse cx={0} cy={2} rx={6.5} ry={10} fill={tint} />
      <clipPath id="bee-body">
        <ellipse cx={0} cy={2} rx={6.5} ry={10} />
      </clipPath>
      <g clipPath="url(#bee-body)" fill="#2b2838">
        <rect x={-8} y={0} width={16} height={2.6} />
        <rect x={-8} y={5} width={16} height={2.6} />
        <rect x={-8} y={10} width={16} height={3} />
      </g>
      <path d="M 0 12 l -1.2 2.5 h 2.4 z" fill="#2b2838" />
      <circle cx={0} cy={-9} r={4.8} fill="#2b2838" />
      <g stroke="#2b2838" strokeWidth={0.9} strokeLinecap="round" fill="none">
        <path d="M -1.5 -13 q -1.5 -3 -3.5 -4" />
        <path d="M 1.5 -13 q 1.5 -3 3.5 -4" />
      </g>
      <ellipse cx={-2.5} cy={-3} rx={2} ry={1.2} fill="white" opacity={0.5} />
      <Eyes y={-9.5} dx={1.9} sleeping={sleeping} />
    </g>
  );
}

function Caterpillar({ tint = '#8fd18a', sleeping }: CharacterProps) {
  const segments = [12, 7, 2, -3];
  return (
    <g>
      {segments.map((y, i) => (
        <g key={y}>
          <circle cx={0} cy={y} r={4.6} fill={tint} stroke="#5ea85a" strokeWidth={0.6} />
          <circle cx={i % 2 ? 1.5 : -1.5} cy={y - 1.5} r={1.2} fill="white" opacity={0.45} />
        </g>
      ))}
      <circle cx={0} cy={-9} r={5.6} fill={tint} stroke="#5ea85a" strokeWidth={0.6} />
      <g stroke="#5ea85a" strokeWidth={1} strokeLinecap="round" fill="none">
        <path d="M -2 -14 l -1.5 -3" />
        <path d="M 2 -14 l 1.5 -3" />
      </g>
      <circle cx={-3.5} cy={-17} r={1.1} fill="#ffb3c7" />
      <circle cx={3.5} cy={-17} r={1.1} fill="#ffb3c7" />
      <Eyes y={-9.5} dx={2.2} sleeping={sleeping} />
      <circle cx={-3.6} cy={-7} r={0.9} fill="#ffb3c7" opacity={0.8} />
      <circle cx={3.6} cy={-7} r={0.9} fill="#ffb3c7" opacity={0.8} />
    </g>
  );
}

function Butterfly({ tint = '#c9b8ec', sleeping }: CharacterProps) {
  return (
    <g>
      <g className={sleeping ? undefined : 'anim-wing'}>
        <g fill={tint} stroke="white" strokeWidth={0.8}>
          <ellipse cx={-7} cy={-4} rx={7} ry={6} transform="rotate(-20 -7 -4)" />
          <ellipse cx={7} cy={-4} rx={7} ry={6} transform="rotate(20 7 -4)" />
        </g>
        <g fill="#ffc39a" stroke="white" strokeWidth={0.8}>
          <ellipse cx={-5.5} cy={6} rx={4.5} ry={5} transform="rotate(20 -5.5 6)" />
          <ellipse cx={5.5} cy={6} rx={4.5} ry={5} transform="rotate(-20 5.5 6)" />
        </g>
        <circle cx={-8} cy={-5} r={1.6} fill="white" opacity={0.7} />
        <circle cx={8} cy={-5} r={1.6} fill="white" opacity={0.7} />
      </g>
      <ellipse cx={0} cy={2} rx={1.8} ry={9} fill="#4a4560" />
      <circle cx={0} cy={-8.5} r={2.8} fill="#4a4560" />
      <g stroke="#4a4560" strokeWidth={0.8} strokeLinecap="round" fill="none">
        <path d="M -1 -11 q -1.5 -3 -3.5 -4.5" />
        <path d="M 1 -11 q 1.5 -3 3.5 -4.5" />
      </g>
      <Eyes y={-9} dx={1.3} sleeping={sleeping} />
    </g>
  );
}

function Beetle({ tint = '#3fa7a0', sleeping }: CharacterProps) {
  return (
    <g>
      <Legs spread={10} />
      <defs>
        <linearGradient id="beetle-shell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9be3d0" />
          <stop offset="0.5" stopColor={tint} />
          <stop offset="1" stopColor="#5b5fc7" />
        </linearGradient>
      </defs>
      <circle cx={0} cy={-10} r={4.4} fill="#2b2838" />
      <g stroke="#2b2838" strokeWidth={1} strokeLinecap="round" fill="none">
        <path d="M -2.5 -13 q -2 -2 -1.5 -5" />
        <path d="M 2.5 -13 q 2 -2 1.5 -5" />
      </g>
      <rect x={-6.5} y={-8} width={13} height={5} rx={2.5} fill="#2b2838" />
      <ellipse cx={0} cy={4} rx={8.5} ry={10} fill="url(#beetle-shell)" />
      <line x1={0} y1={-5} x2={0} y2={14} stroke="#2b2838" strokeWidth={0.8} opacity={0.6} />
      <ellipse cx={-3.5} cy={0} rx={2.2} ry={4} fill="white" opacity={0.4} />
      <Eyes y={-10.5} dx={1.8} sleeping={sleeping} />
    </g>
  );
}

export const CHARACTERS: Record<MascotKind, (p: CharacterProps) => ReactNode> = {
  ladybug: Ladybug,
  bee: Bee,
  caterpillar: Caterpillar,
  butterfly: Butterfly,
  beetle: Beetle,
};

/** Flying characters hover; the others crawl. */
export const FLYING: ReadonlySet<MascotKind> = new Set(['bee', 'butterfly']);
