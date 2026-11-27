import type { DailyLog } from '../domain/types';
import type { LogMeta } from '../db/db';
import { logFields } from '../db/repositories';

/** A day's observations without bookkeeping fields. */
export type LogFields = Record<string, unknown>;

export function fieldsOf(log: DailyLog | undefined): LogFields | null {
  if (!log) return null;
  const out: LogFields = {};
  for (const f of logFields(log)) out[f] = log[f as keyof DailyLog];
  return Object.keys(out).length ? out : null;
}

/**
 * Edit time of every field this device knows about. Fields edited before
 * per-field times existed fall back to the log's own updatedAt.
 */
export function effectiveTimes(log: DailyLog | undefined, meta: LogMeta | undefined): Record<string, number> {
  const times = { ...meta?.fieldTimes };
  if (log) for (const f of logFields(log)) times[f] ??= log.updatedAt;
  return times;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export interface LogMerge {
  fields: LogFields | null;
  times: Record<string, number>;
  /** The merged result differs from what the cloud holds → upload it. */
  localAhead: boolean;
  /** The merged result differs from what this device holds → write it. */
  changedLocal: boolean;
}

/**
 * Per-field merge: for each field the most recent edit wins, including
 * "cleared". Exact ties are broken by value so every device picks the same one.
 */
export function mergeLog(
  local: LogFields | null,
  localTimes: Record<string, number>,
  remote: LogFields | null,
  remoteTimes: Record<string, number>,
): LogMerge {
  const keys = new Set([
    ...Object.keys(localTimes),
    ...Object.keys(remoteTimes),
    ...Object.keys(local ?? {}),
    ...Object.keys(remote ?? {}),
  ]);
  const fields: LogFields = {};
  const times: Record<string, number> = {};
  let localAhead = false;
  let changedLocal = false;
  for (const k of keys) {
    const lv = local?.[k];
    const rv = remote?.[k];
    const lt = localTimes[k] ?? 0;
    const rt = remoteTimes[k] ?? 0;
    let useLocal: boolean;
    if (lt !== rt) useLocal = lt > rt;
    else useLocal = same(lv, rv) || JSON.stringify(lv ?? null) > JSON.stringify(rv ?? null);
    const value = useLocal ? lv : rv;
    times[k] = Math.max(lt, rt);
    if (value !== undefined) fields[k] = value;
    if (!same(value, rv)) localAhead = true;
    if (!same(value, lv)) changedLocal = true;
  }
  return { fields: Object.keys(fields).length ? fields : null, times, localAhead, changedLocal };
}

export type Winner = 'local' | 'remote' | 'same';

/**
 * Whole-record "latest wins" for events, custom symptoms and settings.
 * `localTime` is undefined when this device has never seen the record.
 * On an exact tie a deletion wins, so every device agrees.
 */
export function latestWins(
  localTime: number | undefined,
  localDeleted: boolean,
  remoteTime: number,
  remoteDeleted: boolean,
): Winner {
  if (localTime === undefined) return 'remote';
  if (remoteTime > localTime) return 'remote';
  if (remoteTime < localTime) return 'local';
  if (localDeleted === remoteDeleted) return 'same';
  return localDeleted ? 'local' : 'remote';
}
