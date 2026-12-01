import { MOOD_COLORS, isCustomMoodIcon, type CustomSymptom, type DailyLog, type MoodFace } from './types';

/** The mood faces logged on a day: built-in moods, then custom moods that have a face. */
export function moodFacesOf(log: DailyLog | undefined, customs: ReadonlyMap<string, CustomSymptom>): MoodFace[] {
  if (!log) return [];
  const faces: MoodFace[] = [...(log.mood ?? []).filter((m) => m in MOOD_COLORS)];
  for (const id of log.customSymptoms ?? []) {
    const c = customs.get(id);
    if (c?.category === 'mood' && isCustomMoodIcon(c.icon)) faces.push(c.icon);
  }
  return faces;
}

/** Several moods blend into one colour (an even mix); none gives undefined. */
export function blendColors(colors: readonly string[]): string | undefined {
  if (colors.length === 0) return undefined;
  let r = 0;
  let g = 0;
  let b = 0;
  for (const hex of colors) {
    const n = parseInt(hex.slice(1), 16);
    r += (n >> 16) & 255;
    g += (n >> 8) & 255;
    b += n & 255;
  }
  return `#${[r, g, b].map((v) => Math.round(v / colors.length).toString(16).padStart(2, '0')).join('')}`;
}

/** The colour a day takes in the calendar from the moods logged on it. */
export function moodTint(log: DailyLog | undefined, customs: ReadonlyMap<string, CustomSymptom>): string | undefined {
  return blendColors(moodFacesOf(log, customs).map((f) => MOOD_COLORS[f]));
}
