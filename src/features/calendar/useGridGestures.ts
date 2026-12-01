import { useEffect, useRef, useState, type RefObject } from 'react';
import { compareIso, dateRange, type IsoDate } from '../../domain/dates';
import { touchClaim } from '../../components/gestures';

/** Hold this long on a day to start selecting several. */
export const SELECT_HOLD_MS = 450;
const MOVE_TOLERANCE = 10;
const MONTH_SWIPE = 50;

export interface DayRange {
  from: IsoDate;
  to: IsoDate;
}

/** The range in date order, with days after `today` left out (they can't be logged). */
export function rangeDates(range: DayRange, today: IsoDate): IsoDate[] {
  const [a, b] = compareIso(range.from, range.to) <= 0 ? [range.from, range.to] : [range.to, range.from];
  return dateRange(a, b).filter((d) => compareIso(d, today) <= 0);
}

const dateAt = (x: number, y: number): IsoDate | undefined =>
  (document.elementFromPoint?.(x, y)?.closest('[data-date]') as HTMLElement | null)?.dataset.date as IsoDate | undefined;

/**
 * Gestures on the month grid:
 * - swipe up for the next month, down for the previous one (touch only;
 *   the grid no longer scrolls the page, sideways swipes still change section);
 * - hold a day, then drag: every day between the two is selected, and letting
 *   go hands the range over (`onSelect`).
 * A tap still opens the day as before.
 */
export function useGridGestures(
  ref: RefObject<HTMLElement | null>,
  { onMonth, onSelect, today }: { onMonth: (dir: 1 | -1) => void; onSelect: (dates: IsoDate[]) => void; today: IsoDate },
): DayRange | null {
  const [range, setRange] = useState<DayRange | null>(null);
  const handlers = useRef({ onMonth, onSelect, today });
  handlers.current = { onMonth, onSelect, today };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; t: number; date?: IsoDate; id: number; touch: boolean } | null = null;
    let mode: 'pending' | 'select' | 'month' | 'none' = 'none';
    let timer: number | undefined;
    let current: DayRange | null = null;
    let swallowClick = false;

    const reduce = () => document.documentElement.dataset.motion === 'reduce';
    const end = () => {
      window.clearTimeout(timer);
      start = null;
      mode = 'none';
      touchClaim.active = false;
      el.style.transform = '';
    };

    const onDown = (e: PointerEvent) => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const date = (e.target as Element | null)?.closest?.('[data-date]')?.getAttribute('data-date') as IsoDate | undefined;
      start = { x: e.clientX, y: e.clientY, t: performance.now(), date, id: e.pointerId, touch: e.pointerType !== 'mouse' };
      mode = 'pending';
      swallowClick = false;
      if (date)
        timer = window.setTimeout(() => {
          if (mode !== 'pending' || !start?.date) return;
          mode = 'select';
          touchClaim.active = true; // the drag belongs to the selection now
          navigator.vibrate?.(15);
          current = { from: start.date, to: start.date };
          setRange(current);
          try {
            el.setPointerCapture(start.id);
          } catch {
            /* not supported */
          }
        }, SELECT_HOLD_MS);
    };

    const onMove = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (mode === 'pending' && Math.hypot(dx, dy) > MOVE_TOLERANCE) {
        window.clearTimeout(timer);
        mode = start.touch && Math.abs(dy) > Math.abs(dx) * 1.2 ? 'month' : 'none';
        if (mode === 'none') start = null; // sideways: the section swipe's business
      }
      if (mode === 'month' && !reduce()) el.style.transform = `translateY(${dy * 0.25}px)`;
      if (mode === 'select') {
        const date = dateAt(e.clientX, e.clientY);
        if (date && current && date !== current.to) {
          current = { ...current, to: date };
          setRange(current);
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return end();
      const dy = e.clientY - start.y;
      const speed = Math.abs(dy) / Math.max(1, performance.now() - start.t);
      if (mode === 'select' && current) {
        swallowClick = true;
        const dates = rangeDates(current, handlers.current.today);
        current = null;
        setRange(null);
        end();
        if (dates.length > 0) handlers.current.onSelect(dates);
        return;
      }
      if (mode === 'month') {
        swallowClick = true;
        end();
        if (Math.abs(dy) > MONTH_SWIPE || (speed > 0.5 && Math.abs(dy) > 25)) handlers.current.onMonth(dy < 0 ? 1 : -1);
        return;
      }
      end();
    };

    const onCancel = () => {
      current = null;
      setRange(null);
      end();
    };
    // A long press or a swipe shouldn't also count as a tap on the day.
    const onClick = (e: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.stopPropagation();
      e.preventDefault();
    };
    const onContextMenu = (e: Event) => e.preventDefault();

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);
    el.addEventListener('click', onClick, true);
    el.addEventListener('contextmenu', onContextMenu);
    return () => {
      end();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      el.removeEventListener('click', onClick, true);
      el.removeEventListener('contextmenu', onContextMenu);
    };
  }, [ref]);

  return range;
}
