import type { Headwear, MascotKind } from '../../domain/types';

/** Where each character's head, eyes and neck are (in its own ~32-unit space). */
export const ANCHORS: Record<
  MascotKind,
  { headY: number; headR: number; eyeY: number; eyeDx: number; neckY: number; neckR: number }
> = {
  ladybug: { headY: -7.5, headR: 6, eyeY: -8, eyeDx: 2.4, neckY: -2.2, neckR: 5 },
  bee: { headY: -7, headR: 6.4, eyeY: -7.4, eyeDx: 2.5, neckY: -1.2, neckR: 5 },
  caterpillar: { headY: -7, headR: 6.6, eyeY: -7.4, eyeDx: 2.5, neckY: -1, neckR: 4.8 },
  butterfly: { headY: -7, headR: 5, eyeY: -7.4, eyeDx: 2, neckY: -2.6, neckR: 3 },
  beetle: { headY: -7.3, headR: 5.8, eyeY: -7.7, eyeDx: 2.3, neckY: -2, neckR: 5 },
  snail: { headY: -7.5, headR: 5.8, eyeY: -7.8, eyeDx: 2.3, neckY: -2, neckR: 4.4 },
  frog: { headY: -7, headR: 7, eyeY: -10, eyeDx: 4.3, neckY: -0.6, neckR: 6.4 },
  dragonfly: { headY: -8, headR: 5.4, eyeY: -8.6, eyeDx: 2.2, neckY: -3.2, neckR: 3 },
  hedgehog: { headY: -6.4, headR: 6.4, eyeY: -7.6, eyeDx: 2.5, neckY: -0.6, neckR: 5.8 },
  shellduck: { headY: -7.4, headR: 6.2, eyeY: -8.2, eyeDx: 2.6, neckY: -1.6, neckR: 5 },
};

const INK = '#3a2b3b';

function Bow() {
  return (
    <g>
      <path d="M 0 0 C -2 -3 -5 -3.2 -4.6 0 C -5 3.2 -2 3 0 0 Z" fill="#f78fb3" stroke="white" strokeWidth={0.5} />
      <path d="M 0 0 C 2 -3 5 -3.2 4.6 0 C 5 3.2 2 3 0 0 Z" fill="#f78fb3" stroke="white" strokeWidth={0.5} />
      <circle r={1.3} fill="#e8679a" stroke="white" strokeWidth={0.4} />
      <ellipse cx={-2.6} cy={-0.9} rx={1} ry={0.5} fill="white" opacity={0.6} />
    </g>
  );
}

function Daisy({ petals = '#ffffff', heart = '#ffc94d' }: { petals?: string; heart?: string }) {
  return (
    <g>
      {[0, 60, 120, 180, 240, 300].map((p) => (
        <ellipse key={p} cy={-1.3} rx={0.85} ry={1.35} fill={petals} stroke="#f2b8cf" strokeWidth={0.25} transform={`rotate(${p})`} />
      ))}
      <circle r={0.9} fill={heart} />
    </g>
  );
}

function Crown({ r }: { r: number }) {
  const colors = ['#ffd25e', '#f78fb3', '#ffffff', '#b4b6f5', '#fcc08f'];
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
      <rect x={-r * 0.75} y={-r * 0.38} width={r * 1.5} height={r * 0.3} fill="#f78fb3" />
      <g transform={`translate(${r * 0.45} ${-r * 0.24}) scale(0.55)`}>
        <Daisy />
      </g>
    </g>
  );
}

function Beanie({ r }: { r: number }) {
  return (
    <g>
      <path d={`M ${-r * 1.02} 0 Q ${-r * 1.02} ${-r * 1.15} 0 ${-r * 1.15} Q ${r * 1.02} ${-r * 1.15} ${r * 1.02} 0 Z`} fill="#b4b6f5" />
      <g stroke="white" strokeWidth={0.45} opacity={0.5}>
        {[-0.5, 0, 0.5].map((k) => (
          <line key={k} x1={r * k} y1={-r * 0.2} x2={r * k * 0.8} y2={-r * 0.95} />
        ))}
      </g>
      <rect x={-r * 1.1} y={-r * 0.32} width={r * 2.2} height={r * 0.46} rx={r * 0.23} fill="#f78fb3" />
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
        stroke="#7b6fd6"
        strokeWidth={1.3}
        strokeLinecap="round"
      />
      {[-1, 1].map((side) => (
        <g key={side}>
          <ellipse cx={side * r * 1.02} cy={cupY} rx={r * 0.32} ry={r * 0.45} fill="#f78fb3" />
          <ellipse cx={side * r * 1.02 - 0.3} cy={cupY - r * 0.15} rx={r * 0.12} ry={r * 0.16} fill="white" opacity={0.6} />
        </g>
      ))}
    </g>
  );
}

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

/** Head, face and neck accessories, drawn on top of the character. */
export function Accessories({
  kind,
  headwear,
  glasses,
  sunglasses,
  scarf,
}: {
  kind: MascotKind;
  headwear?: Headwear;
  glasses?: boolean;
  sunglasses?: boolean;
  scarf?: boolean;
}) {
  const a = ANCHORS[kind];
  const top = a.headY - a.headR;
  const scale = Math.max(a.headR / 5, 0.6);
  return (
    <g data-testid="mascot-accessories">
      {scarf && <Scarf y={a.neckY} r={a.neckR} />}
      {sunglasses ? <Sunglasses y={a.eyeY} dx={a.eyeDx} /> : glasses && <Glasses y={a.eyeY} dx={a.eyeDx} />}
      {headwear === 'bow' && (
        <g transform={`translate(${a.headR * 0.7} ${top + a.headR * 0.35}) rotate(20) scale(${scale})`}>
          <Bow />
        </g>
      )}
      {headwear === 'clip' && (
        <g transform={`translate(${-a.headR * 0.72} ${top + a.headR * 0.4}) scale(${scale * 1.15})`}>
          <Daisy />
        </g>
      )}
      {headwear === 'crown' && (
        <g transform={`translate(0 ${top + a.headR * 0.2})`}>
          <Crown r={a.headR} />
        </g>
      )}
      {headwear === 'hat' && (
        <g transform={`translate(0 ${top + a.headR * 0.35})`}>
          <Hat r={a.headR} />
        </g>
      )}
      {headwear === 'beanie' && (
        <g transform={`translate(0 ${top + a.headR * 0.62})`}>
          <Beanie r={a.headR} />
        </g>
      )}
      {headwear === 'headphones' && (
        <g transform={`translate(0 ${a.headY})`}>
          <Headphones r={a.headR} eyeY={a.eyeY} headY={a.headY} />
        </g>
      )}
    </g>
  );
}
