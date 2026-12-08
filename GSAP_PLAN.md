# Moving boss intros, win scenes and the story to GSAP timelines

A plan only: nothing here is built. The rule of the rewrite still holds: the look and behaviour must not change.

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
Where the table shows something still firing after a skip today, the scene runs those beats itself after
`c.play` returns, so the behaviour stays.

**Who moves what.** In phase 1, GSAP only schedules. CSS keeps every transition and keyframe, and the story's two Web
Animations (`flyLeaf`, the scattered pages) stay. Nothing is animated by two systems, and screen comparisons still hold.
Moving movement itself into GSAP is a separate phase that would need the owner's approval, since it can change the look.

## Order

1. `c.timeline()` / `c.play()` and the clock, with tests for: completes, skip, hidden tab, pause and resume, cap.
2. The Classic win (three waits, no stray timers): the proof that the adapter works in the game.
3. The other worlds' wins, one world a commit.
4. The story.
5. The boss intros, phase and knock-out. These are in `src/art/bosses.ts`, which the other session owns: agree who
   does it first.

## Checking each scene

- Beat sheet: identical in full, Still and skipped.
- `scripts/boss.mjs` steps `requestAnimationFrame` and `performance.now` as well as timers, so a timeline driven this
  way moves in its lockstep fights. Run it for the boss scenes.
- A look in a real browser by a person: tests can't judge whether it feels the same.

## Questions for the owner (nothing changes without an answer)

- Some scenes still fire sounds and bursts after a skip (table above). Keep that, or make a skip silent everywhere?
- Win scenes and the story finale use plain `setTimeout`s that a skip doesn't cancel (for example garden, ocean,
  squirrel, space and arcade wins). A timeline would cancel them. Keep or fix?
- Is a movement phase (GSAP animating transforms instead of CSS) wanted at all?

## Not decided

- Whether `GSAP`'s physics plugin replaces the one-off thrown pieces in some wins. It is not for the particle field.
- The installed GSAP (3.15) already has everything above; no new dependency is needed.
