# Floue 🌸

*Pretty, private and personal <3*

Floue is a local-first, privacy-first menstrual cycle tracker. Your cycle is
drawn as a living flower: one petal per day, coloured by the observed or
estimated phase, with a small garden friend sitting on today's petal.

* **No account, no ads, no tracking.** Data lives in your browser's IndexedDB.
* **Adaptive.** Predictions are learned from your own cycles, and the
  uncertainty is shown honestly.
* **English and Spanish.**

> Floue is not a contraceptive or diagnostic tool.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + component tests (Vitest, RTL, fake-indexeddb)
npm run typecheck
npm run build      # static build in dist/
npm run e2e        # Playwright (first run: npx playwright install chromium)
```

Node 22+ is required.

## Deployment

The output is a static SPA in `dist/`.

* **Netlify (primary target):** `netlify.toml` sets the build command, an SPA
  fallback redirect and security headers (CSP and friends). The app is built
  locally and deployed with `npx netlify-cli deploy --prod` (no Git remote
  needed). See [docs/CLOUD_SETUP.md](docs/CLOUD_SETUP.md), Part 1.
* **Cloudflare Pages / other static hosts:** build command `npm run build`,
  output `dist`. Add an SPA fallback (`/* /index.html 200`) and copy the
  headers from `netlify.toml`.

## Docs

* [Architecture, data model, engine, roadmap](docs/ARCHITECTURE.md)
* [Security & threat model](docs/SECURITY.md)
* [Milestone log](docs/MILESTONES.md)
* [Going online: Netlify + Supabase + Google, step by step](docs/CLOUD_SETUP.md)
