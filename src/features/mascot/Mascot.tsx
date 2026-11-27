import type { MascotLook } from '../../domain/types';
import { Accessories } from './accessories';
import { CHARACTERS, FLYING } from './characters';

export type MascotMood = 'idle' | 'sleeping' | 'crawling';

/** Floue's mascot is decorative only and never conveys medical information. */
export function isSleepyHour(date: Date = new Date()): boolean {
  const h = date.getHours();
  return h >= 22 || h < 7;
}

interface Props {
  look: MascotLook;
  mood?: MascotMood;
  /** Scale relative to the ~32-unit artwork. */
  scale?: number;
}

/** The character as an SVG <g>, centred on (0,0) and facing up. */
export function MascotFigure({ look, mood = 'idle', scale = 1 }: Props) {
  const Character = CHARACTERS[look.kind];
  const sleeping = mood === 'sleeping';
  const flying = FLYING.has(look.kind);
  const motion = sleeping
    ? undefined
    : flying
      ? 'anim-hover'
      : mood === 'crawling'
        ? 'anim-crawl'
        : 'anim-idle';
  return (
    <g transform={`scale(${scale})`} aria-hidden="true">
      <ellipse cx={0} cy={3} rx={7.5} ry={9} fill="#3d3a4f" opacity={0.07} transform="translate(1 1.5)" />
      <g className={motion}>
        <Character tint={look.tint} sleeping={sleeping} />
        <Accessories kind={look.kind} headwear={look.headwear} glasses={look.glasses} />
      </g>
      {sleeping && (
        <text x={8} y={-12} fontSize={8} fontWeight={800} fill="#6b6880" className="anim-zzz">
          z
        </text>
      )}
    </g>
  );
}

/** Standalone mascot avatar (e.g. for pickers and greetings). */
export function MascotAvatar({ look, size = 56 }: { look: MascotLook; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-20 -22 40 40" aria-hidden="true">
      <MascotFigure look={look} />
    </svg>
  );
}
