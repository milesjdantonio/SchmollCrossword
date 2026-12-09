# Deploying the new frontend: what has to change first

A plan only. Nothing here has been done, and `render.yaml`, `Dockerfile` and `pom.xml` are untouched. Written
2026-12-08 from reading the files; none of it has been tried on a host.

## Where things stand

| Piece | Publishes today | Would publish |
|---|---|---|
| Static site (`render.yaml`) | `dist/` built from `web/` by `web-build/build.mjs` | `frontend/dist/` |
| Server jar (`pom.xml`, `Dockerfile`) | `web/` as `static/` | `frontend/dist/` as `static/` |

`web/` stays: the new build takes its markup, stylesheets, media, vendor files and the remaining scripts from it.
`npm run build` in `frontend/` type-checks, runs five Vite builds, then `scripts/assemble.mjs` puts the site together
and names files by content with the same `web-build/build.mjs` as today.

## Before switching

1. **Finish the checks on the new frontend:** full tests, smoke test, screen comparisons, and a play-through on a
   phone. `REWRITE_PROGRESS.md` and `REWRITE_PROGRESS_B.md` list what is unproven.
2. **Join the placeholder scripts.** The built page loads 64 scripts; 59 are one-line `slot-*` files that start a
   ported module. They sit in 2 unbroken runs, so `assemble.mjs` can write each run as one file and keep the order.
   They can't be inlined: the security policy forbids inline scripts. Each is a request on a first visit and an entry
   the service worker saves.
3. **Separate the old file cache** (see "Service worker").
4. **Measure** first load and slow typing against the old site built the same way (`scripts/perf.mjs`).

## Changes at the switch

### `render.yaml` (static site)

- `buildCommand: cd frontend && npm ci --include=dev && npm run build` (the build needs the development packages).
- `staticPublishPath: ./frontend/dist`.
- Keep `NODE_VERSION` 22, the `/api/*` and `/r/*` rewrites and the security headers.
- Add `Cache-Control: no-cache` for `/third-party-licences.txt`, a new file at the site's root. The `/v/*` rule
  (a year, immutable) and the plain-name rules already cover the rest.
- Build minutes and build memory go up (TypeScript three times, then Vite). Check the plan's limits.

### `Dockerfile` and `pom.xml` (server jar)

- Add a Node stage before the Maven stage: `node:22`, copy `web/`, `web-build/` and `frontend/`, then
  `npm ci --include=dev` and `npm run build`.
- In the Maven stage, copy that stage's `frontend/dist` and package it as `static/`. `.dockerignore`, if any, must let
  these folders through and keep `node_modules` out.
- In `pom.xml`, make the web folder a property that still defaults to `web`, and have the Dockerfile set it to
  `frontend/dist`. Local `mvn spring-boot:run` and the Java tests then work without a Node build, and switching back is
  one argument.
- The server should need no code change: `IndexPage` only rewrites links beginning `js/`, `css/`, `vendor/` or
  `fonts/`, so it leaves the built page's `v/...` links alone, and `LongCache` keeps any name ending in a content hash
  for a year. `ShareController` reads its fonts by plain name, which the build keeps. **To verify** on a local jar.

### Headers and security policy

- The policy needs no change. The built page has no inline scripts, and the particle renderer imports PixiJS's
  `unsafe-eval` replacement, so the site still forbids `eval`.
- When sign-in is on, the Supabase address in `connect-src` works as today.

## Caching

- Files under `v/` have the content hash in their names: kept for a year.
- Files loaded by plain name stay `no-cache`: `js/story.js`, `js/travel.js`, `js/heist.js`,
  `js/particles-pixi.js`, workers, audio, Rive files.
- After a deploy, a tab left open can ask for a plain-name script from the new version. These lazy scripts call the
  page's globals, so keep those names stable between releases.

## Service worker

- Players already have a worker with the page and files saved. The new `sw.js` differs byte for byte (it is
  minified), so it installs; the page is fetched from the network first, and old hashed files are pruned. The cache
  naming scheme is the same.
- **The risk:** plain-name files are served from the saved copy first and refreshed afterwards. On the first visit
  after the switch, a player could get the old `story.js`, `travel.js` or `heist.js` inside the new app.
- **Proposal:** give the file cache a new name in `web/sw.js` (change `FILES` only). Don't bump `VERSION`: it also
  names the saved puzzles, and players would lose their offline ones. Rolling back needs the same care, so change the
  name again rather than restoring the old one.
- Test it: load the old site, go offline and back, switch, reload; then offline again.

## Saved data

The ports keep the same `localStorage` keys, so no migration should be needed. Verify by playing on the old build,
switching, and checking streaks, stats, the collection and campaign progress.

## Order, and going back

1. Do "Before switching" on the rewrite branch.
2. Try both builds locally: the jar with `frontend/dist`, and the static output with the deploy headers.
3. If the host allows, deploy to a second, private static site first, pointing at the same API.
4. Switch the static site. Leave the server jar until the static site has been fine for a few days: the public
   address is the static site.
5. **Going back:** redeploy the previous version from Render's dashboard, or revert the one commit that changed the
   build settings. `web/` is still complete, so the old site always builds. Once `web/` stops being kept in step with
   `frontend/`, going back also loses newer changes: decide when that is.

## Open questions

- Is a second static site for trying it acceptable?
- Which day is quiet enough to switch? Avoid just before midnight Eastern, when the daily changes.
- Keep the `?pixi` trial in the first release, or leave it out of the build until it is measured?
