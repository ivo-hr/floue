<p align="center">
  <img src="public/logo.webp" alt="Floue logo: a smiling rainbow flower with a ladybug, a butterfly and a caterpillar" width="200" />
</p>

<h1 align="center">Floue</h1>

<p align="center"><em>Pretty, private and personal &lt;3</em></p>

<p align="center">
  A privacy-first, local-first menstrual cycle tracker where your cycle grows as a living flower.
</p>

---

## What it is

Floue draws your cycle as a flower: **one petal per day**, coloured by phase,
with a little garden friend sitting on today's petal. Petals you logged
yourself are bright and glossy. Estimated ones are soft, with a dotted
outline, so you can always tell what you know from what's predicted.

It works **fully offline**, with no account, no ads and no tracking.
Optional, encrypted cloud sync lets you use it on more than one device.

> **Floue is not a contraceptive or diagnostic tool.** Predictions are
> estimates with honest uncertainty, never medical advice.

## Features

- 🌸 **The cycle flower:** tap any petal to peek at the day, then edit it.
  Today's petal glows and your garden friend walks to the day you pick.
- 📝 **Tracking:** flow, pain and other physical symptoms, intimate
  observations, discharge, mood, energy, temperature (BBT), LH tests,
  medication, sleep, sexual activity, notes and your own custom symptoms.
  Quick-log right from Today.
- 🔮 **An adaptive prediction engine** that learns from your own cycles:
  - weighted median with recency decay and trend detection;
  - LH and BBT (3-over-6) evidence, and a personal luteal length that makes
    ovulation estimates predictive;
  - backtested accuracy shown in plain language, and a confidence level that
    drops when the data is thin;
  - fertile-window estimates, always with a "not contraception" note.
- 📅 **Calendar and garden:** a month view with petal markers, 3 cycles of
  forecast, and a gallery of past cycles as mini flowers.
- 📊 **Insights:** cycle summary, cycle-length history, gentle symptom
  patterns (with an optional detailed view) and neutral "changes over time".
- 🐞 **Ten garden friends:** ladybug, bee, caterpillar, butterfly, beetle,
  snail, frog, dragonfly, hedgehog and shell duck. They blink, smile ^‿^
  when you log, and fall asleep at night. Dress them up with a bow, flower
  clip, flower crown, tiny hat, beanie, headphones, round glasses, sport
  sunglasses or a scarf.
- 🎨 **Palettes:** Floue (the default, from the logo), Garden, Sunset, Ocean,
  Meadow and High contrast.
- 🌍 **English and Spanish.** The Spanish copy uses feminine forms.
- ♿ **Accessible:** keyboard-navigable flower, screen-reader labels, a table
  view for charts, and a reduced-motion setting.
- 💾 **Your data, your files:** JSON backup and restore, CSV export, and
  one-tap "delete everything".
- ☁️ **Optional cloud sync** (Supabase + Google sign-in), off by default:
  - encrypted on the device (AES-256-GCM) before upload;
  - per-field merging, so edits on two devices never overwrite each other;
  - delete the cloud copy, or the whole account, at any time.

## Privacy at a glance

| | |
|---|---|
| **Where data lives** | In your browser's IndexedDB. That's the source of truth. |
| **Network** | None until you turn on sync. The cloud library isn't even downloaded before then. |
| **Cloud sync** | Records are encrypted in the browser and stored in the EU, and record ids are opaque HMACs. **Not end-to-end:** the per-account key is held server-side behind Google sign-in, so the operator could technically access it. The app says so before you agree. |
| **Third parties** | No analytics, no ads, no third-party scripts. Fonts are self-hosted. |
| **Headers** | A strict CSP (`connect-src` allows only the app's Supabase project), `no-referrer`, and `frame-ancestors 'none'`. |

Full threat model: [docs/SECURITY.md](docs/SECURITY.md).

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

Floue is a static single-page app.

```bash
npm run build
npx netlify-cli deploy --prod
```

`netlify.toml` provides the SPA fallback and the security headers. On another
static host, serve `dist/`, add a `/* → /index.html` (200) rewrite, and copy
the headers from `netlify.toml`.

## Project structure

```
src/
  app/          shell, routing, navigation
  components/   shared UI (glass cards, buttons, chips, legend)
  db/           Dexie schema, repositories, backup/CSV
  domain/       types, dates, insights
    engine/     cycle detection, stats, prediction, evidence, learning, calendar
  features/     today, calendar, insights, settings, onboarding, day sheet,
                flower, mascot
  i18n/         English and Spanish dictionaries
  sync/         encryption, merge rules, sync engine, Supabase adapter
supabase/       SQL migration (tables, row-level security, delete functions)
e2e/            Playwright specs
design/         source artwork (logo)
docs/           architecture, security, cloud setup, milestone log
```

## Documentation

- [Architecture, data model and engine](docs/ARCHITECTURE.md)
- [Security and threat model](docs/SECURITY.md)
- [Going online: Netlify + Supabase + Google, step by step](docs/CLOUD_SETUP.md)
- [Milestone log](docs/MILESTONES.md)

## Status

| Milestone | |
|---|---|
| M1 Foundation · M2 Flower · M3 Tracking · M4 Prediction engine · M5 Insights · M6 Cloud sync | ✅ done |
| M7 Production: installable PWA, performance, accessibility and security audits, cross-browser testing | next |

## License

Copyright © 2026 Enrique Juan Gamboa (Floue).

Floue is licensed under the
[PolyForm Noncommercial License 1.0.0](LICENSE.md). In short (the license
text is what counts):

- ✅ You may use, study and modify Floue, and build your own projects on it,
  for **non-commercial** purposes: personal, hobby, research, education,
  charities and public institutions.
- ✅ You may share it or your changes **free of charge**, as long as you keep
  the license and the credit line:
  `Required Notice: Copyright (c) 2026 Enrique Juan Gamboa (Floue)`.
- ❌ You may **not** sell it or use it, or anything based on it, for
  commercial purposes.
- ❌ You may not remove or change the author credit.

For commercial use, contact the author for a separate license.

## Contact

Questions, ideas or bugs: open an issue at
<https://github.com/ivo-hr/floue/issues>.
