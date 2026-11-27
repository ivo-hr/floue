import { useCallback, useEffect, useState } from 'react';

/** Tiny History-API router: four top-level sections, no dependency needed. */
export const ROUTES = ['/', '/calendar', '/insights', '/settings'] as const;
export type Route = (typeof ROUTES)[number];

function normalize(pathname: string): Route {
  const p = pathname.replace(/\/+$/, '') || '/';
  return (ROUTES as readonly string[]).includes(p) ? (p as Route) : '/';
}

export function useRoute(): [Route, (to: Route) => void] {
  const [route, setRoute] = useState<Route>(() => normalize(window.location.pathname));

  useEffect(() => {
    const onPop = () => setRoute(normalize(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: Route) => {
    if (normalize(window.location.pathname) !== to) window.history.pushState(null, '', to);
    setRoute(to);
    window.scrollTo({ top: 0 });
  }, []);

  return [route, navigate];
}
