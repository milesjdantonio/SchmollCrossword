# Boss moves review (the ordinary attacks, not the ultimates)

The user (2026-12-10): many of the moves don't feel impactful, **especially the Phantom Librarian's**.
There are 135: five for each of the first 15 bosses, ten for the Cursed Angel and ten for each other secret boss
(`Powers.MOVES` in `web/js/powers.js`; what they do is `hitMe` in `web/js/campaign.js`).

## What a move must do to count
1. **Noticed at once:** you see it start, and where, without reading the warning box.
2. **Costs something:** time, letters, or a change in how you play. Looking different is not enough.
3. **Can be answered:** a clear way to block it or fight back.
4. **Lasts or leaves a mark:** a one-second event needs a big hit; a lasting one should run long enough to matter.
5. **Its own:** unlike the boss's other moves and its ultimate.
6. **Works by touch** and at 390 wide.

## Steps
1. **The Librarian first.** Film its five moves with sound and watch them in a real fight.
2. For each weak move, offer the user **three replacements or upgrades**; they choose (as with the ultimates).
3. Build, show, get a yes. That sets the bar.
4. Then the rest, one batch of bosses at a time, in map order: a short film of each boss's moves, each marked
   Keep, Stronger or Replace by the user.
5. Every changed move keeps `boss-signs.test.mjs` happy (chip or mark, reset), the TypeScript port and its drift hash.

## First look at the Librarian (from the code's descriptions; not yet watched)
| Move | Now | Likely why it feels weak |
|---|---|---|
| Haunting (10 s) | fills empty squares with fake letters | only fills squares you hadn't solved |
| Lights Out (8 s) | you only see near your cursor | short, and you mostly look there anyway |
| Possession (12 s) | one clue tells a lie | easy to miss completely |
| Poltergeist (instant) | throws your last finished word off | one word, over in a blink |
| Torn Pages (10 s) | clues cut to their first word | only hurts if you hadn't read them |

## Likely weak elsewhere (to check by watching)
- **Instant, small ones:** Rub Out, Acorn Drop, Dune Shift, Silent Wings, Stash Raid, Umbrella, Pressure Build.
- **Mostly visual:** Ink Jet, Sugar Rush, Corrupted Font, Deep Pressure, Whirlpool, Funhouse Mirror, Loop the Loop.
- **Two of a kind:** the clue scramblers, and the darkness moves (Nightfall, Lights Out, and Thunderhead's old ultimate).

## Pass 1: every move read (2026-12-18), what to change

The user's reason for the Librarian's Haunting: you don't feel anything, it's just letters you know are different and
can be ignored. So the test used here is "does it make your hands or eyes do something different, or give you
something to click, drag or race?" Anything you can ignore by waiting it out or by already knowing the answer fails.

**Kept as they are (about 100):** every move of the Cursed Angel, the Giant Squirrel (except two), Poseidon, the
Sandworm, the Lava Beast and Supercharged Glitch, which already have a click, a drag or a race; and the active moves of
the first 15 (Thorn Tangle, Aphid Swarm, Weed Wrap, Sour Splash, Sticky Floor, Gum Bubble, Butterfingers, Whirlpool,
Tidal Wave, Riptide, Deep Freeze, Whiteout, Numb Fingers, Ice Crack, Lightning, Downpour, Flash Flood, Thunder Roll,
Gale, Twister, Loop the Loop, Cloud Cover, Jet Stream, Riddle, Sand Blast, Mirage, Scorpion Sting, Funhouse Mirror,
Confetti Cannon, Shell Game, Cannonball, Ringmaster's Call, Lag Spike, Echo Bug, Laser Grid, Captcha, Power Drain,
Factory Reset, Wyrm's Gaze, Wildfire, Wyrm Eggs, Devour, Gravity Well, Solar Flare, Collapse, Warp Speed, Crumple, Ink
Blot, Permanent Marker, Hoot Hoot, Acorn Drop, Nightfall).

**Changed or made stronger (28):** Rub Out, Red Pen, Petal Storm, Ink Blot, Wilt, Silent Wings, Stash Raid, Sugar Rush,
Ink Jet, Deep Pressure, Avalanche, Umbrella, Dune Shift, Glitch, Combo Breaker, Corrupted Font, Autocorrect (rename
only), Haunting, Lights Out, Possession, Poltergeist, Torn Pages, Pressure Build, Event Horizon (rename only), Hoard
Count, Shell Game (the Squirrel's: rename and rework).
Name clashes to fix: Avalanche, Event Horizon and Autocorrect are also ultimates; Shell Game is also the Ringmaster's.
