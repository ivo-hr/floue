import type { Facewear, Headwear, MascotKind, Neckwear } from '../../domain/types';

/**
 * Where each character's head, eyes, mouth and neck are (in its own ~32-unit
 * space). `s` is the face scale passed to <Face>; `mouthY` matches its mouth.
 */
export const ANCHORS: Record<
  MascotKind,
  { headY: number; headR: number; eyeY: number; eyeDx: number; s: number; mouthY: number; neckY: number; neckR: number }
> = {
  ladybug: { headY: -7.5, headR: 6, eyeY: -8, eyeDx: 2.4, s: 1, mouthY: -5.75, neckY: -2.2, neckR: 5 },
  bee: { headY: -7, headR: 6.4, eyeY: -7.4, eyeDx: 2.5, s: 1, mouthY: -5.15, neckY: -1.2, neckR: 5 },
  caterpillar: { headY: -7, headR: 6.6, eyeY: -7.4, eyeDx: 2.5, s: 1, mouthY: -5.15, neckY: -1, neckR: 4.8 },
  butterfly: { headY: -7, headR: 5, eyeY: -7.4, eyeDx: 2, s: 0.85, mouthY: -5.5, neckY: -2.6, neckR: 3 },
  beetle: { headY: -7.3, headR: 5.8, eyeY: -7.7, eyeDx: 2.3, s: 1, mouthY: -5.45, neckY: -2, neckR: 5 },
  snail: { headY: -7.5, headR: 5.8, eyeY: -7.8, eyeDx: 2.3, s: 1, mouthY: -5.55, neckY: -2, neckR: 4.4 },
  frog: { headY: -7, headR: 7, eyeY: -10, eyeDx: 4.3, s: 1, mouthY: -5.2, neckY: -0.6, neckR: 6.4 },
  dragonfly: { headY: -8, headR: 5.4, eyeY: -8.6, eyeDx: 2.2, s: 1.05, mouthY: -6.25, neckY: -3.2, neckR: 3 },
  hedgehog: { headY: -6.4, headR: 6.4, eyeY: -7.6, eyeDx: 2.5, s: 1, mouthY: -3.3, neckY: -0.6, neckR: 5.8 },
  shellduck: { headY: -7.4, headR: 6.2, eyeY: -8.2, eyeDx: 2.6, s: 1, mouthY: -5, neckY: -1.6, neckR: 5 },
};

type Anchor = (typeof ANCHORS)[MascotKind];

const INK = '#3a2b3b';
const PINK = '#f78fb3';
const LILAC = '#b4b6f5';
const PURPLE = '#7b6fd6';
const GOLD = '#ffd25e';
const GOLD_EDGE = '#d9a630';

/** A heart centred on (0,0), about 2 units wide at k = 1. */
const heart = (k = 1) =>
  `M 0 ${0.75 * k} C ${-1.3 * k} ${-0.1 * k} ${-1.05 * k} ${-1.05 * k} 0 ${-0.45 * k} C ${1.05 * k} ${-1.05 * k} ${1.3 * k} ${-0.1 * k} 0 ${0.75 * k} Z`;

/** An ellipse as a path (for eye holes cut with evenodd). */
const ellipsePath = (cx: number, cy: number, rx: number, ry: number) =>
  `M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${2 * rx} 0 a ${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;

/** A five-pointed star centred on (0,0). */
const star = (r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    return `${i ? 'L' : 'M'} ${(Math.cos(a) * d).toFixed(2)} ${(Math.sin(a) * d).toFixed(2)}`;
  }).join(' ') + ' Z';

/** Points along a necklace that hangs from the neck (quadratic curve). */
function necklace(y: number, r: number, n: number, spread = 0.9, drop = 0.9) {
  const p0 = { x: -r * spread, y: y - 0.6 };
  const p1 = { x: 0, y: y + r * drop };
  const p2 = { x: r * spread, y: y - 0.6 };
  const path = `M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`;
  const points = Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const u = 1 - t;
    return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y };
  });
  return { path, points, bottom: 0.25 * p0.y + 0.5 * p1.y + 0.25 * p2.y };
}

// ─── Head ───────────────────────────────────────────────────────────────────

function Bow() {
  return (
    <g>
      <path d="M 0 0 C -2 -3 -5 -3.2 -4.6 0 C -5 3.2 -2 3 0 0 Z" fill={PINK} stroke="white" strokeWidth={0.5} />
      <path d="M 0 0 C 2 -3 5 -3.2 4.6 0 C 5 3.2 2 3 0 0 Z" fill={PINK} stroke="white" strokeWidth={0.5} />
      <circle r={1.3} fill="#e8679a" stroke="white" strokeWidth={0.4} />
      <ellipse cx={-2.6} cy={-0.9} rx={1} ry={0.5} fill="white" opacity={0.6} />
    </g>
  );
}

function Daisy({ petals = '#ffffff', heart: centre = '#ffc94d' }: { petals?: string; heart?: string }) {
  return (
    <g>
      {[0, 60, 120, 180, 240, 300].map((p) => (
        <ellipse key={p} cy={-1.3} rx={0.85} ry={1.35} fill={petals} stroke="#f2b8cf" strokeWidth={0.25} transform={`rotate(${p})`} />
      ))}
      <circle r={0.9} fill={centre} />
    </g>
  );
}

function Crown({ r }: { r: number }) {
  const colors = [GOLD, PINK, '#ffffff', LILAC, '#fcc08f'];
  return (
    <g>
      <path d={`M ${-r * 0.95} 0 Q 0 ${-r * 0.55} ${r * 0.95} 0`} fill="none" stroke="#5fae7b" strokeWidth={0.9} />
      {[-60, -30, 0, 30, 60].map((a, i) => {
        const rad = (a * Math.PI) / 180;
        const x = Math.sin(rad) * r * 0.95;
        const y = -Math.cos(rad) * r * 0.28 + (Math.abs(a) / 60) * r * 0.1;
        return (
          <g key={a} transform={`translate(${x} ${y - 0.4}) scale(0.75)`}>
            <Daisy petals={colors[i]} heart="#ffb020" />
          </g>
        );
      })}
    </g>
  );
}

function Hat({ r }: { r: number }) {
  return (
    <g>
      <ellipse cx={0} cy={0} rx={r * 1.45} ry={r * 0.38} fill="#f6dca8" stroke="#d9b273" strokeWidth={0.5} />
      <path d={`M ${-r * 0.75} 0 Q ${-r * 0.75} ${-r * 1.05} 0 ${-r * 1.05} Q ${r * 0.75} ${-r * 1.05} ${r * 0.75} 0 Z`} fill="#f6dca8" stroke="#d9b273" strokeWidth={0.5} />
      <rect x={-r * 0.75} y={-r * 0.38} width={r * 1.5} height={r * 0.3} fill={PINK} />
      <g transform={`translate(${r * 0.45} ${-r * 0.24}) scale(0.55)`}>
        <Daisy />
      </g>
    </g>
  );
}

function Beanie({ r }: { r: number }) {
  return (
    <g>
      <path d={`M ${-r * 1.02} 0 Q ${-r * 1.02} ${-r * 1.15} 0 ${-r * 1.15} Q ${r * 1.02} ${-r * 1.15} ${r * 1.02} 0 Z`} fill={LILAC} />
      <g stroke="white" strokeWidth={0.45} opacity={0.5}>
        {[-0.5, 0, 0.5].map((k) => (
          <line key={k} x1={r * k} y1={-r * 0.2} x2={r * k * 0.8} y2={-r * 0.95} />
        ))}
      </g>
      <rect x={-r * 1.1} y={-r * 0.32} width={r * 2.2} height={r * 0.46} rx={r * 0.23} fill={PINK} />
      <circle cx={0} cy={-r * 1.2} r={r * 0.32} fill="#fff1f6" stroke="#f7c6d9" strokeWidth={0.4} />
      <ellipse cx={-r * 0.45} cy={-r * 0.75} rx={r * 0.25} ry={r * 0.14} fill="white" opacity={0.55} />
    </g>
  );
}

function Headphones({ r, eyeY, headY }: { r: number; eyeY: number; headY: number }) {
  const cupY = eyeY - headY + r * 0.1;
  return (
    <g>
      <path
        d={`M ${-r * 0.98} ${cupY} C ${-r * 1.1} ${-r * 1.35} ${r * 1.1} ${-r * 1.35} ${r * 0.98} ${cupY}`}
        fill="none"
        stroke={PURPLE}
        strokeWidth={1.3}
        strokeLinecap="round"
      />
      {[-1, 1].map((side) => (
        <g key={side}>
          <ellipse cx={side * r * 1.02} cy={cupY} rx={r * 0.32} ry={r * 0.45} fill={PINK} />
          <ellipse cx={side * r * 1.02 - 0.3} cy={cupY - r * 0.15} rx={r * 0.12} ry={r * 0.16} fill="white" opacity={0.6} />
        </g>
      ))}
    </g>
  );
}

/** A wide, floppy straw hat with a ribbon that trails in the breeze. */
function SunHat({ r }: { r: number }) {
  return (
    <g transform="rotate(-7)">
      <ellipse cx={0} cy={0} rx={r * 1.85} ry={r * 0.36} fill="#f9e3b0" stroke="#dcb878" strokeWidth={0.5} />
      <ellipse cx={0} cy={0.05} rx={r * 1.35} ry={r * 0.24} fill="none" stroke="#e7c98d" strokeWidth={0.35} />
      <path d={`M ${-r * 0.7} 0 Q ${-r * 0.7} ${-r * 0.85} 0 ${-r * 0.85} Q ${r * 0.7} ${-r * 0.85} ${r * 0.7} 0 Z`} fill="#f9e3b0" stroke="#dcb878" strokeWidth={0.5} />
      <path d={`M ${-r * 0.7} ${-r * 0.06} Q 0 ${r * 0.05} ${r * 0.7} ${-r * 0.06} L ${r * 0.68} ${-r * 0.32} Q 0 ${-r * 0.2} ${-r * 0.68} ${-r * 0.32} Z`} fill={LILAC} />
      <path
        d={`M ${r * 0.62} ${-r * 0.22} q ${r * 0.45} ${r * 0.05} ${r * 0.85} ${r * 0.5} l ${-r * 0.28} ${r * 0.1} q ${-r * 0.25} ${-r * 0.3} ${-r * 0.62} ${-r * 0.42} z M ${r * 0.62} ${-r * 0.18} q ${r * 0.25} ${r * 0.25} ${r * 0.4} ${r * 0.7} l ${-r * 0.25} 0 q ${-r * 0.08} ${-r * 0.35} ${-r * 0.27} ${-r * 0.6} z`}
        fill="#a3a5ee"
      />
      <g transform={`translate(${-r * 0.45} ${-r * 0.22}) scale(0.5)`}>
        <Daisy petals="#ffd1e2" />
      </g>
      <ellipse cx={-r * 0.25} cy={-r * 0.62} rx={r * 0.22} ry={r * 0.1} fill="white" opacity={0.6} />
    </g>
  );
}

/** A friendly purple witch hat with a bent tip and a gold star. */
function WitchHat({ r }: { r: number }) {
  return (
    <g>
      <ellipse cx={0} cy={0} rx={r * 1.4} ry={r * 0.32} fill="#7b5cc4" />
      <path
        d={`M ${-r * 0.72} 0 Q ${-r * 0.35} ${-r * 1.1} ${-r * 0.05} ${-r * 1.65} Q ${r * 0.2} ${-r * 2.05} ${r * 0.85} ${-r * 1.8} Q ${r * 0.35} ${-r * 1.55} ${r * 0.3} ${-r * 1.25} Q ${r * 0.45} ${-r * 0.6} ${r * 0.72} 0 Z`}
        fill="#8f72de"
      />
      <path d={`M ${-r * 0.68} ${-r * 0.05} Q 0 ${r * 0.08} ${r * 0.7} ${-r * 0.05} L ${r * 0.62} ${-r * 0.36} Q 0 ${-r * 0.24} ${-r * 0.6} ${-r * 0.36} Z`} fill={GOLD} />
      <path d={star(r * 0.2)} transform={`translate(${r * 0.05} ${-r * 0.78})`} fill={GOLD} />
      <ellipse cx={-r * 0.3} cy={-r * 0.9} rx={r * 0.1} ry={r * 0.3} fill="white" opacity={0.35} transform={`rotate(25 ${-r * 0.3} ${-r * 0.9})`} />
    </g>
  );
}

/** A silver tiara with a pink heart-cut gem. Origin: the top of the head. */
function Tiara({ r }: { r: number }) {
  return (
    <g>
      <path
        d={`M ${-r * 0.72} ${r * 0.38} L ${-r * 0.62} ${-r * 0.2} L ${-r * 0.35} ${r * 0.05} L 0 ${-r * 0.6} L ${r * 0.35} ${r * 0.05} L ${r * 0.62} ${-r * 0.2} L ${r * 0.72} ${r * 0.38} Q 0 ${r * 0.05} ${-r * 0.72} ${r * 0.38} Z`}
        fill="#eef0fb"
        stroke="#a9a6cf"
        strokeWidth={0.4}
        strokeLinejoin="round"
      />
      <path d={heart(r * 0.17)} transform={`translate(0 ${-r * 0.05})`} fill="#ff6f9a" stroke="white" strokeWidth={0.25} />
      {[-1, 1].map((side) => (
        <circle key={side} cx={side * r * 0.6} cy={r * 0.04} r={r * 0.08} fill="#8fd3ff" stroke="white" strokeWidth={0.2} />
      ))}
      <circle cx={0} cy={-r * 0.6} r={r * 0.07} fill="#ff6f9a" />
    </g>
  );
}

/** A glowing golden ring floating above the head. */
function Halo({ r }: { r: number }) {
  return (
    <g fill="none">
      <ellipse rx={r * 0.78} ry={r * 0.2} stroke="#fff3b8" strokeWidth={1.8} opacity={0.6} />
      <ellipse rx={r * 0.78} ry={r * 0.2} stroke={GOLD} strokeWidth={0.8} />
      <path d={`M ${-r * 0.5} ${-r * 0.14} Q 0 ${-r * 0.24} ${r * 0.3} ${-r * 0.17}`} stroke="white" strokeWidth={0.35} strokeLinecap="round" opacity={0.85} />
    </g>
  );
}

/** A little seedling growing from the top of the head. */
function Sprout({ r }: { r: number }) {
  const k = r / 6;
  return (
    <g transform={`scale(${k})`}>
      <path d="M 0 0.8 Q -0.3 -1.5 0.2 -3" fill="none" stroke="#5fae7b" strokeWidth={0.7} strokeLinecap="round" />
      <path d="M 0.2 -2.6 C -1 -4.4 -3.6 -4.2 -4 -3 C -2.8 -1.8 -0.8 -1.8 0.2 -2.6 Z" fill="#8fd18b" stroke="#5fae7b" strokeWidth={0.35} />
      <path d="M 0.2 -3 C 1 -5 3.4 -5.3 4 -4.2 C 3.2 -2.8 1.2 -2.4 0.2 -3 Z" fill="#a8dd8f" stroke="#5fae7b" strokeWidth={0.35} />
      <path d="M -0.6 -2.7 Q -2 -3.3 -3.2 -3.1" fill="none" stroke="white" strokeWidth={0.3} opacity={0.7} />
      <path d="M 1 -3.3 Q 2.2 -4.2 3.3 -4.2" fill="none" stroke="white" strokeWidth={0.3} opacity={0.7} />
    </g>
  );
}

/** A rainbow-segment cap with a spinning propeller on top. */
function PropellerCap({ r }: { r: number }) {
  const w = r * 1.02;
  const h = r * 1.05;
  const dome = (x0: number, x1: number) =>
    `M ${x0} 0 Q ${x0 * 1.02} ${-h * (1 - Math.abs(x0) / w) - h * 0.15} ${(x0 + x1) / 2} ${-h} Q ${x1 * 1.02} ${-h * (1 - Math.abs(x1) / w) - h * 0.15} ${x1} 0 Z`;
  return (
    <g>
      <path d={`M ${-w} 0 Q ${-w} ${-h} 0 ${-h} Q ${w} ${-h} ${w} 0 Z`} fill="#ff8fa3" />
      <path d={dome(-w * 0.45, 0)} fill={GOLD} />
      <path d={dome(0, w * 0.45)} fill="#8fd3ff" />
      <path d={`M ${-w} 0 Q ${-w} ${-h} 0 ${-h} Q ${w} ${-h} ${w} 0 Z`} fill="none" stroke="white" strokeWidth={0.35} opacity={0.6} />
      <rect x={-w * 1.02} y={-r * 0.22} width={w * 2.04} height={r * 0.3} rx={r * 0.15} fill={PURPLE} />
      <line x1={0} y1={-h} x2={0} y2={-h - r * 0.32} stroke={INK} strokeWidth={0.4} />
      <ellipse cx={-r * 0.42} cy={-h - r * 0.36} rx={r * 0.42} ry={r * 0.12} fill="#ff6f9a" />
      <ellipse cx={r * 0.42} cy={-h - r * 0.36} rx={r * 0.42} ry={r * 0.12} fill="#5fc2ff" />
      <circle cx={0} cy={-h - r * 0.34} r={r * 0.1} fill={GOLD} />
      <ellipse cx={-r * 0.4} cy={-r * 0.65} rx={r * 0.18} ry={r * 0.1} fill="white" opacity={0.55} />
    </g>
  );
}

function Head({ item, a }: { item: Headwear; a: Anchor }) {
  const top = a.headY - a.headR;
  const r = a.headR;
  const scale = Math.max(r / 5, 0.6);
  // Big hats sit on the head, but never lower than just above the eyes (the
  // frog's eyes are on top of its head).
  const eyeTop = a.eyeY - 1.6 * a.s;
  const seat = (k: number, lift: number) => Math.min(top + r * k, eyeTop - r * lift);
  switch (item) {
    case 'bow':
      return (
        <g transform={`translate(${r * 0.7} ${top + r * 0.35}) rotate(20) scale(${scale})`}>
          <Bow />
        </g>
      );
    case 'clip':
      return (
        <g transform={`translate(${-r * 0.72} ${top + r * 0.4}) scale(${scale * 1.15})`}>
          <Daisy />
        </g>
      );
    case 'crown':
      return (
        <g transform={`translate(0 ${top + r * 0.2})`}>
          <Crown r={r} />
        </g>
      );
    case 'hat':
      return (
        <g transform={`translate(0 ${top + r * 0.35})`}>
          <Hat r={r} />
        </g>
      );
    case 'beanie':
      return (
        <g transform={`translate(0 ${top + r * 0.62})`}>
          <Beanie r={r} />
        </g>
      );
    case 'headphones':
      return (
        <g transform={`translate(0 ${a.headY})`}>
          <Headphones r={r} eyeY={a.eyeY} headY={a.headY} />
        </g>
      );
    case 'sunhat':
      return (
        <g transform={`translate(0 ${seat(0.4, 0.25)})`}>
          <SunHat r={r} />
        </g>
      );
    case 'witch':
      return (
        <g transform={`translate(0 ${seat(0.38, 0.25)})`}>
          <WitchHat r={r} />
        </g>
      );
    case 'tiara':
      return (
        <g transform={`translate(0 ${top + r * 0.05})`}>
          <Tiara r={r} />
        </g>
      );
    case 'halo':
      return (
        <g transform={`translate(0 ${top - r * 0.38})`}>
          <Halo r={r} />
        </g>
      );
    case 'sprout':
      return (
        <g transform={`translate(${r * 0.1} ${top + 0.4})`}>
          <Sprout r={r} />
        </g>
      );
    case 'propeller':
      return (
        <g transform={`translate(0 ${seat(0.6, 0.1)})`}>
          <PropellerCap r={r} />
        </g>
      );
    default:
      return null; // an item from a newer version of the app
  }
}

// ─── Face ───────────────────────────────────────────────────────────────────

function Glasses({ y, dx }: { y: number; dx: number }) {
  const r = Math.max(dx * 0.62, 1.4);
  return (
    <g fill="white" fillOpacity={0.25} stroke={INK} strokeWidth={0.55}>
      <circle cx={-dx} cy={y} r={r} />
      <circle cx={dx} cy={y} r={r} />
      <path d={`M ${-dx + r} ${y} Q 0 ${y - 0.6} ${dx - r} ${y}`} fill="none" />
    </g>
  );
}

/** Sporty wrap-around shades with a mirrored rainbow sheen. */
function Sunglasses({ y, dx }: { y: number; dx: number }) {
  const w = dx + 1.9;
  return (
    <g>
      <defs>
        <linearGradient id="m-shades" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5b6cff" />
          <stop offset="0.5" stopColor="#c86bff" />
          <stop offset="1" stopColor="#ff6fb5" />
        </linearGradient>
      </defs>
      <path
        d={`M ${-w} ${y - 0.9} Q 0 ${y - 2} ${w} ${y - 0.9} L ${w - 0.6} ${y + 0.9} Q ${dx * 0.5} ${y + 1.9} 0.5 ${y + 0.6} L -0.5 ${y + 0.6} Q ${-dx * 0.5} ${y + 1.9} ${-w + 0.6} ${y + 0.9} Z`}
        fill="url(#m-shades)"
        stroke={INK}
        strokeWidth={0.45}
        strokeLinejoin="round"
      />
      <path d={`M ${-w + 1.2} ${y - 0.6} Q ${-dx * 0.4} ${y - 1.1} ${-0.8} ${y - 0.8}`} stroke="white" strokeWidth={0.45} strokeLinecap="round" fill="none" opacity={0.8} />
    </g>
  );
}

function HeartShades({ y, dx }: { y: number; dx: number }) {
  const k = Math.min(Math.max(dx * 0.85, 1.7), 2.4);
  return (
    <g>
      <path d={`M ${-dx + k * 0.8} ${y - 0.2} Q 0 ${y - 0.9} ${dx - k * 0.8} ${y - 0.2}`} fill="none" stroke="#e8507f" strokeWidth={0.5} />
      {[-dx, dx].map((x) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={heart(k)} fill="#ff6f9a" fillOpacity={0.88} stroke="#e8507f" strokeWidth={0.45} strokeLinejoin="round" />
          <ellipse cx={-k * 0.4} cy={-k * 0.3} rx={k * 0.22} ry={k * 0.12} fill="white" opacity={0.75} transform={`rotate(-30 ${-k * 0.4} ${-k * 0.3})`} />
        </g>
      ))}
    </g>
  );
}

/** Teardrop pilot shades with a thin gold frame and double bridge. */
function Aviators({ y, dx }: { y: number; dx: number }) {
  const lens = 'M -1.6 -1.25 Q 0.1 -1.55 1.75 -1.2 Q 2.05 0.7 0.7 1.75 Q -0.9 2.2 -1.55 0.5 Z';
  return (
    <g>
      <defs>
        <linearGradient id="m-aviator" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b4f3a" />
          <stop offset="1" stopColor="#d9a36b" />
        </linearGradient>
      </defs>
      <path d={`M ${-dx + 1.6} ${y - 1.2} Q 0 ${y - 1.8} ${dx - 1.6} ${y - 1.2} M ${-dx + 1.5} ${y - 0.5} Q 0 ${y - 0.9} ${dx - 1.5} ${y - 0.5}`} fill="none" stroke={GOLD_EDGE} strokeWidth={0.35} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * dx} ${y}) scale(${side} 1)`}>
          <path d={lens} fill="url(#m-aviator)" fillOpacity={0.9} stroke={GOLD_EDGE} strokeWidth={0.4} strokeLinejoin="round" />
          <path d="M -1 -0.8 Q 0 -1 0.9 -0.8" fill="none" stroke="white" strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
        </g>
      ))}
    </g>
  );
}

/** One gold-rimmed lens over the right eye, with a chain. */
function Monocle({ y, dx, s }: { y: number; dx: number; s: number }) {
  const r = 1.85 * s;
  return (
    <g>
      <path d={`M ${dx + r * 0.7} ${y + r * 0.7} q ${r * 0.9} ${r * 1.2} ${r * 0.3} ${r * 2.6}`} fill="none" stroke={GOLD_EDGE} strokeWidth={0.3} strokeDasharray="0.45 0.25" />
      <circle cx={dx} cy={y} r={r} fill="white" fillOpacity={0.25} stroke={GOLD} strokeWidth={0.6} />
      <circle cx={dx} cy={y} r={r + 0.3} fill="none" stroke={GOLD_EDGE} strokeWidth={0.2} />
      <path d={`M ${dx - r * 0.55} ${y - r * 0.35} q ${r * 0.3} ${-r * 0.35} ${r * 0.7} ${-r * 0.4}`} fill="none" stroke="white" strokeWidth={0.35} strokeLinecap="round" opacity={0.85} />
    </g>
  );
}

/** Swim goggles with a strap that wraps around the head. */
function Goggles({ y, dx, a }: { y: number; dx: number; a: Anchor }) {
  const rx = Math.min(1.75, dx * 0.72);
  const ry = 1.5 * a.s;
  const dy = y - a.headY;
  const half = Math.sqrt(Math.max(a.headR * a.headR - dy * dy, 0)) * 0.98;
  const edge = Math.max(half, dx + rx + 0.4);
  return (
    <g>
      <path d={`M ${-edge} ${y} L ${-dx - rx} ${y} M ${dx + rx} ${y} L ${edge} ${y}`} stroke="#3fb3d9" strokeWidth={0.9} strokeLinecap="round" />
      <path d={`M ${-dx + rx} ${y} Q 0 ${y - 0.7} ${dx - rx} ${y}`} fill="none" stroke="#3fb3d9" strokeWidth={0.5} />
      {[-dx, dx].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#9fe3ff" fillOpacity={0.45} stroke="#3fb3d9" strokeWidth={0.6} />
          <ellipse cx={x - rx * 0.35} cy={y - ry * 0.4} rx={rx * 0.3} ry={ry * 0.18} fill="white" opacity={0.8} />
        </g>
      ))}
    </g>
  );
}

/** A carnival mask with eye holes, gold trim and a feather. */
function Masquerade({ y, dx, s }: { y: number; dx: number; s: number }) {
  const w = dx + 3;
  const outer = `M 0 ${y - 1.1} Q ${dx * 0.5} ${y - 2.8} ${w} ${y - 3.3} Q ${w + 0.1} ${y + 1.6} ${dx} ${y + 2.7} Q ${dx * 0.4} ${y + 2.7} 0 ${y + 1.5} Q ${-dx * 0.4} ${y + 2.7} ${-dx} ${y + 2.7} Q ${-w - 0.1} ${y + 1.6} ${-w} ${y - 3.3} Q ${-dx * 0.5} ${y - 2.8} 0 ${y - 1.1} Z`;
  const holes = [-dx, dx].map((x) => ellipsePath(x, y + 0.1, 1.2 * s, 1.6 * s)).join(' ');
  return (
    <g>
      <path d={`M ${w - 0.5} ${y - 2.8} q 1.4 -2.4 3.6 -2.9 q -0.8 2.1 -3.2 3.2 z`} fill={PINK} stroke="#e8679a" strokeWidth={0.25} />
      <path d={`${outer} ${holes}`} fillRule="evenodd" fill="#9b7be6" stroke={GOLD} strokeWidth={0.45} strokeLinejoin="round" />
      {[-1, 1].map((side) => (
        <circle key={side} cx={side * (dx + 1.9)} cy={y - 1.9} r={0.35} fill={GOLD} />
      ))}
      <circle cx={0} cy={y - 0.05} r={0.35} fill={GOLD} />
    </g>
  );
}

/** A superhero domino mask with eye holes and fluttering ties. */
function HeroMask({ y, dx, s }: { y: number; dx: number; s: number }) {
  const w = dx + 2.1;
  const outer = `M ${-w} ${y - 1.3} Q 0 ${y - 2.6} ${w} ${y - 1.3} Q ${w + 0.2} ${y + 1.7} ${dx} ${y + 1.9} Q ${dx * 0.45} ${y + 1.9} 0 ${y + 0.8} Q ${-dx * 0.45} ${y + 1.9} ${-dx} ${y + 1.9} Q ${-w - 0.2} ${y + 1.7} ${-w} ${y - 1.3} Z`;
  const holes = [-dx, dx].map((x) => ellipsePath(x, y + 0.1, 1.3 * s, 1.7 * s)).join(' ');
  return (
    <g>
      <path d={`M ${w - 0.3} ${y - 0.4} q 1.6 0.2 2.6 1.6 q -1.6 -0.1 -2.4 -0.6 z M ${w - 0.3} ${y - 0.1} q 1.4 1.4 1.6 3 q -1.2 -0.8 -1.8 -2.1 z`} fill="#d9365a" />
      <path d={`${outer} ${holes}`} fillRule="evenodd" fill="#ef4f6f" stroke="#b8284a" strokeWidth={0.35} strokeLinejoin="round" />
      <path d={`M ${-w + 0.7} ${y - 1.2} Q ${-dx} ${y - 1.9} ${-1} ${y - 1.65}`} fill="none" stroke="white" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
    </g>
  );
}

/** A plush sleep mask with embroidered closed eyes. */
function SleepMask({ y, dx, s }: { y: number; dx: number; s: number }) {
  const w = dx + 2;
  const a = 1.1 * s;
  return (
    <g>
      <rect x={-w} y={y - 1.9 * s} width={2 * w} height={3.8 * s} rx={1.9 * s} fill="#c9b8ec" stroke="#a48fd8" strokeWidth={0.4} />
      <g stroke="#6b55b0" strokeWidth={0.45} strokeLinecap="round" fill="none">
        {[-dx, dx].map((x) => (
          <g key={x}>
            <path d={`M ${x - a} ${y - 0.1} q ${a} ${0.95 * a} ${2 * a} 0`} />
            {[-0.6, 0, 0.6].map((k) => (
              <line key={k} x1={x + k * a} y1={y + 0.55 * a} x2={x + k * a * 1.35} y2={y + 1.05 * a} />
            ))}
          </g>
        ))}
      </g>
      <path d={heart(0.45)} transform={`translate(0 ${y - 0.9 * s})`} fill={PINK} />
      <ellipse cx={-w + 1.4} cy={y - 1.1 * s} rx={0.9} ry={0.3} fill="white" opacity={0.55} />
    </g>
  );
}

/** A curly moustache just above the mouth. */
function Moustache({ a }: { a: Anchor }) {
  const half = 'M 0 -0.1 C -0.7 -0.9 -1.9 -0.9 -2.5 -0.1 C -2.9 0.45 -3.5 0.2 -3.3 -0.45 C -3.6 0.75 -2.3 1.15 -1.25 0.6 C -0.7 0.35 -0.25 0.4 0 0.6 Z';
  const k = 0.85 * a.s;
  return (
    <g transform={`translate(0 ${a.mouthY - 0.55 * a.s}) scale(${k})`}>
      <path d={half} fill="#6b4632" stroke="white" strokeWidth={0.3} strokeLinejoin="round" />
      <path d={half} transform="scale(-1 1)" fill="#6b4632" stroke="white" strokeWidth={0.3} strokeLinejoin="round" />
    </g>
  );
}

/** Heart stickers on both cheeks (where the blush sits). */
function BlushHearts({ y, dx, s }: { y: number; dx: number; s: number }) {
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * (dx + 1.35 * s)} ${y + 1.75 * s}) rotate(${side * 12})`}>
          <path d={heart(0.95 * s)} fill="#ff6f9a" stroke="white" strokeWidth={0.35} strokeLinejoin="round" />
          <ellipse cx={-0.35 * s} cy={-0.2 * s} rx={0.22 * s} ry={0.13 * s} fill="white" opacity={0.75} />
        </g>
      ))}
    </g>
  );
}

/** A polka-dot bandana tied over the lower face, outlaw style. */
function Bandana({ a }: { a: Anchor }) {
  const topY = Math.min(a.eyeY + 1.85 * a.s, a.mouthY - 1.1);
  const dy = topY - a.headY;
  const half = Math.sqrt(Math.max(a.headR * a.headR - dy * dy, 4)) * 0.97;
  const tip = topY + Math.max(a.mouthY - topY + 2.6, 4);
  return (
    <g>
      <path d={`M ${half - 0.2} ${topY + 0.3} q 1.6 -0.4 2.4 0.6 q -1.2 0.2 -2.2 0.3 z`} fill="#d9365a" />
      <path d={`M ${-half} ${topY} Q 0 ${topY - 0.5} ${half} ${topY} Q ${half * 0.55} ${tip - 1.2} 0 ${tip} Q ${-half * 0.55} ${tip - 1.2} ${-half} ${topY} Z`} fill="#ef4f6f" stroke="#c23a58" strokeWidth={0.35} strokeLinejoin="round" />
      <g fill="white" opacity={0.85}>
        {[
          [-half * 0.5, topY + 0.9],
          [half * 0.5, topY + 0.9],
          [0, topY + 1.4],
          [-half * 0.22, topY + 2.6],
          [half * 0.22, topY + 2.6],
        ].map(([x, yy]) => (
          <circle key={`${x}-${yy}`} cx={x} cy={yy} r={0.32} />
        ))}
      </g>
    </g>
  );
}

function Face({ item, a }: { item: Facewear; a: Anchor }) {
  const { eyeY: y, eyeDx: dx, s } = a;
  switch (item) {
    case 'glasses':
      return <Glasses y={y} dx={dx} />;
    case 'sunglasses':
      return <Sunglasses y={y} dx={dx} />;
    case 'heartShades':
      return <HeartShades y={y} dx={dx} />;
    case 'aviators':
      return <Aviators y={y} dx={dx} />;
    case 'monocle':
      return <Monocle y={y} dx={dx} s={s} />;
    case 'goggles':
      return <Goggles y={y} dx={dx} a={a} />;
    case 'masquerade':
      return <Masquerade y={y} dx={dx} s={s} />;
    case 'heroMask':
      return <HeroMask y={y} dx={dx} s={s} />;
    case 'sleepMask':
      return <SleepMask y={y} dx={dx} s={s} />;
    case 'moustache':
      return <Moustache a={a} />;
    case 'blush':
      return <BlushHearts y={y} dx={dx} s={s} />;
    case 'bandana':
      return <Bandana a={a} />;
    default:
      return null;
  }
}

// ─── Neck ───────────────────────────────────────────────────────────────────

function Scarf({ y, r }: { y: number; r: number }) {
  return (
    <g>
      <rect x={-r - 0.6} y={y - 1.4} width={2 * r + 1.2} height={2.8} rx={1.4} fill="#ff8fa3" />
      <g stroke="white" strokeWidth={0.5} opacity={0.65}>
        {[-0.5, 0, 0.5].map((k) => (
          <line key={k} x1={r * k} y1={y - 1.3} x2={r * k} y2={y + 1.3} />
        ))}
      </g>
      <path d={`M ${r * 0.45} ${y + 0.8} l 0.6 4.6 q 1.3 0.4 2.2 -0.4 l -1 -4.2 z`} fill="#ff7a92" />
      <ellipse cx={-r * 0.4} cy={y - 0.6} rx={r * 0.35} ry={0.35} fill="white" opacity={0.6} />
    </g>
  );
}

function Locket({ y, r }: { y: number; r: number }) {
  const n = necklace(y, r, 1);
  return (
    <g>
      <path d={n.path} fill="none" stroke={GOLD_EDGE} strokeWidth={0.3} />
      <g transform={`translate(0 ${n.bottom + 1.3})`}>
        <path d={heart(1.35)} fill={GOLD} stroke={GOLD_EDGE} strokeWidth={0.35} strokeLinejoin="round" />
        <path d={heart(0.6)} fill="#ff6f9a" />
        <ellipse cx={-0.55} cy={-0.35} rx={0.3} ry={0.17} fill="white" opacity={0.8} />
      </g>
    </g>
  );
}

function Pearls({ y, r }: { y: number; r: number }) {
  const n = necklace(y, r, Math.max(7, Math.round(r * 1.9)));
  const pr = Math.min(0.62, r * 0.15);
  return (
    <g>
      {n.points.map((p) => (
        <g key={`${p.x.toFixed(2)}`}>
          <circle cx={p.x} cy={p.y} r={pr} fill="#fffaf3" stroke="#d8cbe0" strokeWidth={0.2} />
          <circle cx={p.x - pr * 0.3} cy={p.y - pr * 0.3} r={pr * 0.3} fill="white" />
        </g>
      ))}
    </g>
  );
}

function BowTie({ y, r }: { y: number; r: number }) {
  const k = Math.max(r / 5, 0.7);
  return (
    <g transform={`translate(0 ${y + 0.4}) scale(${k})`}>
      <path d="M 0 0 L -2.6 -1.5 Q -3.1 0 -2.6 1.5 Z" fill={PURPLE} stroke="#5d51b8" strokeWidth={0.3} strokeLinejoin="round" />
      <path d="M 0 0 L 2.6 -1.5 Q 3.1 0 2.6 1.5 Z" fill={PURPLE} stroke="#5d51b8" strokeWidth={0.3} strokeLinejoin="round" />
      <g fill="white" opacity={0.75}>
        <circle cx={-1.7} cy={-0.3} r={0.25} />
        <circle cx={-2.2} cy={0.6} r={0.25} />
        <circle cx={1.7} cy={-0.3} r={0.25} />
        <circle cx={2.2} cy={0.6} r={0.25} />
      </g>
      <rect x={-0.65} y={-0.75} width={1.3} height={1.5} rx={0.4} fill="#5d51b8" />
    </g>
  );
}

function Necktie({ y, r }: { y: number; r: number }) {
  const k = Math.max(r / 5, 0.7);
  return (
    <g transform={`translate(0 ${y}) scale(${k})`}>
      <path d="M -0.85 1 L 0.85 1 L 1.4 6.4 L 0 7.8 L -1.4 6.4 Z" fill="#5fc2ff" stroke="#3a8fc4" strokeWidth={0.3} strokeLinejoin="round" />
      <g stroke="white" strokeWidth={0.4} opacity={0.7}>
        <line x1={-1} y1={3.3} x2={1.1} y2={2.2} />
        <line x1={-1.2} y1={5.1} x2={1.25} y2={3.8} />
        <line x1={-0.9} y1={6.8} x2={1.35} y2={5.6} />
      </g>
      <path d="M -1.1 -0.5 L 1.1 -0.5 L 0.75 1.2 L -0.75 1.2 Z" fill="#3a8fc4" />
    </g>
  );
}

function Lei({ y, r }: { y: number; r: number }) {
  const n = necklace(y, r, Math.max(5, Math.round(r * 1.3)), 0.95, 0.75);
  const colors = ['#ff6f9a', '#ffb35c', GOLD, '#c9a4ff', '#ff8fa3', '#7fd1a7'];
  const k = Math.min(0.6, r * 0.13);
  return (
    <g>
      {n.points.map((p, i) => (
        <g key={`${p.x.toFixed(2)}`} transform={`translate(${p.x} ${p.y}) scale(${k}) rotate(${i * 37})`}>
          {[0, 72, 144, 216, 288].map((d) => (
            <ellipse key={d} cy={-1.2} rx={0.95} ry={1.3} fill={colors[i % colors.length]} transform={`rotate(${d})`} />
          ))}
          <circle r={0.6} fill="#fff3b8" />
        </g>
      ))}
    </g>
  );
}

function BellCollar({ y, r }: { y: number; r: number }) {
  return (
    <g>
      <path d={`M ${-r * 0.95} ${y - 0.5} Q 0 ${y + 1.2} ${r * 0.95} ${y - 0.5}`} fill="none" stroke="#e8505b" strokeWidth={1.1} strokeLinecap="round" />
      <g transform={`translate(0 ${y + 1.4})`}>
        <circle r={1.25} fill={GOLD} stroke={GOLD_EDGE} strokeWidth={0.3} />
        <path d="M -1.2 0.05 h 2.4" stroke={GOLD_EDGE} strokeWidth={0.3} />
        <circle cy={0.55} r={0.28} fill={INK} />
        <path d="M 0 0.55 v 0.65" stroke={INK} strokeWidth={0.25} />
        <ellipse cx={-0.45} cy={-0.5} rx={0.35} ry={0.22} fill="white" opacity={0.8} />
      </g>
    </g>
  );
}

function Medal({ y, r }: { y: number; r: number }) {
  const low = y + Math.max(r * 0.55, 2);
  return (
    <g>
      <path d={`M ${-r * 0.75} ${y - 0.6} L -0.4 ${low} L 0.6 ${low} L ${-r * 0.75 + 1.2} ${y - 0.6} Z`} fill="#5fc2ff" />
      <path d={`M ${r * 0.75} ${y - 0.6} L 0.4 ${low} L -0.6 ${low} L ${r * 0.75 - 1.2} ${y - 0.6} Z`} fill="#ef4f6f" />
      <g transform={`translate(0 ${low + 1.3})`}>
        <circle r={1.6} fill={GOLD} stroke={GOLD_EDGE} strokeWidth={0.35} />
        <path d={star(0.9)} fill="#ffb020" />
        <ellipse cx={-0.6} cy={-0.7} rx={0.4} ry={0.22} fill="white" opacity={0.75} />
      </g>
    </g>
  );
}

function DaisyChain({ y, r }: { y: number; r: number }) {
  const n = necklace(y, r, Math.max(4, Math.round(r * 1.05)), 0.95, 0.8);
  const k = Math.min(0.68, r * 0.15);
  return (
    <g>
      <path d={n.path} fill="none" stroke="#5fae7b" strokeWidth={0.35} />
      {n.points.map((p) => (
        <g key={`${p.x.toFixed(2)}`} transform={`translate(${p.x} ${p.y}) scale(${k})`}>
          <Daisy />
        </g>
      ))}
    </g>
  );
}

function Camera({ y, r }: { y: number; r: number }) {
  const n = necklace(y, r, 1, 0.92, 1.1);
  const k = Math.max(r / 5, 0.7);
  return (
    <g>
      <path d={n.path} fill="none" stroke={INK} strokeWidth={0.35} />
      <g transform={`translate(0 ${n.bottom + 1.3 * k}) scale(${k})`}>
        <rect x={-2} y={-1.4} width={4} height={2.8} rx={0.7} fill="#8fd3ff" stroke="#3f8fb8" strokeWidth={0.3} />
        <rect x={-2} y={-1.4} width={4} height={0.9} rx={0.45} fill="#ff8fa3" />
        <circle cx={0} cy={0.2} r={1.05} fill={INK} stroke="white" strokeWidth={0.35} />
        <circle cx={-0.3} cy={-0.1} r={0.3} fill="white" opacity={0.8} />
        <rect x={1} y={-1.85} width={0.8} height={0.5} rx={0.15} fill={GOLD} />
      </g>
    </g>
  );
}

/** The cape's back (drawn behind the body) and its clasp at the neck. */
function CapeBack({ y, r }: { y: number; r: number }) {
  const w = Math.max(r + 5.5, 11);
  const bottom = y + 13.5;
  return (
    <path
      d={`M ${-r * 0.9} ${y - 0.4} L ${r * 0.9} ${y - 0.4} L ${w} ${bottom} Q ${w * 0.5} ${bottom - 1.2} 0 ${bottom} Q ${-w * 0.5} ${bottom - 1.2} ${-w} ${bottom} Z`}
      fill="#d9365a"
      stroke="#b8284a"
      strokeWidth={0.4}
      strokeLinejoin="round"
    />
  );
}

function CapeFront({ y, r }: { y: number; r: number }) {
  return (
    <g>
      <path d={`M ${-r * 0.95} ${y - 0.6} Q 0 ${y + 0.8} ${r * 0.95} ${y - 0.6} L ${r * 0.8} ${y + 1.2} Q 0 ${y + 2.2} ${-r * 0.8} ${y + 1.2} Z`} fill="#ef4f6f" stroke="#b8284a" strokeWidth={0.3} strokeLinejoin="round" />
      <circle cx={0} cy={y + 1.1} r={0.75} fill={GOLD} stroke={GOLD_EDGE} strokeWidth={0.25} />
    </g>
  );
}

/** A chunky knitted cowl with cable stitches. */
function Cowl({ y, r }: { y: number; r: number }) {
  const h = 3.4;
  const cables = Math.max(3, Math.round(r / 1.4));
  return (
    <g>
      <rect x={-r - 0.9} y={y - h / 2} width={2 * r + 1.8} height={h} rx={h / 2} fill="#f3e3c3" stroke="#dcc597" strokeWidth={0.35} />
      <g fill="none" stroke="#d9c08c" strokeWidth={0.4} strokeLinecap="round">
        {Array.from({ length: cables }, (_, i) => {
          const x = -r + ((2 * r) / (cables - 1)) * i;
          return <path key={x} d={`M ${x - 0.5} ${y - 1.2} q 1 0.6 0 1.2 q -1 0.6 0 1.2 M ${x + 0.5} ${y - 1.2} q -1 0.6 0 1.2 q 1 0.6 0 1.2`} />;
        })}
      </g>
      <ellipse cx={-r * 0.45} cy={y - 1} rx={r * 0.3} ry={0.3} fill="white" opacity={0.55} />
    </g>
  );
}

function Neck({ item, a }: { item: Neckwear; a: Anchor }) {
  const { neckY: y, neckR: r } = a;
  switch (item) {
    case 'scarf':
      return <Scarf y={y} r={r} />;
    case 'locket':
      return <Locket y={y} r={r} />;
    case 'pearls':
      return <Pearls y={y} r={r} />;
    case 'bowtie':
      return <BowTie y={y} r={r} />;
    case 'tie':
      return <Necktie y={y} r={r} />;
    case 'lei':
      return <Lei y={y} r={r} />;
    case 'bell':
      return <BellCollar y={y} r={r} />;
    case 'medal':
      return <Medal y={y} r={r} />;
    case 'daisyChain':
      return <DaisyChain y={y} r={r} />;
    case 'camera':
      return <Camera y={y} r={r} />;
    case 'cape':
      return <CapeFront y={y} r={r} />;
    case 'cowl':
      return <Cowl y={y} r={r} />;
    default:
      return null;
  }
}

// ─── Layers ─────────────────────────────────────────────────────────────────

/** Anything that sits behind the character (the cape). Drawn before it. */
export function AccessoriesBehind({ kind, neck }: { kind: MascotKind; neck?: Neckwear }) {
  if (neck !== 'cape') return null;
  const a = ANCHORS[kind];
  return (
    <g data-testid="mascot-accessories-behind">
      <CapeBack y={a.neckY} r={a.neckR} />
    </g>
  );
}

/** Head, face and neck accessories, drawn on top of the character. */
export function Accessories({
  kind,
  headwear,
  face,
  neck,
}: {
  kind: MascotKind;
  headwear?: Headwear;
  face?: Facewear;
  neck?: Neckwear;
}) {
  const a = ANCHORS[kind];
  return (
    <g data-testid="mascot-accessories">
      {neck && <Neck item={neck} a={a} />}
      {face && <Face item={face} a={a} />}
      {headwear && <Head item={headwear} a={a} />}
    </g>
  );
}
