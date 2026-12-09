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
4. If the old script did anything as it loaded (listeners, Bus handlers, drawing), add it to `SLOTS` in `page.mjs`, so
   the replacement starts in the same place.
5. Test it, run `npm run build && npm run smoke`.

## Ported

- [x] Daily Archive (`archive.js`)
- [x] Stats, all seven tabs (`stats.js`; the leaderboard tables inside are still drawn by `leaderboard.js`)
- [x] Builder (`maker.js`)
- [x] Account and Friends (`account.js`, `friends.js`)
- [x] FAQ, Privacy Notice and Terms (`legal.js`). **A change to their wording goes in both `web/js/legal.js` and
  `frontend/src/features/legal/documents.ts`** until the new app ships; `Legal.test.tsx` fails if they differ.
- [x] Scoring and streak rules (`score.js` -> `src/game/score.ts`, with a test comparing the two; the server's copy in
  `LeaderboardController.points` still has to change with them)
- [x] Quests and Home's quest card (`quests.js` -> `src/game/quests.ts`; the card still builds its elements the old way,
  not in React). **A new quest goes in both files** until the new app ships; `quests.test.ts` fails until it does.
- [x] Home, Settings, the top bar and its menus, screen switching, the intro and the update notice (`app.js` ->
  `src/app/app.ts`: TypeScript, not yet React). **A change goes in both files** until the new app ships.
- [x] The puzzle screen (`game.js` -> `src/game/game.ts`, types in `src/game/types.ts`): TypeScript, and the board is
  still drawn by hand on purpose (a keystroke only writes what changed). **A change goes in both files**.
- [x] The campaign (`campaign.js` -> `src/campaign/campaign.ts`: the stage, Atlas, Everbook, secret worlds and boss
  fights). Erasing its types gives back the old code exactly. It is **not yet strictly typed**: its own check is
  `tsconfig.translated.json`, and the strict code imports it as `@translated/campaign`. **A change goes in both
  files**. Next for it: split it into modules, then tighten each into the strict check.

- [x] Reward picture animations (`icon-acts.js` -> `src/rewards/icon-acts.ts`, strictly typed).
- [x] Boss art: the lairs (`lairs*.js` -> `src/art/lairs/`), boss icons and banners (`boss-looks.js`), the bosses'
  pictures, intros and arenas (`bosses.js`), companions (`companions.js`, `mate-looks.js`), player icons and banners
  (`cosmetics.js`), the board covers (`cover-art.js`) and the game's icons (`glyphs.js`), all in `src/art/`. Loosely typed like the campaign (`@translated/art`). **A new or changed painting goes in both**.
- [x] The Atlas (`atlas.js`), its list of places (`atlas-map.js`) and the scene behind a campaign level (`journey.js`),
  in `src/art/`. Screens and a play-through match in the test browser; the Atlas has no unit comparison (canvas only),
  and the journey's movement isn't compared by anything (its fingerprint is in the drift test).

These two groups have tests that run the old script beside the port and compare what it draws or says. The tests don't
reach the animations, listeners and fight scenes, so `src/legacy/drift.test.ts` also records a fingerprint of each such
file, as it does for `app.js`, `game.js` and `campaign.js`: it fails when one changes; make the change in the port, then
update the fingerprint there.

- [x] The world backgrounds (`src/art/scenes/`) and the arrival and theft scenes (`travel.ts`, `heist.ts`, each its own
  script fetched when wanted). Their tests run the old scripts beside the ports and compare every frame.

## Still old script

Both sessions' parts are merged and checked. The Atlas's painters (atlas-paint, isle-paint) are typed plain
scripts in `src/plain`, still run as web workers under their old names. All 104 scripts in `web/js` now have a
TypeScript version (many only loosely typed). Not started: GSAP, PixiJS, Howler, performance measurements.
The other session (branch `claude/frontend-rewrite-b`, merged here on 2026-12-08; its notes are in
REWRITE_PROGRESS_B.md) moved FX, spells, powers, chaos, corruption, the world scripts, changelog, credits,
leaderboard, How to Play, story and hero.
Also given to the other session: sound, util, collection, mascot, achievements, challenge, perf, afk, admin, boot, boss-pace.

## The canvas engines, PixiJS and GSAP

Asked for while this was being built: use the new stack's rendering and physics, for performance.

- **Particles on PixiJS (built, on trial).** `frontend/src/rendering/particles/`: `FX` in `web/js/fx.js` still makes and
  moves every particle and runs the shared frame clock; with `?pixi` PixiJS draws them on the GPU instead of the 2D
  canvas (`?pixi=off` to go back; remembered). Off by default **until it has been looked at and timed in a real
  browser**. Rings, flashes, spells and other `FX.add` effects still use the 2D canvas.
- **No second animation clock.** Anything new on PixiJS or GSAP is driven from `U.frames`, so Lite, Still and
  hidden-tab pausing keep working.
- **GSAP physics** (`Physics2DPlugin`, free since GSAP 3.13) suits things thrown once on the page. It is not for the
  particle field: one tween per particle would cost more than the single loop FX already runs.
- Next candidates, after the particle trial: the spell effects' particles, boss arena chaos, world scenes.

## Dependencies

Used: React, Zustand, PixiJS (its own file, only with `?pixi`). Installed for later steps: TanStack Query, Zod, GSAP,
Howler, React Router (the game still routes by `#hash`; the old addresses must keep working).

## Review of the 2026-12-08 cloud run

- Its app covered only daily play and Settings, restyled, and replaced the rest of the game with nothing. Several core
  typing rules were missing and it used the browser's `confirm()`. Removed here (it's at `0e7851d2` if wanted).
- It merged `origin/performance` (shared animation clock, hidden-tab pauses, about 90 commits) into `web/`. **That is
  kept**, but it has never been played in a real browser on this branch.
- Kept: the CI job, the lockfile, and untracking the committed `node_modules` binaries.

## Checked in a browser

`node scripts/parity.mjs <folder> [screen names]` (after `npm run build`, with the game server on 8090) opens the old
site and the new build side by side in the hidden test browser, under the production headers (CSP), at 1366x860 and
390x667, and compares the markup of each moved screen, menu and a few used controls. All of them matched.

`node scripts/play.mjs <folder>` plays an archive daily and a campaign level on both: the same keys, clicks, Check,
Reveal, report, win, share, reload and give-up, comparing the game state, the screen and what's saved after each
step. 68 steps at both sizes, no differences. It does not cover today's daily or the weekly puzzle.

`node scripts/boss.mjs <folder> [worlds]` fights the same boss on both, on a clock the test steps by hand (sound off:
the intro waits on the real audio clock), comparing the fight's numbers and the screen after every second.
`--old-twice` compares the old site with itself, to show whether a difference is the test's own.

## Not verified

Sound, real touch, animation (the comparison runs with reduced motion), a few small pixel differences on the legal
pages and Home's quest card on a phone, `?pixi` under the CSP. Not deployed.

## Where things stand (2026-12-08, about 18:50)

- **Performance measurements** running (plan: PERF_PLAN.md on `claude/frontend-rewrite-b`; script
  `frontend/scripts/perf.mjs`; results in this session's scratchpad `perf/results.jsonl`, read with
  `node scripts/perf.mjs report <folder>`). Desktop first; the phone runs can be done any time with nothing else busy.
- **Early finding:** typing on a big campaign board stalls on the old site and the new one (95th percentile frame
  about 0.1 s, style and layout about 400 ms a second). Next: switch off one suspect at a time (world colour filter,
  `--solve`, journey scene, board glow, 3D board, clue bar), then fix in both `web/` and `frontend/`.
- **Libraries (the user):** remove react-router-dom, @tanstack/react-query, zod, howler, @types/howler and
  user-event (NOTICE.md and TECHSTACK.md too). New ones may be added without asking when they help.
- **`claude/frontend-rewrite-b`:** skip and dialog fixes, GSAP trial, Settings, Home and Collection in React, all
  untested; LIBRARIES.md and HOWLER_PLAN.md. Test, then merge.
- **A third session** tightens types in `src/art` and `src/effects` on `claude/frontend-rewrite-c`, once told to go.

## Results (2026-12-08, 19:15)

- **Desktop measurements** (3 runs each; old site twice for the noise): the new build performs like the old one and
  downloads less on a first visit (about 1.76 MB against 2.13 MB; scripts 956 KB against 1249 KB). Check later: the
  rift boss's style and layout time was higher on the new build in 2 of 3 runs. Phone runs not done yet.
- **PixiJS particles (`?pixi`) show no clear gain**, and cost about 110 KB, a slower first visit, a re-download on
  later visits and more memory. As built, it doesn't meet the plan's bar.
- **Slow typing on big campaign boards** (old and new alike): only removing the journey scene behind the level helps
  every time (95th percentile about 55 to 30 ms). CSS containment, layers, `--solve`, the glow, the filter and the 3D
  board showed nothing beyond the noise. A fix means making the journey scene cheaper to draw (try a canvas).
- **Removed:** react-router-dom, @tanstack/react-query, zod, howler, @types/howler, user-event.

## Review findings (2026-12-08, read only)

- Game, score, app, quests, leaderboard ports: no differences found.
- Before the new build goes live: render.yaml and the Dockerfile/pom.xml still publish `web/`; license notices for
  React, PixiJS, Zustand are incomplete in the built site; do a real-browser pass of the built site (offline reload,
  lazy scenes, workers, Rive win, `?pixi` under the CSP); old tests only guard `web/`; many tiny `slot-*` requests.
- Old bug in both versions (from reading, unconfirmed): game.js's hidden first-open warm-up looks for `play.css`,
  a name served pages don't have (`play-<md5>.css`, or `site.css` in the new build).
- **The user:** "make sure the rewrite was actually worth it". So far the measured gain is a smaller first download.
  Best candidates: redraw the journey scene (slow typing), then GSAP/PixiJS where they visibly improve (boss ultimates).

## Fix before merging `claude/frontend-rewrite-b` (review, read only, unconfirmed)

- **Home overwrites the Archive's chips:** `drawHome` (app.ts about lines 275, 286, 322) selects every `.daily-chip`,
  so after Archive > Home > Archive, solved days read "Play". Select `#home-view .daily-chip`. The old app.js also
  counts those chips in Home's total: fix both.
- **`Sound.hush` (sound.js and sound.ts):** pressing Back during a scene may blip the `nav` sound at full volume;
  treat `start >= now` as not started yet.

## Merged `claude/frontend-rewrite-b` up to c5a9cb13 (2026-12-08, evening)

All browser checks pass on the merged build (play, five boss fights, every screen group). Fixed on the way, old and new
where both had it: Home's script also rewrote the Daily Archive's buttons; a skip in the same instant as a sound could
blip it at full volume; the new Home and Archive showed a plain check mark instead of the game's icon (React text
nodes skip the icon drawing: set such text with `textContent`). Picture-numbering differences are now ignored for
`used-tab` and `scene-travel` too.
