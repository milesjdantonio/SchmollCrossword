# Launch: what only you can do

Written 2026-12-17 from `render.yaml`, `Dockerfile`, `DEPLOY_PLAN.md`, `SUPABASE.md` and `REVIEW.md`. Nothing here has been
run on a live host. Read each part before you click. Never paste a key or password into a chat with Claude; type it into
the dashboard that asks for it.

Render deploys from `main`, so the order is:

1. Merge to `main` (part 4), which does nothing visible until Render is pointed at it.
2. Make the Render blueprint (part 1) and fill in every value (parts 1 to 3).
3. Run the first-deploy checks (part 1).
4. Switch on sign-in last (part 2), once everything else is fine.

---

## 1. Render

### What gets made
`render.yaml` describes two services. Render reads it from the `main` branch, which is why the merge comes first.

| Service | Kind | What it is |
|---|---|---|
| `schmoll-crossword` | Static site | The website. Builds `frontend/`, publishes `frontend/dist`. Passes `/api/*` and `/r/*` on to the server, so the page keeps calling its own address. |
| `schmoll-crossword-api` | Web service (Docker) | The Java server: puzzles, leaderboard, reports, share links. Has a 1 GB disk mounted at `/data`. |

### Before you start
- Your **existing** Render service is a different, single service. A blueprint makes **new** services; it does not
  change the old one. Write down: the old service's name, what is on its disk (leaderboard and reports), and where your
  domain (`schmollcrossword.com`) points now. Keep the old service running until the new site works.
- The server needs a **paid plan** because a disk needs one. `render.yaml` asks for `0.5c-512mb`. Check the price on
  Render's pricing page and confirm you accept it before you apply the blueprint.
- The server's address must be `https://schmoll-crossword-api.onrender.com`. If Render gives it a different one (the
  name was taken, so it adds letters), change **both** `/api/*` and `/r/*` destinations in `render.yaml` (the
  `routes:` block) to that address, commit, and let it redeploy. That is the only place the address lives.

### Create the blueprint
1. Go to https://dashboard.render.com, press **New +**, then **Blueprint**.
2. Connect your GitHub account if asked, and pick the `SchmollCrossword` repository.
3. Choose the branch **`main`**. Render finds `render.yaml` and shows two services.
4. Render now asks for every value that `render.yaml` leaves blank (marked `sync: false`). Fill them in with the table
   below, or skip them and add them later under each service's **Environment** tab. Nothing is lost by adding later.
5. Press **Apply**. The first build takes several minutes; the static site's build runs TypeScript three times, then
   Vite, so if it fails with an out-of-memory or time-limit message, tell Claude the exact message.

### Built to deploy fast
- The server's image holds only the Java server and the few files it serves itself (admin page, error pages, share-picture
  fonts), not the game's 200 MB of scripts and music: the website lives on the static site. No Node step, no test
  compile, and the libraries are a cached layer, so a code-only change rebuilds in a couple of minutes.
- At build time the server is started once to save the list of Java classes it loads (`app.jsa`); the live server reads
  that, measured at about half the start-up time (4.0 s to 2.2 s on a fast PC; a 0.5-CPU plan is slower but gains the
  same share). If that step ever fails the server still starts.
- `render.yaml` has a `buildFilter` on each service: a change to only the website doesn't rebuild the server, and the
  reverse. Both rebuild if `render.yaml` changes.
- While the server is starting (a deploy, a restart), players see a "Waking Up the Server" card with a progress bar and
  their puzzle opens by itself when the server answers (`frontend/src/core/backend.ts`).

### Every setting on the server (`schmoll-crossword-api`)

| Name | What to put | Where the value comes from |
|---|---|---|
| `SITE_URL` | already set: `https://schmollcrossword.com` | Leave it. Share links and their pictures use it. |
| `ANTHROPIC_API_KEY` | your Anthropic key | https://console.anthropic.com > API Keys. Without it, no new dailies can be written. The shipped, hand-written dailies run through 2027-02-27 (no API calls needed until then); after that the Daily needs it, or more are made with `tools/daily-batch`. Costs a few cents a day. |
| `MAKE_DAILIES_AHEAD` | `7` | Your choice: how many days of dailies stay made ahead. `0` or empty is off. |
| `ADMIN_KEY` | a long random password | You make it (20+ random characters). It opens `/admin.html`. Your old `REPORTS_KEY` also works. |
| `SUPABASE_URL` | `https://<project>.supabase.co` | Supabase, part 2. Leave empty until then. |
| `SUPABASE_ANON_KEY` | the **anon / publishable** key | Supabase, part 2. **Never the `service_role` or secret key**; the server refuses it. |
| `SPRING_MAIL_HOST` | `smtp.gmail.com` | Part 3. |
| `SPRING_MAIL_PORT` | `587` | Part 3 (only if not 587). |
| `SPRING_MAIL_USERNAME` | `schmollcrossword@gmail.com` | Part 3. |
| `SPRING_MAIL_PASSWORD` | the Gmail **App Password** | Part 3. |
| `REPORT_EMAIL_TO` | where the daily summary goes | Any address you read. |
| `REPORT_EMAIL_FROM` | optional sender address | Only if the mail server insists on one. |

Already set by the Dockerfile, so don't add them: `PUZZLE_DIR=/data`, `TZ=America/New_York`, `SHOW_DEMO=false`,
`RESOURCE_CACHE=true`. The static site has only `NODE_VERSION=22`.

### The disk
The server writes everything it keeps (made dailies, leaderboard files, reports, custom puzzles) to `/data`, which is the
1 GB disk. It is made with the right owner already. If the first deploy logs "permission denied" on `/data`, tell Claude;
the Dockerfile runs the server as user 10001. A disk can't be shrunk later, only grown.

### Point the domain
In the **static site** (not the server): **Settings > Custom Domains**, add `schmollcrossword.com`, and follow the DNS
instructions Render shows at your domain registrar. Do this only after the checks below pass on the `.onrender.com`
address. Expect the HTTPS certificate to take a few minutes.

### First-deploy checks (do all of them, on the static site's address first)
Open the static site's `https://schmoll-crossword.onrender.com` address.

1. **Health:** open `https://schmoll-crossword-api.onrender.com/api/health`. It should say it's up. The server also needs
   about a minute to start; Render waits for this address before calling it healthy.
2. **The page loads and works:** the start screen, then a Daily. A Daily that loads proves `/api/*` passes through.
3. **Posting works through the rewrite:** finish a Daily (any difficulty) and let the results screen post to the
   leaderboard. Then open the leaderboard page: your score is there. This checks that POST bodies pass through.
4. **Report a problem** under a puzzle and send one. Check it arrived (open `/admin.html` with your `ADMIN_KEY`).
5. **Each player's limits count separately:** Render doesn't say which address a rewritten request carries, and every limit
   (20 leaderboard posts an hour, reports, Unlimited-style limits) depends on it. The server uses Tomcat's forwarded-header
   handling (`server.forward-headers-strategy=native`): it reads `X-Forwarded-For` only when the request comes from a private
   network address (Render's internal network), and takes the last address in the list that is not one of those, so a
   caller can't make up their own by sending the header. Check it with the new admin page call: from your phone on mobile
   data, and from your computer on Wi-Fi, open `https://<site>/api/admin/client` with the header `X-Admin-Key: <your
   ADMIN_KEY>` (a browser extension that adds headers, or `curl -H "X-Admin-Key: ..." https://<site>/api/admin/client`).
   Each answers with `address`, `person` and `forwardedFor`. **The two `person` values must differ**, and neither should
   be a private address (10.x, 172.16-31.x, 192.168.x). If both are the same, or a private one, the rewrite hides the
   caller: every limit then treats the whole site as one player. Tell Claude; the fix is then to point the page at the
   server's own address for these calls, or to limit by the leaderboard ticket instead of the address.
6. **Errors pass through intact:** a limit message ("too many tries", status 429) and a "try again in a moment" (503)
   should appear as the game's own messages, not a blank page or a Render error page.
7. **Share previews:** finish a Daily, press Share, and open the link (a `/r/...` address). It must show the result
   picture. Paste it into a chat app or a link-preview tester to see the preview card.
8. **`/demo` is off:** `https://<site>/demo/` must NOT show the old demo pages.
9. **Headers:** in your browser's developer tools (Network tab), a page response has `Content-Security-Policy`,
   `X-Frame-Options: DENY`, and files under `/v/` have `Cache-Control: public, max-age=31536000, immutable`.
10. **Come back tomorrow:** the Daily changes at each player's midnight Eastern. Check the next day's Daily appears,
    and that the e-mail (part 3) arrived at 8:00.

If a check fails, don't switch the domain; tell Claude which number and what you saw.

### Going back
- **Before the domain moves:** nothing changed for players. Just delete the two new services, or leave them.
- **After the domain moves:** point the domain's DNS back at the old service (keep it running until you're sure), or in
  the static site's **Deploys** list choose the previous good deploy and press **Rollback**.
- A bad update to either service: **Deploys > pick an earlier deploy > Rollback**. The data on `/data` is kept.
- `web/` still builds the old site, so reverting the build change in `render.yaml` and the Dockerfile is also possible.
- Try to avoid switching around midnight Eastern, when the Daily changes.

---

## 2. Supabase and Google sign-in (about 15 minutes)

Sign-in stays **off** until the server has both `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Signing in changes nothing else
yet: progress is still kept only in the browser. This part is optional for launch.

1. https://supabase.com: make a free project. In **Project Settings** copy the **Project URL** and the **anon /
   publishable key**. The public key is meant to be visible; never use `service_role` or a secret key.
2. https://console.cloud.google.com, **Google Auth Platform**: fill in Branding and Audience, then **Clients > Create
   client > Web application**.
   - Authorized JavaScript origins: `http://localhost:8090` and `https://schmollcrossword.com`.
   - Authorized redirect URI: the **Callback URL** shown on Supabase's Google provider page (it looks like
     `https://<project>.supabase.co/auth/v1/callback`).
   - Save the **Client ID** and **secret**.
3. Supabase, **Authentication > Providers > Google**: paste the Client ID and secret, and enable it.
4. Supabase, **Authentication > URL Configuration**: Site URL `https://schmollcrossword.com`; Redirect URLs
   `http://localhost:8090/**` and `https://schmollcrossword.com/**`.
5. Supabase, **SQL Editor**: paste and run the whole of `supabase/schema.sql` (it makes the tables, with row-level
   security on, and the Delete Account function).
6. On Render, in the **server's** Environment tab, set `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Save; the server
   restarts.
7. **The static site's security header must allow Supabase.** `render.yaml` says: when sign-in is on, add the Supabase
   project's address after `connect-src 'self'` in the `Content-Security-Policy` header. Without it the browser blocks
   the sign-in. This is an edit to `render.yaml` (the `connect-src 'self'` part becomes
   `connect-src 'self' https://<project>.supabase.co`); ask Claude to make it once you have the project address, then
   let the static site redeploy.
8. Test: Account page > Sign in with Google. It should return to the game signed in. Try Delete Account on a test
   Google account to see it works.

Going back: delete the two values on the server; sign-in switches itself off.

---

## 3. The daily e-mail and the admin page

Everything is already built; it switches on when the settings exist. Set them on the **server** (part 1's table).

1. Use the Gmail account `schmollcrossword@gmail.com` (or another).
2. Turn on **2-Step Verification** for it (Google Account > Security).
3. Make an **App Password** (Google Account > Security > 2-Step Verification > App passwords). Copy the 16 letters.
4. Set `SPRING_MAIL_HOST=smtp.gmail.com`, `SPRING_MAIL_PORT=587`, `SPRING_MAIL_USERNAME=<the Gmail address>`,
   `SPRING_MAIL_PASSWORD=<the App Password>`, `REPORT_EMAIL_TO=<where to send it>`.
5. Set `ADMIN_KEY` to a long random password.

You then get an e-mail at 8:00 every morning: dailies ready, failures, what Claude cost, players, reports.
`https://<site>/admin.html` shows the same, lists reports, and can switch off a bad daily or hide a name. Check it
by opening `/admin.html` and entering the `ADMIN_KEY`. No e-mail by the next morning: check the server's **Logs** tab
for a mail error (a wrong App Password is the usual cause).

---

## 4. Merging to `main`

`main` currently holds only the "under development" page, and it is what is live. Merge only when you are ready.

**Before you merge**
1. All four checks pass on your machine: Java (`mvn test`), the old script tests (`node --test src/test/js/*.mjs`), and in
   `frontend/` `npm run typecheck` and `npx vitest run`. (Claude can run them; ask.)
2. Decide the Changelog: **Update 0.8** is undated and empty on purpose. At release, give it a date and write its
   changes in `js/changelog.js`.
3. The **Beta strip** is on by choice ("leave it on"). Switch it off with `BETA` in campaign code if you want it gone
   for the public.
4. Read `REVIEW.md` once, top to bottom, and tick or answer what is yours (listening, playtests; part 5).

**The merge** (in the main checkout, in a terminal, on the branch that has the update, currently
`claude/frontend-rewrite`; if branch clean-up renamed it to `major-update`, use that name)
1. `git checkout main`
2. `git merge claude/frontend-rewrite`
3. Conflicts: `main` has one commit the update branch doesn't (the countdown on the update page, `025812f`).
   - `ClueWriter.java` conflicts. **Keep the update branch's side.** Its closing-date block would otherwise stop the new
     site from ever making a new daily.
   - `app.js` merges without a conflict but brings the old countdown. Turn `UPDATE_NOTICE` off (or remove the block).
   If you are unsure, stop with `git merge --abort` and ask Claude; nothing is lost.
4. Run the tests again (step 1 above). Then `git push origin main`.

**After it merges**
1. Render sees the new `main`. If you made the blueprint already, both services rebuild on their own. Watch the
   **Events** tab for each; a failed build keeps the old site live.
2. Run the first-deploy checks in part 1 again on the new build.
3. Look at the live site in a private window (so no old saved copy is used): the start screen, a Daily, the Atlas, a
   campaign level. Players who visited before get the new version on their next visit (the page fetches fresh, old
   files are cleaned up).
4. Only then move the domain (part 1), or tell people.
5. Keep the old service (or the previous deploy) for a few days in case you need to go back.

---

## 5. Things only you can do

- **Listen:** the music choices marked "song choice by ear" in `REVIEW.md` (Giant Squirrel, Sandworm, Poseidon, Garden 3,
  Library 3, the calm pack, the composed Lava Beast and Poseidon songs), the longer Librarian songs, and any level song you
  doubt. Sounds not loudness-checked: Magma Wyrm and Lava Beast moves, the Sandworm, Mega Unit X, Glitch, the Lava Cave.
- **Playtests:** boss fights in both modes (Standard and Hardcore) and the combo rule; every secret world and the Cursed
  Angel; the Daily Boss; the Standard phase save (reach phase 2, leave by each route, come back: it should resume at
  phase 2).
- **Browser checks nobody has done** (browser tests need your OK; ask Claude to run them): the Atlas and the Zoom slider
  (move it with the Atlas open, then open the Atlas after moving it); the boss column fitting without scrolling in a
  fight at 1366x768; the new Thunderhead umbrella; the Magma Wyrm's new ultimate (Rising Lava and Meteor Shower); the
  hero and boss visible behind every level at several sizes and Zoom settings (the hero is hidden at 1240 px wide and
  below today); a phone playthrough (daily, boss fight, Atlas, a corruption level); the "first 10 minutes as a brand new
  player" run (erase data: intro, mode menu, hero maker, first level); typing lag on big boards; slow page and world
  switching.
- **Decisions waiting on you:** the other 15 boss ultimates (build after you approve the Magma Wyrm), the ordinary boss
  moves review (you pick replacements), and rewards for the mode achievements.
- **Accounts only you can make:** Render, Supabase, Google Cloud, the Gmail App Password, the Anthropic key.
