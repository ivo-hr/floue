# Cloud setup (Supabase + Google sign-in)

Cloud sync is **optional**. Floue works fully offline without any of this.
Follow these steps once. They take about 20 minutes.

You will end up with two values for Floue: the **Project URL** and the
**anon public key**. Nothing else goes into the app.

> ⚠️ Never share or commit the **service_role** key or the Google **client
> secret** with the app code. The client secret goes only into the Supabase
> dashboard (step 3).

---

## 1. Create the Supabase project

1. Go to <https://supabase.com/dashboard> → **New project**.
2. **Name:** `floue` (for production you may later create `floue-dev` and
   `floue-prod` separately).
3. **Region:** pick an **EU region**, for example *Central EU (Frankfurt)* or
   *West EU (Ireland)*. Floue stores health-related data, so keep it in the EU
   for GDPR.
4. Set a strong database password and store it in your password manager. The
   app never needs it.
5. Wait until the project is ready.

## 2. Create the database tables

1. In the project: **SQL Editor** → **New query**.
2. Paste the whole contents of
   [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql)
   and click **Run**. It should finish with "Success. No rows returned".
3. Check: **Table Editor** shows `encrypted_records`, `user_keys` and
   `sync_metadata`, each marked **RLS enabled**.

## 3. Google sign-in

### 3a. Google Cloud

1. Go to <https://console.cloud.google.com/> and create a project
   (e.g. `Floue`).
2. **APIs & Services → OAuth consent screen**:
   * User type: **External**.
   * App name `Floue`, your support email, and optionally the logo.
   * Scopes: keep only the defaults **openid**, **email** and **profile**.
     Floue needs nothing else.
   * While testing, add your own Google account under **Test users**.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   * Application type: **Web application**, name `Floue web`.
   * **Authorized JavaScript origins:**
     * `http://localhost:5173`
     * your production URL later, e.g. `https://floue.netlify.app`
   * **Authorized redirect URIs:** add exactly the **Callback URL** that
     Supabase shows in step 3b. It looks like
     `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`.
4. Copy the **Client ID** and **Client secret**.

### 3b. Supabase

1. **Authentication → Sign In / Providers → Google** → enable it.
2. Paste the **Client ID** and **Client secret** from 3a and save.
3. Copy the **Callback URL** shown there into Google (step 3a, redirect URIs)
   if you haven't already.
4. **Authentication → URL Configuration**:
   * **Site URL:** `http://localhost:5173` for now (change it to the
     production URL at launch).
   * **Redirect URLs:** add `http://localhost:5173/**` and, later,
     `https://your-production-domain/**`.
5. Optional hardening: under **Authentication → Providers**, turn off the
   providers Floue doesn't use (email/password, phone, …).

## 4. Give Floue the public values

1. **Project Settings → API**. Copy the:
   * **Project URL**
   * **anon public** key (labelled *anon* / *publishable*, **not**
     service_role)
2. In the Floue folder, copy `.env.example` to `.env.local` and fill both in.
   `.env.local` is git-ignored.
3. Send me only those two values (or just tell me `.env.local` is filled in),
   and I'll build and test sync against your project.
4. For Netlify (later): **Site configuration → Environment variables** → add
   the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## 5. Quick checklist

- [ ] Project in an EU region
- [ ] Migration ran; the 3 tables show RLS enabled
- [ ] Google provider enabled with the client ID and secret
- [ ] Google redirect URI = Supabase callback URL
- [ ] Site URL and redirect URLs include `http://localhost:5173`
- [ ] `.env.local` has the URL and **anon** key (not service_role)

## How sync will behave (agreed design)

* **Sign-in:** Google only. There is no extra passphrase.
* **Encryption:** each record is encrypted in the browser (AES-256-GCM) before
  upload. The per-user key is kept in `user_keys`, readable only by the
  signed-in user through RLS. **The project operator could technically read
  it**, so this is not end-to-end encryption. The privacy text in the app will
  say so plainly.
* **Conflicts:** daily logs merge **per field**, so the latest edit of each
  field wins. Settings use "latest wins".
* **When:** automatically a few seconds after changes, when the app opens and
  when the connection returns. Settings shows "Last synced" and a "Sync now"
  button.
* **Deletion:** "Delete cloud data" removes all records but keeps the account.
  "Delete account" removes the Google-linked account and everything
  (cascade). Local data on the device is only removed if you also choose
  "Delete all my data".
