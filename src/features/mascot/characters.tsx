import type { ReactNode } from 'react';
import type { MascotKind } from '../../domain/types';

/**
 * Mascot artwork in the logo's style: chubby, glossy, big heads, blush.
 * Each character faces "up" (−y) in a ~32×32 box centred on (0,0), so it can
 * be rotated to crawl along any petal.
 *
 * Shared gradients (`m-ball`, `m-wing`) don't depend on the tint, so repeated
 * ids across several mascots on a page always render the same.
 */
export type FaceMood = 'open' | 'happy' | 'sleeping';

export interface CharacterProps {
  tint?: string;
  face: FaceMood;
  /** Seconds; staggers blinking between mascots on the same screen. */
  blinkDelay?: number;
}

const INK = '#3a2b3b';
const BLUSH = '#ff9fae';
/** Big, shiny eyes read as cuter; arcs grow a little less. */
const EYE = 1.4;
const ARC = 1.22;

/** Shared definitions; every figure renders them (identical, so duplicates are harmless). */
export function MascotDefs() {
  return (
    <defs>
      <radialGradient id="m-ball" cx="0.36" cy="0.28" r="0.78">
        <stop offset="0" stopColor="white" stopOpacity="0.75" />
        <stop offset="0.38" stopColor="white" stopOpacity="0.12" />
        <stop offset="0.7" stopColor="white" stopOpacity="0" />
        <stop offset="1" stopColor={INK} stopOpacity="0.2" />
      </radialGradient>
      <linearGradient id="m-wing" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="1" stopColor="#cfe9ff" stopOpacity="0.75" />
      </linearGradient>
    </defs>
  );
}

/** A glossy overlay for any shape: pass the same geometry as children. */
function Gloss({ children }: { children: ReactNode }) {
  return (
    <g fill="url(#m-ball)" pointerEvents="none">
      {children}
    </g>
  );
}

interface FaceProps {
  y: number;
  dx: number;
  mood: FaceMood;
  /** Light eyes for dark heads. */
  dark?: boolean;
  /** Eye size multiplier. */
  s?: number;
  mouthY?: number;
  mouth?: boolean;
  blush?: boolean;
  blinkDelay?: number;
}

/** Eyes, smile and cheeks. Open eyes blink; happy eyes are ^‿^ like the logo. */
export function Face({
  y,
  dx,
  mood,
  dark = false,
  s = 1,
  mouthY = y + 2.25 * s,
  mouth = true,
  blush = true,
  blinkDelay = 0,
}: FaceProps) {
  const line = dark ? '#fff7fb' : INK;
  const w = 0.66 * s;
  const e = s * EYE;
  const a = s * ARC;
  return (
    <g data-face={mood}>
      {blush && (
        <g fill={BLUSH} opacity={mood === 'happy' ? 0.85 : 0.6}>
          <ellipse cx={-dx - 1.35 * s} cy={y + 1.75 * s} rx={1.15 * s} ry={0.68 * s} />
          <ellipse cx={dx + 1.35 * s} cy={y + 1.75 * s} rx={1.15 * s} ry={0.68 * s} />
        </g>
      )}
      {mood === 'open' && (
        <g className="anim-blink" style={{ animationDelay: `${blinkDelay}s` }}>
          {[-dx, dx].map((x) =>
            dark ? (
              <g key={x}>
                <ellipse cx={x} cy={y} rx={1.05 * e} ry={1.25 * e} fill="white" />
                <ellipse cx={x} cy={y + 0.15 * e} rx={0.66 * e} ry={0.84 * e} fill={INK} />
                <circle cx={x - 0.26 * e} cy={y - 0.26 * e} r={0.3 * e} fill="white" />
                <circle cx={x + 0.24 * e} cy={y + 0.38 * e} r={0.12 * e} fill="white" opacity={0.8} />
              </g>
            ) : (
              <g key={x}>
                <ellipse cx={x} cy={y} rx={0.85 * e} ry={1.1 * e} fill={INK} />
                <circle cx={x - 0.3 * e} cy={y - 0.42 * e} r={0.36 * e} fill="white" />
                <circle cx={x + 0.3 * e} cy={y + 0.35 * e} r={0.15 * e} fill="white" opacity={0.85} />
              </g>
            ),
          )}
        </g>
      )}
      {mood === 'happy' && (
        <g stroke={line} strokeWidth={w} strokeLinecap="round" fill="none">
          <path d={`M ${-dx - 1 * a} ${y + 0.45 * a} q ${1 * a} ${-1.5 * a} ${2 * a} 0`} />
          <path d={`M ${dx - 1 * a} ${y + 0.45 * a} q ${1 * a} ${-1.5 * a} ${2 * a} 0`} />
        </g>
      )}
      {mood === 'sleeping' && (
        <g stroke={line} strokeWidth={w} strokeLinecap="round" fill="none">
          <path d={`M ${-dx - 1 * a} ${y} q ${1 * a} ${0.9 * a} ${2 * a} 0`} />
          <path d={`M ${dx - 1 * a} ${y} q ${1 * a} ${0.9 * a} ${2 * a} 0`} />
        </g>
      )}
      {mouth && (
        <path
          d={
            mood === 'sleeping'
              ? `M ${-0.35 * s} ${mouthY} h ${0.7 * s}`
              : `M ${-0.85 * s} ${mouthY - 0.2 * s} q ${0.85 * s} ${0.95 * s} ${1.7 * s} 0`
          }
          stroke={line}
          strokeWidth={w * 0.9}
          strokeLinecap="round"
          fill="none"
        />
      )}
    </g>
  );
}

/** Curly antennae with round tips, like the logo's bugs. */
function Antennae({
  y,
  spread,
  len = 4.5,
  color = INK,
  tip = color,
}: {
  y: number;
  spread: number;
  len?: number;
  color?: string;
  tip?: string;
}) {
  return (
    <g>
      <g stroke={color} strokeWidth={0.9} strokeLinecap="round" fill="none">
        <path d={`M ${-spread * 0.4} ${y} q ${-spread * 0.2} ${-len * 0.7} ${-spread} ${-len}`} />
        <path d={`M ${spread * 0.4} ${y} q ${spread * 0.2} ${-len * 0.7} ${spread} ${-len}`} />
      </g>
      <circle cx={-spread} cy={y - len} r={1.15} fill={tip} />
      <circle cx={spread} cy={y - len} r={1.15} fill={tip} />
    </g>
  );
}

/** Short rounded legs. */
function Legs({ color = INK, spread = 9, ys = [-2, 3, 8] }: { color?: string; spread?: number; ys?: number[] }) {
  return (
    <g stroke={color} strokeWidth={1.8} strokeLinecap="round">
      {ys.map((y) => (
        <g key={y}>
          <line x1={-5} y1={y} x2={-spread} y2={y + 1.5} />
          <line x1={5} y1={y} x2={spread} y2={y + 1.5} />
        </g>
      ))}
    </g>
  );
}

function Ladybug({ tint = '#fc625b', face, blinkDelay }: CharacterProps) {
  return (
    <g>
      <Legs />
      <ellipse cx={0} cy={3.5} rx={9.6} ry={9.8} fill={tint} />
      <line x1={0} y1={-4} x2={0} y2={13} stroke={INK} strokeWidth={0.8} opacity={0.7} />
      <g fill={INK}>
        <circle cx={-4.6} cy={0} r={1.7} />
        <circle cx={4.4} cy={1.2} r={1.5} />
        <circle cx={-4.2} cy={7.2} r={1.5} />
        <circle cx={4.8} cy={8} r={1.8} />
        <circle cx={0} cy={11.6} r={1.1} />
      </g>
      <Gloss>
        <ellipse cx={0} cy={3.5} rx={9.6} ry={9.8} />
      </Gloss>
      <Antennae y={-11.5} spread={4.4} len={4} />
      <circle cx={0} cy={-7.5} r={6} fill="#4a3a48" />
      <Gloss>
        <circle cx={0} cy={-7.5} r={6} />
      </Gloss>
      <Face y={-8} dx={2.4} mood={face} dark blinkDelay={blinkDelay} />
    </g>
  );
}

function Bee({ tint = '#ffd25e', face, blinkDelay }: CharacterProps) {
  return (
    <g>
      <g className={face === 'sleeping' ? undefined : 'anim-wing'} fill="url(#m-wing)" stroke="#a9d3f0" strokeWidth={0.6}>
        <ellipse cx={-7.5} cy={0} rx={5.8} ry={3.8} transform="rotate(-28 -7.5 0)" />
        <ellipse cx={7.5} cy={0} rx={5.8} ry={3.8} transform="rotate(28 7.5 0)" />
      </g>
      <ellipse cx={0} cy={5} rx={7} ry={8.5} fill={tint} />
      <clipPath id="m-bee-body">
        <ellipse cx={0} cy={5} rx={7} ry={8.5} />
      </clipPath>
      <g clipPath="url(#m-bee-body)" fill={INK}>
        <rect x={-8} y={3} width={16} height={2.6} rx={1.3} />
        <rect x={-8} y={8} width={16} height={2.6} rx={1.3} />
      </g>
      <path d="M 0 13.2 l -1.3 2.3 h 2.6 z" fill={INK} strokeLinejoin="round" />
      <Gloss>
        <ellipse cx={0} cy={5} rx={7} ry={8.5} />
      </Gloss>
      <Antennae y={-12} spread={4} len={3.8} />
      <circle cx={0} cy={-7} r={6.4} fill={tint} />
      <Gloss>
        <circle cx={0} cy={-7} r={6.4} />
      </Gloss>
      <Face y={-7.4} dx={2.5} mood={face} blinkDelay={blinkDelay} />
    </g>
  );
}

function Caterpillar({ tint = '#c6e684', face, blinkDelay }: CharacterProps) {
  const segments = [13, 8.5, 4, -0.5];
  return (
    <g>
      {segments.map((y) => (
        <g key={y}>
          <circle cx={-4.2} cy={y + 2} r={1.1} fill="#7fbf5a" />
          <circle cx={4.2} cy={y + 2} r={1.1} fill="#7fbf5a" />
          <circle cx={0} cy={y} r={4.8} fill={tint} />
          <Gloss>
            <circle cx={0} cy={y} r={4.8} />
          </Gloss>
        </g>
      ))}
      <Antennae y={-12} spread={4.2} len={3.6} color="#7fbf5a" tip="#9ed46a" />
      <circle cx={0} cy={-7} r={6.6} fill={tint} />
      <Gloss>
        <circle cx={0} cy={-7} r={6.6} />
      </Gloss>
      <Face y={-7.4} dx={2.5} mood={face} blinkDelay={blinkDelay} />
    </g>
  );
}

function Butterfly({ tint = '#f9a8c4', face, blinkDelay }: CharacterProps) {
  return (
    <g>
      <g className={face === 'sleeping' ? undefined : 'anim-wing'}>
        <g fill={tint} stroke="white" strokeWidth={0.7}>
          <ellipse cx={-7.5} cy={-2.5} rx={7.2} ry={6.4} transform="rotate(-22 -7.5 -2.5)" />
          <ellipse cx={7.5} cy={-2.5} rx={7.2} ry={6.4} transform="rotate(22 7.5 -2.5)" />
          <ellipse cx={-6} cy={7} rx={4.8} ry={5.2} transform="rotate(20 -6 7)" />
          <ellipse cx={6} cy={7} rx={4.8} ry={5.2} transform="rotate(-20 6 7)" />
        </g>
        <g fill="#fde29c" opacity={0.9}>
          <ellipse cx={-5.6} cy={-1.5} rx={3.6} ry={3.2} transform="rotate(-22 -5.6 -1.5)" />
          <ellipse cx={5.6} cy={-1.5} rx={3.6} ry={3.2} transform="rotate(22 5.6 -1.5)" />
        </g>
        <g fill="white" opacity={0.85}>
          <circle cx={-11} cy={-5} r={1.2} />
          <circle cx={-12} cy={-1.8} r={0.75} />
          <circle cx={11} cy={-5} r={1.2} />
          <circle cx={12} cy={-1.8} r={0.75} />
        </g>
        <Gloss>
          <ellipse cx={-7.5} cy={-2.5} rx={7.2} ry={6.4} transform="rotate(-22 -7.5 -2.5)" />
          <ellipse cx={7.5} cy={-2.5} rx={7.2} ry={6.4} transform="rotate(22 7.5 -2.5)" />
        </Gloss>
      </g>
      <ellipse cx={0} cy={3} rx={2.2} ry={8.5} fill="#4a3a48" />
      <Antennae y={-11} spread={4} len={4.2} />
      <circle cx={0} cy={-7} r={5} fill="#4a3a48" />
      <Gloss>
        <circle cx={0} cy={-7} r={5} />
      </Gloss>
      <Face y={-7.4} dx={2} s={0.85} mood={face} dark blinkDelay={blinkDelay} />
    </g>
  );
}

function Beetle({ tint = '#4fb8b0', face, blinkDelay }: CharacterProps) {
  return (
    <g>
      <Legs spread={10} />
      <ellipse cx={0} cy={4} rx={8.8} ry={10} fill={tint} />
      <ellipse cx={0} cy={6} rx={6} ry={7.2} fill="#5b5fc7" opacity={0.25} />
      <line x1={0} y1={-4} x2={0} y2={14} stroke={INK} strokeWidth={0.8} opacity={0.5} />
      <Gloss>
        <ellipse cx={0} cy={4} rx={8.8} ry={10} />
      </Gloss>
      <g stroke={INK} strokeWidth={1.1} strokeLinecap="round" fill="none">
        <path d="M -2.6 -12 q -2.4 -2 -2 -5" />
        <path d="M 2.6 -12 q 2.4 -2 2 -5" />
      </g>
      <circle cx={0} cy={-7.3} r={5.8} fill="#4a3a48" />
      <Gloss>
        <circle cx={0} cy={-7.3} r={5.8} />
      </Gloss>
      <Face y={-7.7} dx={2.3} mood={face} dark blinkDelay={blinkDelay} />
    </g>
  );
}

function Snail({ tint = '#f7a6c6', face, blinkDelay }: CharacterProps) {
  return (
    <g>
      <ellipse cx={0} cy={2} rx={5} ry={13} fill="#fde3b0" />
      <Gloss>
        <ellipse cx={0} cy={2} rx={5} ry={13} />
      </Gloss>
      <circle cx={0} cy={5} r={9} fill={tint} />
      <path
        d="M 0 5 m 0 -1.2 a 1.2 1.2 0 1 1 -1.2 1.2 a 2.6 2.6 0 0 1 2.6 -2.6 a 4 4 0 0 1 4 4 a 5.6 5.6 0 0 1 -5.6 5.6 a 7 7 0 0 1 -7 -7"
        fill="none"
        stroke="white"
        strokeWidth={1.3}
        strokeLinecap="round"
        opacity={0.85}
      />
      <Gloss>
        <circle cx={0} cy={5} r={9} />
      </Gloss>
      <Antennae y={-12} spread={4} len={4.5} color="#e9c48a" tip="#f2cf94" />
      <circle cx={0} cy={-7.5} r={5.8} fill="#fde3b0" />
      <Gloss>
        <circle cx={0} cy={-7.5} r={5.8} />
      </Gloss>
      <Face y={-7.8} dx={2.3} mood={face} blinkDelay={blinkDelay} />
    </g>
  );
}

function Frog({ tint = '#8fd18a', face, blinkDelay }: CharacterProps) {
  return (
    <g>
      <g fill={tint}>
        <ellipse cx={-7.5} cy={10} rx={3.8} ry={2.6} transform="rotate(-25 -7.5 10)" />
        <ellipse cx={7.5} cy={10} rx={3.8} ry={2.6} transform="rotate(25 7.5 10)" />
        <ellipse cx={-6.5} cy={1} rx={2} ry={1.4} />
        <ellipse cx={6.5} cy={1} rx={2} ry={1.4} />
      </g>
      <ellipse cx={0} cy={5} rx={8} ry={8} fill={tint} />
      <ellipse cx={0} cy={6.5} rx={5} ry={5} fill="#e9f7cf" opacity={0.8} />
      <Gloss>
        <ellipse cx={0} cy={5} rx={8} ry={8} />
      </Gloss>
      <ellipse cx={0} cy={-5.8} rx={8} ry={6} fill={tint} />
      <circle cx={-4.3} cy={-10} r={3.1} fill={tint} />
      <circle cx={4.3} cy={-10} r={3.1} fill={tint} />
      <Gloss>
        <ellipse cx={0} cy={-5.8} rx={8} ry={6} />
        <circle cx={-4.3} cy={-10} r={3.1} />
        <circle cx={4.3} cy={-10} r={3.1} />
      </Gloss>
      <Face y={-10} dx={4.3} mouthY={-5.2} mood={face} blinkDelay={blinkDelay} />
    </g>
  );
}

function Dragonfly({ tint = '#7ec8e3', face, blinkDelay }: CharacterProps) {
  return (
    <g>
      <g className={face === 'sleeping' ? undefined : 'anim-wing'} fill="url(#m-wing)" stroke="#a9d3f0" strokeWidth={0.6}>
        <ellipse cx={-8.5} cy={-2.5} rx={7.5} ry={2.6} transform="rotate(-8 -8.5 -2.5)" />
        <ellipse cx={8.5} cy={-2.5} rx={7.5} ry={2.6} transform="rotate(8 8.5 -2.5)" />
        <ellipse cx={-8} cy={2.4} rx={7} ry={2.4} transform="rotate(12 -8 2.4)" />
        <ellipse cx={8} cy={2.4} rx={7} ry={2.4} transform="rotate(-12 8 2.4)" />
      </g>
      <rect x={-1.6} y={0} width={3.2} height={15} rx={1.6} fill={tint} />
      <g stroke="white" strokeWidth={0.5} opacity={0.6}>
        <line x1={-1.4} y1={4} x2={1.4} y2={4} />
        <line x1={-1.4} y1={7.5} x2={1.4} y2={7.5} />
        <line x1={-1.4} y1={11} x2={1.4} y2={11} />
      </g>
      <ellipse cx={0} cy={-1.5} rx={2.8} ry={3.4} fill={tint} />
      <circle cx={0} cy={-8} r={5.4} fill={tint} />
      <Gloss>
        <ellipse cx={0} cy={-1.5} rx={2.8} ry={3.4} />
        <circle cx={0} cy={-8} r={5.4} />
      </Gloss>
      <Face y={-8.6} dx={2.2} s={1.05} mood={face} blinkDelay={blinkDelay} />
    </g>
  );
}

/** Zig-zag spikes around an ellipse. */
function spikes(rx: number, ry: number, cy: number, n = 22): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const k = i % 2 === 0 ? 1.22 : 0.98;
    pts.push(`${(Math.sin(a) * rx * k).toFixed(2)} ${(cy - Math.cos(a) * ry * k).toFixed(2)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}
const HEDGEHOG_SPIKES = spikes(8.8, 9.8, 4.5, 15);

function Hedgehog({ tint = '#b98e6a', face, blinkDelay }: CharacterProps) {
  return (
    <g>
      <path d={HEDGEHOG_SPIKES} fill={tint} stroke={tint} strokeWidth={2.2} strokeLinejoin="round" />
      <ellipse cx={0} cy={4.5} rx={8.4} ry={9.2} fill={tint} />
      <g stroke="white" strokeWidth={0.7} strokeLinecap="round" opacity={0.35}>
        <path d="M -4 2 l -1.4 -2" />
        <path d="M 0 4 l 0 -2.4" />
        <path d="M 4 2 l 1.4 -2" />
        <path d="M -2.5 8.5 l -1 -2" />
        <path d="M 2.5 8.5 l 1 -2" />
      </g>
      <Gloss>
        <ellipse cx={0} cy={4.5} rx={8.4} ry={9.2} />
      </Gloss>
      <circle cx={-4.6} cy={-11.4} r={1.7} fill="#f6dcc0" stroke={tint} strokeWidth={0.6} />
      <circle cx={4.6} cy={-11.4} r={1.7} fill="#f6dcc0" stroke={tint} strokeWidth={0.6} />
      <ellipse cx={0} cy={-6.4} rx={6.6} ry={6.2} fill="#f6dcc0" />
      <Gloss>
        <ellipse cx={0} cy={-6.4} rx={6.6} ry={6.2} />
      </Gloss>
      <Face y={-7.6} dx={2.5} mood={face} mouthY={-3.3} blinkDelay={blinkDelay} />
      <ellipse cx={0} cy={-5.2} rx={0.95} ry={0.7} fill={INK} />
      <circle cx={-0.3} cy={-5.4} r={0.25} fill="white" />
    </g>
  );
}

/** An original duck-with-a-shell garden friend. */
function ShellDuck({ tint = '#7fc79a', face, blinkDelay }: CharacterProps) {
  return (
    <g>
      <g fill="#ffa24c">
        <ellipse cx={-5.5} cy={12.5} rx={2.4} ry={1.6} />
        <ellipse cx={5.5} cy={12.5} rx={2.4} ry={1.6} />
      </g>
      <path d="M 0 13 l -1.6 3 q 1.6 0.8 3.2 0 z" fill="#ffe08a" />
      <ellipse cx={0} cy={4.5} rx={8.8} ry={9.4} fill={tint} />
      <ellipse cx={0} cy={4.5} rx={8.8} ry={9.4} fill="none" stroke="#eaf7d8" strokeWidth={1.2} opacity={0.9} />
      <g fill="none" stroke="#eaf7d8" strokeWidth={0.8} opacity={0.85} strokeLinejoin="round">
        <path d="M -2.6 1.5 L 0 0 L 2.6 1.5 L 2.6 4.5 L 0 6 L -2.6 4.5 Z" />
        <path d="M 0 0 L 0 -3.8 M 2.6 1.5 L 6.4 -0.5 M 2.6 4.5 L 6.6 6.8 M 0 6 L 0 10.6 M -2.6 4.5 L -6.6 6.8 M -2.6 1.5 L -6.4 -0.5" />
      </g>
      <Gloss>
        <ellipse cx={0} cy={4.5} rx={8.8} ry={9.4} />
      </Gloss>
      <circle cx={0} cy={-7.4} r={6.2} fill="#ffd95e" />
      <path d="M -0.6 -13.4 q 1.4 -2.6 2.6 -1.2 q -1.2 0.2 -1.4 1.4 z" fill="#ffd95e" />
      <Gloss>
        <circle cx={0} cy={-7.4} r={6.2} />
      </Gloss>
      <Face y={-8.2} dx={2.6} mood={face} mouth={false} blinkDelay={blinkDelay} />
      <ellipse cx={0} cy={-5} rx={2.4} ry={1.3} fill="#ffa24c" />
      <ellipse cx={-0.6} cy={-5.4} rx={0.9} ry={0.4} fill="white" opacity={0.5} />
    </g>
  );
}

export const CHARACTERS: Record<MascotKind, (p: CharacterProps) => ReactNode> = {
  ladybug: Ladybug,
  bee: Bee,
  caterpillar: Caterpillar,
  butterfly: Butterfly,
  beetle: Beetle,
  snail: Snail,
  frog: Frog,
  dragonfly: Dragonfly,
  hedgehog: Hedgehog,
  shellduck: ShellDuck,
};

/** Flying characters hover; the others crawl. */
export const FLYING: ReadonlySet<MascotKind> = new Set(['bee', 'butterfly', 'dragonfly']);
