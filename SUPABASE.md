# Accounts and the database (Supabase)

## What exists

- **Sign in with Google** at `#account`, through Supabase Auth (`frontend/src/features/account/auth.ts`). It is **off**
  until the server has `SUPABASE_URL` and `SUPABASE_ANON_KEY` (`SignInConfig.java`). A secret key put there by mistake
  is refused.
- **Cloud saves** (`features/account/cloud.ts`): while someone is signed in, their progress is saved to their account and
  brought to their other devices.
- [supabase/schema.sql](supabase/schema.sql) makes the tables below and the Delete Account function. Run it in Supabase's
  **SQL Editor**; it is safe to run again after a change. Until the tables exist, saves simply stay in the browser.

## Tables

| Table | One row per | Holds | Who can reach it |
|---|---|---|---|
| `auth.users` (Supabase's own) | account | email, name and picture address from Google | Supabase |
| `profiles` | account | a display name | that player |
| `saves` | account and save part | the same JSON the browser keeps (`schmoll.<name>`) | that player |

Row level security is on for both, so the public key in the browser can only read and write the signed-in player's
own rows.

## How saves are combined

Each part of the progress (scores, campaign, rewards...) is one row. A device remembers what it last agreed on with the
account, so two devices' changes are combined and not overwritten (`merge.ts`): finished puzzles and unlocks are kept
from both, and coins, items and boxes add up what each device earned and spent. A row is only written if it hasn't
changed since it was read (`updated_at`), otherwise it is read and combined again. A copy from another device replaces
this one's only on a quiet screen, never during a puzzle.

Settings, the friends list, Builder drafts and challenges go with the account too (`shared.ts`); zoom, the Performance
settings and the age answer stay on the device.

**Sign Out Everywhere** ends every device's session. A device already signed in keeps its access token until it runs out
(an hour, Supabase's default JWT expiry), so the game says "within about an hour"; change both together.

## Rules

- The browser only ever gets the anon (publishable) key. The secret / `service_role` key, if the server ever needs
  it, is a host environment setting and is never printed or logged.
- Every new table: row level security on, in `schema.sql`, before anything writes to it.
- What's stored is listed in the Privacy Notice (`features/legal/documents.ts`); change both together.
