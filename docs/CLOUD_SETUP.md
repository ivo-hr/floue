# Setting up Floue online (Netlify + Supabase + Google sign-in)

This guide assumes you have **never used Netlify, Supabase or Google Cloud**.
Follow the parts in order. Each one builds on the previous. Plan for about
**45–60 minutes** the first time.

Nothing here costs money. All three services have a free tier, and none of
them asks for a card for what Floue needs.

---

## What each service does (30-second version)

| Service | What it is | What Floue uses it for |
|---|---|---|
| **Netlify** | A host for websites | Puts Floue online at an address like `https://floue-yourname.netlify.app`, so it opens on any phone or computer. |
| **Supabase** | A database plus login system | Stores the **encrypted** cloud copy of your data so it can sync between devices. |
| **Google Cloud** | Google's developer console | Lets people use **"Sign in with Google"**. Supabase does the sign-in; Google just has to know Floue exists. |

How they connect:

```
 Phone / laptop ──opens──▶ Netlify (the Floue app)
       │
       └─ "Sign in with Google" ─▶ Google ─▶ Supabase ─▶ back to the Floue app
                                                  │
                                       encrypted records live here
```

Floue still works **fully offline without any of this**. Cloud sync is
optional, for each person who uses the app.

---

## Words you'll see

* **Dashboard / console:** the website where you manage a service.
* **Project:** one "thing" inside a service. You'll create one Floue project
  in each of Netlify, Supabase and Google Cloud.
* **Terminal:** the command window. On Windows, open **PowerShell**: press
  Start, type `PowerShell`, press Enter. Then go to the Floue folder:

  ```powershell
  cd C:\Users\EnriqueJuanGamboa\Documents\Floue
  ```

* **Keys:** long strings of characters that identify your project. Some are
  safe to put in the app (**public**) and some must stay private (**secret**).
  This guide tells you which is which at every step.

> ### 🔐 The three secrets: never paste these into the app, a chat, or a file in this folder
> 1. The Supabase **secret key** (`sb_secret_…`) or legacy **service_role** key
> 2. The Google **client secret** (`GOCSPX-…`). It only goes into the Supabase dashboard (Part 4).
> 3. The Supabase **database password**. Keep it in your password manager. The app never needs it.
>
> Safe to share with me / put in the app: the Supabase **Project URL** and the
> **publishable key** (`sb_publishable_…`) or legacy **anon** key.

---

## Before you start: write down your values

Keep a note open (a plain text file outside the Floue folder, or your
password manager) and fill it in as you go:

```
Netlify site address:   https://______________.netlify.app
Supabase Project URL:   https://______________.supabase.co
Supabase project ref:   ______________   (the part before .supabase.co)
Supabase callback URL:  https://______________.supabase.co/auth/v1/callback
Supabase publishable key: sb_publishable_______________
Google Client ID:       ______________.apps.googleusercontent.com
Google Client secret:   (store in password manager only)
Database password:      (store in password manager only)
```

---

# Part 1 — Put Floue online with Netlify (≈15 min)

We do this first because Google and Supabase both need to know the app's web
address.

Your code stays **on your computer**: we upload only the finished, built app,
so there's no GitHub involved. (Connecting GitHub for automatic deploys is an
option for later.)

### 1.1 Create a Netlify account

1. Go to <https://app.netlify.com/signup>.
2. Sign up with **email** (or with Google, either is fine).
3. If it asks questions about your team or what you're building, answer
   anything. It asks for a **team name**: use something like `Floue`.
4. If it pushes you to "import from Git" or try a template, **skip / close
   it**. We'll create the site from the terminal.

> Netlify recently started calling sites **"projects"** in some screens. Site
> and project mean the same thing here.

### 1.2 Log the terminal in to Netlify

In PowerShell, in the Floue folder:

```powershell
npx netlify-cli login
```

* The first time, it asks `Need to install the following packages: netlify-cli… Ok to proceed? (y)`. Type `y` and press Enter.
* A browser tab opens. Click **Authorize**.
* Back in the terminal you should see **"You are now logged into your Netlify account!"**

> ⚠️ Type `netlify-cli`, not just `netlify`. `npx netlify` installs a different package.

### 1.3 Build the app

```powershell
npm run build
```

Wait for `✓ built in …`. This creates the `dist` folder: the finished app.

### 1.4 Create the site and deploy

```powershell
npx netlify-cli deploy --prod
```

It asks a few questions the first time. Answer them like this:

| Question | Answer |
|---|---|
| *This folder isn't linked to a project yet. What would you like to do?* | **Create & configure a new project** (use the arrow keys, then Enter) |
| *Team* | your team |
| *Project name* (or *Site name*) | something unique, e.g. `floue-yourname`. This becomes `https://floue-yourname.netlify.app`. Lower-case letters, numbers and dashes only. |
| *Publish directory* (only if it asks) | `dist` |

At the end it prints **Production URL: https://floue-yourname.netlify.app**.
➜ Write it in your note as **Netlify site address**.

It also creates a hidden `.netlify` folder that remembers which site this
folder belongs to. It is git-ignored, so leave it alone.

### 1.5 Check it

Open the Production URL on your phone and computer. You should see Floue's
onboarding. Data you enter there lives only in that browser, as it does
locally.

**To publish a new version later**, run the same two commands:

```powershell
npm run build
npx netlify-cli deploy --prod
```

---

# Part 2 — Create the Supabase project (≈10 min)

### 2.1 Create an account

1. Go to <https://supabase.com/dashboard/sign-up>.
2. Sign up with **email** (or GitHub). Confirm your email if asked.
3. It asks you to create an **organization**: name `Floue`, type
   **Personal**, plan **Free**.

### 2.2 Create the project

1. Click **New project**.
2. Fill in:
   * **Organization:** Floue
   * **Project name:** `floue`
   * **Database password:** click **Generate a password**, then **copy it into
     your password manager**. You won't need it for the app, but you can't see
     it again.
   * **Region:** choose an **EU** region, e.g. **Central EU (Frankfurt)** or
     **West EU (Ireland)**. This matters for privacy law (GDPR): Floue stores
     health data, so it should stay in the EU.
   * If you see options like *Enable Data API* or *Enable automatic RLS*,
     leave them at their defaults (Data API **on**).
3. Click **Create new project** and wait 1–2 minutes until the dashboard
   loads.

### 2.3 Create the tables (copy-paste the migration)

The file `supabase/migrations/0001_init.sql` in the Floue folder contains
everything the database needs: three tables, the privacy rules (only you can
see your own rows) and the delete-my-data functions.

1. Open the file in Notepad or VS Code, select all (**Ctrl+A**) and copy
   (**Ctrl+C**).
2. In Supabase, open **SQL Editor** in the left sidebar (the `>_` icon), then
   click **+ New query** (or **New SQL snippet**).
3. Paste (**Ctrl+V**) into the big text area and click **Run** (bottom right,
   or **Ctrl+Enter**).
4. Expected result: **"Success. No rows returned"**.
   * If it shows a warning about "destructive operations", that's because of
     the `drop … if exists` lines. They are safe on a new project, so click
     **Run this query**.
   * If you get any red error, copy the error text and send it to me.

### 2.4 Check the tables

1. Open **Table Editor** in the left sidebar.
2. You should see **`encrypted_records`**, **`sync_metadata`** and
   **`user_keys`**.
3. Click each one. None should show an orange/red **"RLS disabled"** or
   **"Unrestricted"** badge. (RLS = Row Level Security, the rule that each
   person only sees their own rows.)
4. The tables are empty. That's correct.

### 2.5 Copy the project's public details

1. Click the **Connect** button at the top of the project page, *or* go to
   **Project Settings** (gear icon, bottom left) → **Data API** / **API
   Keys**.
2. **Project URL:** looks like `https://abcdefghijklmnop.supabase.co`.
   ➜ Write it as **Supabase Project URL**. The `abcdefghijklmnop` part is your
   **project ref**.
3. **Project Settings → API Keys**:
   * Copy the **Publishable key** (`sb_publishable_…`).
     ➜ Write it as **Supabase publishable key**.
   * If you only see a *"Legacy API keys"* tab with **anon** and
     **service_role**, copy **anon** instead. Either works.
   * **Do NOT copy the secret key (`sb_secret_…`) or service_role.**

### 2.6 Work out the callback URL

It's your Project URL with `/auth/v1/callback` on the end:

```
https://abcdefghijklmnop.supabase.co/auth/v1/callback
```

➜ Write it as **Supabase callback URL**. (Part 4 shows the same URL inside
Supabase, so you can double-check it there.)

---

# Part 3 — Tell Google about Floue (≈15 min)

Google needs to register Floue as an app before it shows the "Sign in with
Google" window. You'll get a **Client ID** (public) and a **Client secret**
(private).

> Google's console moves things around often. If a menu name doesn't match
> exactly, look for **"Google Auth Platform"** or **"OAuth consent screen"**
> in the left menu or the top search bar.

### 3.1 Open Google Cloud and create a project

1. Go to <https://console.cloud.google.com/> and sign in with the Google
   account you want to **own** Floue. A personal account is fine.
2. If it's your first time, accept the terms (country and agreement). No
   billing account or card is needed for sign-in.
3. Top bar: click the **project picker** (it might say *Select a project*) →
   **New project**.
   * **Project name:** `Floue`
   * **Location / Organization:** leave as is (*No organization* is fine).
   * Click **Create**, wait a few seconds, then select the new **Floue**
     project in the picker. Make sure the top bar says **Floue**.

### 3.2 Set up the consent screen (what people see when they sign in)

1. Left menu (☰) → **APIs & Services** → **OAuth consent screen**. Newer
   consoles take you to **Google Auth Platform**.
2. If you see **Get started**, click it and fill the wizard:
   1. **App information:**
      * **App name:** `Floue`
      * **User support email:** pick your email
      * → **Next**
   2. **Audience:** choose **External**. (Internal only exists for company
      Google Workspace accounts.) → **Next**
   3. **Contact information:** your email → **Next**
   4. Tick the box agreeing to the user data policy → **Continue** →
      **Create**
3. **Branding** (left menu inside Google Auth Platform):
   * **Don't upload a logo yet.** A logo forces a Google review that takes
     days. We can add one at launch.
   * **Authorized domains** → **Add domain**:
     * `abcdefghijklmnop.supabase.co` (your project ref + `.supabase.co`)
     * `floue-yourname.netlify.app` (your Netlify address, without `https://`)
   * Leave the home page and privacy policy links empty for now. They're
     needed for the public launch (Milestone 7).
   * **Save**
4. **Data Access** (left menu): you don't need to add anything. Floue only
   uses the basic `openid`, `email` and `profile` permissions, which Google
   includes automatically. **Don't add other scopes.**
5. **Audience** (left menu):
   * **Publishing status** stays **Testing** for now.
   * Under **Test users** → **+ Add users**: add **your own Gmail address** and
     the address of anyone else who will try it. While in Testing, **only
     these people can sign in** (up to 100).
   * **Save**

> When Floue goes public (M7) you'll click **Publish app** here. With only
> the basic scopes and no logo, Google normally doesn't require a review.

### 3.3 Create the OAuth client (this produces the Client ID and secret)

1. Left menu → **Clients** (or **APIs & Services → Credentials → + Create
   credentials → OAuth client ID**).
2. Click **+ Create client**.
3. **Application type:** **Web application**.
4. **Name:** `Floue web`.
5. **Authorized JavaScript origins** → **+ Add URI**, then add both
   (exactly, with no slash at the end):
   * `https://floue-yourname.netlify.app`
   * `http://localhost:5173` (for testing on your computer; note it's
     `http`, not `https`)
6. **Authorized redirect URIs** → **+ Add URI**, then add **only** your
   Supabase callback URL from Part 2.6:
   * `https://abcdefghijklmnop.supabase.co/auth/v1/callback`

   ⚠️ The Netlify address does **not** go here. Google sends people back to
   Supabase, and Supabase then sends them to Netlify.
7. Click **Create**.
8. A window shows the **Client ID** and **Client secret**:
   * **Client ID** (ends in `.apps.googleusercontent.com`). ➜ Write it in
     your note.
   * **Client secret** (starts with `GOCSPX-`). ➜ Copy it **straight into
     your password manager**. Google may only show it **once**. You can
     click **Download JSON** as a backup, but keep that file **outside** the
     Floue folder.
   * If you lose the secret, open the client → **Add secret** to create a
     new one.

Changes in Google can take **5 minutes to a few hours** to apply. If sign-in
fails right after setup, wait and try again before changing things.

---

# Part 4 — Connect Google to Supabase (≈5 min)

### 4.1 Turn on Google sign-in

1. In Supabase: **Authentication** (left sidebar, the people icon) → **Sign
   In / Providers** (or **Providers**).
2. Find **Google** in the list and click it.
3. Switch on **Enable Sign in with Google**.
4. **Client IDs:** paste your Google **Client ID**.
5. **Client Secret (for OAuth):** paste your Google **Client secret**.
6. Leave *Skip nonce checks* and *Allow users without an email* **off**.
7. You'll see a **Callback URL (for OAuth)** field. It must match exactly
   what you put in Google's *Authorized redirect URIs* (Part 3.3, step 6).
8. Click **Save**.

### 4.2 Tell Supabase where to send people back

1. **Authentication** → **URL Configuration**.
2. **Site URL:** `https://floue-yourname.netlify.app` → **Save**.
3. **Redirect URLs** → **Add URL**. Add both, one at a time, including the
   `/**` at the end:
   * `https://floue-yourname.netlify.app/**`
   * `http://localhost:5173/**`
4. Save.

### 4.3 Tidy up (optional, recommended)

* **Authentication → Sign In / Providers → Email:** switch **off** *Enable
  Email provider* (and phone, if on). Floue only uses Google, so fewer ways
  in means fewer ways to attack.
* **Authentication → Sign In / Providers**, under *User Signups*: keep
  **Allow new users to sign up** **on**. Otherwise nobody can create a cloud
  account.

---

# Part 5 — Give Floue the two public values (≈2 min)

The app needs only the **Project URL** and the **publishable key**.

### 5.1 On your computer

1. In the Floue folder, make a copy of `.env.example` and name it
   **`.env.local`**. In PowerShell:

   ```powershell
   Copy-Item .env.example .env.local
   notepad .env.local
   ```

2. Replace the two placeholder values with yours:

   ```
   VITE_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxx
   ```

3. Save and close. `.env.local` is git-ignored, so it never gets committed.

**Netlify needs no setting for this.** Because we build on your computer
(Part 1.3), the values from `.env.local` are baked into the app when you run
`npm run build`. (If you later connect GitHub so Netlify builds for you,
you'll add the same two variables in Netlify under **Project configuration →
Environment variables**.)

### 5.2 Tell me

Tell me **"`.env.local` is filled in"**, or paste just the **Project URL**
and **publishable key**. Those two are public by design: they ship inside
the app, and the database rules (RLS) protect the data, not the keys.

Then I'll:

1. build sign-in, encryption, sync with per-field merging, the Settings
   screens and cloud deletion;
2. allow the app to talk to your Supabase address. The site's security policy
   in `netlify.toml` currently blocks every outside connection, on purpose;
3. test it against your project locally (`http://localhost:5173`);
4. then you redeploy with the two commands from Part 1.5 and try it on your
   phone.

---

# Part 6 — Try it (after the sync code is in)

1. Publish the new version (Part 1.5):

   ```powershell
   npm run build
   npx netlify-cli deploy --prod
   ```

2. On your **phone**, open your Netlify address. Go through onboarding if
   needed, then **Settings → Cloud sync → Turn on cloud sync**. Read the
   notice, tick **I understand and agree**, then **Continue with Google**.
3. Pick your Google account. You land back on Settings, which shows
   **Signed in as …** and, a moment later, **Last synced just now**.
4. On your **computer**, open the same address and do the same. Your phone's
   entries appear there, and its settings (garden friend, colours) are
   adopted.
5. Log something different on each device for the same day, such as flow on
   one and mood on the other. Wait a few seconds or press **Sync now** on
   both. Both devices end up with both entries.
6. Optional: in Supabase, open **Table Editor → encrypted_records**. You'll
   only see scrambled text, with no dates or symptoms.

To test on your computer with `npm run dev` (`http://localhost:5173`), the
same steps work because localhost is in the allowed lists.

**Stopping sync:** Settings → Cloud sync → **Sign out** keeps everything.
**Delete cloud copy** removes the uploaded data. **Delete cloud account**
removes the account too. None of these touch the data on the device.

---

# Checklist

**Netlify**
- [ ] Logged in with `npx netlify-cli login`
- [ ] `npx netlify-cli deploy --prod` worked; the site opens at `https://….netlify.app`

**Supabase**
- [ ] Project created in an **EU** region; database password saved in a password manager
- [ ] Migration ran with "Success. No rows returned"
- [ ] `encrypted_records`, `sync_metadata`, `user_keys` exist, none marked "RLS disabled"
- [ ] Google provider **enabled** with the Client ID and secret
- [ ] Site URL = Netlify address
- [ ] Redirect URLs include `https://….netlify.app/**` and `http://localhost:5173/**`

**Google**
- [ ] Project `Floue` selected
- [ ] Consent screen: External, app name Floue, **no logo**
- [ ] Authorized domains: `….supabase.co` and `….netlify.app`
- [ ] You (and testers) added as **Test users**
- [ ] Web client: JavaScript origins = Netlify address + `http://localhost:5173`
- [ ] Web client: redirect URI = the Supabase **callback URL** (and nothing else)
- [ ] Client secret stored in a password manager only

**Floue**
- [ ] `.env.local` contains the Project URL and the **publishable/anon** key (not secret/service_role)

---

# If something goes wrong

| What you see | Most likely cause | Fix |
|---|---|---|
| `npx netlify` does something odd or says "command not found" | Wrong package name | Use `npx netlify-cli …` |
| Netlify site shows **"Page not found"** when you reload on `/calendar` | The redirect rule wasn't applied | Make sure you ran the deploy from the Floue folder (where `netlify.toml` is) |
| Google: **"Error 400: redirect_uri_mismatch"** | The Google redirect URI doesn't match Supabase's callback URL exactly | Copy the Callback URL from Supabase → Google provider into Google → Client → Authorized redirect URIs. Check `https`, and no trailing slash or space. |
| Google: **"Access blocked: Floue has not completed the Google verification process"** or *"…can only be used by test users"* | Your account isn't a test user | Google Auth Platform → Audience → Test users → add your Gmail |
| Google: **"This app isn't verified"** warning | Normal while in Testing | Click **Continue**. It goes away after publishing (M7). |
| After signing in you land on **localhost** while using the Netlify site (or the reverse) | That address isn't in Supabase's Redirect URLs | Part 4.2: add it with `/**` |
| Sign-in loops or fails right after setup | Google changes are still applying | Wait 5–30 minutes |
| Supabase project shows **"Paused"** | Free projects pause after about a week without use | Click **Restore project** (data is kept) |
| SQL Editor shows a red error | Something in the migration didn't apply | Send me the exact error text |

---

# How sync will behave (agreed design)

* **Sign-in:** Google only, with no extra passphrase.
* **Encryption:** each record is encrypted on the device (AES-256-GCM) before
  upload. The per-user key is kept in `user_keys`, readable only by the
  signed-in user through RLS. **The project operator could technically read
  it**, so this is not end-to-end encryption, and the app's privacy text will
  say so plainly. Keep 2-step verification on your Google account.
* **Conflicts:** daily logs merge **per field** (the latest edit of each field
  wins). Settings use "latest wins".
* **When:** automatically a few seconds after changes, when the app opens and
  when the connection returns. Settings shows "Last synced" and a "Sync now"
  button.
* **Deletion:** "Delete cloud data" removes all records but keeps the account.
  "Delete account" removes the Google-linked account and everything in it
  (cascade). Data on the device is only removed if you also choose "Delete
  all my data".
