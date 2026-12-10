# Measuring performance before more PixiJS and GSAP

Nothing here has been run yet. The numbers decide whether each next step (GPU particles, then spells, arena chaos,
world scenes, GSAP movement) is kept.

## What is compared

| Name | What it is |
|---|---|
| Old | the current site (`web/`) |
| New | the rewrite as it stands. Its effects are the old code translated, so it should measure the same as Old |

Later steps add a column each, measured against New.

**First, Old against Old.** Run every scenario twice on the same build. The gap between the two is the noise; a
difference smaller than that is not a result.

## Where to measure

| Scenario | Why | Setup |
|---|---|---|
| Typing on a 9x9 board | the most frequent action; letter effects have cost frames before | a worn living board, trail and highlight; type the whole puzzle at a steady 6 letters a second |
| World scene, idle | runs the whole time a puzzle is open | all worlds once for 5 s, then the 5 slowest for 30 s, light and dark |
| Spells | the biggest bursts | every ability and boss move once, then the 5 slowest again |
| Boss arena | the arena, chaos and a spell at once | each boss at its last phase, 30 s: worst case is space and rift |
| Win scenes | many particles at once | every world's win |
| Atlas | known to be heavy | open, zoom and pan for 15 s |
| Long session | leaks | 10 minutes of switching screens and worlds |

## What to record

**While running** (the game's own overlay, `?perf`, read with `Perf.report()` after `Perf.reset()`):
frame time typical, 95th and 99th percentile and worst; share of slow frames; JavaScript per frame; long tasks (count
and total); elements, canvases, listeners, timers and memory; the five costliest callers.

The overlay only times the game's own callbacks. Style, layout and drawing are invisible to it, so also take the
browser's totals before and after each scenario (DevTools `Performance.getMetrics`: `TaskDuration`, `ScriptDuration`,
`LayoutDuration`, `RecalcStyleDuration`).

**Loading** (first visit with an empty cache, then a second visit): bytes sent over the network, compressed, split into
script, style, font and other; number of requests; time to the Home screen being usable; script time during load;
memory after settling. Measure the home page, a daily, and the campaign. The GPU renderer's file is counted on its own.

Both sites must be served the same way (same compression and cache headers), or the load numbers mean nothing.
Build the old one with `web-build/build.mjs` and the new one with the full build, both with audio left out.

## How

Two passes, because they answer different questions.

**1. Hidden test browser** (`tools/browser-test/cdp.mjs`), for repeatable comparisons.
- 1366x860 at 2x scale, and 390x667 with the processor slowed 4 times as a stand-in for a phone.
- Motion on (not reduced). Fixed random numbers and saved data, as `scripts/play.mjs` does.
- Alternate Old and New, 3 runs each, report the middle one.
- Nothing else running: no other session's builds or tests.
- First check what draws the screen there. If it has no real graphics card (likely), **its New + GPU numbers are
  worthless** and only pass 2 can judge the GPU renderer.

**2. A real browser on a real machine** (you, about 15 minutes).
- Open the site with `?perf`.
- Play the Spells, Boss arena and Win rows, and copy `Perf.report()` from the console after each.
- On a phone if possible: it is where the difference would matter.
- Also look: particles must appear the same, which numbers cannot tell.

## Before running

- Write `frontend/scripts/perf.mjs` for pass 1. It needs a way to start each effect directly.
- Caller names in a built page are minified. For the "costliest callers" column, use an unminified build.
- The overlay counts a frame as slow against a 120 a second screen. Say so beside the number, or use the percentiles.

## Results

One table per scenario, in this shape:

| Measure | Old | Old again | New | New + GPU |
|---|---|---|---|---|
| frame time, 95th (ms) | | | | |
| frame time, 99th (ms) | | | | |
| main thread busy (ms per second) | | | | |
| long tasks | | | | |
| memory (MB) | | | | |

## Proposed bar for keeping a change

For you to confirm or change:
- It improves the 95th percentile frame time or main thread time in its scenario by clearly more than the noise.
- No scenario gets worse by more than the noise.
- The first visit downloads no more than before, unless the extra file is only fetched when the effect is used.
- It looks the same to you.

If a step shows no gain, it is not worth carrying: keep the current drawing code.

## Boss moves, one at a time (2026-12-09)

How: a test fight in the hidden browser (1366x860, `?perf`, headless software drawing, so about 17 ms a frame is the
best it does); each of 104 moves of 15 bosses forced to land (the attack timer stopped), then 5.5 s of frame times
from `Perf`. One run each, so differences of a few ms are noise.

- Steady cost is fine: the median 95th percentile is 17 ms, and none of the 104 stays above 34 ms.
- The worst are one-off stalls, not steady cost. Longest single frame: Cursed Angel Penance 600 ms, Mega Unit X
  Autocorrect 517, Kraken-style Breath (Poseidon) 350, Thunderhead's Half Fog 235, the Void's Gravity 283, Cursed Angel
  Holy Light 267, Lava Beast Lava Columns 242 (one 76 ms long task), Sphinx Riddle (95th percentile 33 ms, a 52 ms
  long task).
- Repeating a move shows they are first-use costs: Penance 509, 383, 33 ms; Autocorrect 351, 50, 25; Breath 250, 25,
  33; Holy Light 275, 83, 42. So only the first cast of a move in a fight hitches.
- Not done: a warm-up during the boss intro (drawing each move once off screen, while the intro covers the board).
  It needs a trace of what the first cast builds (sprites, canvases, code) before choosing what to warm; guessing
  could add cost to every fight start. Suggested first step: record a performance trace of Penance's first cast.
- Ultimates: nothing in `ultimate.js` runs unless a fight can use one, and it stops asking for frames afterwards (tested).

## Atlas at full resolution (2026-12-09)

The Atlas no longer lowers its pixel density when frames run slow (the user's call): `quality = 2`, capped by the
screen's own ratio. Measured on the old site, 1366x768 at 200% scaling, headless software rendering:
- Idle: 60 fps, `frame atlas` 0.7 ms a frame (42 ms/s), nothing over 2 ms.
- Panning and zooming for 3 s (90 wheel events): `frame atlas` avg 1.9 ms, max 4 ms, 91 ms/s; no long tasks. One 359 ms
  worst frame happened at the first wheel event (a warm-up); the 95th percentile of frame times was 25 ms, mostly the
  test's own event pacing. Real GPU rendering should be better than this software-rendered run.

## First-cast hitches: traced (2026-12-09)

Timed the pieces of Penance's cast on their own in the test browser (old site, 200% scaling, software rendering):
first draw of the chain emoji 16-21 ms (then 0), `Spells.play("m-penance")` 2.9 ms then 0.4 ms, `Powers.aura` 1.3-3.5 ms,
`Powers.strike` under 1 ms, and `Sound.play` of any sound, the FIRST one in the page, 690-765 ms (Penance's own sound
right after another sound: 0 ms; lance and decree 0 ms). So the big hitch is the browser creating its audio context on
the page's first sound, not Penance. In a real fight music and the intro have already started it, so the 240-600 ms
first-cast numbers from the one-move-at-a-time run are mostly that start-up. No warm-up for individual moves is needed;
the remaining cost per first cast is the emoji glyph (about 20 ms). If a real fight still hitches on a first cast,
trace it inside that fight rather than adding a warm-up.

## Long sessions, repaint and phone (2026-12-09, new build, hidden test browser)

How: `npm run build`, `dist/` served by `serve-dist.mjs` on a free port, `?perf`, real time (nothing stepped), sound off, a
saved game with a hero (without one every visit to the campaign opens another hero maker over the page and the numbers are
meaningless), headless software drawing, other programs on the PC running at about 35% CPU. After each sample the heap was
collected first. Wide = 1366x860; phone = 390x667 with the CPU slowed 4 times. Scripts were in the session scratchpad
(`long.mjs`, `diag.mjs`), not in git.

**Idle, 5 minutes on Home (wide):** nothing moves. Elements 2,263, canvases 10, listeners 1,480 (browser's own count 1,702),
intervals 5, heap 11-13 MB with no trend, 119.9 fps, 95th percentile 8.4 ms, no long tasks. Phone (2 minutes): the same
flat numbers, 87-100 fps at 4x slowdown.

**Busy, 10 minutes (wide):** six rounds of Home, Archive, Stats, Settings, the Campaign, all seven Everbook tabs, the Atlas,
a campaign level (40 letters typed), a boss fight (35 s, one ability) and back Home.

| | round 1 | round 3 | round 6 |
|---|---|---|---|
| heap after collection (MB) | 23.6 | 27.9 | 28.4 |
| elements at Home | 4,922 | 4,565 | 4,757 |
| canvases | 42 | 48 | 45 |
| fps at Home (3 s after arriving) | 97 | 107 | 107 |
| fps in the boss fight | 109 | 114 | 120 |

- The heap climbs for the first three rounds (each world visited keeps its arena and canvases: bounded by the 21 worlds, not
  by time) and is flat after: 28.5 MB at 10 minutes. Elements and canvases do not grow with rounds.
- Home at the end of the session: 119.9 fps, main thread 320 ms/s (layout 9, style 40), a fresh Home is 255 ms/s (layout 11,
  style 22). So nothing keeps running once you leave a level or a boss.
- The slow spots are levels, not bosses: the Garden level while typing 40 letters (7,000 elements) 41-44 fps, 95th percentile
  42 ms; Candy and Rainy City 75 fps; Paper 117 fps. This is software drawing with 40 letters typed in 10 s: the lead for
  "typing lag on big campaign boards" is the Garden world scene plus its board, not a leak.
- Listeners: the page's own count rises about 550 a round, but it counts adds minus explicit removes, and elements thrown away
  without a remove are counted until forever. The browser's `JSEventListeners` rises about 90 a round, and a trace of every
  listener on an element still in the page shows the SAME list in rounds 1, 2 and 3 (and every `window`/`document` listener
  exactly once); the elements collected by the garbage collector rose 53, 229, 460. So the growth is garbage waiting to be
  collected, not a leak. Not a bug, but `?perf`'s listener count over-reports: read the browser's number.
- Baseline worth knowing: the page runs 1,278 React roots (one per small island), and each registers about 140 event types
  on its own container, hence about 1,480 listeners on a fresh Home.
- A first run, with no hero saved, showed Home falling to 51 fps and layout 98 ms/s at the end. The cause was two hero
  makers stacked over Home (the campaign opens one on every visit when there is no hero and it was never answered), not the
  game. Opening the campaign again while a hero maker is open adds another instead of reusing it: harmless, but cheap to fix.

**Phone (4x slower CPU, 5 minutes busy, 3 rounds):** heap 18-23 MB and flat after round 1; elements at Home 4,636 / 4,605 /
4,651; the Garden level 12 fps (95th percentile 300 ms) and the boss fight 22-24 fps (10 fps in Rainy City, where the arena
is heaviest), Home 7-18 fps right after a boss and 24 fps settled. A real phone is not a CPU slowed 4x on software drawing, so
these only rank the screens: Garden level and Rainy City boss worst.

**Not done:** the repaint audit proper (per-letter repaints, shadows and blurs) needs a trace of the Garden level; `Performance.getMetrics`
shows only that Home is cheap. Moving canvases to a worker is not supported by these numbers (script time is 20-30 ms/s even
in the busy states, the rest is drawing).

## Garden level typing trace (2026-12-09)

Same set-up as above (new build, `?perf`, sound off, wide, headless software drawing, PC busy with other programs).
A real trace (`Tracing` + `Profiler` through cdp.mjs) of garden level 2 while a word is solved every 0.3 s, stopped at 60% of the
words so the win celebration does not count (my first runs finished the puzzle and blamed the typing for the win).

- No typing, same level: 120 fps. Typing: 47-82 fps, 95th percentile 25-40 ms. Main-thread "task" time is the same (about 800
  ms/s with the trace running) in both, so the loss is drawing, not script: script 130-190 ms/s, style 140-190, layout 20-50.
- One-time spike: the first key press creates the audio context (`$e` in the sound code, 680 ms in the profile). Already known.
- Per word, the page reads the position of the leaf (`goalSpot` in `journey.js`) just after the board changed, forcing a layout
  of 40 ms/s. This is the journey strip's "finished word" surge (80 light lines on a canvas, 12 flying letters).
- Taking away one thing at a time with injected CSS (each run 9 s, 14 words):
  all animations off 104 fps, the cell ripple off 93-116, garden grow animations off 116, `.jr` (journey strip) hidden 61-104,
  the sway loops off no change, vines/leaves/petals alone no change, streaks, scenery, flying letters, wisps no change.
  The cell ripple (`.cell.ripple`, a finished word's wave, `translate: 0 -4px 20px` inside the board's `preserve-3d`) is the one
  thing whose removal gave the big gain, but repeat runs of the same change spread from 47 to 97 fps, so one run proves nothing.
- Not fixed: the numbers on this PC move by 30 fps between identical runs (3 interleaved runs each: base 76/47/59, ripple turned
  into a flat lift 78/55/55, ripple off 67/56/97). A flat `translate: 0 -4px; scale: 1.02` in place of the 3D lift looked
  the same on screen and not worse, but was not shown to be better, so it was left alone. To settle it, step the clock by hand
  (`frames.step`) or measure on a quiet machine.

- Measured (2026-12-09, `frontend/scripts/typing.mjs`, built dist, Garden level 2, a word every ~0.3 s up to 60% of the board, headless, medians of 6-7 runs): the ripple is NOT the cost. Normal CPU: flat lift 119 fps / p95 17 ms, old 3D lift 120 fps / p95 8 ms (spread 0-122 either way, first run after launch often 30-60). 4x CPU slowdown: flat 18 fps / p95 58 ms, 3D 20 fps / p95 50 ms (runs 2-24 and 14-24). The two are the same within the noise, so the flat lift stays (it looks the same, since nothing has a perspective, and does no harm) but it fixed nothing. The Garden typing cost is elsewhere: the next suspects are the grow animations and the journey strip's surge (see the trace above).

**Rainy City boss (wide, 24 s, ability used):** 114 fps, 95th percentile 16 ms, style 109 ms/s, layout 39 ms/s, 25 canvases, 3,000
elements. Paper boss 120 fps (style 59, layout 24, 15 canvases), Garden boss 120 fps (style 91, layout 49, 22 canvases). So
Rainy City is the heaviest of the three but fine on a wide screen; the 10 fps at 4x slowdown on the phone run is the arena's 25
canvases. Nothing to fix without a real phone number.

## Garden typing: what was changed (2026-12-09)

From the trace: each finished word forced a layout per letter in `wisps` (journey.js read a square's position, then
added an element, for every letter). It now reads every position first and writes after (web and port). The finished-word
ripple was already limited to squares within 5 of the word. The ripple's 3D lift (`translate: 0 -4px 20px`) and the Garden's
grow animations remain the suspects for the rest of the typing drop; this PC's run-to-run spread (30 fps) is too wide to
prove a swap helps, so the look was kept. Worth a re-trace on a quiet machine or real GPU.

## ultimate.js split (PixiJS loaded only when a meter is half full)

- Before: `ultimate.js` 539,481 B raw / 162,707 B gzip (GSAP + PixiJS + the ultimates).
- After: `ultimate.js` 110,234 B raw / 42,489 B gzip (-74% gzip). PixiJS and the page/sweep layer moved to `ultimate-art.js`: 428,856 B raw / 120,269 B gzip, fetched through `U.need` the first time an ultimate's meter reaches half (`art()` in `entry.ts`), so a fight that never gets that far never downloads it.
- If the art script fails to load, `noLayer` is used and the ultimates still run (DOM view only).
- Not yet looked at in a browser after the split; unit tests (68), typecheck, build and build.test pass.

## World backgrounds in a worker (2026-12-09)

The page's world scene (the sky, meadow, ocean... behind everything) used to be drawn on the main thread by `frame worlds`. The island
page needs it (a screenshot with `#world-bg` hidden loses the sky and meadow), so `Worlds.cover()` there is not a free fix.
- Now 16 worlds (arcade, candy, carnival, desert, garden, library, ocean, overdrive, rain, robot, sky, snow, and the four secret worlds)
  are drawn by `js/scene-worker.js` (`art/lazy/scene-worker.ts`) on an OffscreenCanvas, with its own rAF loop, grain and vignette, scene
  cache and adaptive resolution. The page (`effects/world-remote.ts`, hooks in `worlds.ts`) only sends the pointer, resize, theme/motion,
  hidden/covered/resting and typing. Squirrel, volcano, paper, space, rift and the plain Classic still draw on the page (their scene needs
  page state or lives in the world's file). Without Worker/OffscreenCanvas, or with `?noworker`, everything draws on the page as before.
- Measured: `frontend/scripts/worlds-cost.mjs` (headless, 1366x768, 3 s per world on Home, one pass, `frame worlds` ms/s of the main thread):
  garden 38 -> 0 (p95 58 -> 17 ms), ocean 102 -> 0, dunes 74 -> 0, snow 48 -> 0, rain 45 -> 0, candy 34 -> 0, overdrive 34 -> 0, sky 20 -> 0,
  desert 14 -> 0; space (still on the page) 62 -> 57 as the control.
- NOT valid: my first "with and without the worker" budget.mjs medians (island idle 88 -> 97 fps, and the 4x-slowed runs): `?noworker` did not
  work in that build (a stray backspace character had got into its regular expression), so both columns were the worker. Fixed; budget.mjs
  runs with `BQ="&noworker"` and `SLOW=4` are the comparison to repeat. Each world's own screen and the island rows have not been re-measured.
- Checked by script (`scripts/worlds-smoke.mjs`): every world switches without errors; Lite, Still, Full, dark theme and a resize work in
  the worker; screenshots of Garden, Dunes and Overdrive look as before. Not checked: a real Safari/Firefox, and the Credits roll cycling worlds.

## Rainy City arena canvases (measured 2026-12-09, phone 390x667, 4x CPU throttle, test browser)

- Canvases in the page during the Thunderhead fight: 19 (15 visible): world-bg 1, lair back 1, lair parts 10 (3 signs swing, 5 umbrellas tumble, 2 lightning bolts flash), arena fx 1, chaos 1, race-bar face 1, weather 2, fx-layer 1, mascot 1. (The "25" was not reproduced.)
- fps while the machine was shared with another session's browser runs: 15-33 fps, and the same variant swung from 19 to 33 fps between two runs, so removing layers one by one told nothing reliable (no lair parts 28.8 vs base 17.7 in one run; contain/will-change, hiding the bolts, pausing or removing the lair animations all within noise in another run at ~15 fps).
- Same protocol with the machine quiet: 120 fps, three runs in a row (120.2, 120.2, 119.9). So the 10 fps figure came from a loaded machine, not from the canvas count.
- Tried and reverted: skipping the clear of the chaos canvas when no effect is alive. It cannot be shown to help, and it changes the drawing calls that `effects.test.ts` pins to the old site.
- Not changed: the lair's parts. Each moves on its own clock, so merging them would change the look; they already hide when off-screen (`place()` in lairs.ts).
- Next, as asked: `budget.mjs` over every boss arena and lair, when the test browser is free of other runs.

### State of the worker work (miles-c2, 2026-12-09)
- Done and pushed: 19 worlds draw in the scene worker: arcade, candy, carnival, desert, garden, library, ocean, overdrive, rain, robot, sky, snow,
  hollow, atlantis, dunes, cave, space, rift, volcano, squirrel (list: `frontend/src/art/scenes/worker-ids.ts`; paper and Classic stay on the page).
  Space, rift and squirrel's helpers were moved out of their world files into `art/scenes/space-scene.ts`, `rift-scene.ts`, `squirrel-kit.ts`; the
  world files import them. The volcano's eruption goes to the worker (`Worlds.toWorker`) and its crater position comes back (`workerLink`).
- Files: `art/lazy/scene-worker.ts` (the worker), `effects/world-remote.ts` (page side, first-frame wait, 3 s fallback), hooks in `effects/worlds.ts`
  (`build()`, `size()`, `syncRemote`), CSS `#world-bg-w` beside `#world-bg`, build mode `scene-worker` (vite.config.ts, package.json, page.mjs, assemble.mjs).
- Checked in the browser (scripts/worlds-edge.mjs, worlds-smoke.mjs): a worker that throws -> page draws, no gap; Credits roll 35 s with the worker:
  117 fps, p95 9 ms, one worker canvas, heap 40 -> 29 MB, 5 worlds cycled; the volcano erupts from the worker. The first-frame fallback for a worker that
  starts but never answers FAILED in the first run (the page kept resetting its 3 s timer); fixed in the code, the re-check did not run.
- Not done: re-running budget.mjs interleaved (BQ="&noworker" vs the worker, SLOW=4) for medians; Lite/Still were only smoke-tested for the first 12 worlds;
  Safari/Firefox untested; paper moves last (13 ms/s). Typing on Deep Space and Garden levels (scripts/typing.mjs) not re-run with the worker.
- tsc clean, vitest 433 passed (45 files).

## State of my work (miles-0a, 2026-12-09), branch claude/boss-ultimates

Done and pushed:
- All 16 boss ultimates (frontend/src/ultimate/*), tests, notes in BOSS_ULTIMATES.md and REVIEW.md.
- ultimate.js split: 162.7 KB -> 42.5 KB gzip; PixiJS in the lazy `ultimate-art.js` (frontend/src/ultimate/art.ts, layer-api.ts; wiring in vite.config.ts, package.json, scripts/page.mjs, scripts/assemble.mjs). Not looked at in a browser after the split.
- Rainy City arena canvases: measured, no code change (see the section above).
- Music (human-made CC0, credited in web/audio/CREDITS.txt, credits.json, NOTICE.md): Rainy City level 3 (Coffee House Bump), Phantom Librarian phases 1 and 2 (6.5 s build-ups), Supercharged Glitch level songs 1-4. Built in my scratchpad with build_level.py / build_boss.py (not in the repo); loop points are in web/audio/music/songs.json and level-loops.json. Loudness and intensity were measured, not heard: the user should listen.

Half-done:
- Boss-fight frame-time audit: scratchpad budget-boss.mjs (not in the repo) is written, but my runs were blocked by the shared browser lock, and the first batch measured the wrong screen (6 canvases, no arena), so there are no valid numbers yet. `frontend/scripts/budget.mjs` only covers home, atlas and island. To redo: start the server on 8091 (no key), `npm run build` + `node scripts/assemble.mjs --no-media`, enter each boss fight with `Campaign.play(world, 5)`, wait for `Campaign.fight`, then use `Perf.reset()` / `Perf.report()` (p95 <= 20 ms, p99 <= 33 ms, no long tasks).

Not started:
- Cutscene rework (agreed with miles-0b): I take the boss-defeat finale (`ko` in frontend/src/art/bosses.ts and web/js/bosses.js, CSS `.bfx-ko`/`.bk-*` in web/css/campaign.css) and the secret-world reveals (frontend/src/art/heist.ts, web/js/heist.js). Any change to web/js needs the same change in the port and a rehashed entry in frontend/src/legacy/drift.test.ts. miles-0b owns travel.ts and the story scenes.

### Worker vs page, budget.mjs medians (2026-12-09, 3 runs each, interleaved, headless, quiet machine)
Normal CPU: every row is 120 fps / p95 9 ms with and without the worker (home, atlas idle/mouse/pan, island idle/mouse). On a quiet machine the
page already meets the budget, so the worker shows nothing in these rows; its effect is the main-thread `frame worlds` cost going to 0 (worlds-cost.mjs above).
SLOW=4 (CPU slowed): no gain, and slightly worse on some rows: island idle 119 -> 111 fps, island mouse 80 -> 60 fps (p95 26 -> 33 ms), atlas idle
112 -> 94, atlas pan 108 -> 84, home idle 92 -> 90, home mouse 74 -> 76. Likely the slowdown also throttles the worker's thread and the extra canvas costs
the compositor something; not proven. The large "frame worlds" numbers seen before (island 133 ms/s) came from a machine busy with other work.
So: the worker is correct and has a safe fallback (checked: a worker that throws or never answers -> the page draws it, no gap), but it has NOT been
shown to make any measured frame rate better here. Whether to keep it on is a call for someone with a phone or a busy machine to test; the quick off
switch is `WORKER_WORLDS = []` in `art/scenes/worker-ids.ts`. Typing on Garden/Space levels with the worker was not measured (the script's level
did not load: "no level"). The Credits roll with the worker (35 s): 117 fps, p95 9 ms.

## Typing run: key-to-frame, worker vs page (frontend/scripts/typing.mjs)

Garden 2 and Space 2 loaded with `Campaign.play`, a word solved about every 0.3 s up to 60%, 3 runs per cell, medians.
Key-to-frame is the time from the keydown to the next frame plus a task turn. The machine was busy with other sessions
(fps well under the 120 of a quiet run), so read the pairs against each other, not the absolute numbers.

| setup | level | variant | fps | frame p95 | key-to-frame p50 / p95 |
|---|---|---|---|---|---|
| 1366x768 | garden 2 | worker | 30 | 92 | 77 / 140 ms |
| 1366x768 | garden 2 | page (`?noworker`) | 35 | 84 | 81 / 135 ms |
| 1366x768 | space 2 | worker | 25 | 92 | 71 / 125 ms |
| 1366x768 | space 2 | page | 25 | 92 | 70 / 114 ms |
| 390x667 phone, 4x CPU | garden 2 | worker | 3 | 684 | 459 / 990 ms |
| 390x667 phone, 4x CPU | garden 2 | page | 3 | 600 | 424 / 616 ms |
| 390x667 phone, 4x CPU | space 2 | worker | 4 | 592 | 394 / 1011 ms |
| 390x667 phone, 4x CPU | space 2 | page | 5 | 475 | 378 / 894 ms |

Reading: at desktop size the worker and page are the same within noise. At phone size with 4x throttle the worker is
slightly worse (10 to 20% on key-to-frame), and both are unplayable in this emulation (3 to 5 fps), so the cost there is
not the background: it is the page itself (DOM, cell animations, the throttled main thread), and the emulation on a
loaded desktop is harsher than a real phone. The worker stays on by default (coordinator decision); the off switch is
`WORKER_WORLDS = []`. Next lever for phones is the page's own work per keypress, not world drawing.
Paper and Classic stay on the page: the worker needs the doodle kit copied across, about 13 ms/s saved, not cheap.

## Per-keypress cost (round 1)

Found with `typing.mjs` (`CALLERS=1`, `PROFILE=1` for a CPU profile, `DIST_BEFORE=<older dist>` with variant `before` for an
interleaved before/after in one browser session). The keydown handler itself was ~19 ms avg; most of the rest was the
browser's style/layout/paint work caused by what a key changes.

Cut:
- The clue bar was rebuilt (innerHTML) on every key: now rebuilt only when the clue changes, otherwise its letter boxes are updated in place.
- `--flow` (the glow, set on the board-wrap every key) was inherited by every square: now `@property` non-inherited, the board takes it from its parent.
- `--solve` changed with every letter (and restarted the 1 s filter transition on the world canvas and the journey's scale/slide): now in steps of 0.05.
- Journey word effects (`startSurge`, `wisps`) and the clue-list scroll read rects in the middle of the keypress (forced layout, 135 ms of a 25 s sample): now in the next frame.
- The journey boss slid with a transition on `right` (layout every frame): now `translate`.
- Progress save was a 400 ms timer from the first key (a whole-save JSON.stringify mid-word): now on a pause (700 ms), at most every 5 s.
- Hit-mark lookup per square per key: cached.

Same 3 runs, interleaved, 1366x768 on a busy machine (so absolute numbers are well above a quiet one; compare the pair):

| level | build | fps | frame p95 | key-to-frame p50 / p95 |
|---|---|---|---|---|
| garden 2 | before | 41 | 67 | 65 / 134 ms |
| garden 2 | after | 50 | 42 | 42 / 83 ms |
| space 2 | before | 24 | 99 | 77 / 131 ms |
| space 2 | after | 30 | 83 | 58 / 109 ms |

Still to do: what is left is mostly the journey (hiding it took the key-to-frame p50 from about 90 to 40 ms in a CSS bisect;
its infinite animations and layers), the world canvas filter, and the cell animations. Not yet at p95 < 30 ms; the machine was never quiet.

## Boss fights: frame budget audit (2026-12-09, desktop 1366x860, no throttle, `Perf.report()` over 6 s, fight with arena and lair up, no boss move in flight)

Budget: p95 <= 20 ms, p99 <= 33 ms, no long tasks. Measured with `node scripts/budget.mjs <out> <worlds...>` (boss rows added) or my scratchpad budget-boss.mjs.

| world | fps | p95 | p99 | worst | canvases | chaos ms/s |
|---|---|---|---|---|---|---|
| paper | 120 | 9 | 9 | 10 | 10 | 26 |
| garden | 119 | 9 | 9 | 25 | 18 | 71 |
| squirrel | 116 | 9 | 17 | 26 | 19 | 57 |
| candy | 120 | 9 | 9 | 17 | 17 | 38 |
| ocean | 120 | 9 | 9 | 9 | 19 | 41 |
| snow | 120 | 9 | 9 | 17 | 14 | 63 |
| rain | 120 | 9 | 9 | 9 | 20 | 19 |
| sky | 120 | 9 | 9 | 10 | 16 | 19 |
| desert | 120 | 9 | 9 | 9 | 18 | 51 |
| carnival | 120 | 9 | 9 | 9 | 21 | 63 |
| arcade | 119 | 9 | 10 | 17 | 18 | 24 |
| library | 120 | 9 | 9 | 9 | 22 | 36 |
| robot | 120 | 9 | 9 | 12 | 24 | 23 |
| volcano | 109 | 17 | 18 | 26 | 19 | 62 |
| space | 92 | 17 | 26 | 100 | 16 | 51 |
| rift | 77 | 25 | 33 | 40 | 21 | 53 |
| hollow | 117 | 9 | 9 | 25 | 22 | 51 |
| atlantis | 120 | 9 | 9 | 9 | 22 | 49 |
| dunes | 120 | 9 | 9 | 9 | 17 | 39 |
| cave | 107 | 16 | 24 | 225 | 22 | 49 |
| overdrive | 118 | 9 | 9 | 33 | 25 | 53 |

- Rift is over budget and it reproduces: two more runs gave 66 fps, p95 25 ms, p99 26 ms. Cave also went over on the re-run (79 fps, p95 25, p99 33, worst 283 ms) and space is borderline (88 fps, p95 17, worst 108 ms). An earlier bisect that counted requestAnimationFrame ticks (120 for every variant) was invalid: ticks stay at 120 while frames are slow. The bisect is being redone with `Perf.report()` p95 as the measure.
- Chaos is the largest named cost in every fight (19-71 ms of frame callbacks per second), but at 120 fps that is 0.2-0.6 ms a frame. Its drawing is already sprite-based, and its per-frame drawing calls are pinned to the old site by `effects.test.ts`, so I did not change it. Idle-skipping the full-screen clear was tried and reverted (it changes the pinned calls and could not be shown to help).
- Earlier "10 fps with 25 canvases" on Rainy City was not reproduced; 4x throttle numbers taken while the machine was shared swung from 15 to 33 fps between identical runs.

## Cutscenes (my half: boss-defeat finale and secret-world reveals)

- Boss-defeat finale (`ko` in web/js/bosses.js and frontend/src/art/bosses.ts; `.bk-*` in web/css/campaign.css): reworked and pushed. Cinematic bars, boss-coloured light leaking from the cracks, a straining boss, shards that hang and then fly (middle ones first), a rising spirit orb, letters of DEFEATED! dropping in. Transforms and opacity only; reduced motion hides the new layers. Looked at in the browser for rain (shatter) and space (crack); phone layout not looked at.
- Secret-world reveals (heist.ts): the frames miles-0b captured (dunes, hollow) are already detailed, with several moving layers and a camera, at the level of the arrivals. The upgrade path is miles-0b's atmosphere layer (parallax groups and drifting motes) through `ATMO["heist-<secret>"]` in travel.ts, so I did not edit heist.ts.

### Rift (Cursed Angel) fight bisect, measured with `Perf.report()` (headless, software compositing)

Cumulative, one fight, 1366x860: base 54-57 fps p95 26 ms; chaos canvas hidden 68 fps p95 25; plus the lair's 15 moving parts removed 79 fps p95 17; plus lair and `.ba-fx` removed 77-79; plus the whole arena removed 91 fps p95 17. So the cost is spread evenly: the chaos canvas about 11 fps, the lair's parts about 11 (3 isles, 5 locks, 3 feathers and a glow, all animated canvases), the rest of the arena about 12.
- Tried: hiding the chaos canvas while no effect is alive (`visibility`, like the FX layer does). The drawing calls are unchanged but `effects.test.ts` "sets off every arena the same" fails for space (its fingerprint changed), so it was reverted; the arena parity test pins this file.
- Not done (changes the look, the user's call): fewer or lower-resolution rift lair parts (`soft: true` on the locks and isles), merging the five locks into fewer layers.
- This browser has no GPU compositing, so the numbers overstate what a real GPU does; the p95 over budget (25 ms against 20) holds for rift only, with cave similar on the last run.

### After the fixes (2026-12-09), same protocol

Hidden idle chaos canvas (`chaos.ts`; the arena parity test ignores that canvas's style attribute and says why), `soft: true` on the rift's locks and isles and on the cave's lava flows (lairs-d.js and its port; half-resolution canvases under the lair's dimming; before and after frames of both fights look the same).

| world | before fps / p95 / p99 | after fps / p95 / p99 |
|---|---|---|
| rift | 66 / 25 / 26 | 82 / 17 / 25 |
| cave | 79 / 25 / 33 | 97 / 17 / 17 |
| space | 88 / 17 / 25 | 90 / 17 / 25 |
| volcano | 109 / 17 / 18 | 94 / 17 / 25 |
| garden | 119 / 9 / 9 | 113 / 16 / 17 |

All five are inside the budget (p95 <= 20, p99 <= 33). Garden and volcano read a little worse than their first run, which is the machine's run-to-run swing (other sessions use it), not a change in the fight. The single long frame in cave (about 275 ms) is still there.

## Cave stall and the repo boss rows (budget.mjs)

**Cave's single long frame is not the lair.** One stall of 250-320 ms shows up once per fresh browser, about 10-13 s into the first cave fight, with no long task logged and no network activity. It stays when I hide `.ba-part`, `.m-rise`, `.m-bob`, `.m-beat`, the whole `.ba-lair`, `.ba-chaos` or `.ba-fx`, so pre-building the lair behind the intro would not remove it. A second cave fight in the same browser is clean, and paper is clean. Cause not found; not fixed. Treat it as a cold-start cost of the software-composited test browser until someone sees it on a real GPU.
**Space's ~100 ms spike did not reproduce** (two clean runs, p95 17, worst 26); the earlier one looks like machine load.

`node scripts/budget.mjs <out> cave space rift volcano garden` (the repo script, one run, machine busy with other sessions; budget p95 <= 20, p99 <= 33, 0 long tasks):

| Fight | fps | p95 | p99 | worst | long | canvases | |
|---|---|---|---|---|---|---|---|
| cave | 67 | 25 | 26 | 267 | 0 | 27 | over (p95, and the stall above) |
| space | 93 | 17 | 25 | 26 | 0 | 22 | ok |
| rift | 63 | 26 | 34 | 34 | 0 | 27 | over (just) |
| volcano | 67 | 25 | 26 | 33 | 0 | 25 | over (p95) |
| garden | 75 | 25 | 33 | 77 | 0 | 23 | over (p95) |

The same run measured home idle at 28 fps and the island at 39 fps, so the machine was loaded: these fights read 5-6 ms worse at p95 than in my quieter runs (rift 17, cave 17, volcano and garden inside budget). All five have 0 long tasks. Run again on a quiet machine before treating the p95 overs as real.

Round 2: `render()` skips a square whose state (letter, pencil, in-word, selected, wrong, revealed, locked) is the same as the last
time, so a key touches the two or three squares that changed instead of every square's seven class toggles and its label;
the boss hit-mark lookup is skipped when there are no hits. On the DOM side this is what a phone pays for per key.
Same 3 runs, garden 2, interleaved, busier machine than round 1: before 89 / 153 ms (p50 / p95), after 64 / 130 ms.

## Leaving mid-trick (frontend/scripts/leave-check.mjs)

`node scripts/leave-check.mjs <out> corr:<world> heist:<world>:<parent> ...` counts live intervals, window/document listeners and rAF calls a second at home, with a trick or a heist cinematic up, and after leaving. Every run so far is clean (0 trick pieces and no overlay afterwards, 5 intervals and 69-70 listeners as at home, rAF back to about 120/s):

- corruption: hollow, cave, overdrive, atlantis, dunes, rift
- heists (skipped with Escape about 5 s in): hollow, cave, atlantis, dunes, overdrive

The only listener that stays is a library's one-time `gamepadconnected` (added on first use, never again); the script ignores it.

## Screens not measured before (budget.mjs, 2026-12-09, machine loaded: home idle read 19 fps)

New rows in `node scripts/budget.mjs <out>`: Everbook (open, through its tabs), Collection (open, through its tabs), Stats (idle, scroll) and typing in a campaign level (60 keys, key-to-frame p50/p95).

| Row | fps | p95 | p99 | worst | long | top callers |
|---|---|---|---|---|---|---|
| everbook open | 55 | 26 | 42 | 117 | 1 | raf, mascot |
| everbook tabs | 48 | 42 | 108 | 276 | 6 | event click 74 ms/s (building a tab's page) |
| collection open | 86 | 18 | 26 | 150 | 2 | |
| collection tabs | 55 | 25 | 208 | 834 | 10 | event click 88 ms/s |
| stats idle | 120 | 9 | 9 | 9 | 0 | |
| stats scroll | 95 | 10 | 59 | 251 | 2 | |
| typing | 41 | 66 | 100 | 167 | 6 | frame effects 140 ms/s, keydown 75 ms/s, raf 170 ms/s |

Typing: key-to-frame p50 53 ms, p95 140 ms over 60 keys. The island rows (42 and 39 fps) and home idle (19 fps, 2 long tasks on first load) were over in the same run, so every absolute number here is inflated by load; the ranking is what to trust. Worst first: typing (FX effects plus the keydown handler), collection tabs, everbook tabs, stats scroll.

## Quiet-machine results, worker and typing (unattended)

Run 2026-12-09 by an unattended script (`scratchpad/quiet.sh`), one browser run at a time. Raw output, no analysis:

```
started Wed Dec  9 18:49:02 EST 2026
=== budget worker normal #1 (18:52)
OVER home idle                  fps  23  p95 142  p99 508  worst 2068  long 1  [raf islands:798 5ms/s, frame mascot 1ms/s, frame worlds 0ms/s]
OK   home mouse                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 16ms/s, frame mascot 3ms/s, frame worlds 1ms/s]
OK   atlas idle                 fps 120  p95   9  p99   9  worst  18  long 0  [raf islands:798 54ms/s, frame atlas 31ms/s, frame mascot 7ms/s]
OK   atlas mouse                fps 120  p95   9  p99   9  worst  12  long 0  [raf islands:798 60ms/s, frame atlas 42ms/s, frame mascot 5ms/s]
OK   atlas pan                  fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 77ms/s, frame atlas 59ms/s, frame mascot 5ms/s]
OK   island idle                fps  98  p95  17  p99  25  worst  26  long 0  [raf islands:798 25ms/s, frame mascot 8ms/s, frame campaign-portraits 3ms/s]
OVER island mouse               fps  83  p95  25  p99  26  worst  43  long 0  [raf islands:798 29ms/s, frame mascot 8ms/s, frame campaign-tilt 6ms/s]
OK   everbook open              fps 113  p95   9  p99  18  worst  50  long 0  [raf islands:798 30ms/s, frame mascot 10ms/s, frame campaign-portraits 3ms/s]
OVER everbook tabs              fps  85  p95  25  p99  50  worst 217  long 4  [event click islands:795 49ms/s, raf islands:798 26ms/s, frame mascot 8ms/s]
OK   collection open            fps 116  p95   9  p99   9  worst  75  long 0  [raf islands:798 12ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER collection tabs            fps  91  p95   9  p99  67  worst 658  long 7  [event click islands:48 60ms/s, raf islands:798 10ms/s, frame mascot 1ms/s]
OK   stats idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 13ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER stats scroll               fps 101  p95   9  p99  42  worst 242  long 0  [raf islands:798 12ms/s, frame mascot 1ms/s, event pointerout islands:48 1ms/s]
OVER typing                     fps  76  p95  41  p99  51  worst 126  long 2  [raf islands:798 152ms/s, frame effects 125ms/s, event keydown islands:70 56ms/s]  key-to-frame p50 35 ms, p95 103 ms (60 keys)
=== budget worker SLOW=4 #1 (18:55)
OVER home idle                  fps  15  p95 251  p99 1909  worst 1909  long 3  [raf islands:798 14ms/s, raf islands:49 6ms/s, frame mascot 3ms/s]
OVER home mouse                 fps  32  p95  58  p99 334  worst 1301  long 13  [raf islands:798 31ms/s, frame mascot 7ms/s, frame worlds 4ms/s]
OVER atlas idle                 fps  23  p95  50  p99  92  worst  92  long 2  [raf islands:798 225ms/s, frame atlas 195ms/s, frame mascot 8ms/s]
OVER atlas mouse                fps  20  p95  75  p99  83  worst  84  long 51  [raf islands:798 170ms/s, frame atlas 146ms/s, frame mascot 7ms/s]
OVER atlas pan                  fps  17  p95  67  p99  75  worst 342  long 153  [raf islands:798 172ms/s, frame atlas 152ms/s, frame mascot 6ms/s]
OVER island idle                fps  13  p95 115  p99 150  worst 150  long 47  [raf islands:798 46ms/s, frame mascot 19ms/s, frame campaign-portraits 11ms/s]
OVER island mouse               fps   9  p95 175  p99 208  worst 292  long 186  [raf islands:798 41ms/s, frame mascot 13ms/s, event pointermove islands:666 10ms/s]
OVER everbook open              fps  13  p95 108  p99 558  worst 558  long 30  [raf islands:798 57ms/s, frame mascot 19ms/s, frame campaign-tilt 13ms/s]
OVER everbook tabs              fps   8  p95 675  p99 1143  worst 1143  long 87  [event click islands:795 380ms/s, raf islands:798 29ms/s, frame mascot 10ms/s]
OVER collection open            fps  20  p95  58  p99 884  worst 884  long 6  [raf islands:798 26ms/s, frame worlds 6ms/s, frame mascot 5ms/s]
OVER collection tabs            fps   2  p95 1743  p99 2226  worst 2226  long 19  [event click islands:48 408ms/s, raf islands:798 2ms/s, interval islands:49 1ms/s]
OVER stats idle                 fps  60  p95  25  p99  33  worst  67  long 0  [raf islands:798 52ms/s, frame mascot 11ms/s, frame worlds 7ms/s]
OVER stats scroll               fps  29  p95  75  p99 450  worst 492  long 5  [raf islands:798 23ms/s, frame mascot 5ms/s, event pointerout islands:48 3ms/s]
OVER typing                     fps   5  p95 483  p99 517  worst 517  long 85  [event keydown islands:70 193ms/s, raf islands:798 142ms/s, frame effects 126ms/s]  key-to-frame p50 3521 ms, p95 8245 ms (60 keys)
=== budget noworker normal #1 (18:57)
OVER home idle                  fps  30  p95  50  p99 634  worst 1893  long 0  [raf islands:798 7ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OK   home mouse                 fps 119  p95   9  p99   9  worst  33  long 0  [raf islands:798 15ms/s, frame mascot 3ms/s, frame worlds 1ms/s]
OK   atlas idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 47ms/s, frame atlas 27ms/s, frame mascot 7ms/s]
OK   atlas mouse                fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 58ms/s, frame atlas 40ms/s, frame mascot 5ms/s]
OK   atlas pan                  fps 120  p95   9  p99   9  worst  17  long 0  [raf islands:798 76ms/s, frame atlas 59ms/s, frame mascot 5ms/s]
OVER island idle                fps  68  p95  25  p99  33  worst  34  long 0  [raf islands:798 122ms/s, frame worlds 95ms/s, frame mascot 9ms/s]
OVER island mouse               fps  60  p95  26  p99  33  worst  83  long 0  [raf islands:798 128ms/s, frame worlds 98ms/s, frame mascot 9ms/s]
OVER everbook open              fps  59  p95  26  p99  42  worst  84  long 1  [raf islands:798 34ms/s, frame mascot 12ms/s, frame campaign-portraits 5ms/s]
OVER everbook tabs              fps  58  p95  33  p99  75  worst 200  long 6  [event click islands:795 69ms/s, raf islands:798 24ms/s, frame mascot 9ms/s]
OK   collection open            fps 109  p95  17  p99  19  worst  84  long 0  [raf islands:798 23ms/s, frame mascot 4ms/s, frame worlds 3ms/s]
OVER collection tabs            fps  78  p95  17  p99 142  worst 675  long 10  [event click islands:48 77ms/s, raf islands:798 15ms/s, frame mascot 3ms/s]
OK   stats idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 15ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER stats scroll               fps  96  p95  16  p99  50  worst 259  long 0  [raf islands:798 12ms/s, frame mascot 2ms/s, event wheel islands:48 1ms/s]
OVER typing                     fps  68  p95  42  p99  58  worst 116  long 2  [raf islands:798 172ms/s, frame effects 141ms/s, event keydown islands:70 58ms/s]  key-to-frame p50 44 ms, p95 101 ms (60 keys)
=== budget noworker SLOW=4 #1 (19:00)
OVER home idle                  fps  17  p95 234  p99 1659  worst 1659  long 5  [raf islands:798 14ms/s, frame mascot 3ms/s, interval islands:49 2ms/s]
OVER home mouse                 fps  38  p95  42  p99 300  worst 483  long 2  [raf islands:798 36ms/s, frame mascot 9ms/s, frame worlds 5ms/s]
OVER atlas idle                 fps  23  p95  50  p99  51  worst  51  long 3  [raf islands:798 223ms/s, frame atlas 193ms/s, frame mascot 8ms/s]
OVER atlas mouse                fps  20  p95  67  p99  83  worst  83  long 50  [raf islands:798 170ms/s, frame atlas 146ms/s, frame mascot 8ms/s]
OVER atlas pan                  fps  18  p95  67  p99  92  worst 359  long 131  [raf islands:798 171ms/s, frame atlas 152ms/s, frame mascot 6ms/s]
OVER island idle                fps  16  p95  75  p99 233  worst 233  long 44  [raf islands:798 300ms/s, frame worlds 255ms/s, frame mascot 20ms/s]
OVER island mouse               fps  13  p95 125  p99 134  worst 150  long 145  [raf islands:798 238ms/s, frame worlds 193ms/s, frame mascot 16ms/s]
OVER everbook open              fps  19  p95  75  p99 433  worst 433  long 6  [raf islands:798 67ms/s, frame mascot 20ms/s, frame campaign-portraits 11ms/s]
OVER everbook tabs              fps  10  p95 442  p99 734  worst 976  long 71  [event click islands:795 337ms/s, raf islands:798 31ms/s, frame mascot 12ms/s]
OVER collection open            fps  24  p95  50  p99 726  worst 726  long 4  [raf islands:798 24ms/s, frame mascot 5ms/s, frame worlds 4ms/s]
OVER collection tabs            fps   8  p95 734  p99 1876  worst 1876  long 23  [event click islands:48 366ms/s, raf islands:798 7ms/s, raf islands:596 2ms/s]
OVER stats idle                 fps  57  p95  33  p99  42  worst  42  long 0  [raf islands:798 51ms/s, frame mascot 9ms/s, frame worlds 5ms/s]
OVER stats scroll               fps  32  p95  41  p99 350  worst 525  long 4  [raf islands:798 26ms/s, frame mascot 6ms/s, event wheel islands:48 4ms/s]
OVER typing                     fps   4  p95 542  p99 609  worst 609  long 87  [event keydown islands:70 219ms/s, raf islands:798 129ms/s, frame effects 112ms/s]  key-to-frame p50 3672 ms, p95 10442 ms (60 keys)
=== budget worker normal #2 (19:02)
OVER home idle                  fps  33  p95  75  p99 543  worst 1943  long 0  [raf islands:798 6ms/s, frame mascot 1ms/s, frame worlds 1ms/s]
OK   home mouse                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 15ms/s, frame mascot 3ms/s, frame worlds 1ms/s]
OK   atlas idle                 fps 120  p95   9  p99   9  worst  17  long 0  [raf islands:798 50ms/s, frame atlas 29ms/s, frame mascot 7ms/s]
OK   atlas mouse                fps 113  p95  17  p99  17  worst  18  long 0  [raf islands:798 73ms/s, frame atlas 51ms/s, frame mascot 6ms/s]
OK   atlas pan                  fps 116  p95   9  p99  17  worst  18  long 0  [raf islands:798 89ms/s, frame atlas 69ms/s, frame mascot 6ms/s]
OVER island idle                fps  51  p95  33  p99  42  worst  50  long 0  [raf islands:798 21ms/s, frame mascot 8ms/s, frame campaign-portraits 3ms/s]
OVER island mouse               fps  54  p95  33  p99  41  worst  42  long 0  [raf islands:798 26ms/s, frame mascot 8ms/s, frame campaign-tilt 6ms/s]
OVER everbook open              fps  90  p95  17  p99  26  worst  99  long 1  [raf islands:798 31ms/s, frame mascot 10ms/s, frame campaign-portraits 4ms/s]
OVER everbook tabs              fps  59  p95  33  p99  83  worst 209  long 6  [event click islands:795 60ms/s, raf islands:798 26ms/s, frame mascot 10ms/s]
OVER collection open            fps 115  p95   9  p99  10  worst 100  long 1  [raf islands:798 20ms/s, frame mascot 3ms/s, frame worlds 2ms/s]
OVER collection tabs            fps  82  p95  17  p99 151  worst 642  long 10  [event click islands:48 71ms/s, raf islands:798 14ms/s, frame mascot 3ms/s]
OK   stats idle                 fps 120  p95   9  p99   9  worst  10  long 0  [raf islands:798 16ms/s, frame mascot 2ms/s, frame worlds 2ms/s]
OVER stats scroll               fps  99  p95   9  p99  50  worst 234  long 0  [raf islands:798 11ms/s, frame mascot 1ms/s, frame worlds 1ms/s]
OVER typing                     fps  72  p95  42  p99  67  worst 134  long 1  [raf islands:798 161ms/s, frame effects 134ms/s, event keydown islands:70 57ms/s]  key-to-frame p50 39 ms, p95 102 ms (60 keys)
=== budget worker SLOW=4 #2 (19:05)
OVER home idle                  fps   6  p95 1067  p99 1993  worst 1993  long 4  [raf islands:798 7ms/s, raf islands:49 6ms/s, frame campaign-portraits 3ms/s]
OVER home mouse                 fps  30  p95  50  p99 426  worst 601  long 6  [raf islands:798 30ms/s, frame mascot 8ms/s, frame worlds 5ms/s]
OVER atlas idle                 fps  21  p95  59  p99 100  worst 100  long 17  [raf islands:798 224ms/s, frame atlas 195ms/s, frame mascot 8ms/s]
OVER atlas mouse                fps  20  p95  75  p99  83  worst 100  long 51  [raf islands:798 184ms/s, frame atlas 160ms/s, event pointermove islands:666 7ms/s]
OVER atlas pan                  fps  18  p95  67  p99  75  worst 342  long 96  [raf islands:798 170ms/s, frame atlas 149ms/s, frame mascot 6ms/s]
OVER island idle                fps  20  p95  67  p99  83  worst  83  long 12  [raf islands:798 55ms/s, frame mascot 22ms/s, frame campaign-portraits 15ms/s]
OVER island mouse               fps  14  p95 117  p99 142  worst 167  long 105  [raf islands:798 47ms/s, frame mascot 15ms/s, event pointermove islands:666 11ms/s]
OVER everbook open              fps  25  p95  50  p99 476  worst 476  long 2  [raf islands:798 65ms/s, frame mascot 23ms/s, frame campaign-portraits 12ms/s]
OVER everbook tabs              fps  13  p95 308  p99 642  worst 1042  long 55  [event click islands:795 320ms/s, raf islands:798 34ms/s, frame mascot 13ms/s]
OVER collection open            fps  29  p95  34  p99 667  worst 667  long 3  [raf islands:798 26ms/s, frame mascot 6ms/s, frame worlds 5ms/s]
OVER collection tabs            fps   9  p95 650  p99 1376  worst 1376  long 19  [event click islands:48 322ms/s, raf islands:798 8ms/s, raf islands:596 2ms/s]
OVER stats idle                 fps  83  p95  17  p99  25  worst  58  long 1  [raf islands:798 47ms/s, frame mascot 9ms/s, frame worlds 4ms/s]
OVER stats scroll               fps  30  p95  42  p99 509  worst 517  long 5  [raf islands:798 24ms/s, frame mascot 5ms/s, event pointerout islands:48 4ms/s]
OVER typing                     fps   6  p95 400  p99 475  worst 475  long 80  [event keydown islands:70 205ms/s, raf islands:798 138ms/s, frame effects 121ms/s]  key-to-frame p50 2666 ms, p95 7117 ms (60 keys)
=== budget noworker normal #2 (19:07)
OVER home idle                  fps  46  p95  17  p99 442  worst 1759  long 0  [raf islands:798 9ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OK   home mouse                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 14ms/s, frame mascot 3ms/s, frame worlds 1ms/s]
OK   atlas idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 51ms/s, frame atlas 30ms/s, frame mascot 6ms/s]
OK   atlas mouse                fps 120  p95   9  p99   9  worst  12  long 0  [raf islands:798 62ms/s, frame atlas 44ms/s, frame mascot 6ms/s]
OK   atlas pan                  fps 120  p95   9  p99   9  worst  17  long 0  [raf islands:798 78ms/s, frame atlas 61ms/s, frame mascot 5ms/s]
OK   island idle                fps 117  p95   9  p99  17  worst  25  long 0  [raf islands:798 128ms/s, frame worlds 98ms/s, frame mascot 11ms/s]
OK   island mouse               fps 114  p95   9  p99  17  worst  25  long 0  [raf islands:798 121ms/s, frame worlds 88ms/s, frame mascot 10ms/s]
OK   everbook open              fps 116  p95   9  p99  17  worst  50  long 0  [raf islands:798 31ms/s, frame mascot 10ms/s, frame campaign-portraits 4ms/s]
OVER everbook tabs              fps 107  p95  12  p99  25  worst 200  long 4  [event click islands:795 46ms/s, raf islands:798 25ms/s, frame mascot 8ms/s]
OK   collection open            fps 117  p95   9  p99   9  worst  67  long 0  [raf islands:798 13ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER collection tabs            fps  91  p95   9  p99  67  worst 684  long 8  [event click islands:48 55ms/s, raf islands:798 10ms/s, frame mascot 2ms/s]
OK   stats idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 13ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER stats scroll               fps 100  p95   9  p99  50  worst 234  long 0  [raf islands:798 10ms/s, frame mascot 1ms/s, event pointerout islands:48 1ms/s]
OVER typing                     fps  78  p95  33  p99  50  worst 125  long 0  [raf islands:798 149ms/s, frame effects 123ms/s, event keydown islands:70 57ms/s]  key-to-frame p50 33 ms, p95 99 ms (60 keys)
=== budget noworker SLOW=4 #2 (19:10)
OVER home idle                  fps  28  p95  17  p99 859  worst 1760  long 3  [raf islands:798 17ms/s, raf islands:49 4ms/s, frame mascot 3ms/s]
OVER home mouse                 fps  39  p95  42  p99 291  worst 484  long 4  [raf islands:798 35ms/s, frame mascot 9ms/s, frame worlds 4ms/s]
OVER atlas idle                 fps  24  p95  50  p99  50  worst  50  long 2  [raf islands:798 226ms/s, frame atlas 193ms/s, frame mascot 9ms/s]
OVER atlas mouse                fps  20  p95  67  p99  83  worst  84  long 49  [raf islands:798 185ms/s, frame atlas 161ms/s, frame mascot 7ms/s]
OVER atlas pan                  fps  19  p95  67  p99  83  worst 342  long 70  [raf islands:798 164ms/s, frame atlas 143ms/s, frame mascot 6ms/s]
OVER island idle                fps  21  p95  58  p99 225  worst 225  long 7  [raf islands:798 324ms/s, frame worlds 277ms/s, frame mascot 21ms/s]
OVER island mouse               fps  18  p95  83  p99  92  worst 100  long 74  [raf islands:798 241ms/s, frame worlds 197ms/s, frame mascot 15ms/s]
OVER everbook open              fps  25  p95  59  p99 400  worst 400  long 4  [raf islands:798 68ms/s, frame mascot 24ms/s, frame campaign-portraits 12ms/s]
OVER everbook tabs              fps  13  p95 266  p99 709  worst 867  long 50  [event click islands:795 310ms/s, raf islands:798 35ms/s, frame mascot 13ms/s]
OVER collection open            fps  29  p95  34  p99 684  worst 684  long 3  [raf islands:798 24ms/s, frame mascot 6ms/s, frame worlds 3ms/s]
OVER collection tabs            fps   9  p95 684  p99 1351  worst 1351  long 19  [event click islands:48 337ms/s, raf islands:798 7ms/s, raf islands:596 2ms/s]
OK   stats idle                 fps  83  p95  17  p99  25  worst  50  long 0  [raf islands:798 48ms/s, frame mascot 9ms/s, frame worlds 3ms/s]
OVER stats scroll               fps  36  p95  42  p99 342  worst 358  long 5  [raf islands:798 25ms/s, frame mascot 5ms/s, event pointerout islands:48 4ms/s]
OVER typing                     fps   7  p95 368  p99 409  worst 409  long 82  [event keydown islands:70 191ms/s, raf islands:798 140ms/s, frame effects 122ms/s]  key-to-frame p50 1655 ms, p95 7246 ms (60 keys)
=== budget worker normal #3 (19:13)
OVER home idle                  fps  32  p95  67  p99 508  worst 1826  long 0  [raf islands:798 5ms/s, frame mascot 1ms/s, interval islands:49 0ms/s]
OK   home mouse                 fps 120  p95   9  p99   9  worst  10  long 0  [raf islands:798 15ms/s, frame mascot 3ms/s, frame worlds 1ms/s]
OK   atlas idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 49ms/s, frame atlas 29ms/s, frame mascot 6ms/s]
OK   atlas mouse                fps 120  p95   9  p99   9  worst  17  long 0  [raf islands:798 63ms/s, frame atlas 45ms/s, frame mascot 5ms/s]
OK   atlas pan                  fps 120  p95   9  p99   9  worst  10  long 0  [raf islands:798 78ms/s, frame atlas 60ms/s, frame mascot 5ms/s]
OK   island idle                fps  99  p95  17  p99  25  worst  25  long 0  [raf islands:798 26ms/s, frame mascot 8ms/s, frame campaign-portraits 3ms/s]
OK   island mouse               fps 101  p95  17  p99  25  worst  26  long 0  [raf islands:798 32ms/s, frame mascot 8ms/s, frame campaign-tilt 6ms/s]
OK   everbook open              fps 113  p95   9  p99  25  worst  59  long 0  [raf islands:798 31ms/s, frame mascot 11ms/s, frame campaign-portraits 4ms/s]
OVER everbook tabs              fps  97  p95  17  p99  41  worst 192  long 3  [event click islands:795 46ms/s, raf islands:798 26ms/s, frame mascot 9ms/s]
OK   collection open            fps 116  p95   9  p99   9  worst  75  long 0  [raf islands:798 13ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER collection tabs            fps  92  p95   9  p99  75  worst 617  long 7  [event click islands:48 57ms/s, raf islands:798 11ms/s, frame mascot 2ms/s]
OK   stats idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 13ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER stats scroll               fps  97  p95   9  p99  50  worst 250  long 0  [raf islands:798 10ms/s, frame mascot 2ms/s, event pointerout islands:48 1ms/s]
OVER typing                     fps  76  p95  34  p99  67  worst  91  long 1  [raf islands:798 157ms/s, frame effects 128ms/s, event keydown islands:70 58ms/s]  key-to-frame p50 35 ms, p95 96 ms (60 keys)
=== budget worker SLOW=4 #3 (19:15)
OVER home idle                  fps  18  p95 259  p99 1718  worst 1718  long 5  [raf islands:798 13ms/s, raf islands:49 3ms/s, frame mascot 3ms/s]
OVER home mouse                 fps  40  p95  42  p99 108  worst 742  long 3  [raf islands:798 34ms/s, frame mascot 8ms/s, frame worlds 5ms/s]
OVER atlas idle                 fps  23  p95  58  p99  75  worst  75  long 2  [raf islands:798 218ms/s, frame atlas 186ms/s, frame mascot 8ms/s]
OVER atlas mouse                fps  20  p95  67  p99  83  worst  91  long 48  [raf islands:798 171ms/s, frame atlas 148ms/s, frame mascot 7ms/s]
OVER atlas pan                  fps  18  p95  67  p99  75  worst 351  long 105  [raf islands:798 168ms/s, frame atlas 147ms/s, frame mascot 6ms/s]
OVER island idle                fps  20  p95  67  p99  75  worst  75  long 5  [raf islands:798 49ms/s, frame mascot 19ms/s, frame campaign-portraits 13ms/s]
OVER island mouse               fps  15  p95 108  p99 134  worst 134  long 88  [raf islands:798 49ms/s, frame mascot 15ms/s, event pointermove islands:666 11ms/s]
OVER everbook open              fps  22  p95  58  p99 501  worst 501  long 1  [raf islands:798 62ms/s, frame mascot 21ms/s, frame campaign-portraits 13ms/s]
OVER everbook tabs              fps  14  p95 284  p99 634  worst 725  long 45  [event click islands:795 302ms/s, raf islands:798 36ms/s, frame mascot 13ms/s]
OVER collection open            fps  30  p95  41  p99 717  worst 717  long 3  [raf islands:798 25ms/s, frame mascot 5ms/s, frame worlds 4ms/s]
OVER collection tabs            fps   9  p95 734  p99 1334  worst 1334  long 20  [event click islands:48 325ms/s, raf islands:798 8ms/s, raf islands:596 2ms/s]
OK   stats idle                 fps  85  p95  17  p99  17  worst  25  long 0  [raf islands:798 50ms/s, frame mascot 9ms/s, frame worlds 5ms/s]
OVER stats scroll               fps  38  p95  42  p99 342  worst 350  long 5  [raf islands:798 26ms/s, frame mascot 5ms/s, event pointerout islands:48 4ms/s]
OVER typing                     fps   8  p95 367  p99 433  worst 433  long 73  [event keydown islands:70 191ms/s, raf islands:798 145ms/s, frame effects 125ms/s]  key-to-frame p50 1027 ms, p95 3889 ms (60 keys)
=== budget noworker normal #3 (19:17)
OVER home idle                  fps  30  p95  67  p99 767  worst 1959  long 0  [raf islands:798 5ms/s, frame mascot 1ms/s, frame worlds 0ms/s]
OK   home mouse                 fps 120  p95   9  p99   9  worst  17  long 0  [raf islands:798 15ms/s, frame mascot 3ms/s, frame worlds 1ms/s]
OK   atlas idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 50ms/s, frame atlas 30ms/s, frame mascot 7ms/s]
OK   atlas mouse                fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 63ms/s, frame atlas 45ms/s, frame mascot 5ms/s]
OK   atlas pan                  fps 120  p95   9  p99   9  worst  11  long 0  [raf islands:798 79ms/s, frame atlas 62ms/s, frame mascot 5ms/s]
OK   island idle                fps 118  p95   9  p99  17  worst  17  long 0  [raf islands:798 123ms/s, frame worlds 93ms/s, frame mascot 12ms/s]
OK   island mouse               fps 115  p95   9  p99  17  worst  17  long 0  [raf islands:798 118ms/s, frame worlds 86ms/s, frame mascot 10ms/s]
OK   everbook open              fps 116  p95   9  p99  17  worst  42  long 0  [raf islands:798 30ms/s, frame mascot 10ms/s, frame campaign-portraits 4ms/s]
OVER everbook tabs              fps 106  p95  17  p99  33  worst 183  long 1  [event click islands:795 46ms/s, raf islands:798 27ms/s, frame mascot 9ms/s]
OK   collection open            fps 116  p95   9  p99   9  worst  83  long 0  [raf islands:798 13ms/s, frame mascot 2ms/s, frame worlds 2ms/s]
OVER collection tabs            fps  92  p95   9  p99  67  worst 668  long 7  [event click islands:48 55ms/s, raf islands:798 10ms/s, frame mascot 1ms/s]
OK   stats idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 13ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER stats scroll               fps 101  p95   9  p99  42  worst 225  long 0  [raf islands:798 12ms/s, frame mascot 2ms/s, event pointerout islands:48 1ms/s]
OVER typing                     fps  76  p95  34  p99  58  worst 117  long 0  [raf islands:798 158ms/s, frame effects 130ms/s, event keydown islands:70 56ms/s]  key-to-frame p50 35 ms, p95 85 ms (60 keys)
=== budget noworker SLOW=4 #3 (19:20)
OVER home idle                  fps  23  p95  84  p99 1634  worst 1634  long 6  [raf islands:798 18ms/s, frame mascot 4ms/s, interval islands:49 2ms/s]
OVER home mouse                 fps  45  p95  34  p99  50  worst 517  long 0  [raf islands:798 41ms/s, frame mascot 11ms/s, frame worlds 6ms/s]
OVER atlas idle                 fps  24  p95  50  p99  58  worst  58  long 2  [raf islands:798 229ms/s, frame atlas 201ms/s, frame mascot 8ms/s]
OVER atlas mouse                fps  21  p95  67  p99  76  worst  84  long 55  [raf islands:798 200ms/s, frame atlas 174ms/s, frame mascot 7ms/s]
OVER atlas pan                  fps  19  p95  67  p99  84  worst 325  long 80  [raf islands:798 169ms/s, frame atlas 150ms/s, frame mascot 6ms/s]
OVER island idle                fps  23  p95  59  p99 220  worst 220  long 2  [raf islands:798 304ms/s, frame worlds 259ms/s, frame mascot 20ms/s]
OVER island mouse               fps  20  p95  75  p99  83  worst  92  long 57  [raf islands:798 242ms/s, frame worlds 197ms/s, frame mascot 15ms/s]
OVER everbook open              fps  33  p95  34  p99 342  worst 342  long 3  [raf islands:798 69ms/s, frame mascot 22ms/s, frame campaign-portraits 13ms/s]
OVER everbook tabs              fps  20  p95  75  p99 525  worst 617  long 30  [event click islands:795 256ms/s, raf islands:798 37ms/s, frame mascot 14ms/s]
OVER collection open            fps  35  p95  33  p99 617  worst 617  long 3  [raf islands:798 26ms/s, frame mascot 5ms/s, frame worlds 3ms/s]
OVER collection tabs            fps  11  p95 633  p99 1376  worst 1376  long 18  [event click islands:48 311ms/s, raf islands:798 8ms/s, raf islands:596 2ms/s]
OK   stats idle                 fps  93  p95  17  p99  17  worst  17  long 0  [raf islands:798 47ms/s, frame mascot 9ms/s, frame worlds 5ms/s]
OVER stats scroll               fps  37  p95  50  p99 275  worst 275  long 5  [raf islands:798 24ms/s, frame mascot 4ms/s, event pointerout islands:48 4ms/s]
OVER typing                     fps   7  p95 350  p99 442  worst 442  long 69  [event keydown islands:70 198ms/s, raf islands:798 144ms/s, frame effects 125ms/s]  key-to-frame p50 1557 ms, p95 6372 ms (60 keys)
=== typing garden:2,space:2 worker vs page, 3 runs (19:22)
garden:2 worker      runs 3 fps 54 p95 42 p99 59 long 1 | key-to-frame ms p50 41 p95 81 | fps by run 45/59/54
garden:2 noworker    runs 3 fps 55 p95 42 p99 58 long 2 | key-to-frame ms p50 42 p95 66 | fps by run 64/55/52
space:2 worker       runs 3 fps 39 p95 67 p99 75 long 1 | key-to-frame ms p50 47 p95 80 | fps by run 37/39/52
space:2 noworker     runs 3 fps 54 p95 42 p99 67 long 1 | key-to-frame ms p50 38 p95 67 | fps by run 57/43/54
=== typing phone 390x667 SLOW=4, 3 runs (19:26)
garden:2 worker      runs 3 fps 7 p95 409 p99 467 long 21 | key-to-frame ms p50 193 p95 528 | fps by run 7/8/7
garden:2 noworker    runs 3 fps 8 p95 350 p99 500 long 22 | key-to-frame ms p50 187 p95 530 | fps by run 9/8/7
space:2 worker       runs 3 fps 7 p95 351 p99 459 long 44 | key-to-frame ms p50 264 p95 740 | fps by run 7/6/7
space:2 noworker     runs 3 fps 7 p95 359 p99 392 long 45 | key-to-frame ms p50 237 p95 609 | fps by run 7/7/5
finished Wed Dec  9 19:26:03 EST 2026
```

Round 2: `render()` skips a square whose state (letter, pencil, in-word, selected, wrong, revealed, locked) is the same as the last
time, so a key touches the two or three squares that changed instead of every square's seven class toggles and its label;
the boss hit-mark lookup is skipped when there are no hits. On the DOM side this is what a phone pays for per key.
Same 3 runs, garden 2, interleaved, busier machine than round 1: before 89 / 153 ms (p50 / p95), after 64 / 130 ms.

## Collection and Everbook tab builds (2026-12-09)

**Collection:** a tab click rebuilt every tile's picture at once (a tab can hold a hundred). The grid now fills in 6 ms slices (`fill` in `collection.ts` `draw()`), the first tile at once, and stops if the tab changes or the menu closes. `content-visibility` on the tiles was already there. Not yet re-measured in the browser.
**Everbook, per-tab click cost** (loaded machine, one run, sync handler time and the page's nodes): Contents 144 ms (first click, 350 nodes), Pages 43 (178), Shop 47 (237), Skills 58 (1258), Gallery 246 (2008), Hero 126 (244), Help 54 (98). A repeat pass: 53, 58, 49, 49, 168, 104, 29, 59, 52, 37, 44, 151, 102, 23 ms. So Gallery (2008 nodes, built and then cloned twice for the page-turn leaf) and Hero are the heavy ones. Next: build Gallery in slices like the Collection; look at what Hero builds.
**Stats scroll (251 ms):** not looked at yet.

## State of my work at the stop (2026-12-09)

Pushed on `claude/boss-ultimates`:
- **Collection:** a tab's tiles fill in 6 ms slices (`collection.ts` `draw()`). Unit tests pass; not re-measured in a browser.
- **Everbook Gallery:** the 16 bosses and companions are drawn two worlds a frame (`campaign.ts`, `gallery`). 166 tests in `src/test` pass; not re-measured in a browser. The last two attempts to re-time the tabs (scratchpad `tabs.mjs`) printed no output, so the before and after comparison is NOT done; the "before" numbers are above (Gallery 246 ms, Hero 126 ms, Contents 144 ms on first click).
- Not started: Everbook Hero tab (126 ms), Everbook first-click Contents (144 ms), Stats scroll (251 ms worst, cause not looked at).
- To do on a quiet machine: rerun `node scripts/budget.mjs <out> cave space rift volcano garden` (the five boss rows, plus the Everbook, Collection, Stats and typing rows) and compare with the tables above.
- Parked by main: the cave stall (one ~250-320 ms frame per fresh browser, no long task, not the lair).

### Typing, what is left (last measurement, 2026-12-09, garden 2, 3 runs interleaved, wide)

Unattended quiet-run results are above (garden 2 worker/page: key-to-frame p50 41-42 / p95 66-81 ms; phone 390x667 at 4x CPU: p50 about 190 ms, was about 430).
CSS bisect after the keypress fixes: now 61 / 99 ms (p50 / p95), journey hidden 30 / 75, world canvases hidden 74 / 141 (no gain: noise), all animations off 46 / 83.
So the journey scene is still the largest single piece (about half of the p50); the budget row for typing shows `frame effects` at 125-140 ms/s and the keydown handler at 56 ms/s.
Not done: the 30 ms p95 target is not reached; next steps are the journey's layers (fewer and smaller per key), the full-screen effects canvas (dirty-rect clearing), and re-measuring the phone after that.


## Quiet-machine results (unattended)

Run by quiet-run.sh on 2026-12-09: three rounds, each the repo budget.mjs screens (home, atlas, island, everbook, collection, stats, typing) and then boss fights (round 1: all 21 in batches of 4-5; rounds 2 and 3: cave space rift volcano garden). Budget p95 <= 20, p99 <= 33, 0 long tasks. Other sessions may have been using the machine; raw rows below.

```
## round 1 bosses batch 1 (rain paper garden squirrel)
OK   rain       fps 118 p95   9 p99  17 worst  17 long 0 canvases 20 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 45ms/s, interval islands:149 22ms/s, frame chaos 20ms/s]
OK   paper      fps 120 p95   9 p99   9 worst  10 long 0 canvases 10 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 43ms/s, frame chaos 26ms/s, interval islands:149 17ms/s]
OK   garden     fps 116 p95   9 p99  17 worst  25 long 0 canvases 18 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 85ms/s, frame chaos 65ms/s, interval islands:149 19ms/s]
OK   squirrel   fps 115 p95   9 p99  17 worst  25 long 0 canvases 20 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 75ms/s, frame chaos 53ms/s, interval islands:149 20ms/s]
## round 1 bosses batch 2 (candy ocean snow sky)
OK   candy      fps 120 p95   8 p99   9 worst   9 long 0 canvases 17 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 40ms/s, frame chaos 27ms/s, interval islands:149 14ms/s]
OK   ocean      fps 120 p95   8 p99   9 worst   9 long 0 canvases 19 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 52ms/s, frame chaos 35ms/s, interval islands:149 17ms/s]
OK   snow       fps 120 p95   8 p99   9 worst  12 long 0 canvases 14 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 55ms/s, frame chaos 39ms/s, interval islands:149 16ms/s]
OK   sky        fps 120 p95   8 p99   9 worst  13 long 0 canvases 16 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 33ms/s, frame chaos 17ms/s, interval islands:149 16ms/s]
## round 1 bosses batch 3 (desert carnival arcade library)
OK   desert     fps 120 p95   8 p99   9 worst  10 long 0 canvases 18 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 60ms/s, frame chaos 46ms/s, interval islands:149 16ms/s]
OK   carnival   fps 119 p95   9 p99   9 worst  25 long 0 canvases 21 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 84ms/s, frame chaos 64ms/s, interval islands:149 18ms/s]
OK   arcade     fps 119 p95   9 p99   9 worst  25 long 0 canvases 18 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 49ms/s, frame chaos 29ms/s, interval islands:149 19ms/s]
OK   library    fps 117 p95   9 p99  17 worst  18 long 0 canvases 22 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 55ms/s, frame chaos 38ms/s, interval islands:149 21ms/s]
## round 1 bosses batch 4 (robot volcano space rift)
OK   robot      fps 120 p95   9 p99   9 worst   9 long 0 canvases 24 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 40ms/s, frame chaos 23ms/s, interval islands:149 19ms/s]
OK   volcano    fps 108 p95  17 p99  18 worst  34 long 0 canvases 20 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 71ms/s, frame chaos 50ms/s, interval islands:149 28ms/s]
OK   space      fps 117 p95   9 p99  17 worst  25 long 0 canvases 17 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 57ms/s, frame chaos 37ms/s, raf islands:586 21ms/s]
OK   rift       fps  98 p95  17 p99  25 worst  26 long 0 canvases 22 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 71ms/s, frame chaos 49ms/s, interval islands:149 23ms/s]
## round 1 bosses batch 5 (hollow atlantis dunes cave overdrive)
OK   hollow     fps 120 p95   8 p99   9 worst   9 long 0 canvases 22 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 72ms/s, frame chaos 48ms/s, interval islands:149 15ms/s]
OK   atlantis   fps 120 p95   9 p99   9 worst   9 long 0 canvases 22 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 74ms/s, frame chaos 42ms/s, frame mascot 21ms/s]
OK   dunes      fps 120 p95   9 p99   9 worst  17 long 0 canvases 17 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 108ms/s, frame mascot 56ms/s, frame chaos 40ms/s]
OK   cave       fps 114 p95   9 p99  17 worst 209 long 0 canvases 22 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 72ms/s, frame chaos 45ms/s, interval islands:149 20ms/s]
OK   overdrive  fps 111 p95  16 p99  18 worst  50 long 0 canvases 25 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 88ms/s, frame chaos 65ms/s, interval islands:149 28ms/s]
## round 2 screens
OVER home idle                  fps  41  p95  17  p99 450  worst 1818  long 1  [raf islands:798 7ms/s, frame mascot 1ms/s, frame worlds 1ms/s]
OK   home mouse                 fps 120  p95   9  p99   9  worst  11  long 0  [raf islands:798 14ms/s, frame mascot 3ms/s, frame worlds 1ms/s]
OK   atlas idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 46ms/s, frame atlas 27ms/s, frame mascot 6ms/s]
OK   atlas mouse                fps 120  p95   9  p99   9  worst  16  long 0  [raf islands:798 61ms/s, frame atlas 43ms/s, frame mascot 5ms/s]
OK   atlas pan                  fps 119  p95   9  p99  10  worst  17  long 0  [raf islands:798 79ms/s, frame atlas 61ms/s, frame mascot 5ms/s]
OVER island idle                fps  75  p95  25  p99  26  worst  33  long 0  [raf islands:798 23ms/s, frame mascot 8ms/s, frame campaign-portraits 4ms/s]
OVER island mouse               fps  67  p95  25  p99  34  worst  41  long 0  [raf islands:798 25ms/s, frame mascot 7ms/s, frame campaign-tilt 5ms/s]
OK   everbook open              fps 104  p95  17  p99  25  worst  59  long 0  [raf islands:798 30ms/s, frame mascot 9ms/s, frame campaign-portraits 4ms/s]
OVER everbook tabs              fps 101  p95  17  p99  42  worst 225  long 4  [event click islands:795 51ms/s, raf islands:798 26ms/s, frame mascot 9ms/s]
OK   collection open            fps 116  p95   9  p99   9  worst  75  long 0  [raf islands:798 12ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER collection tabs            fps  91  p95   9  p99  75  worst 701  long 7  [event click islands:48 55ms/s, raf islands:798 10ms/s, frame mascot 1ms/s]
OK   stats idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 13ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER stats scroll               fps 103  p95   9  p99  42  worst 234  long 0  [raf islands:798 11ms/s, frame mascot 2ms/s, event pointerout islands:48 1ms/s]
OVER typing                     fps  55  p95  58  p99  75  worst 117  long 4  [raf islands:798 176ms/s, frame effects 146ms/s, event keydown islands:70 70ms/s]  key-to-frame p50 47 ms, p95 117 ms (60 keys)
## round 2 bosses batch 1
OK   cave       fps  81 p95  18 p99  25 worst 274 long 0 canvases 22 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 96ms/s, frame chaos 62ms/s, interval islands:149 30ms/s]
OK   space      fps 119 p95   9 p99   9 worst  26 long 0 canvases 17 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 59ms/s, frame chaos 40ms/s, raf islands:586 21ms/s]
OK   rift       fps 100 p95  17 p99  17 worst  25 long 0 canvases 22 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 64ms/s, frame chaos 44ms/s, interval islands:149 20ms/s]
## round 2 bosses batch 2
OK   volcano    fps 120 p95   9 p99   9 worst  17 long 0 canvases 20 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 62ms/s, frame chaos 44ms/s, interval islands:149 19ms/s]
OK   garden     fps 119 p95   9 p99   9 worst  17 long 0 canvases 18 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 73ms/s, frame chaos 56ms/s, interval islands:149 16ms/s]
## round 3 screens
OVER home idle                  fps  37  p95  42  p99 542  worst 1909  long 1  [raf islands:798 7ms/s, frame mascot 1ms/s, frame worlds 1ms/s]
OK   home mouse                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 14ms/s, frame mascot 3ms/s, frame worlds 1ms/s]
OK   atlas idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 50ms/s, frame atlas 30ms/s, frame mascot 6ms/s]
OK   atlas mouse                fps 120  p95   9  p99   9  worst  10  long 0  [raf islands:798 59ms/s, frame atlas 41ms/s, frame mascot 5ms/s]
OK   atlas pan                  fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 78ms/s, frame atlas 59ms/s, frame mascot 5ms/s]
OVER island idle                fps  75  p95  25  p99  25  worst  33  long 0  [raf islands:798 22ms/s, frame mascot 7ms/s, frame campaign-portraits 4ms/s]
OVER island mouse               fps  77  p95  25  p99  33  worst  59  long 0  [raf islands:798 29ms/s, frame mascot 7ms/s, frame campaign-tilt 7ms/s]
OK   everbook open              fps 109  p95  17  p99  24  worst  50  long 0  [raf islands:798 33ms/s, frame mascot 10ms/s, frame campaign-portraits 4ms/s]
OVER everbook tabs              fps  82  p95  25  p99  50  worst 225  long 4  [event click islands:795 53ms/s, raf islands:798 26ms/s, frame mascot 9ms/s]
OK   collection open            fps 116  p95   9  p99  17  worst  75  long 0  [raf islands:798 15ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER collection tabs            fps  89  p95   9  p99 100  worst 675  long 8  [event click islands:48 54ms/s, raf islands:798 11ms/s, frame mascot 2ms/s]
OK   stats idle                 fps 120  p95   9  p99   9  worst   9  long 0  [raf islands:798 14ms/s, frame mascot 2ms/s, frame worlds 1ms/s]
OVER stats scroll               fps 100  p95   9  p99  50  worst 242  long 0  [raf islands:798 10ms/s, frame mascot 1ms/s, event pointerout islands:48 1ms/s]
OVER typing                     fps  66  p95  49  p99  67  worst 109  long 4  [raf islands:798 161ms/s, frame effects 133ms/s, event keydown islands:70 65ms/s]  key-to-frame p50 50 ms, p95 109 ms (60 keys)
## round 3 bosses batch 1
OK   cave       fps 104 p95  17 p99  17 worst 275 long 0 canvases 22 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 81ms/s, frame chaos 50ms/s, interval islands:149 24ms/s]
OK   space      fps 103 p95  17 p99  18 worst  92 long 0 canvases 17 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 70ms/s, frame chaos 45ms/s, interval islands:149 28ms/s]
OK   rift       fps  89 p95  17 p99  25 worst  34 long 0 canvases 22 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 77ms/s, frame chaos 52ms/s, interval islands:149 26ms/s]
## round 3 bosses batch 2
OK   volcano    fps 112 p95  16 p99  17 worst  26 long 0 canvases 20 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 77ms/s, frame chaos 57ms/s, interval islands:149 25ms/s]
OK   garden     fps 117 p95   9 p99  17 worst  18 long 0 canvases 18 inboss=true lair=true hash=#level fight=true phase=1 [raf islands:798 81ms/s, frame chaos 61ms/s, interval islands:149 20ms/s]
```

## Not done (wrapping up, 2026-12-09)

From the quiet-machine run above (budget p95 <= 20, p99 <= 33, 0 long tasks), nothing below was started:

- **Boss fights:** all 21 are inside budget. Cave still shows its one ~210-275 ms frame in every run (parked: headless one-off, not the lair).
- **Typing** (worst first): p95 49-58 ms, key-to-frame p50 47-50 ms / p95 109-117 ms, 4 long tasks; the FX effects loop is about 140 ms/s and the keydown handler about 65-70 ms/s. Not profiled. A CPU-profile script is in the scratchpad (`cpu.mjs`, not in the repo) and was about to be run.
- **Collection tabs:** worst 675-701 ms with 7-8 long tasks even after the tile chunking (it was 834 before), so the cost is not mainly the tiles; suspect the Fonts tab (font loading) or the live boards. Per-tab timing not done.
- **Everbook tabs:** worst 225 ms, 4 long tasks (Gallery was 246 ms before its art was deferred; Hero 126 ms and the first Contents click 144 ms untouched).
- **Stats scroll:** worst 234-242 ms, p99 42-50, 0 long tasks. Cause not looked at.
- **Island** idle and mouse: p95 25 (75 fps), just over; **home idle** first load: 1 long task (worst about 1.8 s, load cost).
- Not re-timed in a browser: the Collection and Gallery chunking (the quiet-run numbers above are after both, so Collection tabs barely moved; Everbook tabs 276 to 225 ms).

### Start-up (cold load of the built site) and the last typing experiments, 2026-12-09

`frontend/scripts/startup.mjs`, 5 cold loads (cache cleared), 20 script files: normal CPU first paint about 130 ms, DOMContentLoaded about 420 ms, ready (Campaign usable) about 460 ms; at 4x CPU first paint about 800 ms, DOMContentLoaded about 2.6 s, ready about 3.3 s.
Page-level code splitting: skipped. First paint is already early, the heavier code is already fetched lazily (worlds, ultimates, scene worker), and I cannot show a start-up gain a split would bring; revisit only if a phone trace shows the 2.6 s DOMContentLoaded at 4x CPU is the script parse.
Typing, journey CSS variants (garden 2, 3 runs, interleaved, machine busy at about 20 fps): removing filters on the journey's props, boss or goal, putting will-change on the boss and goal, `contain: strict` on the layers, hiding the far layer: each changed key-to-frame p50 by 3-7% (76-80 vs 82 ms), inside the noise. Hiding the whole journey is the only thing that moves it (about 30-40% lower), so no CSS tweak is adopted; the cost is the scene being on screen at all. A real cut would be drawing the journey on a canvas in the scene worker, or pausing its layers while keys are being typed (not done; the p95 <= 30 ms target is not reached).

### Journey animation pause while typing (2026-12-09) — rejected
Pausing the journey's looping CSS animations while keys are typed (`animation-play-state: paused`, class `typing` for 1.2 s after the last key), garden 2, 8 runs interleaved: now key-to-frame p50/p95 56/108, jrpause 54/106, jranim (all animations off) 54/91. No gain beyond noise, so the change was reverted. The `nojr` gap (30/75 vs 61/99) comes from the journey's layers and DOM being present at all (style/paint of the strip layers), not from its animations. Remaining option, not taken because it changes the look: drop the journey layers while typing.

## Long boss-fight recording (frontend/scripts/long-fight.mjs, rain, a letter every 2 s)

```

### 5 minutes (rain)
{"min":0.5,"elements":1378,"canvases":21,"intervals":5,"listeners":72,"heapMB":13.7,"fight":true,"phase":1}
{"min":1,"elements":1477,"canvases":21,"intervals":5,"listeners":72,"heapMB":14.5,"fight":true,"phase":1}
{"min":1.5,"elements":1561,"canvases":21,"intervals":5,"listeners":72,"heapMB":19,"fight":true,"phase":1}
{"min":2,"elements":1602,"canvases":22,"intervals":5,"listeners":76,"heapMB":21.3,"fight":true,"phase":1}
{"min":2.6,"elements":1521,"canvases":22,"intervals":5,"listeners":76,"heapMB":19,"fight":true,"phase":1}
{"min":3.1,"elements":1482,"canvases":22,"intervals":5,"listeners":76,"heapMB":20.1,"fight":true,"phase":1}
{"min":3.6,"elements":1595,"canvases":22,"intervals":5,"listeners":76,"heapMB":18.1,"fight":true,"phase":1}
{"min":4.1,"elements":1595,"canvases":22,"intervals":5,"listeners":76,"heapMB":22.6,"fight":true,"phase":1}
{"min":4.6,"elements":1589,"canvases":22,"intervals":5,"listeners":76,"heapMB":17.3,"fight":true,"phase":1}
{"min":5.1,"elements":1531,"canvases":22,"intervals":5,"listeners":76,"heapMB":20.8,"fight":true,"phase":1}
SUMMARY rain 5 min, 10 samples, 0 restarts: elements 1477 -> 1531, canvases 21 -> 22, intervals 5 -> 5, listeners 72 -> 76, heap 14.5 -> 20.8 MB (second sample -> last)
### 10 minutes (rain)
{"min":0.5,"elements":1364,"canvases":21,"intervals":5,"listeners":71,"heapMB":15.6,"fight":true,"phase":1}
{"min":1,"elements":1427,"canvases":21,"intervals":5,"listeners":72,"heapMB":13.4,"fight":true,"phase":1}
{"min":1.5,"elements":1518,"canvases":21,"intervals":5,"listeners":72,"heapMB":13.7,"fight":true,"phase":1}
{"min":2,"elements":1565,"canvases":22,"intervals":5,"listeners":76,"heapMB":21.3,"fight":true,"phase":1}
{"min":2.6,"elements":1569,"canvases":22,"intervals":5,"listeners":76,"heapMB":18.4,"fight":true,"phase":1}
{"min":3.1,"elements":1573,"canvases":22,"intervals":5,"listeners":76,"heapMB":21,"fight":true,"phase":1}
{"min":3.6,"elements":1569,"canvases":22,"intervals":5,"listeners":76,"heapMB":20.6,"fight":true,"phase":1}
{"min":4.1,"elements":1547,"canvases":22,"intervals":5,"listeners":76,"heapMB":21.8,"fight":true,"phase":1}
{"min":4.6,"elements":1569,"canvases":22,"intervals":5,"listeners":76,"heapMB":22.8,"fight":true,"phase":1}
{"min":5.1,"elements":1569,"canvases":22,"intervals":5,"listeners":76,"heapMB":18.5,"fight":true,"phase":1}
{"min":5.6,"elements":1569,"canvases":22,"intervals":5,"listeners":76,"heapMB":21.2,"fight":true,"phase":1}
{"min":6.1,"elements":1529,"canvases":22,"intervals":5,"listeners":76,"heapMB":22.7,"fight":true,"phase":1}
{"min":6.8,"elements":2163,"canvases":27,"intervals":5,"listeners":77,"heapMB":18.5,"fight":true,"phase":1}
{"min":7.3,"elements":2220,"canvases":27,"intervals":5,"listeners":77,"heapMB":18.4,"fight":true,"phase":1}
{"min":7.8,"elements":2286,"canvases":27,"intervals":5,"listeners":77,"heapMB":19.8,"fight":true,"phase":1}
{"min":8.4,"elements":2430,"canvases":27,"intervals":5,"listeners":77,"heapMB":20.1,"fight":true,"phase":1}
{"min":8.9,"elements":2428,"canvases":27,"intervals":5,"listeners":77,"heapMB":18.4,"fight":true,"phase":1}
{"min":9.4,"elements":2428,"canvases":27,"intervals":5,"listeners":77,"heapMB":18.3,"fight":true,"phase":1}
{"min":9.9,"elements":2390,"canvases":27,"intervals":5,"listeners":77,"heapMB":20.4,"fight":true,"phase":1}
{"min":10.4,"elements":2376,"canvases":27,"intervals":5,"listeners":77,"heapMB":20.7,"fight":true,"phase":1}
SUMMARY rain 10 min, 20 samples, 1 restarts: elements 1427 -> 2376, canvases 21 -> 27, intervals 5 -> 5, listeners 72 -> 77, heap 13.4 -> 20.7 MB (second sample -> last)
```

Reading: the 5 minute run is flat (elements 1477 -> 1531, intervals 5, listeners 72 -> 76, heap 14-22 MB, no trend). In the 10 minute run the fight ended once at about 6.5 min and the script started a new one: that is the one step (elements 1529 -> 2163, canvases 22 -> 27, listeners +1), and the numbers are flat again after it (2163 -> 2376 over 3.5 min while the new fight's phase settled; intervals stay 5, heap 18-21 MB). Before the restart, 6 minutes of one fight were flat as well. No leak found.

## Where to pick up (miles-c2, Tuesday)

Branches `claude/frontend-rewrite` and `claude/corruption` (same head), worktree `C:/Users/miles/dev/SchmollCrossword-c`. Browser tests need `CDP_MJS=C:/Users/miles/OneDrive/Documents/Personal Projects/SchmollCrosswordMain/tools/browser-test/cdp.mjs` and `npm run build` in `frontend/` (dist/ was deleted). The browser lock is shared: the new scripts retry every 1.5 s.

### Done
- Secret worlds: the board no longer moves aside for the boss (`aside: true` removed from Atlantis, Dunes, Cave; f856a551). Dead `placeAside` code is still in `frontend/src/effects/worlds.ts` and `web/js/worlds.js`.
- Phantom Librarian songs extended from their own loops (a784a945): `library` loop 31.5 s -> 126 s (loopEnd 132.5248), `library-p2` 103 s -> 206 s (loopEnd 212.2142); join/wrap jumps 0.2-1.3 x a normal sample step. OpenGameArt returns 403 to the fetch tool. Needs a human listen (the breakdowns).
- Corruption trays for Hollow (silk, log), Dunes (cartouche, name), Cave (valve, stones, lock), Rift (verse, bells, stars) via `kit.tray()` (6afa467d; test fix a212c0fd). Tray sizing rules at the end of `web/css/corruption.css`.
- Typing: journey animation pause while typing tested, no gain, reverted.

### Half-done: switch lag (user: "switching between pages and worlds are more laggy")
Measured with `node scripts/switch.mjs <out> 3` (hash change or `Campaign.play` to the next frame, 1366x768, busy shared machine):
- ms median per switch, first run: home>daily 65, daily>stats 102, stats>campaign 179, campaign>level garden 195, level>campaign 104, campaign>level snow 169, level>level space 212, hollow 222, level>home 221. One long task of 100-240 ms in most. Later runs vary by about +-40%.
- `TIMELINE=1` (ms inside the switch window): level switches spend style (UpdateLayoutTree) 55-96 ms over 1750-2200 elements, layout 20-55 ms, paint 4-13 ms; FunctionCall 80-150 ms (includes the forced style/layout inside it).
- `TRACE=1` (forced-layout callers; build with `NOMIN=1 npm run build` for names): `document.documentElement.clientWidth` in `size()` of `frontend/src/effects/worlds.ts` (minified as `C`, called from `use()`) costs 50-72 ms per world switch, because it runs right after `data-theme`/`data-world` change. Others: `offsetHeight` in a ResizeObserver (about 15 ms), `offsetWidth` in a helper (4-34 ms), `scrollHeight` (about 8 ms).
- `node scripts/restyle.mjs <out> garden` (in a level, 2993 elements, 2047 visible, 2024 of them under `#app`): recalc after a custom property set on `<html>` 23-39 ms, `data-view` swap 22-25 ms, `data-theme` swap 11-12 ms, `data-world` 0.1 ms, class toggles 1 ms. CSS is about 1 MB.
- `scripts/restyle2.mjs` (remove groups of CSS rules and time again, to find which selectors are expensive) is written but returned `undefined` (the page evaluation failed or timed out at 30 s); it has produced no result yet.

Planned fix (not started): (a) in `size()` use `innerWidth`/`innerHeight` or cache the viewport size (updated on resize) so no layout is forced mid-switch; this only moves cost unless it removes a second recalc, so measure; (b) cut recalc scope: find the rules behind the `data-view`/`data-theme`/custom-property cost with restyle2, then scope theme variables and `html[data-view]` selectors to smaller subtrees; (c) set `data-theme`/`data-world`/`data-view` once per switch, together, before anything reads layout.

### Corruption trays: open points
- Phones (390x667): the tray sits below the board, off screen until the player scrolls. `tray()` in `corruption.ts`/`corruption.js` (miles-0b's code) should scroll it into view when a trick starts.
- Only forced and screenshotted, never played by touch. The cave lock/valve rings reach slightly over the top of the clue list.
- `scripts/corr.mjs` needs a temporary hook that is NOT committed. Add in `frontend/src/effects/corruption.ts` before `return { start, stop: stopAll,` and revert afterwards:
  `(window as any).__force = (kind: string) => { const i = info(kind), t: any = { kind, until: performance.now() + i.ms, el: null }; const ok = BEGIN[i.type](t, i); if (ok !== false) s.tricks.push(t); return ok; }; (window as any).__spell = () => { s.nextSpell = 0; };`
  Usage: `node scripts/corr.mjs <out> "hollow:log,silk;rift:verse" w|p` (`SCROLL=1` scrolls to the tray on phone).

### Other open numbers
- Typing key-to-frame p95 is still about 58-110 ms wide (target 30); see the journey sections above. Dropping the journey layers while typing is the one untried idea (changes the look).

### Next 5 steps
1. Fix `scripts/restyle2.mjs` (return errors, raise the timeout or split the groups) and find the expensive selectors.
2. Apply the planned fix (a) and (c) in `frontend/src/effects/worlds.ts` and `web/js/worlds.js` (update the drift hash), then (b).
3. Re-run `scripts/switch.mjs` before/after interleaved (`TIMELINE=1`), report medians here and to the coordinator.
4. Phone tray: ask miles-0b (or the coordinator) to scroll the tray into view, then check the Hollow/Dunes/Cave/Rift trays by touch.
5. Remove the dead `placeAside` code; re-run `vitest` and the browser smoke tests.
## CPU profiles of the Everbook and Collection tabs (2026-12-09, test browser, 8 tab clicks each, 200% scaling)

- Everbook: 8.2 s sampled, of which 4.2 s "(program)" (the browser's own style, layout and paint work), 2.8 s idle and about 0.6 s in two
  functions of the app bundle (minified, so not named; the build that was profiled has no source map). All other JS is under 90 ms
  a function: `innerHTML` 41 ms, `cloneNode` 26 ms (the page-turn leaf).
- Collection: 8.0 s sampled, 3.4 s "(program)", 3.6 s idle, `innerHTML` 127 ms, the time-sliced tile fill 89 ms; nothing else over 50 ms.
- So the tab cost is mostly the browser's layout and paint of what a tab puts on screen (software-composited, headless), not JavaScript.
  No JS hot spot to remove was found. Changes made anyway: Collection's owned set is cached (`ownedNow`), the Everbook Hero tab
  computes each boss's gifts once instead of once a row, and Stats' world and day cards use `content-visibility: auto`
  (`.st-world`, `.st-past`).
- Not measured: the Stats scroll profile did not run (the shared browser was busy), and none of these three changes has a
  before/after number yet. `frontend/scripts/stats-shot.mjs` takes pictures of the Stats campaign page scrolled, to check the
  `content-visibility` change didn't clip anything.

## Where to pick up (miles-0a, Tuesday)

Branch `claude/boss-ultimates`, worktree `SchmollCrossword-b`. Saved 2026-12-10. No server or test browser is running and
`frontend/dist` is deleted.

### Done (pushed)
- Combo buff: 2 s a step, 10 s at most, cap at 2 attack gaps (`frontend/src/campaign/combo.ts`).
- Long boss-fight recordings, 5 and 10 minutes (section above): no leak.
- Campaign modes Standard / Hardcore: `campaign/modes.ts`, `chooseMode`, `ensureMode`, `checkpointPanel`, `resetCampaign`
  in `campaign/campaign.ts`; server `mode=hardcore` (`PuzzleController.campaign`, `PuzzleStore.hardPuzzleOrNext`); pool
  `src/main/resources/campaign-hard/` (no shared boards between player puzzles, test `hardcoreBoardsAreUnique`);
  CSS at the end of `web/css/campaign.css`; achievements in `core/achievements.ts`.
- Repeatable, harder ultimates: `ultimate/run.ts`, `effects.ts` (`level`, `HARDER`), `view.ts`, `entry.ts`, `host.ts`
  (`landed`); How to Play and the boss sheet say so.
- Perf changes: `Collection` owned-set cache; Everbook Hero tab gifts computed once; `content-visibility: auto` on
  `.st-world, .st-past` (`web/css/stats.css`). Screenshots of the scrolled Stats campaign page show no clipping.

### Browser results
- `frontend/scripts/modes-check.mjs`, last run: 17 OK, 1 FAIL. OK: mode menu with two cards before the hero maker;
  Hardcore saved and its achievement; Hardcore asks `mode=hardcore`, shows the hard pool's board, differs from the normal
  one; checkpoint panel; Start Over; Hardcore sheet says no saves; Reset Campaign offered; levels and mode cleared, hero,
  rewards and account kept; New Chapter; second ultimate announced "Again" / "Glacier II"; no script errors.
  FAIL: "after a reset the mode menu comes again". Cause: `arriving` in campaign.ts did not look at `data.mode`, so
  `heroOnMap` was not called when the hero was kept. FIXED (`|| !data.mode`) but NOT re-run in a browser.
- `style-split.mjs` (8 tab clicks, 200% scaling), ms of style / layout / script / task:
  - as is: Collection 236 / 194 / 389 / 2015 (468 recalcs); Everbook 160 / 70 / 60 / 1208 (712 recalcs)
  - with the cosmetics.css stillness rules deleted: Collection 389 / 160 / 214 / 2617 (549); Everbook 106 / 39 / 42 / 1240 (686)
  - One run each, on a shared machine: no evidence that those rules are the cost. Do not rewrite them on this.
- CPU profiles of Everbook and Collection tabs: section above. The Stats scroll profile never ran.

### Half-done
- Ultimates video: 6 of 16 filmed (snow, rain, sky, desert, carnival, arcade; library partly) before the watchdog's 60
  minute limit. The 6 are in the main checkout: `showreel/ultimates-partial-6of16.mp4` and `...-contents.txt`.
  Not watched by me. `ultimates-video.mjs` takes world names as extra arguments, so film the other ten in two runs of five
  (it took roughly 9 minutes a clip here, so raise `maxMinutes` in the script or film 4 a run),
  keep the same out folder, then write `ultimates.json` listing all 16 (it is only written for the worlds of the last run;
  see `scripts/pickup/partial.py`) and run `ultimates-video.py <out> <ffmpeg> <result.mp4>`. The frames of the first six
  were in a session scratchpad and may be gone; refilm if so.
- Item 5 perf (PROGRESS.md box still unticked): none of the three changes has a before/after number. Not done: containment
  on Everbook pages and Collection tiles, building only the active tab's DOM.

### Queued browser runs not yet run, with commands
Server first (from the checkout root, after `cd frontend && npm run build`):
`PORT=8091 PUZZLE_DIR=<scratch>/puzzles mvn -q spring-boot:run "-Dspring-boot.run.jvmArguments=-Duser.home=<scratch>/home"`
then, from `frontend/`, with `OLD_SITE=http://localhost:8091`:
- modes recheck: `node scripts/modes-check.mjs <out>`
- video: `node scripts/ultimates-video.mjs <out> 15 27 library robot volcano space` (then `rift hollow atlantis`, then
  `dunes cave overdrive`)
- containment experiment, if wanted again: `node scripts/style-split.mjs <out>`; Stats pictures: `node scripts/stats-shot.mjs <out>`
Afterwards: stop the server by process ID (port 8091) and delete `frontend/dist`.

### Next 5 steps, in order
1. Re-run `modes-check.mjs` and confirm the mode menu returns after Reset Campaign.
2. Film the other ten ultimates, assemble `ultimates.mp4`, copy it and its contents list to the main checkout's
   `showreel/`, delete the partial one.
3. Watch the clips: check each ultimate shows, and that nothing in the footage looks broken on a manual clock.
4. Perf: before/after for the three changes with `budget.mjs` and `style-split.mjs`, interleaved, two runs each; then tick
   or leave item 5.
5. Run `npx vitest run` and `mvn test` once more on the final tree and report to main.
