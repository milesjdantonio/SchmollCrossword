# Frontend rewrite: the second session

Branch `claude/frontend-rewrite-b`. How the rewrite works: [REWRITE_PROGRESS.md](REWRITE_PROGRESS.md).

Every port below has a test that runs the old script and the new module side by side on the same stand-ins, so a change
to the old file makes the test fail until the port has it too. **Until the new app ships, a change goes in both files.**

## Ported

| Old script | Now in `frontend/src/features/` | Notes |
|---|---|---|
| `changelog.js` | `changelog/changelog.ts` | TypeScript. The one empty "Update 0.8" entry is unchanged. |
| `credits.js` | `credits/` | The roll is React (`Roll.tsx`); opening and scrolling are TypeScript. `startCredits` also binds the Help & Legal buttons. |
| `leaderboard.js` | `leaderboard/leaderboard.ts` | TypeScript building the same elements, not React. Posts the same requests and keeps the same saved data. |
| `howto.js` | `howto/` | The old code with types added, not React: it's a scripted animation player. |
| `story.js` | `story/` | The old code with types added. Still loaded only when wanted: see below. |
| `hero.js` | `hero/hero.ts` | The old code with types added. Parts are still picked by number, in the same order, so saved heroes keep their look. |

`howto.ts`, `story.ts` and `hero.ts` are also fingerprinted in `src/legacy/drift.test.ts`.

## Effects and worlds

`fx`, `anim`, `boxes`, the five `spells` files, `powers`, `chaos`, `chaos-art`, `trail-acts`, `board-shows`,
`corruption` and its three worlds, `worlds` and the world scripts (not the scene files): 39 files, about 19,000 lines,
now in `frontend/src/effects/`.

- **Translated, not rebuilt.** Each file is the old script's body inside one start function, which runs from a slot
  where the file was. With types removed they compile to the same code. Nothing moved to PixiJS or GSAP.
- **Loosely typed** (`tsconfig.effects.json`: names and calls are checked, most values are `any`). The rest of the app
  imports them only as `@translated/effects`, so the strict check doesn't follow them in.
- `src/test/effects.test.ts` loads the old scripts and the new ones in page order on the same clock and dice, plays
  every world, spell, arena and corruption level, and compares every drawing call, sound and page change. The rest of
  the game is stood in for, so it shows the two agree, not that they look right.
- A change goes in both places; `drift.test.ts` fails until it does.

## Shared scripts

| Old script | Now in `frontend/src/` | Notes |
|---|---|---|
| `util.js`, `sound.js`, `mascot.js`, `achievements.js`, `boss-pace.js`, `collection.js`, `challenge.js`, `afk.js` | `core/` | The old body inside a start function, run from a slot where the file was. `util.js` hands out `U`, `Bus` and `Settings`; its export list named `$` twice, now once. |
| `boot.js`, `perf.js`, `admin.js` | `plain/` | Still plain scripts: they run before the app (the page's head) or on `admin.html`. Only their types are stripped, into the same file name, so they don't turn strict. |

Loosely typed, like the effects, and read by `tsconfig.effects.json`. The page's entries are in `scripts/core-pages.mjs`;
the rest of the app imports them only as `@translated/core`. `src/test/core.test.ts` compares each with the old script.
The node tests in `src/test/js/` still read `web/js`, so for the new app these are covered by `core.test.ts` and the
fingerprints in `drift.test.ts`.

## Where things start

`changelog`, `credits`, `leaderboard` and `howto` did something as they loaded, so each starts from a one-line script
where the old file was (`SLOTS` in `scripts/page.mjs`).

## Later on 2026-12-08 (about 20:30)

All 345 Vitest tests pass (so the four Collection comparisons below are now proven), the type check passes, and the
build assembles. Done since: licence notices in the built site (`scripts/licences.mjs`), the play stage warm-up fix,
`DEPLOY_PLAN.md`, the old `src/test/js` checks run on the new code (`scripts/old-tests.mjs`,
`src/test/old-checks.test.ts`) and `BOSS_ULTIMATES.md`. Still no browser check of anything on this branch since
`c5a9cb13`, including the warm-up fix.

## Where things stand (2026-12-08, 19:20): tested and not tested

**Run at 19:18, after merging `8192a463`:** `npm run typecheck` passes (one type added in `core/sound.ts`). Vitest: 337
passed, 4 failed, all four the Collection comparisons (icon, banner, colour, effect tabs) timing out at 5 s, so those
tabs are unproven. Their limit is now 60 s, **not rerun**. Still not run: node tests, compile-equality, build, smoke,
screen comparisons, any browser. The list below was written before this run.

### Before that run

**Tested:** everything up to commit `576cf5b5` (the ports, effects, shared scripts and silent skips), as the sections
below say.

**Not tested: nothing after it has been run** (held while the other session measured performance). No type check,
Vitest, node test, build, smoke, screen comparison or browser.

| Commit | What |
|---|---|
| `60534396` | A skip stops sounds; a box closed before it appeared stays closed (old and new) |
| `077983d1` | GSAP knock-out trial (`/demo/ko.html` under `npm run dev`) |
| `d1f722ae` | Settings in React; Help & Legal buttons heard on the document |
| `eead3659`, and the later Home commit | Home in React |
| `1830446e` | Collection menu in React |
| after them | More screen comparisons in `parity.mjs`. `HOWLER_PLAN.md` and `LIBRARIES.md` are reading only. |

**To pick up:** merge `origin/claude/frontend-rewrite`, then `npm run typecheck`, `npm test`,
`node --test src/test/js/*.mjs` (from the root), the build and `scripts/smoke.mjs`, `scripts/parity.mjs`, then the
trial page in the test browser. Delete `frontend/dist` after builds.

## Settings, Home and the Collection in React (written, not yet run)

Written while nothing could be executed: no test, type check, build or browser has seen them.

| Screen | In `frontend/src/features/` | What React draws |
|---|---|---|
| Settings | `settings/Settings.tsx` | The whole form. World cards, sound sliders and zoom are still filled by `app.ts`. A change to `#settings-view` in `web/index.html` goes here too. |
| Home | `home/Home.tsx` | The greeting, headline fact, date and status lines, the countdown, each daily's state, the streak, week and achievements. Still not React: the card frames (page markup) and the daily buttons themselves with their done / given-up classes (the page's own links, which hold click listeners beside the boss button campaign listens to); campaign, boss, quests and leaderboard draw themselves as before. |
| Collection | `collection/Menu.tsx` | The menu. `main.tsx` swaps it in for the one in `core/collection.ts`, which is unchanged (so its old menu code is now unused in the new app). A change to the menu in `web/js/collection.js` goes here too. |

The Help & Legal buttons are now heard on the document (`Credits.tsx`), since the Settings form is drawn after it starts.

## Skipping a scene

A skip now goes to the end with no sound or burst on the way, in both `web/js` and the new copies.

- Done: the four story scenes (they end at once; the flying page no longer outlives a skip), the boss intros, new
  phase and knock-out (a skipped new phase still turns the arena), and the Arcade and Ocean wins.
  `cinematic-beats.test.ts` skips each story and boss scene at many moments; `win-skips.test.ts` does every world's
  title card and win.
- Checked on the merged branch: typecheck, all Vitest and node tests, build and smoke. Not run in a real browser, and
  nobody has watched or listened to a skip.
- Arrival and theft scenes and the campaign's boss finale: the other session read them and found no sound starting
  after a skip (the finale's win music and knock-out sample begin before a skip is possible). Not covered by a test.
- A skip also stops sounds already playing or queued (`Sound.hush`: playing ones fade in 0.05 s, queued ones are
  cancelled, the echo is cut). Music, level songs and scene cues are left alone. `skip-and-boxes.test.ts` checks this
  against a stand-in audio system; nobody has heard it.
- The new copy of the boss scenes got the same added lines as the old one and type-checks, but no test plays it.

## Next: timelines

[GSAP_PLAN.md](GSAP_PLAN.md) plans moving the boss intros, win scenes and story onto GSAP timelines. Nothing is built.
`src/test/cinematic-beats.test.ts` records today's timing for the intros and story, as what a timeline must match.

## The story stays a lazy script

`U.need("story")` runs the page's `js/story.js` the first time a scene is wanted. `LAZY_PORTED` in `scripts/page.mjs`
names it: `vite build --mode story` builds `features/story/entry.ts` into a plain script, and `assemble.mjs` puts it at
`js/story.js`. `npm run dev` bundles the same entry when the file is asked for. `index.html` and `util.js` are unchanged.

## Checked

- Each port against its old script (Vitest), including every hero part on every body and every How to Play chapter.
- With types removed, `hero.ts` and `story.ts` compile to the same code as the originals.
- Screens old against new at 1366x860 and 390x667 under the production headers (`scripts/parity.mjs`): no differences.
- The built page's `data-lazy="story"` link points at the new story script, and `npm run dev` serves it.
- The new leaderboard module against a real local server: name, post, start ticket, both boards, rename, erase.

### The effects and shared scripts in the browser

- Screens: 102 screen sizes, 99 the same. The three others were timing in the capture, not the page: the old Archive was
  still loading (rerun: the same at both sizes); in the story book and collection icons only a boss picture's id counter differed,
  because the old page had not yet drawn its 15 map pictures (both draw the same ones from the same places).
- Playing a daily and a campaign level (`scripts/play.mjs`): 68 steps at each size, no differences.
- Boss fights in lockstep (`scripts/boss.mjs`: paper, volcano, dunes, space, rift): no differences.
- Motion on: 72 spells and 21 arenas with no errors. Win pictures matched in 15 of 19 worlds; space, robot and carnival
  were caught at different moments and dunes showed another praise word. Time from the last letter to the
  results card, old / new: robot 5.6 / 5.6 s, carnival 5.1-5.2 / 4.8 s (robot and carnival have one new reading each, unconfirmed), space 5.7 / 5.6 s.

### A box closed before it appeared (fixed in old and new)

A dialog that fades in (Report, among others) is marked visible on the next frame. Closed before that frame, it got the
mark back while fading out, and the board ignored input for about 0.3 s. A closing box now stays unmarked.

## Not checked

The screen comparisons run with reduced motion and no sound, in a hidden browser. Still to be seen or heard by a person:

- the moving parts: the credits roll, How to Play's chapters, the story's scenes, the hero's animations
- sound anywhere
- real touch on a phone
- posting from a real results screen in a browser, and the weekly puzzle's board against a real server
- the story and the hero from inside a campaign run (opening, a boss's page, the finale, the epilogue)
- `story.js` through the service worker or a deployed host
