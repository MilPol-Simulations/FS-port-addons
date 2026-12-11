# FS-port-addons

A site for Microsoft Flight Simulator 2024 mods. Each mod has a page with a photo, a description and a link to its ModsFire download.

- **Hosting:** GitHub Pages (free, static)
- **Mod files:** ModsFire (you upload them; the site only links to them)
- **Accounts, database, photo and submission storage:** [Supabase](https://supabase.com) free tier
- **Admin:** a built-in Admin page where you add, edit, publish and delete mod pages with forms, no code
- **User submissions:** signed-in users upload a mod, photo and description; it sits in your review queue until you publish it

The site is written in TypeScript/React, not hand-written HTML. You never edit code to add mods.

## One-time setup (about 15 minutes)

### 1. Create the database (Supabase)
1. Sign up at supabase.com and create a new project.
2. Open **SQL Editor → New query**, paste everything from `supabase/schema.sql`, and click **Run**.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. (Recommended) Under **Authentication → Providers → Email**, leave email sign-up on. If you want sign-ups to work instantly during testing, you can turn off "Confirm email".
5. Under **Authentication → URL Configuration**, set **Site URL** to your GitHub Pages address (step 3 below).

### 2. Put the code on GitHub
1. Create a new GitHub repository (e.g. `FS-port-addons`) and upload everything in this folder to it.
2. In the repo go to **Settings → Secrets and variables → Actions → Variables** and add two repository **variables**:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon public key

   (The anon key is meant to be public. Your data is protected by the row-level security rules in `schema.sql`. Never put the `service_role` key anywhere in this repo.)

### 3. Turn on GitHub Pages
1. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main` (or run the workflow from the **Actions** tab). In a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

### 4. Make yourself the admin
1. Open your live site, click **Sign in → Create one**, and sign up with your email.
2. In Supabase **SQL Editor** run (with your email):
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
   ```
3. Refresh the site. An **Admin** link now appears in the menu.

## Day-to-day use

**Add a mod yourself:** Admin → **+ New mod page** → fill in title, description, photo and your ModsFire link → **Publish**.

**Approve a user's submission:**
1. Admin → **Waiting for review** → **Review**.
2. Download the submitted file, check it, and upload it to ModsFire.
3. Paste the ModsFire link into the form, tidy the text if you like, and click **Publish**. Or **Reject**.

Users can see the status of their own submissions on the Submit page.

## Things to know
- **File size:** uploads are capped at 50 MB (the Supabase free plan limit). Larger mods can be submitted as a download link instead.
- **Storage:** the free plan has 1 GB of storage. Submitted files are deleted when you delete the mod from the admin page; do that after uploading to ModsFire to save space.
- **Malware:** only ever open submitted files in a safe environment and scan them before uploading to ModsFire.
- **Permissions:** make sure you have the right to redistribute anything you publish, and that submitters credit original authors.

## Running locally (optional)
```bash
cp .env.example .env     # fill in the two values
npm install
npm run dev
```
