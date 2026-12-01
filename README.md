<p align="center">
  <img src="public/logo.webp" alt="Petalli logo: a smiling ladybug peeking out from glossy rainbow balloon petals" width="200" />
</p>

<h1 align="center">Petalli</h1>

<p align="center"><em>Pretty, private and personal &lt;3</em></p>

<p align="center">
  A privacy-first, local-first menstrual cycle tracker where your cycle grows as a living flower.
</p>

<p align="center">
  <a href="https://petalli.netlify.app"><strong>Open Petalli</strong></a> ·
  v0.3.0 “buñuelo” · English &amp; Español
</p>

---

## What it is

Petalli draws your cycle as a flower: **one petal per day**, coloured by phase,
with a little garden friend sitting on today's petal.

- **Filled petals:** any day you logged something is filled with colour.
- **Dotted outlines:** used wherever the phase itself is an estimate.

At a glance you can tell what you've recorded from what is predicted.

It works **fully offline**, with no account, no ads and no tracking.
Optional, encrypted cloud sync lets you use it on more than one device.

> **Petalli is not a contraceptive or diagnostic tool.** Predictions are
> estimates with honest uncertainty, never medical advice.

## Features

### 🌸 The cycle flower
- Puffy, glossy petals in the style of the logo. Tap any petal to peek at the
  day, then edit it.
- Today's petal glows, and your garden friend walks to the day you pick.

### 📝 Tracking
- **What you can log:**
  - flow;
  - physical symptoms and intimate observations, including discharge;
  - mood and energy;
  - temperature (BBT) and LH tests;
  - medication, sleep and sexual activity;
  - notes, plus your own custom symptoms.
- **Custom moods** pick one of 11 extra faces (loved, excited, silly,
  confident, sleepy, overwhelmed, teary, angry, grateful, meh, cozy), each in
  its own colour.
- **Deleting a custom symptom** in Settings removes it from the options; days
  where you logged it keep it.
- **Quick log** right from Today. Hold any pill (there or in the log sheet)
  to pin it; pinned pills always come first.
- **Swipe between days** in the log sheet and the day card.
- **Several days at once:** in the Calendar, hold a day and drag to select a
  range, then log them together. A pill only some days have shows half
  filled; tapping it adds it to all.
- **Undo instead of "are you sure?"** for clearing days, removing a period
  start, deleting a custom symptom and multi-day edits.
- **Colour-coded pills** make categories easy to tell apart: flow is pink,
  mood is yellow, energy is green, and so on.

### 🔮 Adaptive predictions
- Learns from your own cycles: weighted median with recency decay and trend
  detection.
- Uses LH and BBT (3-over-6) evidence, plus a personal luteal length that
  makes ovulation estimates predictive.
- Backtested accuracy in plain language, and a confidence level that drops
  when there's little data.
- Fertile-window estimates always come with a "not contraception" note.

### 📅 Calendar and 📊 insights
- A month view with petal markers, 3 cycles of forecast, and a garden of
  past cycles as mini flowers. Swipe up or down on the month for the next or
  previous one.
- Today's "Next period" card counts down: "in ~5 days", "tomorrow", or how
  late it is.
- Days with a mood logged take a very soft tint of that mood's colour
  (several moods blend), so the month doubles as a mood record.
- A cycle summary, cycle-length history, gentle symptom patterns (with
  details on request) and neutral "changes over time".

### 🐞 Ten garden friends
- Ladybug, bee, caterpillar, butterfly, beetle, snail, frog, dragonfly,
  hedgehog and shell duck.
- **Expressive:** they blink with big shiny eyes, smile ^‿^ when you log, and
  fall asleep at night.
- **They arrive in character:** winged friends fly in, the frog, hedgehog and
  shell duck hop in, the rest crawl in. Tap the title pill to send your
  friend off and back.
- **330+ things to say in each language,** depending on the flower's mood,
  the time of day, their species and outfit, the season and holidays. Tap
  the greeting for another.
- **Favourite lines:** press and hold a greeting to favourite it (pink
  outline and a tiny heart). Favourites come up twice as often, but only when
  they still fit the moment. Hold again to remove it.
- **36 accessories,** one from each group at a time, in a single
  Accessories dropdown:
  - **Head:** bow, flower clip, flower crown, tiny hat, beanie, headphones,
    straw sun hat, witch hat, tiara, halo, leaf sprout and propeller cap;
  - **Face:** round glasses, sport sunglasses, heart sunglasses, aviators,
    monocle, swim goggles, masquerade mask, superhero mask, sleep mask,
    curly moustache, heart stickers and bandit bandana;
  - **Neck:** scarf, heart locket, pearl necklace, bow tie, necktie, flower
    lei, bell collar, gold medal, daisy chain, little camera, mini cape and
    knitted cowl.

### 🎨 Look and feel
- **Themes:** light, dark, or follow the system.
- **Palettes:** Petalli (from the logo), Garden, Sunset, Ocean, Meadow,
  Sakura (all pinks), Aforne (the colours of paella) and High contrast.
- **Languages:** English and Spanish. The Spanish copy uses feminine forms.
- **Swipe gestures:** swipe sideways to move between Today, Calendar,
  Insights and Settings (the bottom bar's order), and drag the day sheet or
  day card down to close it. The phone's back button closes them too.
- **Installed app:** opens offline, offers new versions with a small "ready ·
  Update" toast, and its icon has shortcuts (log today or yesterday,
  Calendar, Insights) in the phone's language.
- **Settings** in four groups (your friend & look, tracking, sync & data,
  about), each with a one-line summary.
- **Accessible:** keyboard-navigable flower, screen-reader labels, a table
  view for charts, and reduced-motion support.

### 🔔 Notifications
- Your garden friend tells you about upcoming days, from 9:00:
  - 3 days before your estimated period, and on the day;
  - if your period is 3 days late;
  - when your estimated fertile window opens, and on the estimated
    ovulation day;
  - celebrations for logging streaks.
- One switch turns notifications on; each of the five kinds has its own
  switch, and there's a test button.
- Works on Android, iPhone/iPad (after "Add to Home Screen", iOS 16.4+) and
  computers.
- Messages are encrypted on the device, so the server only stores when to
  deliver them.
- **Known issue:** on some desktop browsers the test notification doesn't
  show (OS focus modes, Brave's push setting). Suggested fixes are noted in
  `src/notify/notify.ts`.

### 💾 Your data, your choice
- JSON backup and restore, CSV export, and one-tap "delete everything".
- **Optional cloud sync** with Google, off by default:
  - turn it on from the welcome screen, the end of setup, or Settings;
  - records are encrypted on the device (AES-256-GCM) before upload;
  - per-field merging, so edits on two devices never overwrite each other;
  - signing in on a new device restores your garden;
  - delete the cloud copy, or the whole account, at any time.

## Privacy at a glance

| | |
|---|---|
| **Where data lives** | In your browser's IndexedDB. That's the source of truth. |
| **Network** | None until you agree to cloud sync or turn on notifications. The cloud library isn't even downloaded before then. |
| **Notifications** | Messages are encrypted on the device for that device alone. The server stores only when to deliver them (which can hint at cycle dates), and they aren't linked to your Google account. |
| **Cloud sync** | Records are encrypted in the browser and stored in the EU, with opaque record ids. **Not end-to-end:** the per-account key is held server-side behind Google sign-in, so the operator could technically access it. The app says so before you agree. |
| **Third parties** | No analytics, ads or third-party scripts. Fonts and images are self-hosted. |
| **Headers** | A strict CSP (`connect-src` allows only the app's Supabase project), `no-referrer`, and `frame-ancestors 'none'`. |

Details and threat model: [docs/SECURITY.md](docs/SECURITY.md).

## Tech stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS 4 · Dexie (IndexedDB) ·
Supabase (optional sync) · Web Crypto · Vitest + Testing Library ·
Playwright · Netlify

## Getting started

Requirements: **Node 22+** and npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

The app works without any configuration. To enable cloud sync locally, copy
`.env.example` to `.env.local` and fill in your Supabase project URL and
**publishable** key. See [docs/CLOUD_SETUP.md](docs/CLOUD_SETUP.md) for the
full beginner-friendly guide.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm test` | Unit and component tests (Vitest, jsdom, fake-indexeddb) |
| `npm run typecheck` | TypeScript, strict |
| `npm run build` | Typecheck and build the static app into `dist/` |
| `npm run preview` | Serve the built app locally |
| `npm run e2e` | Playwright on mobile and desktop Chromium (first run: `npx playwright install chromium`) |

## Deploying

Petalli is a static single-page app. Its version and release name
(`version` and `releaseName` in `package.json`) are shown in Settings → About,
for example “0.3.0 - buñuelo”.

```bash
npm run build
npx netlify-cli deploy --prod --dir dist
```

`netlify.toml` provides the SPA fallback, the security headers and the cache
rules. On another static host, serve `dist/`, add a `/* → /index.html` (200)
rewrite, and copy the headers from `netlify.toml`.

## Project structure

```
src/
  app/          shell, routing, navigation, About facts
  components/   shared UI (glass cards, buttons, colour-coded chips, legend)
  db/           Dexie schema, repositories, backup/CSV
  domain/       types, dates, insights
    engine/     cycle detection, stats, prediction, evidence, learning, calendar
  features/     today, calendar, insights, settings, onboarding, day sheet,
                flower, mascot (artwork, greetings, trips)
  i18n/         English and Spanish dictionaries
  notify/       push encryption, alert schedule, messages, settings store
  sync/         encryption, merge rules, sync engine, Supabase adapter
supabase/       SQL migrations (sync + push), petalli-push Edge Function, cron SQL
e2e/            Playwright specs
design/         source artwork (logo)
docs/           architecture, security, cloud setup, milestone log
```

## Documentation

- [Architecture, data model and engine](docs/ARCHITECTURE.md)
- [Security, privacy and threat model](docs/SECURITY.md)
- [Going online: Netlify + Supabase + Google, step by step](docs/CLOUD_SETUP.md)
- [Milestone log](docs/MILESTONES.md)

## Status

| Milestone | |
|---|---|
| M1 Foundation · M2 Flower · M3 Tracking · M4 Prediction engine · M5 Insights · M6 Cloud sync | ✅ done |
| Design refresh, dark theme, garden friend personality | ✅ done (v0.1.1) |
| Notifications, rename to Petalli, new logo | ✅ done (v0.2.6) |
| 36 accessories, Sakura and Aforne palettes, favourite lines, bigger friend on the flower | ✅ done (v0.2.9 “arròs”) |
| Custom mood faces, mood-tinted calendar, deletable custom symptoms, no zoom when adding a pill | ✅ done (v0.2.10) |
| Swipe gestures, multi-day editing, pinned pills, undo, offline app, update toast, shortcuts, grouped Settings | ✅ done (v0.3.0 “buñuelo”) |
| M7 Production: app lock, persistent storage, performance, accessibility and security audits, cross-browser testing | next |

## Contact and security

- **Questions, ideas or bugs:** open an issue at
  <https://github.com/ivo-hr/petalli/issues>.
- **Security problems:** please report them privately at
  <https://github.com/ivo-hr/petalli/security/advisories/new>, not in a public
  issue.

## License

Copyright © 2026 Enrique Juan Gamboa (Petalli).

Petalli is licensed under the
[PolyForm Noncommercial License 1.0.0](LICENSE.md). In short (the license
text is what counts):

- ✅ You may use, study and modify Petalli, and build your own projects on it,
  for **non-commercial** purposes: personal, hobby, research, education,
  charities and public institutions.
- ✅ You may share it or your changes **free of charge**, as long as you keep
  the license and the credit line:
  `Required Notice: Copyright (c) 2026 Enrique Juan Gamboa (Petalli)`.
- ❌ You may **not** sell it or use it, or anything based on it, for
  commercial purposes.
- ❌ You may not remove or change the author credit.

For commercial use, contact the author for a separate license.

Made with love by ivo-hr 🐻 · *Para tí, R 💕*
