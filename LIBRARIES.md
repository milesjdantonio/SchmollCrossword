# The libraries: which to keep, remove or add

Checked on 2026-12-08 by reading the code. Nothing was run, installed or timed.

## In short

| Library | Used today | Do |
|---|---|---|
| Rive runtime (`web/vendor/rive`) | Yes: the win pieces | **Keep.** The heaviest download here; check it's only fetched when wanted. |
| Motion (`web/vendor/motion`) | Yes: 11 worlds | **Keep for now.** Overlaps GSAP: pick one in the end. |
| Supabase (`web/vendor/supabase`) | Yes: sign-in, loaded only when needed | **Keep.** |
| React, React DOM | Yes | **Keep.** |
| Zustand | Yes: 5 screens | **Keep.** |
| GSAP | Only the knock-out demo page | **Decide after the trial.** Adopt, or remove. |
| PixiJS | Only particles, only with `?pixi` | **Decide after timing it.** Adopt, or remove. |
| React Router | No | **Remove.** |
| TanStack Query | No | **Remove.** |
| Zod | No | **Remove.** |
| Howler | No | **Remove** (agreed). |
| Vite, plugin-react, esbuild, TypeScript | Yes (build) | **Keep.** |
| Vitest, jsdom, Testing Library (react, jest-dom) | Yes (tests) | **Keep.** |
| `@testing-library/user-event` | No | **Remove**, unless tests are about to use it. |
| Playwright (named in `TECHSTACK.md`, not installed) | No | **Later**, for iPhone and Firefox checks. |
| Anything new | | **None now.** |

**For animation and graphics:** what players see today is the game's own canvas, SVG and CSS, plus Rive and Motion.
GSAP and PixiJS are installed but do nothing for players yet.

## Animation and graphics

### Rive: keep
- **Where:** `Anim.play` / `Anim.warm` (`anim.js`), called by `game.js` and the world scripts; 16 `web/rive/*.riv`.
- **For the game:** plays each world's drawn win piece. The pieces are made in code (`tools/rive`).
- **Download:** `rive.js` 150 KB and `rive.wasm` 912 KB gzipped (measured), plus 10–208 KB a piece. By far the largest
  library cost in the game.
- **Licence:** MIT.
- **Worth checking:** when the 1 MB is fetched on a slow phone, and that it never delays the first screen. Not checked
  here.

### Motion: keep for now
- **Where:** `Anim.motion()` in 11 world scripts.
- **Download:** 59 KB gzipped (measured), fetched when wanted.
- **Licence:** MIT.
- **Overlap:** it does the same job as GSAP (moving page elements). Shipping both is paying twice. If GSAP wins the
  trial, move these 11 uses over and drop Motion; if it doesn't, drop GSAP.

### GSAP: decide after the trial
- **Where:** only `frontend/src/demo/koGsap.ts`, which isn't part of the build. Players download nothing.
- **For the game:** timelines for long scenes (boss intros, knock-out, wins, story): beats in one place, killed cleanly
  on skip. See `GSAP_PLAN.md`. It doesn't make anything faster by itself.
- **Download if adopted:** core 28 KB gzipped (measured).
- **Licence:** not open source. GreenSock's "standard no-charge" licence (`gsap.com/standard-license`); `NOTICE.md`
  says it allows free projects like this one. **Not verified offline.** My understanding is that since 2025 it is free
  for commercial use too, plugins included, and forbids use in tools that compete with Webflow's animation builder.
  Read the page before shipping it. The game's MIT licence doesn't cover GSAP; keep its copyright header.

### PixiJS: decide after timing it
- **Where:** `rendering/particles/renderer.ts`, behind `?pixi`, off by default.
- **For the game:** draws FX's particles on the graphics chip. `FX` still makes and moves them, so it can only speed up
  the drawing.
- **Download:** its own file, 113 KB gzipped (measured from the last build), only with the switch on.
- **Licence:** MIT.
- **Next step:** compare with `?perf` in a real browser and on a weak phone, during a boss fight and a big win. If it
  isn't clearly smoother there, remove it. If it is, turn it on for the devices that gain. No such timing exists yet
  that I have seen.

## The app

| Library | Notes | Licence |
|---|---|---|
| React, React DOM | The new screens. Download roughly 60 KB gzipped (**not measured on its own**). | MIT |
| Zustand | Store for Account, Friends, sign-in, Archive and Builder. About 1 KB (not measured). | MIT |
| React Router | Nothing imports it. The `#hash` switching in `app.ts` must stay while old scripts read `location.hash`. | MIT |
| TanStack Query | Nothing imports it. `U.fetchJson` and the service worker cover requests and offline. | MIT |
| Zod | Nothing imports it. Saved data is checked by hand (`boot.js` moves damaged saves aside). Worth bringing back only with a real case, such as shared custom puzzles. | MIT |
| Howler | Nothing imports it. See `HOWLER_PLAN.md`. | MIT |

An unimported package costs players nothing. Removing it saves install time and updates to watch, and stops the list
suggesting it's in use.

## Build and test (players download none of these)

- **Vite, `@vitejs/plugin-react`:** the build and dev server. They are listed under `dependencies`; they belong in
  `devDependencies` (tidiness only).
- **esbuild:** `vite.config.ts` and `assemble.mjs` use it directly, so keep it listed.
- **TypeScript** (Apache 2.0), **Vitest, jsdom, Testing Library:** the checks. `jest-dom` is loaded by
  `src/test/setup.ts`; `user-event` is imported nowhere.
- **Types:** keep `@types/react`, `@types/react-dom`, `@types/node`; `@types/howler` goes with Howler.

## Candidates

- **Playwright** (Apache 2.0, not verified offline). Problem: today's browser checks use a local helper that drives
  Edge only, so nothing is tested in Safari's or Firefox's engine. Cost: large browser downloads, no player cost. It
  would need the same safeguards the helper has (one browser at a time, processes always killed), because test browsers
  have crashed this PC before. **Later**, before a public launch.
- **Anything else: none.** I found no problem here that a new library would solve better than the code already there.

## If these are removed

Update `NOTICE.md` ("The new frontend's libraries" still lists React Router, Zod, TanStack Query and Howler) and
`TECHSTACK.md`'s table.

## How the numbers were got

Gzip sizes are of the files in `web/vendor/`, `node_modules/gsap/dist/gsap.min.js` and the last build output in
`frontend/.islands`. Versions and licence names come from each `package.json`. Nothing about speed was measured.
