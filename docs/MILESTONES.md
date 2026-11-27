# Milestone log

## M2 — Flower experience (2026-11-27) ✅

### Decisions (asked)

* Calendar uses **petal markers** under each date. The garden shows past
  cycles as a **mini-flower gallery**.
* Colours are **curated presets only**: Garden, Sunset, Ocean, Meadow, High
  contrast.
* Mascot: colour tint, accessories (bow, flower crown, tiny hat, plus a
  glasses toggle; one head item at a time) and a custom name.
* Tapping a petal or calendar day shows a **peek card**, then "Edit day".
  Future days can be peeked but not edited.
* The forecast covers **3 cycles ahead**, fainter the further out.
* Greetings are **phase-aware but subtle**: three per phase that rotate daily,
  never naming the phase or giving advice. Spanish copy uses feminine forms.

### Delivered (tested)

* Engine `buildCalendar`: phases for past cycles, estimated backwards from each
  cycle's real length; the current cycle; and 3 forecast cycles starting after
  any late days. Implausible cycles show only the observed bleeding.
* Calendar: month grid (week start automatic from the locale, or
  Monday/Sunday), petal markers (solid = logged, dashed = estimated, faded =
  forecast), a today ring, a "logged" dot, month navigation, and the garden
  gallery (tap a cycle to jump to its month).
* Peek card and edit sheet shared by Today and Calendar.
* Flower: a decorative thumbnail mode; the mascot wiggles while it crawls
  between petals; fixed the focus-ring selector (it never matched before).
* Settings: garden friend (species, name, colour, head item, glasses, live
  preview), palettes, week start.
* Floating surfaces (nav, peek, sheet) use opaque glass for legibility.

### Tests

* Vitest: 62 tests (new: calendar engine, month grid, week start, peek and
  edit flow, future days are read-only, calendar forecast and garden,
  customisation persistence, thumbnail flower, accessories).
* Playwright: smoke test plus an M2 visual run (seeded history → Today, peek,
  Calendar, Settings) on mobile and desktop Chromium.

### Known limitations / next

* The day sheet still has flow only (M3).
* The calendar has no swipe gesture between months yet (buttons only).
* No mascot entrance animation; the crawl is a wiggle along a CSS arc.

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
