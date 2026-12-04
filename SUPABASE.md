# Accounts and the database (Supabase)

## What exists now

- **Sign in with Google** at `#account`, through Supabase Auth (`js/account.js`, `vendor/supabase/`).
- It is **off** until the server has `SUPABASE_URL` and `SUPABASE_ANON_KEY` (`SignInConfig.java`; setup steps in
  [REVIEW.md](REVIEW.md)). A secret key put there by mistake is refused.
- Signing in changes nothing else yet: progress is still saved only in the browser.
- [supabase/schema.sql](supabase/schema.sql) creates the tables below and the Delete Account function.

## Tables

| Table | One row per | Holds | Who can reach it |
|---|---|---|---|
| `auth.users` (Supabase's own) | account | email, name and picture address from Google | Supabase |
| `profiles` | account | a display name | that player |
| `saves` | account and save part | the same JSON the browser keeps (`schmoll.<name>`) | that player |

Row level security is on for both, so the public key in the browser can only read and write the signed-in player's
own rows.

## Plan, in order

1. **Cloud saves.** On sign-in, read `saves`; merge with this browser's copy part by part, keeping the best of both
   (the campaign already merges two tabs this way: `mergeCampaign` in campaign.js; daily scores keep the first score
   of each daily; achievements keep every unlock). Write changed parts back a few seconds after they change, and when
   the page is hidden. Offline, keep playing and sync later. Never overwrite a bigger save with an empty one.
2. **Leaderboard names tied to accounts.** The browser sends its Supabase access token with a leaderboard post; the
   Java server checks it (the project's public signing keys) and uses the account id instead of the random player id,
   so one person is one name across devices. The server still works out every score itself.
3. **Moving the leaderboard into the database** (a `daily_scores` table written only by the server with the secret
   key, which stays on the server), so it survives host restarts. Weekly rankings and friend challenges build on it.

## Rules

- The browser only ever gets the anon (publishable) key. The secret / `service_role` key, if the server ever needs
  it, is a host environment setting and is never printed or logged.
- Every new table: row level security on, in `schema.sql`, before anything writes to it.
- What's stored is listed in the Privacy Notice (`js/legal.js`); change both together.
