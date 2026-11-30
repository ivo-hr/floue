import type { Mood } from '../../domain/types';

/** Hand-drawn mood faces in Petalli's pastel style. Decorative: always paired with a text label. */
const FACE: Record<Mood, string> = {
  happy: '#ffe08a',
  calm: '#bfe8cf',
  sad: '#bcd6f5',
  anxious: '#d9ccf5',
  irritable: '#ffc7a8',
  other: '#f7c6d6',
};

const INK = '#3f3046';

function Features({ mood }: { mood: Mood }) {
  const stroke = { stroke: INK, strokeWidth: 1.6, strokeLinecap: 'round' as const, fill: 'none' };
  switch (mood) {
    case 'happy':
      return (
        <>
          <circle cx={9} cy={11} r={1.4} fill={INK} />
          <circle cx={19} cy={11} r={1.4} fill={INK} />
          <path d="M 8.5 16 Q 14 21.5 19.5 16" {...stroke} />
          <ellipse cx={6.5} cy={15} rx={1.8} ry={1.1} fill="#f49ac1" opacity={0.6} />
          <ellipse cx={21.5} cy={15} rx={1.8} ry={1.1} fill="#f49ac1" opacity={0.6} />
        </>
      );
    case 'calm':
      return (
        <>
          <path d="M 7 11.5 Q 9 13.3 11 11.5" {...stroke} />
          <path d="M 17 11.5 Q 19 13.3 21 11.5" {...stroke} />
          <path d="M 10.5 17 Q 14 19 17.5 17" {...stroke} />
        </>
      );
    case 'sad':
      return (
        <>
          <circle cx={9} cy={12} r={1.4} fill={INK} />
          <circle cx={19} cy={12} r={1.4} fill={INK} />
          <path d="M 10 19.5 Q 14 16 18 19.5" {...stroke} />
          <path d="M 20.5 14.5 q 1.4 2.4 0 3.4 q -1.4 -1 0 -3.4 z" fill="#7fb2ea" />
        </>
      );
    case 'anxious':
      return (
        <>
          <circle cx={9} cy={11.5} r={2.2} fill="white" stroke={INK} strokeWidth={1.2} />
          <circle cx={19} cy={11.5} r={2.2} fill="white" stroke={INK} strokeWidth={1.2} />
          <circle cx={9} cy={11.8} r={0.9} fill={INK} />
          <circle cx={19} cy={11.8} r={0.9} fill={INK} />
          <path d="M 9.5 18.5 q 1.5 -1.5 3 0 t 3 0 t 3 0" {...stroke} strokeWidth={1.4} />
          <path d="M 23 6 q 1.3 2.2 0 3.2 q -1.3 -1 0 -3.2 z" fill="#9cc7f0" />
        </>
      );
    case 'irritable':
      return (
        <>
          <path d="M 6.5 8.5 L 11 10" {...stroke} />
          <path d="M 21.5 8.5 L 17 10" {...stroke} />
          <circle cx={9} cy={12.5} r={1.3} fill={INK} />
          <circle cx={19} cy={12.5} r={1.3} fill={INK} />
          <path d="M 10 18.5 L 18 18.5" {...stroke} />
        </>
      );
    case 'other':
      return (
        <>
          <circle cx={9} cy={12} r={1.4} fill={INK} />
          <circle cx={19} cy={12} r={1.4} fill={INK} />
          <path d="M 11 18 Q 14 19 17 17" {...stroke} />
          <path d="M 23.5 4 l 0.7 1.6 1.6 0.7 -1.6 0.7 -0.7 1.6 -0.7 -1.6 -1.6 -0.7 1.6 -0.7 z" fill="#ffd25e" />
        </>
      );
  }
}

export function MoodIcon({ mood, size = 28 }: { mood: Mood; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <circle cx={14} cy={14} r={12.5} fill={FACE[mood]} stroke="white" strokeWidth={1.5} />
      <ellipse cx={10} cy={7} rx={4} ry={2} fill="white" opacity={0.5} />
      <Features mood={mood} />
    </svg>
  );
}
