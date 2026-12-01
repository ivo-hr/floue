import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

export const LONG_PRESS_MS = 500;
/** Moving further than this while holding is a scroll or a swipe, not a press. */
const MOVE_TOLERANCE = 10;

/**
 * Press-and-hold on a button. Returns handlers to spread on it; the click
 * that follows a long press is swallowed, so a hold never also toggles.
 * Pass `undefined` to turn it off.
 */
export function useLongPress(onLongPress: (() => void) | undefined) {
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  const held = useRef(false);
  const action = useRef(onLongPress);
  action.current = onLongPress;

  const cancel = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    start.current = null;
  };
  useEffect(() => cancel, []);

  if (!onLongPress) return {};
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      held.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      timer.current = window.setTimeout(() => {
        timer.current = undefined;
        held.current = true;
        navigator.vibrate?.(15);
        action.current?.();
      }, LONG_PRESS_MS);
    },
    onPointerMove: (e: PointerEvent) => {
      if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > MOVE_TOLERANCE) cancel();
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: MouseEvent) => e.preventDefault(), // the hold is ours, not the browser menu's
    /** Call first in onClick: true means "this click ended a long press, ignore it". */
    swallowClick: () => {
      if (!held.current) return false;
      held.current = false;
      return true;
    },
  };
}
