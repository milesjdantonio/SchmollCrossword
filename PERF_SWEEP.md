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
| 17:50 | Finished-word wave through the board runs as a script animation instead of restyling each square | phone typing 43-54% of frames lost (live 37-40%) | 39-47%, level with live | 93a0aa31 |

Board changes that move less than before: one snowflake in five turns, one board flower in four sways, every other stem
up the sides sways, rain's extra rings ripple twice, and finished-square shimmer (ocean, arcade) runs a few times and
then only on the word you're typing.

## What still drops frames

Measured in headless Edge; "phone" is a 390x844 screen at 3x with the processor slowed four times, not a real phone.

- **Typing on a phone: about 40% of frames lost, new and live alike.** It is the animation that plays on a finished
  word: with every CSS animation off it falls to about 14%; the board's wave alone is about 12 of those points.
  Going lower means showing fewer effects on phones.
- **Boss fights:** typing loses 6-20% on a desktop (the first use of each effect compiles graphics shaders), and
  about 90% on the phone profile. Cave lava is the heaviest desktop fight.
- **Collection, Banners:** opening it drops most frames for a moment (the heavier boss banners are drawn live).
  Pictures made ahead, like the Settings world cards, would fix it.
- **First time only:** the first win, the first visit to some islands and reveals, How to Play's first open.

## Leaks

A five-minute boss fight (Thunderhead): page elements, canvases, timers, listeners and memory stayed level.

## Server

My own copy, with no other load: the API and share routes answer in about 2 ms (14 ms with 24 at once). A leaderboard
with 3,000 players reads in about 100 ms the first time, then 2-25 ms. The live site was not load-tested.
