# Petalli: security and privacy

Status: **v0.1.1**. Live on Netlify; optional cloud sync through Supabase and
Google sign-in. Update this document whenever sync, auth, storage or hosting
changes.

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Report them
privately through GitHub:
<https://github.com/ivo-hr/petalli/security/advisories/new>. Include steps to
reproduce. You'll get a reply as soon as possible.

## What we protect

* **Cycle observations:** flow, symptoms, intimate observations, mood,
  energy, sexual activity, temperature, LH tests, medication, sleep and notes.
  These are special-category health data under GDPR Art. 9.
* **Derived data:** predictions and model snapshots (kept on the device,
  never synced).
* **With cloud sync on:**
  - the per-account data key;
  - the Supabase session token;
  - the link between a Google identity and an encrypted cloud copy.

## How data moves

```
Device (IndexedDB, source of truth)
  │  nothing leaves the device until the person agrees to cloud sync
  ▼
Browser: encrypt each record (AES-256-GCM), opaque HMAC ids
  │  HTTPS, Supabase session (Google sign-in, PKCE)
  ▼
Supabase (EU region): encrypted_records + user_keys, Row Level Security
```

Netlify only serves the static app. It never sees health data.

With notifications on, a second, separate path exists:

```
Device: works out when alerts are due, writes the message, encrypts it for
        this browser's push subscription (RFC 8291)
  │  push_register / push_set_schedule (random device id + secret, no account)
  ▼
Supabase: push_devices (endpoint) + push_queue (send time, opaque bytes)
  │  pg_cron every 10 min → petalli-push Edge Function (signs VAPID, forwards bytes)
  ▼
Push service (Google / Apple / Mozilla / Microsoft) → the device decrypts and shows it
```

## Guarantees today

| Property | How |
|---|---|
| **Local-first** | All data lives in the browser's IndexedDB. The app works fully offline without an account. |
| **No network before consent** | No cloud code runs and the Supabase library isn't even downloaded until the person agrees to the cloud notice (welcome screen, end of onboarding or Settings) or turns notifications on. |
| **Honest consent** | The consent text states plainly that the cloud copy is **not** end-to-end encrypted. The box must be ticked before "Continue with Google". |
| **Strict CSP** | `default-src 'self'`. `connect-src` allows only `'self'` and the project's Supabase origin. No inline scripts, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`. |
| **No third-party scripts or tracking** | All JavaScript is bundled from npm at build time. No analytics or ads. Fonts and the logo are self-hosted. |
| **Netlify's injected badge is blocked** | On free plans Netlify injects a "HUD" script that builds an iframe with inline JavaScript. The CSP blocks it on purpose: that iframe would be same-origin and could read the app's storage. The only effect is a console warning. |
| **Other headers** | `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, and a `Permissions-Policy` that turns off camera, microphone and geolocation. HSTS comes from Netlify. |
| **XSS** | React escapes all output. There is no `dangerouslySetInnerHTML`, and notes are rendered as text. |
| **User control** | Backup (JSON) and CSV export are created on the device. Restore validates untrusted files strictly, and CSV cells are guarded against formula injection. "Delete all my data" wipes every local table and disconnects sync, leaving the cloud copy alone. "Delete cloud copy" and "Delete cloud account" are separate, explicit actions. |

## Cloud sync design

**Product decision: unlocking needs a Google sign-in only (no sync
passphrase).** The owner chose this knowingly. Consequences:

* **Data key:** a random 256-bit data key is created on the first device and
  stored in `user_keys`, readable only by its owner through RLS. Inserting a
  key is allowed; updating one is blocked, to prevent silent key swaps.
* **Encryption in the browser:** HKDF-SHA-256 derives two non-extractable keys
  from the data key:
  - **AES-256-GCM** (`floue-enc-v1`), used with a fresh 96-bit IV per write
    and AAD = `user_id|record_id|kind|key_version`, so ciphertext can't be
    moved between rows or users;
  - **HMAC-SHA-256** (`floue-id-v1`) for record ids, so dates never appear in
    clear text.
* **Verification:** each decrypted payload is checked against its row's kind
  and id. Rows that fail are skipped and never applied.
* **What this protects against:**
  - other users (RLS on every table, nothing for the `anon` role);
  - leaks of `encrypted_records` alone (backups, logs);
  - casual browsing in the dashboard.
* **What it does NOT protect against:** anyone with full project access (the
  operator, or a stolen Supabase account or service key) can read `user_keys`
  and decrypt. **This is not end-to-end encryption.** And if someone takes
  over the Google account, they can read the cloud copy, so the app tells
  people to keep 2-step verification on.
* **Upgrade path:** an optional passphrase could later wrap the existing key
  (`key_version` makes the switch explicit) without moving any data.
* **Concurrency:** a row is only updated if it is still at the revision this
  device last merged (`where server_rev = …`), so devices never silently
  overwrite each other. Daily logs merge per field; everything else keeps the
  newest version.
* **One account per device:** a device is bound to the account it first
  synced with. Signing in with a different Google account never uploads the
  first person's data.
* **Sign-in:** Supabase OAuth with PKCE. Supabase only returns people to the
  redirect URLs on its allow-list.
* **Deletion:**
  - `delete_my_cloud_data()` removes records and sync cursors but keeps the
    account;
  - `delete_my_account()` (security definer, caller-only) deletes the auth
    user, and every table cascades.
* **Sessions:** supabase-js keeps the session in localStorage (`floue-auth`).
  Like IndexedDB, it is protected only by the browser profile.

## Notifications design

* **Messages are end-to-end encrypted** to the device's push subscription,
  using the Web Push standard (RFC 8291, aes128gcm). The encryption happens
  on the device before upload. The server and the sender function only ever
  handle opaque bytes, and the push services can't read them either.
  Encryption is tested against the reference library.
* **What the server learns:** a push endpoint and the **times** alerts are
  due. Those times can hint at cycle dates (for example, an alert 3 days
  before a likely period). The setting shows this trade-off before
  notifications are turned on.
* **Not linked to an identity:** devices register with a random id and
  secret (only a SHA-256 hash of the secret is stored), not with the Google
  account, so notifications work without cloud sync.
* **Locked down:** the tables are closed to everyone. The app can only call
  `push_register`, `push_set_schedule` (at most 30 items within 120 days)
  and `push_unregister`, and only with the device secret. Delivering is
  limited to the service role.
* **No open relay:** endpoints must belong to a known push service (FCM,
  Mozilla, Apple, Windows), checked both in SQL and in the function, so the
  sender can't be pointed at arbitrary URLs.
* **Sender security:** the function is protected by a random `CRON_SECRET`
  header, and its URL and secret live in Supabase Vault. The VAPID private
  key exists only in the function's secrets.
* **Cleanup:** due items are deleted as they're sent. Subscriptions a push
  service reports as gone (404/410) are removed. Devices silent for 180 days
  are removed with their queue. Turning notifications off, or "Delete all my
  data", unregisters the device.
* **Known limits:**
  - an item that fails for a temporary reason isn't retried;
  - anyone can register a device (it only ever notifies itself), and abuse
    is bounded by the per-device limits;
  - on iOS/iPadOS, push only works for the Home Screen app (16.4+).

## Secrets and operations

| Value | Public? | Where it lives |
|---|---|---|
| Supabase project URL | Yes | `.env.local` → built into the app; CSP |
| Supabase publishable (anon) key | Yes, by design | `.env.local` → built into the app |
| Supabase secret / service_role key | **No** | Supabase dashboard only |
| Google OAuth client secret | **No** | Supabase dashboard only (Google provider) |
| VAPID public key | Yes | `.env.local` → built into the app; also an Edge Function secret |
| VAPID private key | **No** | Supabase Edge Function secrets + password manager |
| `CRON_SECRET` | **No** | Edge Function secret + Supabase Vault |
| Database password | **No** | Password manager only |

* `.env*` files (except `.env.example`), `client_secret*.json`, keys and the
  `.netlify/` folder are git-ignored.
* If a secret is ever pasted into the project folder, a chat, an issue or a
  log, **rotate it**:
  - Google: add a new client secret, update Supabase, then delete the old one;
  - Supabase: roll the key in the dashboard.
* Production deploys are made from a local build (`netlify-cli`). The app is
  static; there are no server-side secrets.

## Threats and limitations

1. **Device access** (lost or unlocked phone, shared computer). IndexedDB is
   unencrypted inside the browser profile. *Today:* rely on the device lock
   and OS disk encryption. *Planned (M7):* an optional app lock. A key from a
   short PIN only stops casual access, not forensic access, and the UI will
   say so.
2. **Malicious browser extensions** can read page content and storage. This
   is a browser-level trust boundary, out of scope.
3. **Supply chain.** Six runtime packages: React, React DOM, Dexie,
   dexie-react-hooks, supabase-js and a self-hosted font. Versions are pinned
   in a lockfile. *Planned (M7):* `npm audit` in CI.
4. **Exported files are unencrypted.** Backups and CSVs contain plain health
   data, and the person decides where they go.
5. **Storage eviction.** Browsers may clear IndexedDB under storage pressure.
   *Planned (M7):* `navigator.storage.persist()` and backup reminders. Cloud
   sync also acts as a backup.
6. **Availability.** The Netlify free plan has a monthly usage cap. If it's
   reached, the site pauses until the next cycle. Since 0.3.0 a service worker
   keeps the app's own files (never your data) in the browser cache, so the
   installed app keeps opening offline and while the site is paused.
7. **Hosting provider.** Netlify serves the code. A compromised account or
   build machine could ship malicious JavaScript. Keep 2-step verification on
   the Netlify, GitHub, Google and Supabase accounts.

## GDPR checklist before a public launch

* Privacy notice (EN/ES) explaining local-first storage and optional sync.
* Explicit, separate consent before sync (Art. 9(2)(a)), stating that the
  cloud copy isn't end-to-end encrypted. *(Done in the app.)*
* Supabase EU region *(done)* and a signed DPA.
* Google OAuth consent screen published, with the privacy policy URL.
* Records of processing; a DPIA, since health data is involved.
* Data-subject rights: export *(done)*, deletion *(done)*, no profiling or
  automated decisions.
* Community learning stays off and is not implemented.
