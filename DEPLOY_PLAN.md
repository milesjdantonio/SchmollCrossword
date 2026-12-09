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
2. **Placeholder scripts: done.** The build joins the one-line `slot-*` files that follow each other, ending a file
   wherever a start leaves queued work: 59 files are now 12 (`joinSlots` in `scripts/page.mjs`). Not yet watched in a
   browser.
3. **Measure** first load and slow typing against the old site built the same way (`scripts/perf.mjs`).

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
- `story.js`, `travel.js` and `heist.js` are fetched later but under hashed names too: the page lists them as links,
  the build renames them, and `U.need` runs what the link says (`src/test/lazy-names.test.ts`).
- Files loaded by plain name stay `no-cache`: the two map painters (`js/atlas-paint.js`, `js/isle-paint.js`, started
  as workers), `js/particles-pixi.js`, the vendor libraries, audio and Rive files.

## Service worker

- Players already have a worker with the page and files saved. The new `sw.js` differs byte for byte (it is
  minified), so it installs; the page is fetched from the network first, and old hashed files are pruned. The cache
  naming scheme is the same.
- No change is needed for the scripts fetched later: their hashed names are new to the old worker, so it goes to the
  network for them. (An earlier draft of this plan said otherwise; it was wrong.)
- Plain-name files are served from the saved copy first and refreshed afterwards, so the first visit after any release
  can run the previous map painters. That is already so today; it only matters in a release that changes what the
  painters are sent or send back.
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
