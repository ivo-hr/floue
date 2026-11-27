import type { Headwear, MascotKind } from '../../domain/types';

/** Where each character's head and eyes are (in its own ~32-unit space). */
export const ANCHORS: Record<MascotKind, { headY: number; headR: number; eyeY: number; eyeDx: number }> = {
  ladybug: { headY: -9.5, headR: 5, eyeY: -10.5, eyeDx: 2.1 },
  bee: { headY: -9, headR: 4.8, eyeY: -9.5, eyeDx: 1.9 },
  caterpillar: { headY: -9, headR: 5.6, eyeY: -9.5, eyeDx: 2.2 },
  butterfly: { headY: -8.5, headR: 2.8, eyeY: -9, eyeDx: 1.3 },
  beetle: { headY: -10, headR: 4.4, eyeY: -10.5, eyeDx: 1.8 },
};

function Bow() {
  return (
    <g>
      <path d="M 0 0 L -4.2 -2.6 L -4.2 2.6 Z" fill="#f49ac1" stroke="white" strokeWidth={0.5} strokeLinejoin="round" />
      <path d="M 0 0 L 4.2 -2.6 L 4.2 2.6 Z" fill="#f49ac1" stroke="white" strokeWidth={0.5} strokeLinejoin="round" />
      <circle r={1.3} fill="#e06d9c" stroke="white" strokeWidth={0.4} />
    </g>
  );
}

function Crown({ r }: { r: number }) {
  const colors = ['#ffd25e', '#f49ac1', '#ffffff', '#b49af0', '#ffc39a'];
  return (
    <g>
      <path d={`M ${-r * 0.95} 0 Q 0 ${-r * 0.55} ${r * 0.95} 0`} fill="none" stroke="#5fae7b" strokeWidth={0.9} />
      {[-60, -30, 0, 30, 60].map((a, i) => {
        const rad = (a * Math.PI) / 180;
        const x = Math.sin(rad) * r * 0.95;
        const y = -Math.cos(rad) * r * 0.28 + (Math.abs(a) / 60) * r * 0.1;
        return (
          <g key={a} transform={`translate(${x} ${y - 0.4})`}>
            {[0, 72, 144, 216, 288].map((p) => (
              <ellipse key={p} cy={-0.8} rx={0.65} ry={0.95} fill={colors[i]} transform={`rotate(${p})`} />
            ))}
            <circle r={0.55} fill="#ffb020" />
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
      <rect x={-r * 0.75} y={-r * 0.38} width={r * 1.5} height={r * 0.3} fill="#f49ac1" />
    </g>
  );
}

function Glasses({ y, dx }: { y: number; dx: number }) {
  const r = Math.max(dx * 0.7, 1.1);
  return (
    <g fill="white" fillOpacity={0.25} stroke="#3d3a4f" strokeWidth={0.55}>
      <circle cx={-dx} cy={y} r={r} />
      <circle cx={dx} cy={y} r={r} />
      <path d={`M ${-dx + r} ${y} Q 0 ${y - 0.6} ${dx - r} ${y}`} fill="none" />
    </g>
  );
}

/** Head accessories, drawn on top of the character. */
export function Accessories({
  kind,
  headwear,
  glasses,
}: {
  kind: MascotKind;
  headwear?: Headwear;
  glasses?: boolean;
}) {
  const a = ANCHORS[kind];
  const top = a.headY - a.headR;
  const scale = Math.max(a.headR / 5, 0.6);
  return (
    <g data-testid="mascot-accessories">
      {glasses && <Glasses y={a.eyeY} dx={a.eyeDx} />}
      {headwear === 'bow' && (
        <g transform={`translate(${a.headR * 0.7} ${top + a.headR * 0.35}) rotate(20) scale(${scale})`}>
          <Bow />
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
    </g>
  );
}
