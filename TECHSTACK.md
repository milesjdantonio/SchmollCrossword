# Schmoll Crossword — Frontend Tech Stack & Rewrite Guide

> **Purpose:** This is the implementation guide for the planned frontend rewrite. The rewrite is intended to replace the current HTML/CSS/vanilla-JavaScript frontend with a maintainable, performant game UI that can support richer animation and visual effects.
>
> **Important:** This document describes the target architecture, not dependencies already installed. The current frontend is still in `web/` and is plain HTML, CSS, and JavaScript. Do not assume the rewrite is complete until the implementation, tests, production build, and human playthrough all pass.

## 1. Recommended stack at a glance

| Area | Technology | Responsibility |
|---|---|---|
| UI framework | **React** | Component-based menus, boards, campaign screens, settings, dialogs and HUD |
| Language | **TypeScript** | Typed UI, game state, API contracts and safer refactoring |
| Build/dev server | **Vite** | Fast development server, bundling, code splitting and production assets |
| Styling | **CSS Modules + CSS variables** | Scoped component styles, themes, responsive layout and existing world-specific visual identity |
| UI/game animation | **GSAP** | Sequenced transitions, cinematic moments, boss introductions, board effects and interruptible timelines |
| 2D rendering | **PixiJS** | GPU-accelerated canvas effects where DOM/CSS are not the right tool: particles, animated scenery, corruption, glows and layered backgrounds |
| Client state | **Zustand** | Shared application/gameplay state without prop drilling |
| Unit/component tests | **Vitest + React Testing Library** | Fast tests for utilities, state, components and interaction |
| Browser/E2E tests | **Playwright** | Real browser flows, responsive layouts, persistence and regression coverage |
| Backend | **Keep Java + Spring Boot** | Puzzle generation, campaign/daily data, clue generation, leaderboard and API |
| Backend tests | **JUnit / Spring Boot Test** | Preserve and extend existing server-side test suite |
| Build/deployment | **Maven + Docker + Render** | Keep the current backend build/deployment model; deploy the frontend as a static Vite build |

**Changed 2026-12-08:** React Router, TanStack Query, Zod and Howler.js were removed from the project: nothing used
them (Howler also can't do the intro-into-loop playback and volume groups the game's sound needs). Sections below
that mention them are kept as the original plan, not as instructions. A library may be added again, or a new one
adopted, when it makes the game better, faster or easier to work on.

### Why this combination

Schmoll Crossword is primarily a rich interactive 2D interface, not a full 3D game. React is a good fit for the many data-driven screens and controls; PixiJS can handle the specific visual layers that benefit from canvas/GPU rendering; GSAP is well suited to authored sequences and coordinated transitions. Keeping these responsibilities separate avoids turning every screen into a canvas game or forcing complex animation logic into React components.

**Do not add a full game engine such as Phaser by default.** The crossword board, menus, forms, campaign progression and most interactions are ordinary application UI. Add a game engine only if a concrete feature proves that React + PixiJS cannot reasonably support it.

## 2. Current system — preserve this boundary

The existing application is not currently a React/Vite app.

- **Frontend today:** HTML, CSS and vanilla JavaScript in `web/`.
- **Backend:** Java 17 and Spring Boot (version declared in the current `pom.xml`), built with Maven.
- **AI integration:** Anthropic Java SDK; the server calls Claude for clue generation/review.
- **Backend tests:** JUnit and Spring Boot Test.
- **Browser-script tests:** Node's built-in test runner under `src/test/js/`.
- **Hosting:** `render.yaml` describes a static website and a Docker backend service. The current static build is handled by `web-build/build.mjs`.
- **Persistence:** Player progress/settings are primarily browser-side; server-side generated puzzle and other data use the configured puzzle directory/persistent disk.

The rewrite should be a **frontend replacement**, not an unnecessary backend rewrite. Keep the Java service and its responsibilities unless a specific API limitation justifies a separately reviewed backend change.

Before changing anything, inspect the actual `major-update` branch and its current source. This document was prepared against the branch's README and `pom.xml`; verify package versions, routes, endpoints, payloads, persistence behavior and deployment configuration from source before implementation.

## 3. Target architecture and responsibility boundaries

### React — application and interaction layer

React should own:
- Screen composition and navigation.
- Menus, buttons, dialogs, settings, forms, HUD and accessibility semantics.
- Crossword grid cells and clue lists, unless profiling proves a particular board rendering layer needs a specialized renderer.
- Loading, error, empty and offline states.
- Responsive layout and theme/world styling.

Keep components focused. Avoid a single giant component for the whole game. Avoid putting animation timelines, API calls, persistence code and game rules directly inside presentation components.

### TypeScript — contracts and domain logic

Use strict TypeScript. Model important concepts explicitly: puzzle, grid, clue, answer, campaign world, level, boss encounter, player progress, inventory, settings, rewards and API response.

Keep deterministic game rules in framework-independent modules wherever possible. Scoring, validation, grid navigation, answer checking, progression rules and achievement calculations should be testable without mounting React.

Recommended compiler posture:
- Enable `strict`.
- Avoid `any`; use `unknown` at untrusted boundaries and narrow it.
- Validate network/local-storage data at runtime with Zod.
- Keep shared types near the domain/API modules, not duplicated across screens.

### Zustand — client state

Use Zustand for genuinely shared client state, such as:
- Current player/session progress.
- Current puzzle and active selection.
- Settings and accessibility preferences.
- Campaign navigation/progression state.
- Active gameplay mode and transient UI state.

Do not place every local input value in a global store. Keep ephemeral component state local. Split stores by responsibility if a single store becomes difficult to reason about. Use selectors so unrelated state changes do not rerender the entire application.

### TanStack Query — remote/server state

Use TanStack Query for asynchronous server-owned data where caching and invalidation help: daily puzzle retrieval, campaign data, leaderboard data, reports/admin data and other API requests.

Do not use it as a replacement for Zustand or local persistence. Establish clear ownership:
- Server is authoritative for server-generated puzzles, leaderboard and server-managed records.
- Client owns transient UI state and local-only settings/progress where that is the current product design.
- Avoid maintaining competing mutable copies of the same data.

### PixiJS — visual effects layer

Use PixiJS selectively for visuals that benefit from a canvas renderer:
- World/environment scenes and layered parallax.
- Particles, ambient motion, sparkles and trails.
- Corruption/void effects, distortion, glow and shader-like effects.
- Boss arena backdrops and animated visual accents.

Do **not** move the whole application into PixiJS. Keep text, buttons, forms, menus, clue lists and accessibility-critical controls in the DOM/React.

Pixi integration requirements:
- Create and destroy the Pixi application with the owning React component's lifecycle.
- Clean up tickers, event handlers, textures, filters, observers and GPU resources on unmount.
- Pause or reduce work when the scene is hidden or the tab is backgrounded.
- Use a shared asset-loading strategy; do not repeatedly load the same textures.
- Cap device pixel ratio / render resolution where needed to avoid excessive GPU memory and fill-rate costs.
- Provide a static or reduced-motion fallback when effects are disabled or unsupported.
- Do not create a Pixi application for every tiny effect; reuse scene infrastructure where practical.

### GSAP — authored animation and sequencing

Use GSAP for coordinated UI/game sequences:
- Screen and modal transitions.
- Level/world introductions and exits.
- Boss intros, win/loss sequences and rewards.
- Board feedback, focus/selection transitions and short visual responses.
- Carefully choreographed corruption/cinematic sequences.

Use GSAP timelines rather than chains of unrelated timeouts. Timelines must be controllable: they should be killable, reversible or safely interrupted when the player navigates away, retries, changes screens or triggers another action. Scope animations to component/scene lifecycles and clean them up on unmount.

Avoid animating the same property simultaneously through React state, CSS transitions, GSAP and Pixi. Decide which system owns each animated property.

### Howler — audio

Use Howler for music and sound effects, with centralized audio management:
- Separate music, ambience and sound-effect volume controls.
- Respect mute and saved settings.
- Avoid duplicate music instances after navigation/re-render.
- Stop/release sounds when the relevant scene or game session ends.
- Handle browser autoplay restrictions; begin/resume audio only after a user gesture.
- Keep the existing audio assets and attribution/credit requirements intact.

## 4. Suggested frontend project structure

Use a structure along these lines; adapt it to the actual rewrite rather than moving files mechanically.

```text
frontend/
  index.html
  package.json
  package-lock.json
  tsconfig.json
  vite.config.ts
  public/
    assets/                 # Static files that should keep stable URLs
  src/
    app/
      App.tsx
      router.tsx
      providers/
    components/
      ui/                   # Reusable buttons, dialogs, inputs, etc.
      layout/
    features/
      home/
      daily/
      campaign/
      builder/
      collection/
      settings/
      profile/
      admin/
      boss/
    game/
      domain/               # Framework-independent game rules/types
      board/
      state/
      persistence/
    rendering/
      pixi/
        scenes/
        effects/
        assets/
    animation/
      timelines/
      hooks/
    audio/
    api/
      client.ts
      schemas/
      queries/
    styles/
      tokens.css
      themes/
      global.css
    test/
  e2e/
```

The precise directory names are not mandatory. The important part is separation between UI, game/domain logic, rendering, animation, audio, persistence and server communication. Do not create empty abstraction layers just to match this diagram.

## 5. API and backend integration

Keep the existing Spring Boot API as the source of truth for server-side functionality. During the rewrite:

1. Inventory every current API route, HTTP method, request body, response shape, error response and authentication requirement.
2. Record which screens and features call each endpoint.
3. Preserve endpoint behavior unless a change is necessary and coordinated with backend tests.
4. Create one typed API client rather than scattering raw `fetch` calls throughout components.
5. Validate untrusted responses and imported/shared puzzle data at the boundary.
6. Handle loading, empty, timeout, offline, unauthorized and server-error states explicitly.
7. Avoid duplicate requests and race conditions when a user switches puzzles, levels or screens.
8. Do not expose Anthropic credentials or other server secrets in frontend code or Vite environment variables.
9. Keep CORS and Render rewrite/proxy configuration aligned with the actual production domains.

If an endpoint needs to change, update the backend and frontend together and add tests for both sides. Do not silently change the JSON contract.

## 6. Persistence and migration

The current product stores important player progress and settings in the browser. Treat this as user data.

- Inventory every localStorage key, IndexedDB store (if any), saved-data version and migration path before replacing the old frontend.
- Preserve existing save formats where possible.
- Add an explicit version to any new structured save format.
- Write migrations from the old format to the new format; do not simply clear storage on first launch.
- Make migrations safe to run more than once.
- Handle malformed, partial, old and unexpectedly large saved data without crashing the game.
- Keep export/import or recovery behavior if the current product supports it.
- Test returning-player restoration, interrupted sessions, refresh, browser restart and switching between game modes.
- Do not assume a logged-in account exists; Google sign-in is optional and host-configured.

## 7. Performance requirements

The goal is not just a modern framework; the rewritten game should feel responsive on ordinary laptops and phones.

### Rendering and React
- Profile before optimizing. Use React DevTools Profiler and browser performance tools.
- Keep component state and subscriptions narrow; use Zustand selectors.
- Memoize only where measurement shows it helps.
- Avoid rerendering the entire board for a single cell update.
- Use stable keys and avoid unnecessary remounting of board cells or scenes.
- Lazy-load large screens, Pixi scenes, optional effects and other heavy feature bundles.
- Keep initial route JavaScript small; load campaign/boss/rendering code when needed.

### Animation and GPU
- Prefer transform and opacity for DOM animation; avoid repeatedly animating layout-triggering properties.
- Use Pixi for effects that benefit from canvas/GPU rendering, not as a blanket performance claim.
- Limit particle counts, filters, blur radius and full-screen effects on weaker devices.
- Stop idle animation loops when not visible; respect `prefers-reduced-motion`.
- Avoid long main-thread tasks and synchronous asset decoding during active gameplay.
- Preload only assets needed for the next likely interaction; lazy-load the rest.

### Network and assets
- Compress and appropriately size images/audio.
- Use modern image formats where supported and sensible fallbacks.
- Cache immutable hashed build assets.
- Avoid fetching the same data repeatedly during screen transitions.
- Show useful loading feedback rather than freezing interactions.
- Keep the game playable when optional cosmetic assets or effects fail to load.

### Performance checks
Measure at least:
- Initial page load and route chunk sizes.
- Time until the first interactive screen.
- Board typing/navigation responsiveness.
- Frame pacing during the heaviest campaign/boss scenes.
- Memory after navigating through several worlds and returning to the home screen.
- Behavior on a mid-range mobile device and a typical laptop.

Do not promise a fixed FPS on every device. Establish representative test devices and compare before/after measurements.

## 8. Accessibility, responsive behavior and input

- Preserve keyboard-first crossword play. Verify arrow-key navigation, typing, delete/backspace, clue movement, submit/check behavior and focus restoration.
- Use semantic HTML for controls and meaningful accessible labels.
- Ensure visible focus indicators and adequate contrast in every world theme.
- Support mouse, touch and keyboard without making one input method second-class.
- Respect `prefers-reduced-motion`; provide a settings override if appropriate.
- Do not communicate puzzle state, correctness or errors using color alone.
- Ensure dialogs trap/restore focus appropriately and can be dismissed accessibly.
- Test small screens, landscape/portrait changes, zoom and text scaling.
- Keep DOM text selectable and screen-reader accessible; do not paint core clue text into a canvas.

## 9. Testing strategy

Keep existing backend tests and domain behavior. Add frontend coverage in layers.

| Layer | Tool | What to cover |
|---|---|---|
| Unit | Vitest | Scoring, grid navigation, answer validation, progression, persistence migrations, API parsing and state selectors |
| Component | Vitest + React Testing Library | Board interaction, clue selection, menus, dialogs, settings, loading/error states and accessibility semantics |
| Rendering/animation | Vitest where practical + manual browser checks | Scene lifecycle, cleanup, reduced motion, timeline interruption and fallback behavior |
| End-to-end | Playwright | New player flow, returning player restoration, daily puzzle, campaign progression, builder, boss flow, settings and responsive behavior |
| Backend | Existing Maven/JUnit suite | API contracts, puzzle generation, persistence and server-side rules |
| Production | CI build + smoke tests | Typecheck, lint, tests and production build |

Important regression scenarios:
- Refresh in the middle of a puzzle and restore the correct board/progress.
- Navigate away while an animation is running; no stuck overlay, audio or invisible input blocker.
- Retry/restart a level while effects are active.
- Switch difficulty/variant and ensure the selected variant and saved progress remain correct.
- Lose network access or receive a server error; show a recoverable state.
- Open/close multiple screens repeatedly; ensure no duplicate event listeners, audio or Pixi applications.
- Verify all existing major game modes still work: daily, archive, weekly, campaign, boss, builder, collection/rewards, settings and optional sign-in/admin paths where enabled.

The final acceptance step should be a real human playthrough. Automated tests are necessary but do not prove that the game feels right or that the full experience is coherent.

## 10. Build, scripts and CI expectations

Use npm with a committed lockfile. Do not mix npm, pnpm and yarn lockfiles.

Suggested scripts (adjust names to the chosen configuration):

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  }
}
```

CI should run, in order or in parallel where safe:
1. Dependency install from the lockfile (`npm ci`).
2. TypeScript typecheck.
3. Lint.
4. Unit/component tests.
5. Production build.
6. Playwright E2E suite in a controlled environment.
7. Existing Maven tests for backend changes (and preferably on the main project CI path).

A failed typecheck, lint, test, or production build is a failed rewrite checkpoint. Do not mark the rewrite complete while any required check is red or skipped without an explicit documented reason.

## 11. Deployment plan

The current repository has a two-service Render setup: a static frontend and a Dockerized Spring Boot backend. Preserve that general deployment model.

- Vite production output should be `dist/` (unless Render configuration is intentionally changed).
- Update `render.yaml` and build commands to use the new frontend directory and `npm ci && npm run build`.
- Configure the static site to publish the Vite output directory.
- Preserve API routing/proxy rewrites for `/api/*` and any other existing server routes such as share/redirect paths. Verify the exact current routes before changing them.
- Keep the backend Docker build, persistent disk mount and environment variables working.
- Keep frontend environment variables public-only. Anything prefixed for Vite is bundled into client assets and must never contain secrets.
- Test the deployed static site against the deployed backend, not only against localhost.
- Verify deep links and browser refreshes return the application entry point where appropriate.

Do not remove or replace existing Render services, persistent storage, environment variables or domains as part of a frontend-only refactor without verifying the consequences.

## 12. Suggested implementation order

Use small, verifiable checkpoints rather than replacing the entire frontend in one pass.

1. **Audit and baseline:** inventory screens, routes, API contracts, local storage, assets, audio, tests and deployment. Record current behavior and performance.
2. **Scaffold:** add Vite, React and strict TypeScript in a clean frontend workspace; prove local dev and production build.
3. **Foundations:** add routing, global styles/tokens, reusable UI primitives, error boundaries and test setup.
4. **Domain and data:** port pure game logic, typed API client, runtime schemas, Zustand stores and persistence migrations.
5. **Core play:** implement the crossword board, clue navigation, keyboard/touch input and save/restore. Compare behavior with the old frontend.
6. **Game modes:** migrate daily/archive/weekly, campaign, boss, builder, collection/rewards, settings and remaining screens.
7. **Visual layer:** introduce GSAP sequences and Pixi scenes incrementally; include reduced-motion and low-performance fallbacks.
8. **Audio and polish:** centralize Howler playback, lifecycle handling and settings integration.
9. **Regression and optimization:** run automated tests, profile bottlenecks, test mobile/responsive behavior and fix all failures.
10. **Deployment:** update Render/static build configuration and verify production API integration.
11. **Human playthrough:** complete the full agreed playthrough only after automated checks and migration/deployment checks pass.

Keep the old frontend available in Git history and use a temporary comparison route or local checkout if useful. Do not delete old assets or behavior until their replacements are verified.

## 13. Definition of done

The rewrite is not done merely because the new home screen renders. It is done when:

- All existing user-facing game modes and important behaviors are accounted for.
- Existing player saves are preserved or migrated safely.
- Core crossword interaction works with keyboard, mouse and touch.
- Animations can be interrupted without leaving the UI stuck.
- Pixi/audio resources are cleaned up correctly.
- Reduced-motion and responsive behavior work.
- API contracts and production deployment work against the existing Spring backend.
- Typecheck, lint, unit/component tests, E2E tests, production build and backend tests (when applicable) pass.
- No known critical console errors, failed requests, memory leaks or broken navigation remain.
- A human playthrough confirms the actual experience.

## 14. Keep the stack intentional

The target stack is a toolkit, not a requirement to use every library everywhere.

- React + TypeScript + Vite are the core frontend foundation.
- Zustand is for shared client state; local component state is still preferred for local concerns.
- TanStack Query is for server state where caching/invalidation is valuable; do not add it just to wrap every request.
- GSAP is for authored animation sequences.
- PixiJS is for demanding 2D visual layers, not normal UI.
- Howler is for audio lifecycle and playback.
- Zod is for untrusted data boundaries.
- React Router is for actual screen/navigation needs.
- Vitest, Testing Library and Playwright cover different test levels.

Prefer the smallest set of dependencies that satisfies the requirements. Check current stable releases and compatibility at implementation time, pin through the lockfile, and avoid adding libraries with overlapping responsibilities.
