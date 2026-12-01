import { MOOD_COLORS, type MoodFace } from '../../domain/types';

/**
 * Hand-drawn mood faces in Petalli's pastel style: the six built-in moods and
 * the faces custom moods can pick. Decorative: always paired with a text label.
 */
const INK = '#3f3046';
const CHEEK = '#f49ac1';

function Features({ mood }: { mood: MoodFace }) {
  const stroke = { stroke: INK, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const dots = (y = 12) => (
    <>
      <circle cx={9} cy={y} r={1.4} fill={INK} />
      <circle cx={19} cy={y} r={1.4} fill={INK} />
    </>
  );
  const cheeks = (opacity = 0.6) => (
    <>
      <ellipse cx={6.5} cy={15} rx={1.8} ry={1.1} fill={CHEEK} opacity={opacity} />
      <ellipse cx={21.5} cy={15} rx={1.8} ry={1.1} fill={CHEEK} opacity={opacity} />
    </>
  );
  const closedHappy = (
    <>
      <path d="M 7 12 Q 9 9.8 11 12" {...stroke} />
      <path d="M 17 12 Q 19 9.8 21 12" {...stroke} />
    </>
  );
  switch (mood) {
    case 'happy':
      return (
        <>
          {dots(11)}
          <path d="M 8.5 16 Q 14 21.5 19.5 16" {...stroke} />
          {cheeks()}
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
          {dots()}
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
          {dots()}
          <path d="M 11 18 Q 14 19 17 17" {...stroke} />
          <path d="M 23.5 4 l 0.7 1.6 1.6 0.7 -1.6 0.7 -0.7 1.6 -0.7 -1.6 -1.6 -0.7 1.6 -0.7 z" fill="#ffd25e" />
        </>
      );
    case 'loved': {
      const heart = (x: number) => (
        <path
          d={`M ${x} 13.6 C ${x - 3.6} 11.2 ${x - 2.8} 8 ${x} 9.9 C ${x + 2.8} 8 ${x + 3.6} 11.2 ${x} 13.6 Z`}
          fill="#e8457a"
        />
      );
      return (
        <>
          {heart(9)}
          {heart(19)}
          <path d="M 9 16.5 Q 14 21.5 19 16.5 Z" fill={INK} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
        </>
      );
    }
    case 'excited': {
      const star = (x: number, y: number) => (
        <path
          d={`M ${x} ${y - 2.6} l 0.8 1.7 1.8 0.2 -1.35 1.25 0.4 1.85 -1.65 -0.95 -1.65 0.95 0.4 -1.85 -1.35 -1.25 1.8 -0.2 z`}
          fill={INK}
        />
      );
      return (
        <>
          {star(9, 12)}
          {star(19, 12)}
          <path d="M 9.5 16 Q 14 22.5 18.5 16 Z" fill={INK} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          <path d="M 11.6 18.6 Q 14 20.6 16.4 18.6" fill="#f07a8f" />
        </>
      );
    }
    case 'silly':
      return (
        <>
          <circle cx={9} cy={11.5} r={1.4} fill={INK} />
          <path d="M 17 11.8 Q 19 10 21 11.8" {...stroke} />
          <path d="M 8.5 16 Q 14 20 19.5 16" {...stroke} />
          <path d="M 14.5 17.6 q 0.2 3.6 2.4 3.4 q 2 -0.2 1.6 -3.9" fill="#f07a8f" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
        </>
      );
    case 'confident':
      return (
        <>
          <path d="M 4.6 9.6 L 23.4 9.6" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M 5.4 9.6 h 7 v 1.4 q 0 2.8 -3.5 2.8 q -3.5 0 -3.5 -2.8 z" fill={INK} />
          <path d="M 15.6 9.6 h 7 v 1.4 q 0 2.8 -3.5 2.8 q -3.5 0 -3.5 -2.8 z" fill={INK} />
          <path d="M 6.6 10.4 l 1.6 0" stroke="white" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
          <path d="M 16.8 10.4 l 1.6 0" stroke="white" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
          <path d="M 10 18 Q 15 19.5 18.5 16.2" {...stroke} />
        </>
      );
    case 'sleepy':
      return (
        <>
          <path d="M 7 12 Q 9 13.8 11 12" {...stroke} />
          <path d="M 17 12 Q 19 13.8 21 12" {...stroke} />
          <ellipse cx={14} cy={18.4} rx={1.6} ry={1.3} fill={INK} />
          <path d="M 20.5 3.8 h 3 l -3 3.4 h 3" {...stroke} strokeWidth={1.2} />
        </>
      );
    case 'overwhelmed': {
      const spiral = (x: number) => (
        <path
          d={`M ${x} 11.5 m 0 0 q 0.9 0 0.9 0.9 q 0 1.6 -1.7 1.6 q -2.4 0 -2.4 -2.5 q 0 -3 3.1 -3 q 3.5 0 3.5 3.4`}
          {...stroke}
          strokeWidth={1.2}
        />
      );
      return (
        <>
          {spiral(9)}
          {spiral(19)}
          <path d="M 9.5 18.8 q 1.5 -1.5 3 0 t 3 0 t 3 0" {...stroke} strokeWidth={1.4} />
        </>
      );
    }
    case 'teary': {
      const eye = (x: number) => (
        <>
          <circle cx={x} cy={11.8} r={2.6} fill={INK} />
          <circle cx={x + 0.8} cy={10.9} r={1} fill="white" />
          <circle cx={x - 0.9} cy={12.9} r={0.5} fill="white" />
          <path d={`M ${x - 2.4} 14.4 Q ${x} 15.6 ${x + 2.4} 14.4`} stroke="#5cc4e6" strokeWidth={1.3} strokeLinecap="round" fill="none" />
        </>
      );
      return (
        <>
          {eye(9)}
          {eye(19)}
          <path d="M 11 19 q 1 -1 2 0 t 2 0 t 2 0" {...stroke} strokeWidth={1.3} />
        </>
      );
    }
    case 'angry':
      return (
        <>
          <path d="M 6.5 9 L 11 11" {...stroke} strokeWidth={1.9} />
          <path d="M 21.5 9 L 17 11" {...stroke} strokeWidth={1.9} />
          <circle cx={9} cy={13} r={1.3} fill={INK} />
          <circle cx={19} cy={13} r={1.3} fill={INK} />
          <path d="M 10 19.6 Q 14 16.6 18 19.6" {...stroke} />
          <path d="M 2.6 5.6 q 1.6 -1.6 3.2 0 q 1.6 -1.6 3.2 0" stroke="white" strokeWidth={1.4} strokeLinecap="round" fill="none" />
          <path d="M 19 5.6 q 1.6 -1.6 3.2 0 q 1.6 -1.6 3.2 0" stroke="white" strokeWidth={1.4} strokeLinecap="round" fill="none" />
        </>
      );
    case 'grateful':
      return (
        <>
          {closedHappy}
          <path d="M 10.5 16.5 Q 14 19.5 17.5 16.5" {...stroke} />
          {cheeks(0.45)}
          <path d="M 23.4 7.4 C 21.6 6.2 22 4.6 23.4 5.5 C 24.8 4.6 25.2 6.2 23.4 7.4 Z" fill="#e8457a" />
          <path d="M 4.2 5.4 C 2.9 4.5 3.2 3.4 4.2 4 C 5.2 3.4 5.5 4.5 4.2 5.4 Z" fill="#e8457a" opacity={0.8} />
        </>
      );
    case 'meh':
      return (
        <>
          <path d="M 7 11.6 L 11 11.6" {...stroke} />
          <path d="M 17 11.6 L 21 11.6" {...stroke} />
          <path d="M 7.4 10 Q 9 9.2 10.8 9.6" {...stroke} strokeWidth={1.1} opacity={0.6} />
          <path d="M 11 18 L 17 18" {...stroke} />
        </>
      );
    case 'cozy':
      return (
        <>
          <path d="M 7 11.5 Q 9 13.3 11 11.5" {...stroke} />
          <path d="M 17 11.5 Q 19 13.3 21 11.5" {...stroke} />
          <path d="M 11.5 16.8 Q 14 18.6 16.5 16.8" {...stroke} />
          <ellipse cx={6.5} cy={15} rx={2.2} ry={1.3} fill="#f08a6e" opacity={0.55} />
          <ellipse cx={21.5} cy={15} rx={2.2} ry={1.3} fill="#f08a6e" opacity={0.55} />
          <path d="M 22.2 2.8 q -1.2 1.4 0 2.8 q 1.2 1.4 0 2.8" stroke="white" strokeWidth={1.2} strokeLinecap="round" fill="none" opacity={0.85} />
        </>
      );
    default:
      return dots();
  }
}

export function MoodIcon({ mood, size = 28 }: { mood: MoodFace; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" data-mood={mood}>
      <circle cx={14} cy={14} r={12.5} fill={MOOD_COLORS[mood] ?? '#eee'} stroke="white" strokeWidth={1.5} />
      <ellipse cx={10} cy={7} rx={4} ry={2} fill="white" opacity={0.5} />
      <Features mood={mood} />
    </svg>
  );
}
