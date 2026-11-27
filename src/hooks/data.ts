import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { todayIso, type IsoDate } from '../domain/dates';
import { runEngine, type CycleModel } from '../domain/engine';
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

/** Live cycle model: recomputed when observations change, persisted as a snapshot. */
export function useCycleModel(today: IsoDate): CycleModel | undefined {
  const input = useLiveQuery(() => repo.engineInput(today), [today]);
  const model = useMemo(() => (input ? runEngine(input) : undefined), [input]);
  useEffect(() => {
    if (model) void repo.persistModel(model);
  }, [model]);
  return model;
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

/** Minute-resolution clock for the mascot's sleepy hours. */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
