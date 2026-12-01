# Milestone log

## 0.3.0 “buñuelo”: gestures and quality of life (2026-12-01) ✅

* **Decisions (asked):** swipe sideways between sections in the bottom bar's
  order; swipe down closes the log sheet and day card; the back button closes
  pop-ups (all at once); offline caching with a "Petalli x.y · name is ready ·
  Update" toast; Undo toasts above the bottom menu for clearing days, removing
  a period start, deleting custom symptoms and multi-day edits; pins by
  holding a pill in Quick log or the log sheet; countdown in the Next period
  card; home-screen shortcuts (log today/yesterday, Calendar, Insights) in the
  phone's language; Settings in four groups with the first open; swipe
  between days in the sheet (up to today) and the day card (forecast too);
  vertical month swipe on the calendar grid; hold-and-drag range selection
  (highlighter band, future days left out) opening a bulk log sheet right away.
* **Delivered:** `components/gestures.ts`, `useBackToClose`, `useLongPress`,
  `Toast`, `features/calendar/useGridGestures.ts`, bulk mode in `DaySheet`,
  `repo.snapshotDays/restoreDays/togglePin`, offline service worker with a
  build-time precache list and `version.json` (vite.config.ts), Spanish
  manifest.
* **Tests:** gesture, bulk edit, undo, pins, back button, shortcut and
  countdown tests; offline and update flow checked in Chromium.

## Notifications (2026-11-27) ✅ (server setup by the owner: CLOUD_SETUP Part 7)

* **Decisions (asked):**
  - real Web Push via Supabase, so alerts arrive with the app closed;
  - must work on Android, iOS and desktop;
  - streak alerts celebrate milestones;
  - the ovulation switch covers both the fertile-window start and the
    estimated ovulation day;
  - alerts from 9:00.
* **Settings → Notifications:**
  - one master switch that reveals five switches (before period, period
    day, late period, ovulation, streaks) and a "Send a test notification"
    button;
  - explains the Home Screen step on iPhone/iPad, and what to do when the
    browser blocked notifications.
* **Messages** come from the garden friend, 3–4 per kind in EN and ES, picked
  at random; fertility ones always say "estimate" (and "not contraception"
  for the fertile window).
* **Privacy:**
  - messages are encrypted on the device (RFC 8291), tested against the
    reference library, so the server stores only send times and opaque bytes;
  - devices use a random id and secret, not the Google account.
* **Server:**
  - `0002_push.sql`: closed tables, five functions, push-host allow-list;
  - `petalli-push` Edge Function: signs VAPID (ES256, tested) and forwards;
  - pg_cron calls it every 10 min, with its URL and secret in Vault.
* **App side:**
  - the schedule covers two cycles ahead and re-uploads whenever the model
    changes, so logging a period moves or cancels pending alerts;
  - new `manifest.webmanifest` and `sw.js` (push only, no caching yet).
* **Tests:** Vitest 174, Playwright 18.

## Garden friend lines, entrances, colour-coded pills (2026-11-27) ✅

* **Greetings:** 257 English and 261 Spanish lines (`src/features/mascot/greetings/`).
  - A new line on every visit to Today; tap the greeting for another, never
    the same line twice in a row.
  - Weighted by context: the flower's mood (22 per phase), time of day
    (night lines dominate while the friend sleeps), species, outfit, weekend,
    season (northern hemisphere) and holidays (Spanish adds Reyes and Sant
    Jordi).
  - Tests enforce the copy rules: every line names the friend, no
    duplicates, never names a phase or sounds medical, no "o/a" in Spanish.
    Spanish lines keep the garden friend gender-neutral.
* **Title pill:** centred "Petalli + tagline" pill without the logo. Tapping it
  makes the friend leave and come back (on other screens it first goes to
  Today).
* **Entrances:** the friend arrives whenever the flower appears. Winged
  friends fly in, the frog, hedgehog and shell duck hop in, and the rest
  crawl in and turn around. Reduced motion skips all of it.
* **Colour-coded pills** in the quick log and day sheet: flow pink, physical
  peach, intimate lilac, mood yellow, energy green, tests blue, sex magenta,
  medication teal, sleep periwinkle, notes sand. Tints mix with the surface,
  so they work in dark mode. Custom symptoms take their category's colour.
* Tests: Vitest 160, Playwright 18.

## Polish: dark theme, filled petals, sign in at start (2026-11-27) ✅

* **Bigger, shinier eyes** on every garden friend (1.4× open eyes, larger
  ^‿^ arcs, two highlights).
* **Any logged day fills its petal** with the vivid phase colour (mood,
  energy, sex, symptoms… not only flow). The outline stays round-dotted while
  the phase itself is estimated; it's solid white only for flow-based phases.
  Same in calendar markers, garden thumbnails and the legend.
* **Dark theme**: Settings → Theme (Follow system, Light, Dark). It's built on
  CSS variables (plum surfaces, light ink, dimmed pastel backdrop). Charts and
  error text use theme tokens, and the browser chrome colour follows.
* **Sign in with Google on the welcome screen** (after the same consent):
  - an account with a garden restores it and skips onboarding;
  - a new account continues the normal setup, already synced, without the
    sync offer at the end.
* Tests: Vitest 145 (sign-in from welcome, restoring screen, new-account
  path, dark theme toggle, petal paint rules). Playwright 18 (new design
  spec: filled vs dotted petals, dark screens, welcome sign-in).

## Design refresh after M6 (2026-11-27) ✅

### Decisions (asked)

* The design follows `design/logo.png`: puffy, glossy "balloon" shapes,
  pastel rainbow, warm plum ink, ^‿^ faces with blush.
* Flower: **puffy rounded petals, no face** in the centre.
* Mascot eyes: **open, glossy and blinking**; ^‿^ when happy (after logging
  today, when tapped, while walking to a petal); closed when sleepy.
* New friends: snail, frog, dragonfly, hedgehog, and an original "shell duck"
  (a duck with a turtle shell, drawn in Petalli's own style).
* New accessories: flower clip, beanie, headphones (head items), sport
  sunglasses (replaces round glasses when chosen), scarf (worn with any head
  item).
* A screen at the end of onboarding offers cloud sync (same consent text as
  Settings); it can be skipped and only appears when the build has a cloud
  project.

### Delivered (tested)

* Logged petals use a more saturated "vivid" version of the phase colour
  with a specular highlight. Estimated petals stay soft, with a **round-dot
  outline** (calendar markers and legend too). Near-greys ("late") are never
  boosted.
* New default palette "Petalli", taken from the logo (existing installs keep
  theirs).
* Logo assets: `public/logo.webp` (header, onboarding), favicon and
  apple-touch icon, plus 192/512 icons for the PWA work in M7.
* Unit tests ignore `.env.local` (cloud off), so results don't depend on the
  machine.

### Tests

* Vitest: 140 tests (new: every friend × every head item, face moods, vivid
  colours, onboarding sync step skip/continue).
* Playwright: 12 runs; onboarding works with or without the sync step.

## M6 — Cloud sync (2026-11-27) ✅ (real Google sign-in still to be tried on a phone)

### Decisions (asked)

* Unlock with **Google sign-in only**. The owner accepted the risk that the
  data key is held server-side (not end-to-end). See SECURITY.md.
* No recovery code (there's no passphrase to lose).
* Conflicts: daily logs merge **per field** (the latest edit of each field
  wins, including "cleared"). Period starts, custom symptoms and settings use
  **latest wins** per record.
* Sync runs **automatically** (4 s after a change, on open, on reconnect, and
  when the app comes back after 5+ minutes) plus a **Sync now** button.
* Hosting: **Netlify**, built locally and deployed with `netlify-cli`.

### Delivered (tested)

* Dexie schema v2: `logMeta` (per-field edit times, kept after a day is
  cleared), `pending` (outbox, one row per record), `syncRecords` (last
  merged server revision per record) and `syncState` (device id, bound
  account, cursor, consent time). Every repository write records its change
  in the same transaction.
* `src/sync/crypto.ts`: HKDF from the account's random 256-bit key → an
  AES-256-GCM key (random 96-bit IV per write; AAD =
  `user|record|kind|keyVersion`) and an HMAC key for opaque record ids.
* `src/sync/engine.ts`: pull (paged, with a 200-revision overlap) → merge →
  push. New rows are inserted in batches; changed rows use **optimistic
  concurrency** (update only if still at the revision this device merged).
  On a conflict the engine re-pulls, merges and retries. Rows that fail
  decryption or id verification are ignored and counted.
* A device joining an account adopts the account's settings once; its own
  entries are merged in. A device is **bound** to one cloud account and
  refuses to mix in another (clear message; sign out, or wipe the device).
* `src/sync/cloud.ts`: lazy Supabase client (a separate 56 kB gzip chunk,
  downloaded only after sync is turned on), PKCE Google sign-in back to
  `/settings`, URL cleanup, auto-sync triggers, retry backoff (30 s, 2 min,
  5 min), sign-out, delete cloud copy, delete account.
* Settings → **Cloud sync**: an explicit consent step (including "not
  end-to-end encryption"), signed-in account, last synced, pending changes,
  errors, Sync now, Sign out, Delete cloud copy, Delete cloud account.
  "Delete all my data" disconnects sync first and leaves the cloud copy alone.
* Restoring a backup with sync on makes the backup the newest version
  everywhere (what it lacks is deleted in the cloud too).
* CSP `connect-src` now allows only the project's Supabase origin.

### Tests

* Vitest: 134 tests. New: crypto (round trip, wrong row/key rejected, fresh
  IVs, opaque ids); merge rules; a two-device engine suite against an
  in-memory cloud (join + settings adoption, per-field merge, clears and
  deletions, a write racing between pull and push, tampered rows, account
  binding, restored backups, unbinding); Cloud section consent and status.
* Playwright: 12 runs (6 specs × 2 projects). The new M6 spec checks that
  nothing contacts the cloud before consent and that sign-in starts with
  PKCE and returns to `/settings` (the Supabase call is intercepted).
* Checked live with the publishable key: tables refuse signed-out access,
  the delete functions refuse signed-out callers, and the authorize endpoint
  redirects to Google with the right client.

### Known limitations / next

* A real Google sign-in and two-device sync can only be tried by the owner
  (needs a Google account). Steps are in CLOUD_SETUP.md, Part 6.
* The same custom symptom added separately on two devices shows up twice.
* Tombstones are kept forever (they're tiny).
* Signing in happens from Settings after onboarding. A new device first goes
  through onboarding, then adopts the account's settings on first sync.
* `sync_metadata` isn't used yet (the cursor lives on the device).
* Before a public launch: Google "Publish app", privacy notice, Supabase DPA
  (M7).

## M5 — Insights (2026-11-27) ✅

### Decisions (asked)

* Sections: cycle summary, cycle-length history, symptom patterns, changes
  over time. No temperature chart (not selected). A prediction-confidence card
  was added from the spec's Insights list.
* History is drawn as petal-topped bars.
* Patterns use soft wording ("Cramps often show up at the start of your
  period."), with a **Details** toggle that reveals the counts.
* Changes are flagged with neutral wording, plus a gentle "a health
  professional can help" line.

### Delivered (tested)

* `domain/insights.ts` (pure):
  * **Summary:** typical length (recency-weighted median), range, period
    length, and a variability label from the robust spread (MAD scaled to SD:
    ≤2 consistent, ≤4 some, else variable).
  * **History:** the last 12 complete cycles, with unusual ones flagged.
  * **Symptom patterns:** each symptom, mood or custom item is aligned to one
    of three windows: the first 3 days of the period, the 3 days before it, or
    ±2 days around the estimated ovulation (evidence-based where available).
    Only **tracked** cycles count; an unlogged cycle is missing data, not "no
    symptom". A pattern needs at least 3 tracked cycles **and** at least 60% of
    them.
  * **Changes:** the last 3 complete cycles are compared with up to 6 before
    them. It reports cycle length when the difference is ≥3 days, period length
    when ≥2 days, and pain frequency when the change is ≥50 points.
* **Chart** (following the dataviz skill):
  * one series; colour `#8a72cf`, validated ≥3:1 against the surface
  * bars start from a **zero baseline** (no truncated axis)
  * bars ≤24px with rounded tops and square bases
  * hairline grid; the typical length is a dashed reference line labelled in
    its own gutter
  * selective value labels (latest, shortest, longest)
  * a hover/focus/tap tooltip with hit targets larger than the bars
  * a "Show as table" view
* **Confidence card:** the confidence level, the next-period range, the last 6
  backtest results ("2 d later", "On the day", …) and the learned luteal
  length.
* Spanish uses feminine forms ("Sentirte tranquila…").

### Tests

* Vitest: 118 tests (new: summary and variability, history flags, pattern
  windows, untracked-cycle handling, the 60% threshold, change detection, and
  the UI for the empty state, chart and table, soft wording with details,
  changes note and Spanish).
* Playwright: an M5 visual run, plus all earlier suites, on mobile and
  desktop.

### Known limitations / next

* Patterns compare only three fixed windows; a full phase-by-phase heat map
  could come later.
* Discharge sub-types are not analysed separately (only "discharge" as a
  whole).
* The chart has no dark mode yet, because the app has no dark theme. Planned
  for M7 if wanted.
* Fixed during M5: a lost-update race in mascot customisation (editing the
  name right after toggling an accessory could revert the accessory). Mascot
  edits now merge inside a transaction (`patchMascot`), with a regression test.

## M4 — Prediction engine (2026-11-27) ✅

### Decisions (asked)

* Evidence-backed ovulation estimates show a small ✦ on the window petals
  (Flower and Calendar) and a narrower window (±1 day). They are always
  labelled "estimate" and "does not confirm ovulation".
* Accuracy is shown as one plain-language line on the next-period card. Charts
  come in M5.
* BBT uses the standard 3-over-6 rule: 9 consecutive readings, and the third
  high at least 0.2 °C (≈0.4 °F) above the coverline.
* The fertile window is shown with an inline "estimate, not contraception"
  note every time.

### Delivered (tested)

* **Evidence per cycle** (`engine/evidence.ts`): ovulation is estimated as the
  day after the first positive LH test (from cycle day 6 on) and/or the day
  before a BBT shift. If the two agree within 3 days, they are averaged. If
  they conflict, the BBT shift wins (it indicates ovulation has already
  happened) and the conflict is flagged.
* **Personal luteal length** (`engine/learning.ts`): learned from complete
  cycles with evidence (plausible 7–19 days only) and shrunk toward the 14-day
  prior with 2 pseudo-cycles of weight. The spread comes from the MAD and
  sample size.
* **Predictive ovulation**: without evidence, ovulation is estimated as next
  start minus your personal luteal length. With evidence in the current
  cycle, the next period is projected as ovulation plus the personal luteal
  length (source `evidence`), and the uncertainty range and confidence come
  from the luteal model.
* **Past cycles** in the calendar use their own evidence (±1 day) or the
  personal luteal length.
* **Walk-forward backtest**: each past cycle is predicted from only the cycles
  before it. This drives the accuracy line, **calibrates** the spread (it never
  goes below the 80th percentile of the last 6 absolute errors), and
  **downgrades** confidence when fewer than 60% of the last 6 errors fall
  within the stated spread.
* `MODEL_VERSION` 1.0.0. Snapshots now include learned parameters and
  accuracy. A version change triggers recomputation (snapshots are caches).
  BBT values are now part of the input hash.
* Trend analysis (`stats.trend`) is computed and kept for Insights. Recency
  weighting already adapts the estimate, so no separate trend extrapolation is
  applied (that would risk overfitting).

### Tests

* Vitest: 106 tests (new: BBT rule incl. °F and gaps, LH timing, agree and
  conflict combination, luteal shrinkage, mid-cycle predictive update,
  evidence windows in the calendar, backtest, calibration and downgrade, hash
  sensitivity, and the UI for accuracy, fertile window, evidence marker and
  peek explanation).
* Playwright: an M4 visual run with seeded LH history, plus all earlier
  suites, on mobile and desktop.

### Known limitations / next

* Discharge patterns are not used for predictions. That is deliberate, since
  they are too subjective; M5 surfaces them only as personal pattern insights.
* No BBT chart yet (M5).
* Accuracy compares calendar-mode predictions made at the start of each cycle;
  mid-cycle evidence updates are not scored separately yet.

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
