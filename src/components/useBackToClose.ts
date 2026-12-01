import { useEffect, useRef } from 'react';

/**
 * Lets the phone's back button (or back swipe) close a pop-up instead of
 * leaving the page. Opening adds one history entry; back removes it and calls
 * `close`. Closing from the pop-up itself steps that entry back out, so the
 * history stays clean. Pop-ups opened on top of each other share one entry,
 * so back closes them all at once.
 */
export function useBackToClose(open: boolean, close: () => void) {
  const pushed = useRef(false);
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (!open) {
      if (pushed.current) {
        pushed.current = false;
        window.history.back();
      }
      return;
    }
    if (!pushed.current) {
      window.history.pushState({ ...(window.history.state ?? {}), petalliOverlay: true }, '');
      pushed.current = true;
    }
    const onPop = () => {
      if (!pushed.current) return;
      pushed.current = false;
      closeRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [open]);

  // Leaving the page with the pop-up open (e.g. tapping the bottom menu) keeps
  // the extra entry rather than undoing the navigation.
  useEffect(() => () => void (pushed.current = false), []);
}
