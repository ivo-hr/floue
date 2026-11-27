import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { todayIso, type IsoDate } from '../domain/dates';
import {
  buildCalendar,
  runEngine,
  type CalendarMap,
  type CycleModel,
  type EngineInput,
} from '../domain/engine';
import type { Preferences } from '../domain/types';
import { repo } from '../db/repositories';

/** Today's local date; rolls over at midnight. */
export function useToday(): IsoDate {
  const [today, setToday] = useState(todayIso);
  useEffect(() => {
    const id = window.setInterval(() => setToday(todayIso()), 60_000);
    const onVisible = () => setToday(todayIso());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return today;
}

/** `undefined` while loading, `null` when no preferences exist yet. */
export function usePrefs(): Preferences | null | undefined {
  return useLiveQuery(async () => (await repo.getPrefs()) ?? null, []);
}

export interface CycleData {
  model: CycleModel;
  input: EngineInput;
  calendar: CalendarMap;
}

/** Live cycle model + calendar: recomputed when observations change, persisted as a snapshot. */
export function useCycleData(today: IsoDate): CycleData | undefined {
  const input = useLiveQuery(() => repo.engineInput(today), [today]);
  const data = useMemo(() => {
    if (!input) return undefined;
    const model = runEngine(input);
    return { model, input, calendar: buildCalendar(model, input.logs, today) };
  }, [input, today]);
  useEffect(() => {
    if (data) void repo.persistModel(data.model);
  }, [data]);
  return data;
}

/** Applies the motion preference to <html data-motion>. */
export function useMotionPreference(pref: Preferences['reducedMotion'] | undefined) {
  useEffect(() => {
    const root = document.documentElement;
    if (pref === 'on') root.dataset.motion = 'reduce';
    else if (pref === 'off') root.dataset.motion = 'full';
    else delete root.dataset.motion;
  }, [pref]);
}

/** Applies the theme preference to <html data-theme> and the browser chrome colour. */
export function useThemePreference(pref: Preferences['theme'] | undefined) {
  useEffect(() => {
    const root = document.documentElement;
    if (pref === 'light' || pref === 'dark') root.dataset.theme = pref;
    else delete root.dataset.theme;
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = pref === 'dark' || (pref !== 'light' && !!media?.matches);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1f1830' : '#dff1fb');
    };
    apply();
    media?.addEventListener?.('change', apply);
    return () => media?.removeEventListener?.('change', apply);
  }, [pref]);
}

/** Minute-resolution clock for the mascot's sleepy hours. */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
