import { useEffect, useRef, type RefObject } from 'react';

/**
 * Touch gestures, written on plain touch events so mouse and keyboard use is
 * untouched. Both hooks only react to a clear, mostly straight swipe, so taps,
 * scrolling and horizontal lists keep working as before.
 */

/** How far (px) a finger must travel before a swipe counts. */
export const SWIPE_DISTANCE = 70;
/** A quick flick counts even when shorter (px per ms). */
const FLICK_SPEED = 0.5;
/** Touches starting this close to the screen edge belong to the OS (back gesture). */
const EDGE = 24;

const prefersReducedMotion = () => document.documentElement.dataset.motion === 'reduce';

/** True when the touch started inside something that scrolls sideways or opts out. */
function insideHorizontalScroller(target: EventTarget | null, stop: Element): boolean {
  for (let el = target instanceof Element ? target : null; el && el !== stop; el = el.parentElement) {
    if (el.closest('[data-no-swipe], input, textarea, select, [contenteditable="true"]')) return true;
    const style = getComputedStyle(el);
    if ((style.overflowX === 'auto' || style.overflowX === 'scroll') && el.scrollWidth > el.clientWidth) return true;
  }
  return false;
}

/**
 * Swiping sideways on the page moves between the sections, in the bottom
 * bar's order: left goes to the next one, right to the previous one. The page
 * follows the finger a little, then slides in from the side it came from.
 * Ignored while a dialog is open.
 */
export function useSwipeNavigation<T extends string>(
  ref: RefObject<HTMLElement | null>,
  order: readonly T[],
  current: T,
  go: (to: T, direction: 1 | -1) => void,
) {
  const state = useRef({ current, go, order });
  state.current = { current, go, order };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; t: number } | null = null;
    let horizontal: boolean | null = null; // decided on the first clear movement

    const reset = (animate: boolean) => {
      el.style.transition = animate && !prefersReducedMotion() ? 'transform 180ms ease-out' : '';
      el.style.transform = '';
      start = null;
      horizontal = null;
    };

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (
        e.touches.length !== 1 ||
        !t ||
        t.clientX < EDGE ||
        t.clientX > window.innerWidth - EDGE ||
        document.querySelector('[role="dialog"]') ||
        insideHorizontalScroller(e.target, el)
      ) {
        start = null;
        return;
      }
      start = { x: t.clientX, y: t.clientY, t: performance.now() };
      horizontal = null;
      el.style.transition = '';
    };

    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!start || !t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (horizontal === null) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        horizontal = Math.abs(dx) > Math.abs(dy) * 1.5;
        if (!horizontal) {
          start = null; // a scroll: leave it alone
          return;
        }
      }
      if (touchClaim.active) return reset(false);
      const { order, current } = state.current;
      const i = order.indexOf(current);
      const blocked = (dx < 0 && i === order.length - 1) || (dx > 0 && i === 0);
      // Follow the finger, with resistance (and much more at either end).
      if (!prefersReducedMotion()) el.style.transform = `translateX(${dx * (blocked ? 0.08 : 0.25)}px)`;
    };

    const onEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (!start || !horizontal || !t || touchClaim.active) return reset(true);
      const dx = t.clientX - start.x;
      const speed = Math.abs(dx) / Math.max(1, performance.now() - start.t);
      const { order, current, go } = state.current;
      const i = order.indexOf(current);
      const dir: 1 | -1 = dx < 0 ? 1 : -1;
      const next = order[i + dir];
      if (next !== undefined && (Math.abs(dx) > SWIPE_DISTANCE || (speed > FLICK_SPEED && Math.abs(dx) > 30))) {
        reset(false);
        go(next, dir);
      } else reset(true);
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: true });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', () => reset(true));
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
    };
  }, [ref]);
}

/**
 * Drag a sheet or card down to close it. The panel follows the finger and
 * either slides away or springs back. When the panel has a scrolling area,
 * the drag only starts once that area is scrolled to the top, so scrolling
 * the content up still works.
 */
export function useSwipeToClose(
  ref: RefObject<HTMLElement | null>,
  onClose: () => void,
  scrollRef?: RefObject<HTMLElement | null>,
) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; t: number } | null = null;
    let dragging = false;
    let dy = 0;

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      const field = e.target instanceof Element && e.target.closest('input, textarea, select');
      if (e.touches.length !== 1 || !t || field) {
        start = null;
        return;
      }
      start = { x: t.clientX, y: t.clientY, t: performance.now() };
      dragging = false;
      dy = 0;
    };

    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!start || !t) return;
      const ddy = t.clientY - start.y;
      const ddx = t.clientX - start.x;
      if (!dragging) {
        if (Math.abs(ddx) < 8 && Math.abs(ddy) < 8) return;
        const scroller = scrollRef?.current;
        const inScroller = scroller && e.target instanceof Node && scroller.contains(e.target);
        const atTop = !inScroller || scroller.scrollTop <= 0;
        if (ddy > 0 && ddy > Math.abs(ddx) * 1.2 && atTop) {
          dragging = true;
          el.style.transition = '';
          el.style.animation = 'none'; // an entry animation's transform would win over ours
        } else {
          start = null; // scrolling, or a sideways move
          return;
        }
      }
      e.preventDefault(); // the sheet moves instead of the page or content
      dy = Math.max(0, ddy);
      el.style.transform = `translateY(${dy}px)`;
    };

    const onEnd = () => {
      if (!start || !dragging) {
        start = null;
        return;
      }
      const speed = dy / Math.max(1, performance.now() - start.t);
      start = null;
      dragging = false;
      const reduce = prefersReducedMotion();
      if (dy > Math.max(SWIPE_DISTANCE + 30, el.offsetHeight * 0.25) || (speed > FLICK_SPEED && dy > 40)) {
        if (reduce) return close.current();
        el.style.transition = 'transform 160ms ease-in';
        el.style.transform = `translateY(${el.offsetHeight + 40}px)`;
        window.setTimeout(() => close.current(), 150);
      } else {
        el.style.transition = reduce ? '' : 'transform 200ms cubic-bezier(.2,1.3,.4,1)';
        el.style.transform = '';
      }
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, [ref, scrollRef]);
}

/**
 * Swipe sideways on a pop-up to step through days: left = next (+1), right =
 * previous (−1). The panel leans with the finger; `canGo` says whether there
 * is a day that way (it leans much less when not).
 */
export function useSwipeSideways(
  ref: RefObject<HTMLElement | null>,
  onSwipe: (direction: 1 | -1) => void,
  canGo: (direction: 1 | -1) => boolean = () => true,
) {
  const handlers = useRef({ onSwipe, canGo });
  handlers.current = { onSwipe, canGo };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; t: number } | null = null;
    let horizontal: boolean | null = null;

    const settle = () => {
      el.style.transition = prefersReducedMotion() ? '' : 'transform 180ms ease-out';
      el.style.transform = '';
      start = null;
      horizontal = null;
    };

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (e.touches.length !== 1 || !t || insideHorizontalScroller(e.target, el)) {
        start = null;
        return;
      }
      start = { x: t.clientX, y: t.clientY, t: performance.now() };
      horizontal = null;
    };
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!start || !t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (horizontal === null) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        horizontal = Math.abs(dx) > Math.abs(dy) * 1.5;
        if (!horizontal) {
          start = null;
          return;
        }
        el.style.transition = '';
        el.style.animation = 'none';
      }
      const dir: 1 | -1 = dx < 0 ? 1 : -1;
      if (!prefersReducedMotion())
        el.style.transform = `translateX(${dx * (handlers.current.canGo(dir) ? 0.35 : 0.08)}px)`;
    };
    const onEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (!start || !horizontal || !t) return settle();
      const dx = t.clientX - start.x;
      const speed = Math.abs(dx) / Math.max(1, performance.now() - start.t);
      const dir: 1 | -1 = dx < 0 ? 1 : -1;
      settle();
      if ((Math.abs(dx) > SWIPE_DISTANCE || (speed > FLICK_SPEED && Math.abs(dx) > 30)) && handlers.current.canGo(dir))
        handlers.current.onSwipe(dir);
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: true });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', settle);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', settle);
    };
  }, [ref]);
}

/**
 * Set while another gesture owns the current touch (e.g. selecting days in
 * the calendar), so section swipes leave it alone.
 */
export const touchClaim = { active: false };
