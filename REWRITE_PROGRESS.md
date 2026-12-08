# Frontend rewrite progress

Branch `claude/frontend-rewrite` (from `origin/major-update`, `origin/performance` merged). New app in `frontend/`
(Vite + React 19 + strict TypeScript). `web/`, Java, `pom.xml` and the API are untouched.

## Honest status

**Only the first vertical slice is ported (the daily crossword and Settings).** The original frontend is ~66,000 lines of
JS/CSS (the campaign alone is ~7,000 lines of JS plus ~2,300 of CSS, and there are ~35 world scenes, ~50 bosses, ~12
secret worlds). One run cannot port that. The old site in `web/` stays the shipped game until the checklist below is
done. Nothing in the new app replaces it yet.

## Checklist

- [x] Scaffold: Vite, strict TS, Vitest + Testing Library, manual chunks (pixi/gsap/vendor), `/api` dev proxy
- [x] `.gitignore`: `node_modules/`, `frontend/dist/`; committed Windows binaries removed from the index; lockfile committed
- [x] CI: separate `frontend` job (typecheck, tests, build) in `.github/workflows/test.yml`; existing steps unchanged
- [x] Domain (framework-free, tested): puzzle schema (Zod), entry index, cursor movement, check/solve, scoring (matches `score.js`/server), settings schema + volume curves
- [x] Validated storage: every `schmoll.*` key and format preserved; unreadable/invalid values are moved to `schmoll-damaged.<name>`, never wiped; `settings`/`dailyScores`/`progress` use the original formats (unknown fields kept via passthrough)
- [x] Zustand game store (open, select, type, erase, arrows, Tab/Enter/Space/`,`/`.` shortcuts from Settings > Keys, Check/Reveal square/word/puzzle, pencil, timer, save progress, daily score on first completion)
- [x] TanStack Query daily fetch with Zod-validated response and typed errors; Try Again
- [x] Board (memoised cells, per-letter effects are transform-only GSAP tweens), clue bar, clue lists, helpers, timer (stops when screen left / tab hidden / solved), result
- [x] Win: Classic's confetti burst on a lazily-loaded, self-destroying PixiJS canvas (resolution capped 1.25), GSAP cell wave; both skipped for reduced motion / Motion "still"
- [x] Audio: Howler music manager (single instance, stop/unload, volume from settings); effects are tiny synthesized tones (Howler plays files, the originals are generated in code)
- [x] Settings screen (difficulty, theme, motion, text size, 5 volume sliders, zoom, switches); applied to `<html>` once per change
- [x] Classic world look (light and dark) taken from `worlds.css`
- [x] Touch typing via a hidden input
- [ ] Everything else: Archive, Weekly, Custom, Maker, Leaderboard, Friends, Stats, Achievements, Campaign (atlas, travel, levels, shop, hero, abilities, powers, spells, bosses, lairs, corruption/Rift), all other worlds and scenes, Collection/Cosmetics, Companions, How to Play, Story, Credits, Admin, intro, share/report, sign-in, service worker, Rive win animations
- [ ] Keyboard "Check/Reveal" hotkeys, Reveal-word cap for bosses, idle detection, mistakes counter, time-bonus display, results tally, streaks, Pencil on touch UI polish

## Decisions

- HashRouter, so old `#...` links keep a familiar shape; routes: `/`, `/play/:difficulty`, `/settings`.
- Classic is the `:root` default look; other worlds will override variables on `<html data-world>`.
- Effects for GSAP vs Pixi: GSAP owns anything touching board cells; Pixi only draws particles/scenes on a short-lived or full-screen canvas.
- No GSAP Club plugins (licence); core only. No Rive port yet (the Classic win seal from `rive/classic-win.riv` is not reproduced: **visible change**).
- Reveal-puzzle uses the browser `confirm()` for now (original used a styled dialog): **visible change**.
- Saved game `checks` is written as 0 (not tracked in the new store yet); other saved fields keep the original names.

## Visible changes so far

- Win cinematic: no Rive seal stamp; confetti now drawn by PixiJS. Wave is a GSAP tween instead of CSS keyframes.
- Letter pop-in, deal-in and lock-in animations of the original are not ported yet (only wave/shake/lock/flip/win).
- Settings page is a plain form, not the original's tabbed dialog.

## Verification

- Verified: `tsc --noEmit`, `vitest` (12 tests), `vite build`; a Playwright run against `vite preview` with `/api/daily` served from the shipped 2026-11-29 puzzle (no server, no live daily): load, select, type every square, win, confetti canvas, score saved to `schmoll.dailyScores`, no console errors.
- Not verified: side-by-side screenshots with the old site (the old site was not run), mobile touch keyboard on a real device, audio output, reduced-motion in a real browser, the production Render proxy.

## Baseline (before this work) and now

| Check | Baseline | Now |
|---|---|---|
| `node --test src/test/js/*.mjs` | 100 pass, 0 fail | not touched |
| `node web-build/build.mjs` | built 194 files | not touched |
| `mvn -q -B test` | offline run could not resolve the POM; online run started, see below | not touched |

| Size | Old `web/` | New `frontend/` (this slice) |
|---|---|---|
| JS+CSS source lines | ~65,800 | ~1,350 (TS/TSX/CSS incl. tests) |
| JS+CSS source bytes (raw) | 5.5 MB | n/a |
| JS gzip, everything | 1.26 MB (one eager set of scripts) | 311 KB total, of which initial load is 69 KB app + 51 KB vendor; Pixi (158 KB) loads only on a win; GSAP + Play load on the play route |
| CSS gzip | 193 KB | 2 KB |

Performance numbers (frame times) not measured: no scene work is ported yet. Nothing animates while idle in the new app.

## Opus review (once, before finishing)

Fixed: save keeps fields the old site wrote (merged over the previous state) and counts checks; old saves without a
fingerprint are fingerprinted before restore; all saved grids are shape-checked; a bad score entry no longer quarantines the
whole `dailyScores` (fields are lenient); sounds play even with motion off; repeated wrong letter no longer counts a typo.
**Still open** (old-site behaviours not yet ported): old sound-settings migration (`soundV`), typing cursor rules (next empty
square / next unfinished word, advance over locked squares), Backspace on locked squares, clue click goes to first empty
square, click switches to the crossing word when this one is full, the Reveal sound, keyboard typing into the previous puzzle
while the next one loads. `mvn -q -B test` was run online once and printed no failures (exit status not captured).

## Next step

Port the campaign map/level flow next (`web/js/campaign.js` first 1,000 lines: `/api/campaign/map`, `/api/campaign`), reusing
`useGame.open(slot, puzzle)` with slot `campaign-<world>-<level>`, then the Archive and Weekly (same store, different slot and
fetch), then world theming (`data-world` variable sets) one world at a time, Pixi scenes last.
