# Moving boss intros, win scenes and the story to GSAP timelines

A plan: nothing here is built yet. The rule of the rewrite still holds, the look and behaviour must not change, except
for the two skip fixes below, which the owner has approved.

## How the scenes are timed today

- Every scene runs inside `FX.cinematic(run)` (`fx.js`). `run(c)` is an async function: `await c.wait(ms)` between
  beats, `c.later(fn, ms)` for something on the side, `c.cleanup(fn)` to take things down.
- A beat is usually a class put on the scene's element (CSS does the moving) plus `FX` and `Sound` calls.
- A click or key (after 250 ms) sets `c.skipped`, resolves every pending wait at once, runs the cleanups, and the
  cinematic resolves with `true`. Callers use that value (`game.ts`: title card, boss finale, win, story).
- Waits are `setTimeout`, so a scene finishes in every motion mode and in a hidden tab.
- Three places wait for sound: the boss intros hold until the song's build-up peaks (`until(lead)`, at most 12 s),
  the phase scene does the same, and the story waits up to 1.5 s for its score to start. The story's score is composed
  to its beats (the title lands 8 s after the tear), so a moved beat means a re-rendered cue.

## The baseline

`frontend/src/test/cinematic-beats.test.ts` records, for the two boss intros, the phase and knock-out scenes and the
four story scenes: every class, shake, flash, burst, ring, sound and animation with its time; the same with motion
Still; and what happens after a skip at 1.2 s. A timeline version of a scene must reproduce its snapshot.

| Scene | Ends (full) | Ends (Still) | Still happens after a skip |
| --- | --- | --- | --- |
| Torn page intro | 5.99 s | 5.34 s | nothing |
| Lights out intro | 6.41 s | 5.90 s | nothing |
| New phase | 3.62 s | 3.62 s | flash, rings, bursts |
| Knock out | 3.35 s | 3.35 s | flash, rings, bursts, sounds |
| Story opening | 17.26 s | 17.26 s | sounds |
| A page won | 5.85 s | 4.55 s | bursts, sounds |
| All pages | 13.70 s | 13.70 s | sounds |
| Epilogue | 19.30 s | 19.30 s | nothing |

(Times are with music off. The win scenes aren't in this sheet yet: `src/test/effects.test.ts` compares them step by
step, and gets the same treatment before the first one moves.)

## The design

**One place makes timelines.** Add `c.timeline()` to `FX.cinematic`. It returns a paused-until-started
`gsap.timeline()` that is killed on skip and torn down with the other cleanups, plus `await c.play(tl)`, which resolves
when the timeline completes or the cinematic is skipped. Callers don't change, and the story (built as a script of its
own) gets timelines through `c`, so GSAP is bundled once.

**Beats become positions.** `await c.wait(850); el.classList.add("strain")` becomes `tl.call(strain, [], 0.85)`.
Every position is the running sum of today's waits.

**Waiting for sound is a pause.** `tl.addPause(label, resume)`: `resume` plays again when the promise settles or the
cap runs out, whichever is first.

**The clock.** GSAP's own ticker uses animation frames, which stop in a hidden tab and slow time down after a hitch
(lag smoothing). Today's scenes keep going. The proposal:
- turn GSAP's ticker off and advance the root timeline from wall time (`performance.now()`), never by counting frames;
- drive it from `U.frames` while the tab is visible, as `REWRITE_PROGRESS.md` asks;
- when the tab is hidden, keep it moving with a plain timer, so a scene can't hang the game on a win.

`U.frames` itself doesn't stop in Lite or Still, so a timeline still completes there; each scene keeps deciding what to
leave out in Still, as now.

**Skipping.** A skip kills the timeline. It must never jump to the end (`progress(1)` would fire every remaining beat).
No sound, burst, ring, flash or shake happens after a skip (see Decided).

**Who moves what.** In phase 1, GSAP only schedules. CSS keeps every transition and keyframe, and the story's two Web
Animations (`flyLeaf`, the scattered pages) stay. Nothing is animated by two systems, and screen comparisons still hold.
Moving the movement itself into GSAP is phase 2 (see Decided).

## Order

0. Skips: silent, and no delayed effect survives one (below). This needs no timelines, so it comes first.
1. `c.timeline()` / `c.play()` and the clock, with tests for: completes, skip, hidden tab, pause and resume, cap.
2. The Classic win (three waits, no stray timers): the proof that the adapter works in the game.
3. The other worlds' wins, one world a commit.
4. The story.
5. The boss intros, phase and knock-out. These are in `src/art/bosses.ts`, which the other session owns: agree who
   does it first.
6. Phase 2, the movement.

## Checking each scene

- Beat sheet: identical in full and Still. The skipped sheets change once, in step 0, to show nothing after the skip;
  from then on they stay identical too.
- `scripts/boss.mjs` steps `requestAnimationFrame` and `performance.now` as well as timers, so a timeline driven this
  way moves in its lockstep fights. Run it for the boss scenes.
- A look in a real browser by a person: tests can't judge whether it feels the same.

## Decided (the owner's answers)

**A skip is silent.** It means "get me to the end". The scene still lands on its final picture and still saves or
awards what it normally would, with no sound or burst on the way. The cause: a skip releases every pending wait at
once, so a scene that doesn't check `c.skipped` runs all its remaining beats together.
- Before changing a scene, list what it saves or awards (and any final class it puts on) and test that a skipped run
  still does each one.
- The same goes into `web/js` while the old site is what ships.

**Delayed effects that survive a skip are bugs, to be fixed.** The project already says anything on a timer that makes
sound or animates must stop when its screen is left. Plain `setTimeout`s in scenes (the story finale and epilogue, the
garden, ocean, squirrel, space and arcade wins among them) become `c.later` first, and timeline beats later.

**GSAP doing the movement: yes, as a later phase (phase 2).**
- One scene at a time, starting with a boss intro or the knock-out.
- Old and new side by side on a demo page, so the owner chooses before anything is replaced.
- Timing kept wherever music is involved: boss intros land on the song's downbeat.

## The first trial: the knock-out

`npm run dev`, then `/demo/ko.html`: the current knock-out and a GSAP one side by side (`frontend/demo/`,
`frontend/src/demo/`). Same beats, sounds, particles and length; the movement is new. It isn't part of the build, and
nothing in the game changes until the owner chooses. In Still motion the new one switches pictures without moving, which
the current one doesn't do.

## Not decided

- Whether `GSAP`'s physics plugin replaces the one-off thrown pieces in some wins. It is not for the particle field.
- The installed GSAP (3.15) already has everything above; no new dependency is needed.

## Decisions per place (2026-12-09)

**Where GSAP is used today** (`grep gsap frontend/src`): `src/ultimate/view.ts` (the boss ultimates: the page's flight,
the title and the dimming, on paused timelines moved by the game's frame clock), and two demo-only files,
`src/demo/koGsap.ts` (the knock-out trial) and `src/demo/ultimate/conductor.ts`. Nothing in the main bundle uses it.

**Cost:** `gsap.min.js` is 73 KB minified, 28 KB gzipped (measured). Each lazy script (`story`, `travel`, `heist`,
`ultimate`) is built on its own as one file with no shared chunk, so every one that imported GSAP would carry its own
28 KB copy; in the main bundle it would be 28 KB more for every first visit. `ultimate.js` (about 157 KB gzipped) already
holds one copy, loaded only when a fight can use an ultimate.

| Place | Decision | Reason |
| --- | --- | --- |
| Boss ultimates | Use (done) | Needs timelines that pause, kill and follow the frame clock; loaded only with ultimates. |
| Boss intros, phase and knock-out scenes (`art/bosses.ts`, main bundle) | Skip for now | Phase 1 only swaps `await c.wait(...)` for timeline positions: about the same code, with +28 KB gzipped for every visitor. `cinematic-beats.test.ts` already pins the timing. Revisit with phase 2 (movement) only if the demo knock-out wins by eye. |
| Win scenes (in the main bundle) | Skip | Same cost, and they move through CSS plus `FX` particles that GSAP wouldn't replace. |
| Story, arrivals, heist reveals (lazy scripts) | Skip | A copy of GSAP in each script, or a shared one that doesn't exist yet. If ever wanted: one lazy `gsap.js` loaded with `U.need` and used as a global by all of them, so the cost is paid once. |
| Thrown pieces / physics plugin | Skip | Adds size, and no scene has been measured as needing it; the particle field is not a fit. |
| Knock-out trial (`koGsap.ts`) | Keep as a demo only | It stays out of the build until the owner chooses it by eye. |

The one thing worth doing first, if this is picked up: skips (step 0 above), because it needs no GSAP at all.
