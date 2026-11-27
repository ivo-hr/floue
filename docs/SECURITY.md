# Floue — Security & privacy threat model

Status: M1 (private mode only, no network). Update this document whenever sync,
auth or storage changes.

## Assets

* Cycle observations: flow, symptoms, sexual activity, LH/BBT, notes. These
  are special-category health data under GDPR Art. 9.
* Derived data: predictions, model snapshots.
* Later (M6): the sync passphrase, the data-encryption key, the Google account
  identity.

## Current guarantees (M1)

| Property | How |
|---|---|
| No data leaves the device | No network code at all; CSP `connect-src 'self'`; no analytics; fonts are self-hosted. |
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

## Planned cloud design (M6)

* Google OAuth through Supabase Auth only authenticates. It is not enough to
  read data.
* A random 256-bit AES-GCM **data key (DK)** is generated on the device. It is
  wrapped with a **key-encryption key (KEK)** derived from a user sync
  passphrase using PBKDF2-SHA-256 (≥600,000 iterations, 16-byte random salt).
  Argon2id via WASM will be evaluated as an upgrade.
* The server stores `wrapped_key`, `salt`, `kdf_params` and the ciphertext
  records. **It never sees the DK or the passphrase.** A Supabase admin or a
  database leak exposes only ciphertext plus metadata (row counts, update
  times).
* Record ids are HMACs, so dates are not visible in clear text.
* A unique 96-bit IV per encryption. AAD = `user_id|record_id|kind|key_version`
  to stop ciphertexts being swapped between rows or users.
* RLS on every table (`auth.uid() = user_id`); no service-role key in the
  client; the anon key comes from env vars.
* Account deletion = delete the auth user (cascades to all rows) and offer a
  local wipe.
* On the device, the DK is kept as a non-extractable `CryptoKey` in IndexedDB,
  so script on the page can use it but cannot export the raw bytes.

## GDPR checklist before public launch

* Privacy notice (EN/ES) that explains local-first storage and optional sync.
* Explicit, separate consent before enabling sync (Art. 9(2)(a)).
* A Supabase EU region and a signed DPA.
* Records of processing; a DPIA, since health data is processed at scale.
* Data-subject rights: export (portability), deletion, and no profiling or
  automated decisions.
* Community learning stays off by default and is not implemented.
