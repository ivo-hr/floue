import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../domain/types';
import { detectLocale } from '../db/repositories';
import { useCycleData, useMotionPreference, usePrefs, useThemePreference, useToday } from '../hooks/data';
import { I18nProvider, useI18n } from '../i18n/i18n';
import { CalendarScreen } from '../features/calendar/CalendarScreen';
import { InsightsScreen } from '../features/insights/InsightsScreen';
import { Onboarding } from '../features/onboarding/Onboarding';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { TodayScreen } from '../features/today/TodayScreen';
import { BottomNav } from './BottomNav';
import { ROUTES, useRoute, type Route } from './router';
import { useSwipeNavigation } from '../components/gestures';
import { Toaster } from '../components/Toast';
import { UpdatePrompt } from './UpdatePrompt';
import { initCloud } from '../sync/cloud';
import { hopMascot } from '../features/mascot/hop';
import { useNotifications } from '../notify/useNotifications';

export function App() {
  const prefs = usePrefs();
  const [draftLocale, setDraftLocale] = useState<Locale>(() => detectLocale());
  useMotionPreference(prefs?.reducedMotion);
  useThemePreference(prefs?.theme);
  useEffect(() => {
    void initCloud(); // no-op unless cloud sync was turned on
  }, []);

  if (prefs === undefined) return null; // first IndexedDB read, a few ms

  if (prefs === null || !prefs.onboarded) {
    return (
      <I18nProvider locale={draftLocale}>
        <Onboarding onLocaleChange={setDraftLocale} />
        <Toaster />
        <UpdatePrompt />
      </I18nProvider>
    );
  }

  return (
    <I18nProvider locale={prefs.locale}>
      <Shell prefs={prefs} />
      <Toaster />
      <UpdatePrompt />
    </I18nProvider>
  );
}

function Shell({ prefs }: { prefs: NonNullable<ReturnType<typeof usePrefs>> }) {
  const { t, locale } = useI18n();
  const [route, navigate] = useRoute();
  const today = useToday();
  const data = useCycleData(today);
  useNotifications(data, prefs, today);
  // Swipe sideways between sections, in the bottom bar's order.
  const mainRef = useRef<HTMLElement>(null);
  const [slide, setSlide] = useState<{ route: Route; dir: 1 | -1 } | null>(null);
  useSwipeNavigation(mainRef, ROUTES, route, (to, dir) => {
    setSlide({ route: to, dir });
    navigate(to);
  });
  const slideClass = slide?.route === route ? (slide.dir === 1 ? 'anim-slide-from-right' : 'anim-slide-from-left') : '';

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pb-32 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="mb-4 flex justify-center">
        <button
          type="button"
          onClick={() => (route === '/' ? hopMascot() : navigate('/'))}
          className="glass puffy flex flex-col items-center rounded-full px-7 py-2 text-center transition active:scale-[0.97]"
          data-testid="title-pill"
        >
          <span className="text-xl font-extrabold leading-tight">{t('app.name')}</span>
          <span className="text-xs font-semibold text-ink-soft">{t('app.tagline')}</span>
          <span className="sr-only">{t('app.pillHint')}</span>
        </button>
      </header>
      <main ref={mainRef}>
        <h1 className="sr-only">{t(route === '/' ? 'nav.today' : (`nav.${route.slice(1)}` as 'nav.today'))}</h1>
        <div key={route} className={slideClass} data-testid="screen">
          {route === '/' && data && <TodayScreen data={data} prefs={prefs} today={today} />}
          {route === '/calendar' && data && <CalendarScreen data={data} prefs={prefs} today={today} />}
          {route === '/insights' && data && <InsightsScreen data={data} />}
          {route === '/settings' && <SettingsScreen prefs={prefs} />}
        </div>
      </main>
      <BottomNav route={route} navigate={navigate} />
    </div>
  );
}
