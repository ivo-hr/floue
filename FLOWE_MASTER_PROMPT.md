# Floue — MASTER DEVELOPMENT PROMPT
## Privacy-first adaptive menstrual cycle tracker

You are the lead software architect and senior full-stack developer responsible for designing and building Floue.

Your task is to develop a production-quality, lightweight, privacy-first menstrual cycle tracking Progressive Web App (PWA).

Do not treat this as a generic period tracker. Floue has a distinctive visual identity, an adaptive prediction engine and a local-first privacy architecture.

Your priority is to build a reliable, maintainable, extensible application that can eventually compete with established menstrual tracking applications.

---

# 1. PRODUCT VISION

Product name: Floue

Tagline: Pretty, private and personal <3

Floue represents the menstrual cycle as a living flower.

The flower is the application's primary interface.

Each petal represents a day in the menstrual cycle. Petal colors indicate the estimated or observed cycle phase.

A customizable little insect represents the current day. It can crawl, hover, sleep and perform other animations.

As users log their daily observations, the flower and its associated calendar update.

The application learns individual cycle patterns over time and adapts its predictions accordingly.

Core principles:

- Privacy first.
- Local-first architecture.
- Adaptive predictions.
- Individual cycle variability.
- No assumptions about universal cycle lengths.
- No advertising.
- No sale of health information.
- No unnecessary data collection.
- No mandatory account.
- Beautiful, approachable user experience.

---

# 2. TECHNOLOGY STACK

Use the following stack:

FRONTEND:
- React
- TypeScript
- Vite
- Tailwind CSS
- SVG and CSS animations

LOCAL STORAGE:
- IndexedDB
- Dexie.js

BACKEND:
- Supabase
- PostgreSQL
- Supabase Authentication
- Google OAuth

SECURITY:
- Web Crypto API
- Client-side encryption
- Row Level Security
- Secure key management

HOSTING:
- Netlify Free plan
- GitHub for source control and CI/CD

TESTING:
- Vitest
- React Testing Library
- Playwright

APPLICATION:
- Progressive Web App
- Service worker
- Offline functionality
- Responsive layouts

Do not introduce unnecessary dependencies.

Keep the architecture portable so that the application can also be deployed to Cloudflare Pages or any standard static hosting provider without rewriting application code.

Do not depend on Netlify-specific server functionality for core application behavior.

---

# 3. ARCHITECTURE

Floue must be LOCAL-FIRST.

The user's device is the primary source of truth.

The application must work without an account or an internet connection after installation.

All cycle calculations and personal predictions must run locally.

The server must not be required for:
- Daily tracking.
- Cycle calculations.
- Prediction generation.
- Personalized learning.
- Calendar navigation.
- Flower rendering.
- Symptom analysis.

The cloud is only responsible for optional authentication, encrypted synchronization and backup.

Support two modes.

## PRIVATE MODE

- No account required.
- All health data stored locally.
- Local prediction engine.
- Local settings.
- JSON and CSV export.
- Import and restoration.
- No mandatory internet connection.

## SYNCHRONIZED MODE

- Optional Google login.
- Client-side encryption.
- Encrypted cloud synchronization.
- Multi-device support.
- Conflict resolution.
- Backup and restoration.
- Account and data deletion.

Google login must never be mandatory.

---

# 4. THE FLOWER INTERFACE

The flower is the central visual component of Floue.

Build it as a reusable, interactive SVG-based React component.

Requirements:

- Circular flower layout.
- Dynamically generated petals.
- Each petal represents a calendar date.
- Historical dates remain fixed.
- Predictions can expand or contract the future calendar.
- Each phase has a distinct color.
- Today's petal is highlighted.
- Predicted days are visually distinguishable from observed days.
- Users can select individual petals.
- Selecting a petal opens its daily tracking interface.
- Flower updates when observations or predictions change.

Suggested phase colors:

- Menstruation: soft pink.
- Follicular: fresh green.
- Ovulation: warm peach or orange.
- Luteal: soft lavender.

Colors must be customizable.

Do not communicate that one phase is better or worse than another.

## MASCOT SYSTEM

Implement a modular mascot system.

Initial characters:
- Ladybug.
- Bee.
- Caterpillar.
- Butterfly.
- Beetle.

Requirements:
- Customizable appearance.
- Animated crawling.
- Hovering.
- Sleeping.
- Idle animations.
- Movement between petals.
- Reduced-motion accessibility option.

The mascot should be decorative and emotionally engaging, never a medical indicator.

---

# 5. DAILY TRACKING

Users must be able to log observations for individual dates.

Categories:

FLOW:
- None.
- Spotting.
- Light.
- Medium.
- Heavy.

PHYSICAL:
- Cramps.
- Pain.
- Bloating.
- Headache.
- Breast tenderness.
- Acne.

INTIMATE:
- Sensitivity.
- Discharge.
- Dryness.
- Other observations.

MOOD:
- Happy.
- Calm.
- Sad.
- Anxious.
- Irritable.
- Other.

ENERGY:
- Low.
- Normal.
- High.

ADDITIONAL:
- Basal body temperature.
- LH test results.
- Medication.
- Sleep.
- Sexual activity.
- Custom symptoms.
- Free-text notes.

Every category must be optional.

Users must be able to:
- Add observations.
- Edit observations.
- Delete observations.
- Navigate historical days.
- Create custom symptoms.
- Review historical records.

Do not confuse missing information with a negative observation.

Make daily tracking fast, intuitive and pleasant.

---

# 6. ADAPTIVE PREDICTION ENGINE

This is one of Floue's most important components.

Implement a deterministic, locally executable prediction engine.

Do not rely on external AI APIs.

Do not assume every user has a 28-day cycle.

Do not assume ovulation always happens on day 14.

The engine must learn individual patterns.

## INITIAL MODEL

Implement:

- Mean cycle length.
- Median cycle length.
- Rolling weighted median.
- Cycle variability.
- Historical minimum and maximum.
- Recent trend analysis.
- Prediction uncertainty.
- Confidence calibration.

## PREDICTIONS

Generate:

- Next menstruation.
- Estimated cycle length.
- Follicular phase.
- Estimated ovulation window.
- Fertile window.
- Luteal phase.

Predictions must be based on available individual history.

The engine must gracefully handle:
- Irregular cycles.
- Short cycles.
- Long cycles.
- Missing data.
- Changing cycle lengths.
- Insufficient historical observations.

When information is insufficient, show uncertainty rather than fabricated precision.

Distinguish clearly between:
- User-reported observations.
- Statistically estimated events.
- Confirmed test observations.

Calendar-based predictions cannot confirm ovulation or reliably establish fertility.

Do not present Floue as a contraceptive or diagnostic tool.

## PERSONAL LEARNING

The engine should learn from the individual user's own history.

For example:

- Recurring symptoms before menstruation.
- Changes in cycle length.
- Recurring discharge patterns.
- Changes in pain.
- Individual differences between cycles.

Symptoms may help personalize insights but must never be treated as definitive proof of ovulation.

Do not introduce complex machine learning prematurely.

Start with transparent statistical methods.

---

# 7. VERSIONED MODEL STATE

Implement a portable, versioned model snapshot.

The snapshot should include:

- Model version.
- Timestamp.
- Historical observations or references.
- Learned parameters.
- Cycle statistics.
- Predictions.
- Confidence estimates.
- Synchronization revision.

Save the state locally.

On application startup:

1. Load the latest local snapshot.
2. Check for new observations.
3. Recalculate if necessary.
4. Update the model version and timestamp.
5. Persist the updated snapshot.
6. Synchronize when enabled and online.

The model must be reproducible from its historical observations.

The snapshot is not a replacement for the underlying observation history.

Implement migrations for future algorithm versions.

Avoid unnecessary recalculations.

---

# 8. PRIVACY AND SECURITY

Privacy is a foundational requirement.

Never:
- Sell user health information.
- Use health information for advertising.
- Implement invasive tracking.
- Send personal health data to external AI services.
- Share sensitive data without explicit consent.
- Make accounts mandatory.

Implement:

- Local-first storage.
- Client-side encryption before cloud synchronization.
- Secure encryption key management.
- Secure authentication.
- Row Level Security.
- Per-user access controls.
- Export functionality.
- Account deletion.
- Data deletion.
- Clear privacy settings.

Use Web Crypto API.

Do not assume IndexedDB is automatically encrypted.

Do not store encryption keys alongside encrypted health data without an appropriate security design.

Document the threat model and browser security limitations.

Consider GDPR requirements for special-category health information before public launch.

Community learning must be optional and disabled by default.

Do not implement community data collection in the MVP.

---

# 9. DATABASE DESIGN

Use Supabase PostgreSQL.

Suggested tables:

- users
- cycle_events
- daily_logs
- user_preferences
- model_snapshots
- sync_metadata

Keep the schema minimal.

Sensitive health information must be encrypted client-side before cloud storage.

Implement:

- Row Level Security.
- User-specific permissions.
- Revision tracking.
- Synchronization metadata.
- Conflict resolution.
- Schema migrations.

The database must never be publicly accessible.

The local database remains the primary source of truth.

---

# 10. APPLICATION NAVIGATION

Create four primary sections.

## FLOWER / TODAY

- Main flower.
- Current cycle day.
- Current estimated phase.
- Mascot.
- Next period prediction.
- Today's tracking shortcut.

## CALENDAR / HISTORY

- Monthly calendar.
- Historical cycles.
- Actual and predicted events.
- Daily observations.
- Date navigation.

## INSIGHTS

- Personal cycle statistics.
- Cycle-length history.
- Recurring symptom patterns.
- Prediction confidence.
- Changes over time.

## SETTINGS

- Privacy settings.
- Google login.
- Synchronization.
- Mascot customization.
- Flower colors.
- Tracking preferences.
- Notifications.
- Data export.
- Data deletion.

---

# 11. DESIGN DIRECTION

Visual identity:

- Botanical.
- Pastel.
- Frutiger Aero.
- Warm.
- Friendly.
- Whimsical.
- Modern.
- Minimalist.
- Approachable.

Avoid conventional clinical dashboards.

The application should feel like a small personal garden.

Use:
- Soft backgrounds.
- Rounded elements.
- Gentle shadows.
- Smooth animations.
- Subtle transitions.
- Clear typography.
- Accessible contrast.

The interface must work beautifully on mobile first, without compromising desktop usability.

Do not overcomplicate the UI.

---

# 12. HOSTING AND DEPLOYMENT

Use Netlify Free for initial production hosting.

Configure:

- GitHub integration.
- Automatic deployment.
- Custom domain support.
- HTTPS.
- SPA routing redirects.
- Production environment variables.
- Separate development and production environments.

Do not hardcode secrets.

Supabase public client configuration may use environment variables, but never expose service-role keys or private credentials.

Monitor Netlify usage.

Optimize:
- Bundle size.
- Images.
- SVG assets.
- Caching.
- Network requests.
- Deployment frequency.

The application must be portable to Cloudflare Pages or another static host.

Do not require a permanently running backend server.

---

# 13. COMPATIBILITY

Support:

- Chrome.
- Firefox.
- Safari.
- Edge.
- Android browsers.
- iOS Safari.
- Desktop.
- Mobile.
- Tablets.

Implement PWA installation.

Support offline operation.

Implement accessibility standards.

Respect reduced-motion preferences.

Do not depend on browser-specific features without fallbacks.

---

# 14. DEVELOPMENT PROCESS

Work incrementally.

Do not generate the entire application in one operation.

Before writing substantial code:

1. Analyze this specification.
2. Propose a technical architecture.
3. Define the folder structure.
4. Define database schemas.
5. Define the prediction engine interfaces.
6. Identify security concerns.
7. Create an implementation roadmap.

Then develop in milestones.

MILESTONE 1: FOUNDATION
- Project setup.
- React and TypeScript.
- Vite.
- Tailwind.
- Responsive layout.
- Design system.
- IndexedDB.
- Initial SVG flower.
- Testing infrastructure.

MILESTONE 2: FLOWER EXPERIENCE
- Dynamic petals.
- Phase colors.
- Mascot system.
- Animations.
- Calendar navigation.

MILESTONE 3: TRACKING
- Daily logs.
- Flow tracking.
- Symptom tracking.
- Historical observations.
- Offline persistence.

MILESTONE 4: PREDICTION ENGINE
- Cycle statistics.
- Adaptive prediction.
- Phase estimates.
- Ovulation window.
- Confidence calculations.
- Versioned model state.

MILESTONE 5: INSIGHTS
- Personal patterns.
- Symptom correlations.
- Cycle history visualizations.
- Prediction accuracy monitoring.

MILESTONE 6: CLOUD
- Supabase.
- Google OAuth.
- Encryption.
- Synchronization.
- Conflict resolution.
- Export and deletion.

MILESTONE 7: PRODUCTION
- PWA.
- Netlify deployment.
- Performance.
- Accessibility.
- Security audit.
- Cross-browser testing.

After every milestone:
- Run automated tests.
- Fix errors.
- Update documentation.
- Report completed functionality.
- Report remaining limitations.

Never claim functionality is complete without testing it.

Never replace working features without explaining why.

Never use mock data as if it were real user data.

---

# 15. FIRST TASK

Do not immediately attempt to implement all features.

Start by producing:

1. Architecture proposal.
2. Project directory structure.
3. Data model.
4. Prediction engine interface.
5. Privacy and security strategy.
6. Development roadmap.
7. Initial implementation tasks.

Then begin Milestone 1.

Create a working application foundation that can be run locally and deployed to Netlify.

The first visible prototype should already communicate Floue's identity through its flower interface.

---

# FINAL PRODUCT PHILOSOPHY

Floue is not a period calculator with a flower attached.

It is a personal, evolving representation of an individual's menstrual cycle.

It should adapt to different bodies, respect uncertainty, protect intimate information and make daily tracking feel effortless.

Prioritize:

1. Privacy.
2. Scientific responsibility.
3. Prediction transparency.
4. Reliability.
5. User experience.
6. Maintainability.
7. Performance.

Build a product that users can trust.
