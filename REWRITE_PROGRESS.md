# Frontend rewrite progress

Branch `claude/frontend-rewrite`. Guide: [TECHSTACK.md](TECHSTACK.md).

## How it works

The rewrite happens **in place**. The new app in `frontend/` serves the whole game from day one: every screen, world,
boss and mode. React/TypeScript then replaces one old script at a time, rendering the **same markup and class names**,
so `web/css` styles it unchanged.

- `frontend/src/main.tsx` puts each rewritten module on `window` under its old name, with the same methods.
- `frontend/scripts/page.mjs` `PORTED` lists the old scripts that are left out of the new page.
- `web/` is still the shipped site (and `render.yaml`/`pom.xml` still point at it). Ported scripts stay in `web/js`
  until the new app is deployed, so a fix to one of those screens **must be made in both places** meanwhile.
- `npm run dev` (in `frontend/`) serves `web/` live with the React parts, `/api` from `localhost:8090`
  (`PORT=8090 mvn spring-boot:run`).
- `npm run build` writes `frontend/dist/` (minified scripts, one stylesheet, content-hashed names).
  `npm run smoke` boots that build in jsdom and visits the screens. `node scripts/assemble.mjs --no-media` skips the
  200 MB of audio for quick checks. Delete `dist/` afterwards: it's inside OneDrive.

### To port the next script

1. Write it under `frontend/src/features/<name>/` (rules in a plain `.ts`, drawing in `.tsx`).
2. Declare what it calls in `src/legacy/globals.d.ts`.
3. Add the file to `PORTED` and the `window` name to `main.tsx`.
4. Test it, run `npm run build && npm run smoke`.

## Ported

- [x] Daily Archive (`archive.js`)
- [x] Stats, all seven tabs (`stats.js`; the leaderboard tables inside are still drawn by `leaderboard.js`)
- [x] Builder (`maker.js`)

## Still old script

Legal, changelog, credits, friends, account, leaderboard; Home, Settings and the top bar
(`app.js`); the puzzle screen (`game.js`); the campaign and everything in it; the worlds and effects.

The canvas engines (worlds, FX, spells, bosses, atlas) are deliberately last: they were just tuned on a shared frame
clock, and moving them to PixiJS/GSAP risks the look for no measured gain yet.

## Dependencies

Used: React, Zustand. Installed for later steps and not bundled until imported: TanStack Query, Zod, GSAP, PixiJS,
Howler, React Router (the game still routes by `#hash`; the old addresses must keep working).

## Review of the 2026-12-08 cloud run

- Its app covered only daily play and Settings, restyled, and replaced the rest of the game with nothing. Several core
  typing rules were missing and it used the browser's `confirm()`. Removed here (it's at `0e7851d2` if wanted).
- It merged `origin/performance` (shared animation clock, hidden-tab pauses, about 90 commits) into `web/`. **That is
  kept**, but it has never been played in a real browser on this branch.
- Kept: the CI job, the lockfile, and untracking the committed `node_modules` binaries.

## Not verified

No browser has run this build (jsdom only): looks, layout, canvas, sound and touch are unchecked. Not deployed; the
production headers (CSP) haven't been exercised against it.
