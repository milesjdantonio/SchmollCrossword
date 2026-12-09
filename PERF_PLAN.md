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
