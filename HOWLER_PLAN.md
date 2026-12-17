# Should the game's sound move to Howler?

**Recommendation: don't.** Keep the game's own sound code, typed and split into modules. Howler would replace the
smallest and best-working part of it, and the parts that make the game sound the way it does would still have to be
written by hand around it.

`TECHSTACK.md` names Howler for audio, so following this means changing that line. That's the owner's decision.
Nothing here is built, and nothing was measured by ear.

## What the sound code does today

(`web/js/sound.js`; `frontend/src/core/sound.ts` is the same code.)

| What it does | With Howler 2.2.4 |
|---|---|
| Most effects are made live from oscillators and filtered noise (`tone`, `noise`, each world's own set) | **Can't.** Howler only plays files. This code stays. |
| Recorded effects: loaded once, played with volume, speed and delay | Replaces it. Delay would become a timer, less exact than the audio clock. |
| Boss songs: a build-up, then `[loopStart, loopEnd]` from `songs.json` repeats with no seam | **No public way.** A Howler sprite loops from its own start. "Play the intro, then loop a later part" needs two sprites joined on an end event (a possible gap) or reaching into Howler's private source node. |
| Level songs: the same with `level-loops.json`, and remembering the spot when turned to 0 | Same problem. |
| `buildDone`: boss intros and phase changes land on the song's downbeat, read from the audio clock | Possible with `seek()`, but today's sum uses the context clock, start offset and speed directly. It would need re-checking by ear. |
| Separate buses: master, effects, boss music, level music, each with its own slider | **No groups.** Howler has one global volume and a volume per sound, so every slider change would loop over sounds, or the buses stay hand-built. |
| Volume curve (`Settings.gain`, in decibels, with headroom above 80% on master) | Ours either way. |
| A low-pass and a compressor over everything | Not offered. It would be wired by hand after `Howler.masterGain`. |
| `bossLevel`: each boss move plays quieter than the boss music for a few seconds | Ours either way. |
| An echo send for some synthetic sounds | Not offered. |
| `hush` (a skipped scene stops what's playing or queued) | `Howl.stop()` covers files, not queued synth notes or the echo. |
| `cue`: a scene's soundtrack that starts partway in if the file is late | Possible with `seek()`. |
| Only the last 3 decoded songs are kept (about 50 MB for 2.5 minutes); one level song | `unload()` frees one, so the same bookkeeping stays ours. |
| A song set to 0 isn't downloaded | Ours either way. |
| Sound starts on the first press; suspends with a hidden tab | Howler does the first well. It also suspends itself after 30 s of quiet (`autoSuspend`), which would have to be turned off for the synth sounds. |

## What would be gained

- **Players:** little that's likely to be noticed. Howler has long-tested handling of awkward phones (unlocking audio,
  recovering after an interruption). No such problem is recorded in this project; a report of one would change the
  weighing.
- **Code:** perhaps a few dozen lines of loading and playing. The buses, curve, loops, memory limit, build-up timing,
  synth library and effects chain remain.

## Cost

- **Download:** Howler is 36 KB minified, 9.7 KB gzipped (core only: 27 KB, 8.0 KB), on top of the sound code, which is
  about 10.5 KB gzipped as it is now (unminified).
- Two systems share one audio context, with Howler's lifecycle (suspend, unload, its own cache) to keep from fighting
  ours.
- The old site and the new app would no longer share this code, so every sound change would be made twice and in
  different ways until the old one goes.

## Risks, and what only a human ear can check

Tests can compare what is asked of the audio system, not what comes out. A person would have to listen to:

- every boss song's seam, and each level song's, after several loops
- that the last hit of each boss intro and phase change still lands on the downbeat
- loudness of boss moves against boss music, and of the whole game against today's
- fades (Howler's are straight lines; today's are curved)
- clicks or cut-offs on skip, on leaving a screen and on switching worlds
- the same on an iPhone and an Android phone, including after a call or locking the screen

## If the owner wants Howler anyway

The least harmful order, each step checked by ear before the next:

1. Recorded effects only (`sample`), routed into the existing effects bus.
2. Scene soundtracks (`cue`).
3. Stop there. Leave music and synthesis on the current code.

## Suggested instead

- Change `TECHSTACK.md` to say the game uses the Web Audio API directly, and why.
- Take `howler` and `@types/howler` out of `frontend/package.json`: nothing in `frontend/src` imports them.
- Split `sound.ts` into synthesis, recorded effects, music and settings, with types, keeping its behaviour.
