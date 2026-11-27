# Milestone log

## M3 — Tracking (2026-11-27) ✅

### Decisions (asked)

* The day sheet is one scrolling sheet: Flow → Physical → Intimate → Mood →
  Energy, plus a collapsible "More" section (BBT, LH, medication, sleep,
  sexual activity, notes). Every tap saves immediately.
* Mood uses hand-drawn pastel SVG faces, each a different colour with no
  good/bad tone.
* Custom symptoms are added inline with "+ Add" in Physical, Intimate or Mood,
  and can be hidden or shown again in Settings.
* Today has a flow quick-row plus up to 6 of your most-used symptoms (last 90
  days).
* Discharge takes an optional type: sticky, creamy, watery, egg-white-like or
  unusual. It is never treated as proof of ovulation.
* Sexual activity is logged with optional protected/unprotected, worded
  neutrally.
* BBT and sleep use steppers. BBT is °C/°F by locale and switchable.
  Medication names are remembered as one-tap suggestions.
* JSON backup, CSV export and JSON restore were brought forward from M6
  (private mode needs them).

### Delivered (tested)

* `modifyLog`: transactional read-modify-write, so rapid toggles never lose
  updates. Un-logging discharge also clears its type.
* Every category is optional and missing ≠ negative: toggling a value off
  returns it to "not recorded", and an empty day is deleted. "Clear this day"
  removes the log and any period marker.
* Custom symptoms are deduplicated by label within a category. Archived ones
  stay visible on days where they were logged.
* The peek card summarises everything logged that day.
* Backup: a versioned format, strict validation of untrusted files, and an
  atomic restore (after confirmation).
* CSV: stable English keys, RFC 4180 quoting, formula-injection guard, and a
  UTF-8 BOM for spreadsheet apps.
* Higher contrast for chips and inputs on opaque sheets.

### Tests

* Vitest: 87 tests (new: recent symptoms, medications, steppers, backup
  validation, CSV, concurrency, custom symptoms, clear day, restore, and the
  full day-sheet, quick-log and restore UI flows).
* Playwright: an M3 run (full sheet → quick log → reload → peek summary → CSV
  download checked) plus the earlier suites, on mobile and desktop.

### Known limitations / next

* The prediction engine still uses only flow and period starts. LH, BBT and
  discharge feed predictive ovulation in M4.
* No dedicated "history list" view; history is reviewed via the Calendar and
  peek cards.
* Mood "Other" is a generic option; custom moods cover specifics.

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
