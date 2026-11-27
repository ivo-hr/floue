# Floue — Security & privacy threat model

Status: M1 (private mode only, no network). Update this document whenever sync,
auth or storage changes.

## Assets

* Cycle observations: flow, symptoms, sexual activity, LH/BBT, notes. These
  are special-category health data under GDPR Art. 9.
* Derived data: predictions, model snapshots.
* Later (M6): the sync passphrase, the data-encryption key, the Google account
  identity.

## Current guarantees (M1–M5, and M6 with sync off)

| Property | How |
|---|---|
| No data leaves the device unless sync is on | Without consent no network code runs (the Supabase library isn't even downloaded). CSP `connect-src` allows only `'self'` and the project's Supabase origin. No analytics; fonts are self-hosted. |
| No third-party scripts | All JS is bundled from npm at build time; CSP `default-src 'self'`. |
| Clickjacking | `frame-ancestors 'none'`. |
| Referrer leakage | `Referrer-Policy: no-referrer`. |
| User control | "Delete all my data" wipes every IndexedDB table. JSON/CSV export is generated locally (Blob download, no upload). Restore validates untrusted files strictly before replacing data. CSV cells are guarded against formula injection. |

## Threats and limitations

1. **Device access (lost or unlocked phone, shared computer).** IndexedDB is
   stored unencrypted inside the browser profile. Anyone who can use the
   unlocked device and browser profile can open Floue and see the data.
   *Mitigation today:* OS disk encryption and the device lock screen.
   *Planned (M7):* an optional app lock. Even then, a key derived from a short
   PIN only protects against casual access, not forensic access, and this will
   be documented in the UI.
2. **Malicious browser extensions** can read page content and storage. This is
   out of scope; it is a browser-level trust boundary.
3. **Supply chain (npm).** Dependencies are kept minimal (4 runtime packages),
   with a lockfile and `npm audit` in CI (M7).
4. **XSS.** React escapes output by default. No `dangerouslySetInnerHTML`. The
   CSP blocks inline and third-party scripts. Free-text notes are rendered as
   text only.
5. **Exported files are unencrypted.** Backups and CSVs contain plain health data; the user controls where they go. An optional passphrase-encrypted backup is planned alongside M6.
6. **Browser storage eviction.** Browsers may evict IndexedDB under storage
   pressure. *Planned (M7):* `navigator.storage.persist()` after onboarding,
   plus export reminders.

## Cloud design (M6), as decided on 2026-11-27

**Product decision: unlocking needs a Google login only (no sync passphrase).**
The owner chose this explicitly after being told the trade-off. Consequences:

* A random 256-bit AES-GCM **data key (DK)** is generated on the first device
  and stored in `user_keys` (base64). RLS makes it readable only by the
  signed-in user. Insert is allowed; update is blocked, to prevent silent key
  swaps.
* Records are still encrypted **in the browser** before upload, with a unique
  96-bit IV per write and AAD = `user_id|record_id|kind|key_version`, so
  ciphertexts can't be swapped between rows or users. Record ids are HMACs,
  so dates are not visible in clear text.
* **What this protects against:** other users (RLS); leaks of
  `encrypted_records` alone (backups, logs, exports) without `user_keys`;
  casual browsing in the dashboard (ciphertext only).
* **What it does NOT protect against:** anyone with full database or project
  admin access (the operator, a compromised Supabase account or
  service-role key) can read `user_keys` and decrypt that user's data. **This
  is not end-to-end encryption.** In-app privacy text and the privacy notice
  must say this plainly, e.g. "Your cloud copy is encrypted and tied to your
  Google account; the Floue operator could technically access it."
* **Google account compromise = cloud data compromise.** Users should be told
  to keep 2-step verification on.
* **Upgrade path (no data migration):** a later optional passphrase can wrap
  the existing DK (PBKDF2/Argon2 KEK). `user_keys` would then store
  `wrapped_key` instead of the raw key, and `key_version` makes the switch
  explicit.
* RLS on every table (`(select auth.uid()) = user_id`). The `anon` role has no
  table access. No service-role key in the client; the URL and publishable (anon) key come
  from env vars.
* Deletion: `delete_my_cloud_data()` removes records and cursors and keeps
  the account. `delete_my_account()` (security definer, caller-only) deletes
  the auth user, and everything cascades. A local wipe is a separate, explicit
  choice.
* On the device, the DK is imported as a non-extractable `CryptoKey`, held in
  memory or IndexedDB.

### Implementation notes (M6)

* Keys: HKDF-SHA-256 from the data key gives two non-extractable keys:
  AES-256-GCM (`floue-enc-v1`) and HMAC-SHA-256 (`floue-id-v1`). Record id =
  HMAC(`kind:localId`), base64url. Decrypted payloads are checked against the
  row's kind and id; failures are skipped and never applied.
* Concurrency: rows are updated only `where server_rev = <last merged>`, so a
  device can't silently overwrite another device's newer write.
* A device is bound to one account (`syncState.boundUserId`), so signing in
  with a second Google account never uploads the first person's data.
* Session tokens are stored by supabase-js in localStorage (`floue-auth`).
  Like IndexedDB, they are protected only by the browser profile.
* Google client secret: only in the Supabase dashboard. The app ships the
  project URL and publishable key, which are public by design.

## GDPR checklist before public launch

* Privacy notice (EN/ES) that explains local-first storage and optional sync.
* Explicit, separate consent before enabling sync (Art. 9(2)(a)). The consent text must state that the cloud copy is **not** end-to-end encrypted (operator access is technically possible).
* A Supabase EU region and a signed DPA.
* Records of processing; a DPIA, since health data is processed at scale.
* Data-subject rights: export (portability), deletion, and no profiling or
  automated decisions.
* Community learning stays off by default and is not implemented.
