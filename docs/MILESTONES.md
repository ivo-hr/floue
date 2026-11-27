# Milestone log

## M1 — Foundation (2026-11-27) ✅

### Delivered (tested)

* Vite 8, React 19, TypeScript 7 (strict), Tailwind 4 with "soft aero" tokens
  (glass cards, gloss buttons, sky→mint backdrop) and the self-hosted Nunito
  font.
* App shell: mobile-first layout, a floating glass bottom nav (Today ·
  Calendar · Insights · Settings) and a History-API router with deep links.
* i18n (EN/ES). A test enforces key and placeholder parity. The locale is
  auto-detected and can be changed in onboarding and Settings.
* Dexie schema v1: `dailyLogs`, `cycleEvents`, `customSymptoms`, `prefs`,
  `modelSnapshots`. The repositories treat missing data as "not recorded"
  (`flow: 'none'` is an explicit observation).
* Prediction engine v0 (pure and deterministic): period-start detection
  (spotting never starts a cycle; explicit starts win), cycles with outlier
  flags, stats (mean, median, recency-weighted median, MAD, SD, min/max,
  trend), a next-period range, the period length, an ovulation/fertile
  *estimate* anchored on the next period, confidence levels, a late state and a
  stale state.
* Versioned model snapshot with an input hash. It recomputes only when the
  inputs or the model version change.
* Onboarding: language → last period date (or "not sure") → optional rough
  length → mascot.
* Flower: dynamic petals for the current cycle, phase colours, today
  highlight, a dashed and translucent style for estimated days and a solid
  style for logged days, a gloss effect, roving-focus keyboard navigation and
  aria labels. The mascot walks (along the shortest arc) to the selected petal
  and back to today, and sleeps 22:00–07:00.
* Five mascots (ladybug, bee, caterpillar, butterfly, beetle) with idle, hover
  and wing-flap animations. Reduced motion follows the system setting and can
  be overridden.
* Day sheet: flow logging and a "period started this day" toggle. Esc and
  backdrop close it.
* Seed state, shown with no data or a stale start, with a "period started on
  this day" action.
* Settings: language, mascot, motion, privacy text, delete all data.
* Netlify config with an SPA fallback and strict security headers.

### Tests

* Vitest: 46 tests (dates, engine, geometry, repositories on fake-indexeddb,
  i18n parity, Flower, and App flows: onboarding, seed, logging, navigation).
* Playwright: an end-to-end smoke test on mobile and desktop Chromium
  (onboarding → flower → logging → reload persistence → deep link).

### Known limitations / next

* Calendar and Insights are placeholders (M2, M5).
* The day sheet has flow only (M3 adds all categories).
* Phase colours can't be customised in the UI yet (M2). Mascot tint is
  supported in code but not exposed.
* No PWA manifest or service worker yet (M7), so there's no install or offline
  reload.
* Font bundle includes all Nunito subsets (only the latin ones download in
  practice); trim in M7.
* Not yet tested on Firefox/WebKit (M7).
