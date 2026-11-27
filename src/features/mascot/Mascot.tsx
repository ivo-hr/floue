import type { MascotKind } from '../../domain/types';
import { CHARACTERS, FLYING } from './characters';

export type MascotMood = 'idle' | 'sleeping';

/** Floue's mascot is decorative only and never conveys medical information. */
export function isSleepyHour(date: Date = new Date()): boolean {
  const h = date.getHours();
  return h >= 22 || h < 7;
}

interface Props {
  kind: MascotKind;
  tint?: string;
  mood?: MascotMood;
  /** Scale relative to the ~32-unit artwork. */
  scale?: number;
}

/** The character as an SVG <g>, centred on (0,0) and facing up. */
export function MascotFigure({ kind, tint, mood = 'idle', scale = 1 }: Props) {
  const Character = CHARACTERS[kind];
  const sleeping = mood === 'sleeping';
  const motion = sleeping ? undefined : FLYING.has(kind) ? 'anim-hover' : 'anim-idle';
  return (
    <g transform={`scale(${scale})`} aria-hidden="true">
      <ellipse cx={0} cy={3} rx={7.5} ry={9} fill="#3d3a4f" opacity={0.07} transform="translate(1 1.5)" />
      <g className={motion}>
        <Character tint={tint} sleeping={sleeping} />
      </g>
      {sleeping && (
        <text x={8} y={-12} fontSize={8} fontWeight={800} fill="#6b6880" className="anim-zzz">
          z
        </text>
      )}
    </g>
  );
}

/** Standalone mascot avatar (e.g. for pickers). */
export function MascotAvatar({ kind, size = 56 }: { kind: MascotKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true">
      <MascotFigure kind={kind} />
    </svg>
  );
}
