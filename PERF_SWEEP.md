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
| 16:45 | Win: the set piece's graphics shaders are built while idle (the warm-up draws two frames) | about 200 ms freeze on the winning letter | about 66 ms (the first win of a visit still hitches) | next |
| 16:45 | Cave boss lava squares repaint 10 times a second, not 60 | minions 51% of frames lost, molten 43% | 11%, 35% (still the heaviest fight) | next |
| 16:45 | Three JavaScript errors in the Sandworm and Lava Beast moves when a move was cleared mid-update | errors | guarded | next |

Board changes that move less than before: one snowflake in five turns, one board flower in four sways, every other stem
up the sides sways, rain's extra rings ripple twice, and finished-square shimmer (ocean, arcade) runs a few times and
then only on the word you're typing.
