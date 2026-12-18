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

## Pass 1: the new ideas (for the user to pick from; none built)

| Boss | Move | New idea |
|---|---|---|
| Big Eraser | Rub Out | **Eraser Chase:** a big eraser lands and chases your cursor for 6 s; it takes the letter of any square it catches you in. Keep moving, or click it twice to bat it away |
| Big Eraser | Red Pen | **Appeal:** 4 of your right letters get a red X and a 3 s fuse; click each to appeal it or it is erased |
| Big Eraser | Ink Blot | Stronger: the blot is scrubbed away by dragging over it |
| Queen Thistle | Petal Storm | Stronger: brush the petals off the clues with the pointer |
| Queen Thistle | Wilt | **Creeping Vine:** a vine crawls over the board from a corner, locking each square it enters; click its head (it keeps moving) to cut it |
| Grumbleowl | Silent Wings | **Talon Swoop:** a shadow grows over a square; click it within 1.2 s or the owl takes that letter and its neighbours |
| Grumbleowl | Stash Raid | Stronger: a thief runs off with the ability button you can see; click it within 3 s to get it back |
| King Sourgum | Sugar Rush | **Gumdrop Rain:** gumdrops fall and stick to squares, covering them; click them in the air to pop them |
| Kraken | Ink Jet | **Tentacle Grab:** a tentacle holds a word, locking and shaking it; click its suckers 3 times |
| Kraken | Deep Pressure | **Crush Depth:** the board squeezes smaller, and every wrong letter squeezes it more; right letters ease it |
| Yeti | Avalanche | **Snowball Fight:** snowballs splat white over squares; click a splat to wipe it |
| Thunderhead | Umbrella | **Hailstorm:** 8 hailstones fall one after another and each knocks out the letter it lands on unless you click it in flight |
| Sphinx | Dune Shift | **Sand Wall:** a wall of sand sweeps across the board in 3 s, burying what it passes for 4 s; finished words are skipped |
| Glitch | Glitch | **Dead Pixels:** 6 squares go dead and flicker, and the dead spread to a neighbour every 2 s; click one to repair it |
| Glitch | Combo Breaker | **Idle Penalty:** the boss gains a letter every second you go without typing a right one |
| Glitch | Corrupted Font | **Beat Gate:** a metronome ticks for 10 s; only keys pressed on the tick count |
| Mega Unit X | Autocorrect | Keep the mechanic, rename it (it clashes with the ultimate) |
| Librarian | Haunting | **Haunting:** three ghosts drift over the board; a letter you type under one comes out wrong. Click a ghost twice to banish it |
| Librarian | Lights Out | **Wandering Lantern:** the page goes dark except a lantern the Librarian sweeps over the board; you follow the light |
| Librarian | Possession | **Haunted Clue:** one word fills itself with a believable wrong answer in ghost ink; click it twice to exorcise it |
| Librarian | Poltergeist | **Flying Books:** books fly across the screen; any book crossing the board knocks out the letters it passes; click books to catch them |
| Librarian | Torn Pages | **Scraps:** clues rip off the list one by one and fly around the screen as scraps; click a scrap to put its clue back |
| Magma Wyrm | Pressure Build | **Lava Bomb:** a molten bomb arcs over the screen and lands on a square after 2.5 s; click it in the air |
| Void | Event Horizon | Keep the mechanic, rename it (clashes with the ultimate) |
| Giant Squirrel | Hoard Count | **Acorn Haul:** an acorn flies from each unfinished word toward the boss; click each in flight or the boss gets that letter |
| Giant Squirrel | Shell Game | **Walnut Shuffle:** three of your squares are covered by shells that swap for 3 s; click the right shell or the letters are lost (rename: the Ringmaster has a Shell Game) |
