# Performance sweep (started 2026-12-22 13:20)

Branch `full-update` = every branch in one (boss-ability-reworks, main's two commits, search-appearance, win-spirals,
smart-typing, hero-chompy; boss-reworks-b was already in). Only the drift-test fingerprints conflicted. All tests
passed on it: vitest, three type checks, 101 node tests, Java tests.

## Log

| Time | What | Before | After | Commit |
|---|---|---|---|---|
| 13:35 | Merge and tests | | | 86d728a6 |
| 14:00 | Settings opens without freezing (world cards are shipped pictures; audio set up while idle) | 750 ms freeze, 78% of frames lost | 66 ms worst, 2.5% lost | 389d6173 |
| 15:25 | Board decorations on a full board, idle (robot, carnival, volcano, rift, rain, garden) | 139-230 ms of work a second | 61-205 (robot 200 to 81, carnival 150 to 71) | 8a0bae40 |
| 15:25 | Boss knock-out (16 shattered copies no longer animate) | garden 23% lost, 250 ms worst; 415-534 ms/s | 11% lost, 150 ms; 200-240 ms/s | 8a0bae40 |
| 16:45 | Win: the set piece's graphics shaders are built while idle (the warm-up draws two frames) | about 200 ms freeze on the winning letter | about 66 ms (the first win of a visit still hitches) | 60b98135 |
| 16:45 | Cave boss lava squares repaint 10 times a second, not 60 | minions 51% of frames lost, molten 43% | 11%, 35% (still the heaviest fight) | 60b98135 |
| 16:45 | Three JavaScript errors in the Sandworm and Lava Beast moves when a move was cleared mid-update | errors | guarded | 60b98135 |
| 17:35 | Finished-word wave through the board runs as a script animation instead of restyling each square | | | 93a0aa31 |
| 17:50 | That wave is off on touch screens (the finished word itself still waves) | phone typing 36-53% of frames lost on the live site | 29-39%, four back-to-back pairs | db870a81 |

Board changes that move less than before: one snowflake in five turns, one board flower in four sways, every other stem
up the sides sways, rain's extra rings ripple twice, and finished-square shimmer (ocean, arcade) runs a few times and
then only on the word you're typing.

## What still drops frames

Measured in headless Edge; "phone" is a 390x844 screen at 3x with the processor slowed four times, not a real phone.

- **Typing on a phone: still 29-39% of frames lost.** The rest is mostly the other animations that play on a
  finished word and its clue: with every CSS animation off it falls to about 10-14%.
- **Boss fights:** typing loses 6-20% on a desktop (the first use of each effect compiles graphics shaders). On the
  phone profile it is the worst number here: 82-87% (live 89%, one run). No single part was to blame; with every
  animation off it was 61% (one run). Cave lava is the heaviest desktop fight.
- **Collection, Banners:** opening it drops most frames for a moment (the heavier boss banners are drawn live).
  Pictures made ahead, like the Settings world cards, should fix it; skipping off-screen tiles did not.
- **First time only:** the first win, the first visit to some islands and reveals, How to Play's first open.

## Second pass (2026-12-22 and 23)

Same simulated phone. "Lost" is the share of frames missed. Figures are from the night of the 22nd unless they say otherwise.

| Phone screen | Start of this pass | After |
|---|---|---|
| Campaign map: resting, zooming, dragging | 58-68% lost | 0-8% |
| Everbook tabs | 65-76% | 1-5% |
| How to Play | 64-75% | 26-28% (runs at 30 a second on purpose) |
| Open Settings / open Stats | 92% / 91% | 48% / 20% |
| Scroll Home / scroll Stats | 35% / 53% | 15% / 3% |
| Boss fight, nobody typing (Volcano) | 22-32% | 0-1% |
| Boss fight, nonstop typing (Volcano), time per frame | 89-98 ms | 50-61 ms, before the changes of the 23rd |

The 23rd, on battery with other programs open, so only comparable with each other. Median of three runs each, in mixed order:
time per frame while typing nonstop, Volcano 159 -> 89 ms, Garden 207 -> 81 ms. Snow with nobody typing 58% -> 7% lost (one run each).

What the 23rd changed:
- New snowflakes took 16-30 s to pop in instead of 0.7 s (an inline duration applied to both animations), repainting the board all that time.
- Phone boss fights: the board's drawings appear in place (worlds.css); a win settles them so they don't grow again (campaign.js).
- Phone boss fights, while typing: what's off the screen is skipped (about -25% per frame) and the arena holds still (about -21%). Both come back 1.5 s after the last key.

- Typing fast on a phone (from the 4th quick key until 0.6 s after the last one): sparks, trails, the letter's pop, the word's wave,
  the clue's slide, the orb and the combo pop-up are left out (`U.rushing()`). Letters, sounds and scoring stay.

### The full comparison (the 23rd, plugged in, OneDrive syncing throughout)

Start of the pass against the final code; three fights a world, one run per build (Notebook three).

| Phone, typing nonstop, frames lost | Start of this pass | Final |
|---|---|---|
| Boss fight: Robot | 83-90% | 18-29% |
| Boss fight: Snow | 83-89% | 26-38% |
| Boss fight: Volcano | 79-84% | 16-27% |
| Boss fight: Acorn Woods | 40-90% | 30-79% |
| Boss fight: Garden | 69-86% | 59-77% |
| Boss fight: Notebook | 16-79% | 13-39% |
| Levels, 21 worlds | 61-87% | 27-77% (Garden 77%, the rest 27-55%) |

- Levels with nobody typing: 0-2% in every world but Supercharged Glitch (17% -> 12%).
- Wins on a phone: about the same as before (Garden and Volcano about 50%, Snow 24-38%, most others under 6%).
- Desktop fights: mostly under 5%; Garden's first two runs 15-20%, the first fight in a fresh browser 17%.
- Rows that looked worse were run again. Only moving the mouse on Home on a desktop stayed worse (12-18% against 5-10%), and
  only the first time a brand-new browser draws it: after that both builds lose 0%.

Still dropping frames: **typing nonstop on a phone**, Garden most of all; wins in Garden and Volcano; opening the Archive on a phone.

Corrections to the notes above:
- Many "first time only" hitches came from the test browser starting empty on every run. The ~250-300 ms one in the first fight is the
  graphics driver preparing effects; later fights in the same browser don't have it.
- Some of the first pass's phone boss figure was measured during the boss's intro.
- Clearing the board between test rounds makes every square shake, which made typing figures too high in all builds until the 23rd.
- Builds made inside the project folder set OneDrive syncing and skew measurements: build in a copy outside it.

## Third pass (2026-12-23): what was still slow

Commit `79c00362` (and the banners after it) against `a6c5838f` (what was on GitHub), on the simulated phone, with OneDrive syncing throughout.

| Phone, frames lost | Before | After |
|---|---|---|
| Win: Garden | 51-55% | 7-11% |
| Win: Volcano | 49-58% | 7-12% |
| Win: Library | 18-32% | 2% |
| Win: Candy | 24-30% | 4-5% |
| Win: Ocean | 23-28% | 4% |
| Win: Arcade | 16-20% | 4% |
| Win: Acorn Woods | 16-27% | 8-12% |
| Win: Deep Space | 16-25% | 10-13% |
| Win: Snow | 8-10% | 3-4% |
| Win: Notebook, Robot, Rift | 1-9% | 0-5% |
| Fight typing: Acorn Woods | 62-64% | 28-36% |
| Fight typing: Garden | 29-42% | 16-28% |
| Fight typing: Robot | 21-44% | 20-49% (no clear change) |
| Fight typing: Snow | 18-27%, average 23% | 16-36%, average 28% (perhaps slightly worse) |
| Fight typing: Notebook | 13-23% | 11-20% (no clear change) |

Wins and fights: two runs a build; Robot fights six, Snow fights eight or nine.

- **Rive win pieces are drawn in a worker** (`frontend/src/art/lazy/rive-worker.ts`, `effects/anim.ts`), with the page as the
  fallback (`?noworker` forces it). The 4x slowdown probably doesn't reach workers, so a real phone may gain less.
- **Board drawings wait while typing fast** on a touch screen and catch up afterwards (`late`/`catchUp` in `effects/worlds.ts`).
- Garden's side flowers rise as one picture on touch; Garden's and Space's wins have fewer petals, sparks and streaks there.
- **Warm-ups go in steps** (`U.breathe()`): Home's longest freeze on a return visit on the phone went from about 1.1 s to 0.27 s.
- **Still banners in the Collection are pictures** (`web/img/banners`, end of `cosmetics.css`, screens 620 px and wider): scrolling the
  Banners tab on a desktop 59-68% -> 23-27% lost, longest freeze on opening 0.75-0.9 s -> 0.4 s. A changed pattern needs a new picture.
- Desktop wins: Garden 5% -> 2%, Volcano and Notebook 0% in both; Volcano's main-thread work is less than half.
- The worker was checked in the clean build with the live site's security policy: Garden's win came from it.
- Snow's typing: letting its drawings update at once again made no difference, so the waiting isn't the cause. Cause not found.
- Corrections: the phone Archive (4-11%) and desktop Settings scrolling (0%) aren't slow once the page has settled. The earlier
  figures caught the page still loading.
- For fight typing use a test that waits for the board to settle after clearing it; the `bossab` test above overstated Garden.

Still dropping frames: typing nonstop on a phone (about 10-45%); the first-ever visit (about a second's freeze); on a desktop, the
Banners tab (opening 48-57%, scrolling 23-27%) and the first mouse move over Home in a new browser. Not checked: a real phone, Safari, sound.

## Fourth pass (2026-12-23, evening)

Commit `dc46e871` against `bfe91943`, simulated phone, typing nonstop in a boss fight, two runs each. The computer was busier than in
the third pass, so compare only within this table.

| Frames lost | Before | After |
|---|---|---|
| Robot | 67-68% | 32-33% |
| Acorn Woods | 45-75% | 31-43% |
| Snow | 31-57% | 23-24% |

- `U.steady` measured the whole board (and again after the frame) for effects that are left out while typing fast: about 120 ms of every
  second in Acorn Woods. Skipped while `U.rushing()`.
- The arena's drawn chaos (`chaos.ts`) holds still while typing fast, like its background already did.
- Typing in a normal level: no change (14-28% before, 15-26% after, Notebook).
- Correction: the Banners figures above were taken as the first thing in a new browser. Once the browser is warm, opening the tab loses
  8-12% and scrolling it 7-14%; before the pictures, 8-27% and 5-40%.
- What's left while typing is mostly the browser's own styling, layout and painting; the game's code is about a fifth of a frame.

## Fifth pass: 120 frames a second (2026-12-23 and 24)

The screen is now 120 Hz. Everything that was held to 60 or 30 draws at the screen's own rate, up to 120 (commits `788a9383`,
`699bd8f0`). Reduced Effects stays at 30, and the world picker's previews are still made at 30.

- **The clock** (`U.frames`, `U.pacer`): full rate until more than half the frames are missed for a while, then an even 60, then 30, and
  back up. On a 60 Hz screen the step down is 30. `U.TOP` is the limit.
- **Motion per second, not per frame:** use `U.chance(p)`, `U.beat()`, `U.ease60(k)`, `U.inFrames(n)`. A bare `Math.random() < p` on each
  frame makes twice as many particles at 120.
- **`U.frames.screen(el)`** for a full-screen scene: the page behind it waits and isn't drawn (`html.screened`), and the scene is never
  held to 60.
- **`--smooth`** (app.css): soft glows run smoothly on computers and in steps on touch. Rainbow and fire letters stay stepped (smooth cost
  a quarter of the frame rate).
- Count frames really drawn: the browser's own frame count overstates a scene whose clock has stepped down.

Desktop at 120 Hz, frames drawn a second and longest freeze, one run each:

| | Live site | Now |
|---|---|---|
| Win (Classic, the plain page: this row was first labelled Garden by mistake) | 56, 0.20 s | 117, 0.04 s |
| Candy Hills arrival | 56, 0.40 s | 93, 0.03 s |
| Supercharged Glitch's arrival scene | 41, 0.11 s | 70, 0.08 s |

Boss fight with nobody typing, and the Atlas: 120. Home once loaded: 120, as before this pass. Typing nonstop (the Notebook
boss, and the test finished the board within seconds, so partly its K.O. and win): 81 -> 96 and 63 -> 103 in
two comparisons against the start of this pass. Most other arrivals 87-117, Rain about 74 (62-71 before), the Rift about 80, no faster than
before. Simulated phone against the live site: win 22 -> 32, Candy arrival 16 -> 18. Phone typing in a fight wasn't compared fairly here:
use the fourth pass's table.

Short of 120: the heaviest arrival scenes (the graphics chip's painting is the limit), nonstop typing, the first
seconds after opening the site (a 0.1-0.3 s freeze), and phones. Not checked: a real phone, Safari, sound.

## Sixth pass: the cutscenes (2026-12-24)

Each cutscene is one full-screen SVG that is repainted every frame. What made that slow, biggest first:

- **A CSS animation on a part inside the SVG, even a paused one, splits the picture into extra full-screen layers** (25-31 tiles painted a
  frame against 5). `perform` now moves the characters' idle parts itself (`breathe`), and travel.css turns their CSS animations off.
- **Live SVG blurs:** glows are soft outline halos instead (`soft`, `outlineGlows`).
- **Opacity on a group** needs a sheet of its own: `s.fade(name, v)` fades the shapes instead.
- **Skies hidden behind other skies** were still painted: they're now hidden (`scene.sky`, `skies`).
- **The vignette and the flash** are page elements over the picture, so they aren't repainted with it.
- **Glitch** was about 650 squares: now one path per colour (`pixels` in bosses.ts).

Tried and dropped: ready-made pictures of the still parts (about 5% in Rain, nothing in Candy, and a 1.5 s wait) and a layer for each moving
part (`layers: true`, no gain once the waste above was gone). Always compare screenshots: a part that vanishes also makes a scene faster.

Desktop at 120 Hz, frames a second, OneDrive syncing, so readings vary by 10 or more between runs:

| | Start of this pass | Now |
|---|---|---|
| Candy Hills | 86-92 | about 108-116 |
| Rainy City | 83-97 | 110-114 |
| Celestial Rift | 78-94 | 94-107 |
| Snow, Desert, Library | | 113-120 |
| Ocean, Robot, Garden, Acorn Woods | | 97-108 |
| Lava Cave, Atlantis, Great Hollow, Dunes (page thefts) | 43-81 | 78-92 |
| Supercharged Glitch | 60-71 | 78-86 |

Still short of 120: those scenes, nonstop typing in a fight (next section), the first cutscene in a new browser (a 0.3-1.3 s freeze while the
graphics driver prepares), and phones (simulated, cutscenes 15-29; no single part is to blame). Not checked: a real phone, Safari, sound.

## Real wins and typing (2026-12-24, `17f2e1c6`)

The test links' `?w=` never set the world, so the fifth pass's win was the plain Classic page and its fights were all the Notebook boss.
Measured again in the right worlds. Desktop, 120 Hz, frames a second, noisy. "Before" is the build with the cutscene work done, not the
live site; not measured again after the ultimates' changes of the same day:

| | Before | After |
|---|---|---|
| Win: Garden | 44 | 54 |
| Win: Volcano | 61 | 66 |
| Win: Deep Space | 66 | 83 |
| Win: Snow | 61 | 95 |
| Win: Library | 75 | 114 |
| Win: Classic | | 117-118 |
| Nonstop typing in a fight: Garden | 43 | 86 |
| Nonstop typing in a fight: Volcano | 38 | 57 |
| Nonstop typing in a fight: Acorn Woods | 53 | 61 |
| Nonstop typing in a fight: Notebook | 89 | 107 |

Fights with nobody typing: 107-120. What changed: the win's canvas isn't rebuilt while the board shakes; no blur or empty filter over the
moving world; Garden's side flowers rise as one picture; in fights board drawings appear in place, and letters pop without a glow.
Volcano's remaining cost is spread thin.

## Leaks

A five-minute boss fight (Thunderhead): page elements, canvases, timers, listeners and memory stayed level.

## Video

`showreel/performance-before-after.mp4`: the live build beside this one (Settings, a win, a knock-out, phone typing).
`showreel/performance-before-after-2.mp4`: the same after the sixth pass, except that its win (the plain Classic page) and phone clips are from the fifth (two cutscenes and a win, then a cutscene and a win on a phone). The video is 60
frames a second, so its labels carry the real rates.

## Server

My own copy, with no other load: the API and share routes answer in about 2 ms (14 ms with 24 at once). A leaderboard
with 3,000 players reads in about 100 ms the first time, then 2-25 ms. The live site was not load-tested.

## Performance setting and slower laptops (2026-12-24)

Settings > Performance: Auto, Prioritize Visuals (up to 120), Prioritize Performance (up to 60, lowest detail), then
Background / Particles and Animations / Sharpness (Low, Medium, High), Moving Decorations, Blur and Film Grain, Show Frame Rate.
The rules are in `frontend/src/core/detail.ts`; the page wears `no-glow` and `calm-decor`. Auto starts from cores and memory,
goes a level down after two of three 3-second windows under 50 fps (never in a fight, a win or a scene) and tries higher again after a week.

Page frames a second, processor slowed to half, 1366x768, one run each, OneDrive busy (art is drawn at 60 at most in Performance):

| | Visuals | Medium | Performance | Performance: gaps over 24 ms / over 40 ms / worst |
|---|---|---|---|---|
| Typing, Garden boss | 27 | 98 | 99 | 16 / 6 / 250 ms |
| Typing, Volcano boss | 14 | 89 | 85 | 46 / 17 / 108 ms |
| Garden win | 36 | 98 | 84 | 17 / 7 / 292 ms |
| Volcano win | 57 | - | 101 | 15 / 4 / 150 ms |
| Candy Hills arrival | 97 | - | 102 | 11 / 8 / 300 ms |
| Celestial Rift arrival | 86 | - | 95 | 44 / 6 / 617 ms |
| No graphics chip (full processor speed): idle Volcano fight | 42 | - | 59 | 6 / 0 / 33 ms |
| No graphics chip (full processor speed): Garden win | 31 | - | 24-26 | 153 / 36 / 83 ms |

Averages are above 60, but late frames remain: this isn't a constant 60. Medium has Moving Decorations off: with them on, typing was
10-23, because the per-key shortcuts (`U.light()`) are off then. Stopping the solved board's drawings didn't help a win without a chip.
Auto on this laptop: still at full detail after 24 s of nonstop typing in the Volcano and Acorn Woods fights and after the Garden and Volcano wins.
A fight is judged whole when it's left (`judge.slow()`), so one slow burst doesn't lower the detail.

What made typing cheap at low detail: the clue list scrolls after a pause, the race bar jumps instead of sliding (its width
laid the page out every frame), small loops stop, and the arena has no debris. Scenes still have a 0.3-0.6 s hitch while they start.
Not tried: a real slow laptop, a weak graphics chip.

## The typing shortcuts at full detail (2026-12-24)

`U.rushing()` (four quick keys in a row, under 0.4 s apart) now holds on every device, not only on touch screens and at low detail.
In a fight the arena also holds still, and the race bar and clue list step instead of sliding (`.asleep`, `.brisk`), until 1.5 s after the last key.
Typing nonstop in a boss fight, this laptop, full detail, page frames a second, two runs each in alternating order, OneDrive at about 400%:

| | Before | Now |
|---|---|---|
| Garden | 64, 81 | 109, 108 |
| Volcano | 50, 46 | 110, 110 |
| Acorn Woods | 62, 50 | 105, 104 |
| Notebook | 104, 91 | 118, 117 |

Garden still has one 0.3 s hitch, before and after.

## The world behind a win draws at 60 (2026-12-24)

In a win the graphics process was full, and the moving world behind the puzzle took over a third of it. While `html.cinematic` is on, the
scene now draws at most 60 times a second (`BEHIND` in worlds.ts, the `pace` message to the worker); the win in front keeps the full rate.
Page frames a second, this laptop, full detail, two runs each in alternating order, OneDrive at 170-480%:

| Win | Before | Now |
|---|---|---|
| Volcano | 65, 64 | 96, 92 |
| Deep Space | 57, 79 | 96, 95 |
| Garden | 69, 58 | 76, 71 |
| Snow | 90, 75 | 85, 87 |

40 a second was a little faster still in Volcano, but coarser to look at.

The 0.3-0.45 s hitch at the start of a fight's typing or a win is the graphics driver building its programs (Dawn pipelines) the first time a
browser draws that thing. The second time in one browser the worst gap was 0.04-0.13 s.
Typing in Acorn Woods (91-105): hiding the companion, board drawings, boss panel, arena or clues one at a time changed nothing measurable.

## Wins, another round (2026-12-25)

Second showing in one browser, full detail, 120 Hz screen, OneDrive at 230-580% throughout; before = `5271741f`. Two pairs or more, except Ocean
and Snow (one pair each).

| Win | Before | Now | What was slow |
|---|---|---|---|
| Rift | 83-98 | 119-120 | a blurred shadow for every line and the halo: now wide faint strokes |
| Ocean | 69 | 107 | each bubble was four drawings a frame: now one ready-made picture; fewer droplets when a whole board pops |
| Space | 86-110 | 112-113 | a colour filter on every square |
| Volcano | 90-104 | 98-110 | the same (the readings overlap: a small gain at best) |
| Garden | 88-94 | 95-106 | the flower wave repainted the board drawing 120 times a second (now 30), a filter on every square, 34 petals as layers (now 12, the rest on the canvas) |
| Snow | 106, frozen 409 ms every time | 110, worst 42 ms | an animated blur when the globe pops |

- 12-13 of the 21 wins already ran at 115-120 and weren't touched.
- Never animate `filter: blur()`, and don't animate `filter` on every square: each makes its own drawing surface.
- The first win in a new browser still freezes (up to ~2.4 s in total in Garden): the graphics driver prepares each kind of
  drawing the first time. Warming it up ahead of time was tried and dropped: only 18-42% less, and the browser throws the
  work away after some idle seconds.
- OneDrive syncing costs these wins roughly 30-50 fps.

## The first win in a new browser (2026-12-25)

Each kind of drawing a browser hasn't shown before stops everything while the graphics driver prepares it. Found by taking
one part out at a time, each in a fresh browser. Time frozen in the first 5 s of the first win (one to three runs each,
OneDrive mostly at 200-500%, so only big differences mean anything):

| Win | Before | Now |
|---|---|---|
| Garden | 2.0-2.8 s | 0.6-0.8 s |
| Classic (new players start here) | 1.8 s | 0.5-0.75 s |
| Deep Space | 2.5 s | 1.5 s |
| Snow | 2.4 s | 1.6-1.7 s |
| Coral Reef | 1.0 s | 1.0-1.1 s (no change) |

- The band of light across a solved board, badges and messages: a gradient with five colour stops (0.25-0.3 s). Three now.
- The turning rays behind the results: a repeating conic gradient (0.35 s). Drawn wedges now.
- Garden's falling petals (0.7 s with the butterflies): petals moved to the effects canvas, flat wings on the butterflies.
- Colour filters on Snow's squares and Space's board: gone.
- Left: about 0.2 s for the first Rive piece, and one of about 0.4 s in Coral Reef and Snow that I couldn't pin down.

## The first win, named by the driver (2026-12-25, later)

Tracing with the `disabled-by-default-gpu.dawn` category lists every program the graphics driver builds, by name
(`CreatePipelineAsyncEvent::InitializeImpl`) and how long it took, so nothing has to be guessed by taking parts out
(single runs of that misled twice). Time frozen in the first 5 s of a first win in a new browser, before = `7eafc36d`,
one to four runs each, OneDrive at 130-530%:

| Win | Before | Now |
|---|---|---|
| Coral Reef | 0.7-0.85 s | 0.2 s |
| Deep Space | 1.0-1.5 s | 0.7-0.8 s |
| Snow | 1.0-1.3 s | 0.85-0.9 s |
| Classic | 0.65 s | 0.45 s |
| Candy Hills | 0.2-0.3 s | 0.2 s |
| Garden | 0.33 s | 0.26 s |

- Small pictures drawn once (particle balls, halos, stars) are drawn by the processor (`willReadFrequently`): the ball's
  off-centre gradient alone took 0.3 s on the graphics chip. Repeat wins are no slower.
- The band of light on a solved board is a 64 x 2 picture (`--shine`): any gradient there took 0.2 s in most worlds.
  A picture with rounded corners needs its own program (0.15 s), so the band has square ones. The achievement badges lost theirs.
- Left: Deep Space's black hole (circular gradients, 0.3 s; replacing them would change its look), and about 0.15 s in
  most worlds, probably the first Rive piece.

## First fights, and typing in every boss fight (2026-12-25, evening)

The same driver trace on the first boss fight a new browser shows. Before = `232727df`, OneDrive at 280-530%.

| Time frozen, new browser (one run each) | Before | Now |
|---|---|---|
| First fight: Garden | 0.47 s | 0 |
| First fight: Volcano | 0.33 s | 0.04 s |
| First fight: Acorn Woods | 0.58 s | 0.06 s |
| First win: Rift | 0.36 s | 0.18 s |
| First win: Library | 0.78 s | 0.22 s |
| First win: Neon Arcade | 0.62 s | 0.36 s |

- The orb a finished word sends at the boss: `#fff 20%` as a first stop adds a hidden one at 0, so it counted as five stops (0.21 s).
- Colour filters on the boss's flinch, the finished-word hop, the Check flip and Arcade's squares: gone.
- Rift's and the secret worlds' board glow: a box-shadow, not an animated `drop-shadow`. Robot's trophy: a glow behind it.
- Rift's wings: each row's feather is drawn once (a see-through gradient on the graphics chip took 0.2 s).
- Library's endpaper (Rive) had five stops. No other win piece does (`stops` counted over tools/rive/art).
- Tiny `drop-shadow` filters on every decorated square: typing in a fight, Coral Reef 86-99 -> 116-117 fps, Acorn Woods
  111-112 -> 117-118, Candy Hills 114 -> 118. Snow gained nothing without its own, so it keeps them.
- Typing at full detail, second fight in a browser: all 21 boss fights timed at 111-118 fps (Rift lowest).
- Repeat wins (two pairs): Rift 108-109 -> 114-117, Library 105-107 -> 114-118, Neon Arcade 102-110 -> 114-115, Coral Reef unclear.
- The tracer itself adds gaps of about 0.1 s around 6 s in: time without it.
- Phones: Acorn Woods typing, no clear change (21-34% before, 24-27% now).

## Typing on a phone (2026-12-25)

Simulated phone (390 px wide at 3x, processor slowed 4x), boss fights, OneDrive syncing throughout. Medians of six readings, each version run twice.

| Frames lost | f96c7117 | Now |
|---|---|---|
| Acorn Woods, a key every 0.45 s | 38-56% | 22-23% |
| Acorn Woods, typing fast | 8% | 4-5% |
| Garden, a key every 0.45 s | 16% (one run) | 11-19% (before the last CSS change) |
| Neon Arcade, a key every 0.45 s | 10% (one run) | 8-9% |

- **Older phone typing figures in this file are too high.** The test jumped to another word with almost every key, emptied the board inside the timed part (every square shook), and could finish the board. It now types like a person: along a word, on a settled board, stopping before the end.
- **Typing at an ordinary pace is now the harder case**, because every effect plays.
- **Acorn Woods was wider than the screen:** the acorn counter made the row over the board too wide, which stretched the board and keyboard to about 408 px and changed the page's width as the count grew. The row can no longer stretch the board; in Acorn Woods and Neon Arcade boss fights a phone leaves out "World N · Boss". All other worlds measured 390.
- **Counters that hop** (`.sq-hud`, `.flow-chip`) keep a layer on touch screens: gaining and losing one repainted the page.
- **On touch screens** world counters change once per letter instead of counting up, and a finished word's squares start their wave together with a delay each (`--wave`).
- **Typing fast:** nothing is measured for effects that won't play, the clue no longer slides, and classes that aren't there aren't removed (removing one still restyles).
- **Tried and left out:** walling parts off with `contain` or own layers (about 5%).

## Typing on a phone, normal levels (2026-12-25, later)

Same simulated phone, a key every 0.45 s, medians of six readings, two runs each, 5dd68c49 against now:

| Frames lost | 5dd68c49 | Now |
|---|---|---|
| Garden, level | 23-26% | 10% |
| Garden, level, typing fast (one run) | 12% | 7% |
| Deep Space, level | 7-11% | 5% |
| Snow, level | 5-14% | 5-9% (noisy) |
| Garden, boss fight | 8-12% | 5% |
| Acorn Woods, boss fight | 10-17% | 11-12% |

The other levels (one run each, before these changes) lost 3-10%.

- **Garden:** on touch screens the pieces one letter adds grow in as one picture (`growTogether` in garden.ts) and then join the garden's drawing. Each leaf and petal growing inside the drawing repainted all of it in every frame. Boss fights still show them in place.
- **Snow:** on touch screens the frost's small lines appear instead of drawing themselves, and its drawings have no glow.
- **The background's colour** (it fills in as you solve) changes at once on touch screens: its one-second slide restarted with every letter, so it never stopped.
- **Boss fights:** the arena's flying debris (chaos.ts) rests whenever the arena is asleep, not only while typing fast.

## First wins in Snow and Deep Space (2026-12-25, night)

Time frozen in the first 5 s of the first win in a new browser, before = `676cb62a`, two or three runs each, OneDrive at 300-460%:

| Win | Before | Now |
|---|---|---|
| Snow | 0.94-0.99 s, worst 0.26 s | 0.06-0.2 s, worst 0.09 s |
| Deep Space | 1.1-1.3 s, worst 0.43-0.46 s | 0.57-0.68 s, worst 0.12-0.23 s |
| Classic | 0.57-0.6 s | 0.49-0.5 s |
| Garden, Neon Arcade | | no clear change |

- **The black hole:** its rings used sweep gradients of 13 colours. They're baked by the processor into eight pictures that only turn
  (`prepare`/`bake` in space-scene), one picture every 50 ms while the board charges up. The dark falloff is a picture too.
- **Snow:** the globe is one painted picture (`globePicture`), the frost on each square a small picture that fades in
  (`.sn-rime`; blurred shadows moving on every square stopped the browser again and again).
- **The band of light** is a strip that slides; it used to repaint the board every frame. Deep Space is the only world that clips its
  board (`--shine-run: board-shine-across`).
- **The first big animated piece (0.13-0.18 s in most worlds):** the Rive worker draws two gradient shapes unseen when a puzzle opens (`shade`).
- A page tilted or shaken while a layer inside it fades needs its own programs (`AnalyticClip` in the trace): let such layers finish first.
- Repeat wins (two pairs): Snow 111-113 -> 117-119 fps, Deep Space 111 -> 113-114 (worst gap 100 -> 25-33 ms), Garden unclear.
- Wait 3 s or more after switching world before timing a first win, or the scene's own start-up is counted.

## First wins: the results card and the page shake (2026-12-25, late)

Time frozen in the first 5 s of the first win in a new browser, before = `a0d6777d`, two runs each unless noted, OneDrive around 270%+:

| Win | Before | Now |
|---|---|---|
| Classic (new players start here) | 0.48-0.5 s | 0.12-0.13 s |
| Classic at phone size (processor not slowed) | 1.06-1.14 s | 0.57-0.62 s |
| Neon Arcade | 0.72-0.76 s | 0.38 s |
| Volcano | 0.47 s | 0.25-0.26 s |
| Garden | 0.51-0.65 s | 0.43-0.61 s (no clear change) |
| Deep Space, Rift (one run), Acorn Woods (one run) | | no gain |

- **Rounded corners that clip moving things** (`AnalyticClip` in the trace) cost about 0.1 s per kind of thing. The results card is now a
  rounded `.res-shell` with a square scrolling `.res-card` 7 px inside it. (The scroll bar used to stick out past the corner.)
- **The page shake** (`FX.shake`) also tilted the page a little, which made every clip on the page one of those. It only moves now, and it
  moves the screen (`#app > main`), not the whole app: moving `#app` made the browser redraw a gradient (0.28 s).
- Classic's win piece needed a straight gradient prepared too (`shade` in rive-worker).
- Garden's win measures the board before it changes the page.
- Left: at phone size, the results card's drawn outlines and text (0.14 s) and two in the first 0.3 s; Garden's last letter (about 0.09 s of laying out the page).

## First wins, round 6 (2026-12-26)
First win in a new browser, total frozen in the first 5 s:
- **Deep Space 0.96-1.08 -> 0.59-0.74 s.** Its board clipped its rounded corners only for the scan line. The scan line now fades
  in and out inside the board, so nothing is clipped, and the 0.2 s freeze at the supernova is gone. No board clips now
  (`--shine-run` is gone too).
- **Classic at phone size 0.65-0.72 -> 0.33-0.56 s.** Achievement badges shrank in from 2.2 times their size, so their line icons
  were drawn large, by a slower method (`TessellateStrokes`, 0.15-0.2 s). They grow in from .7 now (`badge-in`).
- The band of light on a toast and on the personal-best pill is a sliding strip too, with no clip (not timed by itself).
- Garden's vines fade in in 12 steps when solved (not timed by itself).

Tried, no clear gain: the clue bar's, clue list's, difficulty row's and account button's rounded clips; panel blur (already off in
play); the background's colour filter. Garden's repeat win, computer quiet: 76-88 fps; without its vines and flowers 93-95;
without the background, side stems, effects canvas or square animations the same as with them. Giving the flowers a layer of
their own restarted their opening animation and showed no gain: taken out.
Acorn Woods' first win did not get slower in round 5 (three pairs).
OneDrive swings from 0% to 500% of a core, and goes up after every edit in the project: a repeat win reads 40 or 88 fps with it.

## Shake, solved board, Coral Reef (2026-12-26, later)
- **The page shake squashed the puzzle screen** (a bug from "the results card and the page shake", `a8d86bc8`): it moved `main`, and
  `#game-view` is pinned to the window, so whatever moves its parent becomes the box it's sized by, 0 px tall. The clue list went from
  761 to 114 px for as long as every shake lasted, and the page was laid out twice. The shake moves the visible screen itself now.
  First wins, total frozen in 5 s: **Deep Space 0.26-0.62 -> 0.10-0.18 s, Volcano 0.18-0.28 -> 0.06-0.13 s** (three pairs, a fourth read 0.41 s).
- **`:not(.solved) svg *`** in two boss-fight rules made the browser restyle every shape on the board when any puzzle was solved
  (20 -> 5-7 ms in Garden, more in a cold browser). The rule hangs on a class of its own, `still-decor` (game.ts). Never end a rule
  that hangs on a class that changes in `*`.
- The win starts two frames after the last letter, so the solved board and the win's own set-up aren't in one frame.
- **Coral Reef on phones:** the light rippling over finished words repainted their squares every frame. It holds still on touch
  screens, and the little fish's tail too: typing at a normal pace in its boss fight **10-15% -> 5-8%** of frames lost.
- Repeat wins, same build as last time: Garden 115-118 fps, Volcano 113-118, Coral Reef 112-120, against 76-91 the night before with
  OneDrive at 0%. So the laptop's own state moves these numbers more than the last few rounds of fixes did; Garden without its vines
  was only 119, so the vines weren't turned into a picture.

## First wins in every world (2026-12-26, evening)

Total frozen in the first 5 s of a first win in a new browser, before -> after (alternating pairs, two runs each): Lava Cave
782-1020 -> 58-142 ms, Notebook 384-444 -> 150-176, Dunes 367-550 -> 100-167, Atlantis 351-425 -> 50-74, Candy Hills ~200 -> 100-224,
Garden 535-792 -> 384-509. Robot ~400 -> 134 (one traced run after). Hollow 183 (no "before").

- **The puzzle screen is always its own layer on computers** (`will-change: transform` on `#game-view`, play.css). A page shake used to
  lift it onto one and drop it back, painting the whole screen again each time (0.3-0.5 s the first time in Lava Cave).
- **A solved board lies flat** (`transform-style: flat`): its 3D layers cost 0.1 s in the first shake.
- **`FX.swell(el, shadow, ms, delay)`** is the glow round a board: a fixed shadow whose opacity moves. Never animate a shadow's
  size: every blur size is a new kind of drawing. Used by the Rift and the four secret worlds.
- **`FX.warm()`** draws one turned, see-through picture on the effects canvas when a puzzle opens (confetti cost 0.1 s at the win).
- Notebook has no band of light (a tilted board clips it slowly); Robot's trophy glow is a small picture (any radial gradient there cost 0.25 s).
- Still there: some reward shows (`board-shows.ts`: wave, heart, spectrum, chase) grow a shadow on each square. Not measured.
