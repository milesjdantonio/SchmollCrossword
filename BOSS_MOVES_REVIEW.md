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

## Pass 2: overhaul (2026-12-18, the user: "the scope is: overhaul")

Read the real handlers, not just the names. What I found: the first 75 moves (15 bosses x 5) are mostly a status laid on your board
for N seconds (hide, blur, flip, shake, delay a key). The only click-to-counter on them is one generic intercept target
(`INTERCEPT` in campaign.js, 21 moves). The 60 moves of the secret bosses (Hollow, Atlantis, Dunes, Cave, Overdrive; the Rift is
the Angel) already have their own thing to do (drag, click, rhythm, race). So the overhaul is the first 75.

**The bar every move must meet:** (1) a thing you can see in the scene, (2) something to do with your hands (click, drag, sweep,
dodge with the cursor, type on a beat, race a word), (3) it ends because of what you do, not just a timer, (4) a visible effect on
the board, (5) its own art and sound, (6) works by touch at 390 px, (7) no two moves of one boss use the same verb.

### Big Eraser (paper)
| Move | New |
|---|---|
| Rub Out | **Eraser Chase:** a big eraser chases your cursor for 6 s and wipes the letter of any square it catches you in (dodge, or click it twice) |
| Crumple | **Fold Lines:** three creases fold across the board, locking the squares past each; drag along a crease to flatten it |
| Ink Blot | **Blotting Paper:** ink spreads from the middle; drag the blotting paper (corner of the screen) over it to soak it up |
| Permanent Marker | **Marker Circles:** the marker circles 2 words and locks what's in them; scribble across the circle to rub it out |
| Red Pen | **Appeal:** 4 right letters get a red X and a 3 s fuse; click each to appeal or it is erased |

### Queen Thistle (garden)
| Move | New |
|---|---|
| Thorn Tangle | **Thorn Hedge:** a hedge grows from a square and spreads to a neighbour each second, blocking it; click thorns to prune |
| Petal Storm | **Petal Storm:** brush petals off the clue list with the pointer |
| Aphid Swarm | Stronger: five small aphids that scatter when one is clicked |
| Wilt | **Creeping Vine:** a vine crawls from a corner, locking each square it enters; click its head to cut it |
| Weed Wrap | **Weed Wrap:** weeds grow over each ability button; drag each weed off |

### Grumbleowl (squirrel)
| Move | New |
|---|---|
| Hoot Hoot | **Jumbled Clues:** 3 hoots, each one shuffles the words of a clue; drag the words back into order |
| Acorn Drop | **Acorn Pinball:** acorns bounce across the board swapping letters they hit; click one to stop it |
| Nightfall | **Fireflies:** night creeps in; click a firefly to light a 3x3 patch for 4 s |
| Silent Wings | **Talon Swoop:** a shadow grows over a square; click it within 1.2 s or the owl takes that letter and its neighbours |
| Stash Raid | Stronger: a thief runs off with an ability button; click it within 3 s |

### King Sourgum (candy)
| Move | New |
|---|---|
| Sour Splash | **Sour Splat:** goo splats over 5 squares, letters pucker and vanish; click each splat to pop it |
| Sticky Floor | **Honey Pools:** honey pools under 6 squares and a letter typed there sticks; click a pool twice to scoop it |
| Sugar Rush | **Gumdrop Rain:** gumdrops fall and stick over squares; click them in the air |
| Gum Bubble | Stronger: the bubble inflates with every letter you type outside it, and bursts over the board at 5 |
| Butterfingers | **Butter Slide:** a pat of butter lands on your square; letters typed there slip to another square of the word; scrape it with a click |

### Kraken (ocean)
| Move | New |
|---|---|
| Ink Jet | **Tentacle Grab:** a tentacle holds a word, locked and shaking; click its suckers 3 times |
| Whirlpool | **Whirlpool Drain:** a vortex grows from the middle and swallows letters; drag the cork into its eye |
| Tidal Wave | **Crab Invasion:** crabs scuttle on and pinch squares shut; click them away |
| Riptide | Stronger: a current drags one row sideways a square every 2 s, wrapping round; finish the row to anchor it |
| Deep Pressure | **Crush Depth:** the board squeezes smaller with every wrong letter and eases with right ones |

### Yeti (snow)
| Move | New |
|---|---|
| Deep Freeze | **Ice Cubes:** 6 squares are frozen in ice; press the right letter 3 times to crack each |
| Whiteout | **Snowdrift:** drifts pile up column by column, locking squares; drag a shovel along a column |
| Avalanche | **Snowball Fight:** snowballs splat over squares; click a splat to wipe it |
| Numb Fingers | **Cold Hands:** a cold meter rises as you type and at full your fingers lock for 2 s; click the hand-warmer to reset it |
| Ice Crack | **Ice Plates:** the board cracks into 4 plates drifting apart; drag each back |

### Thunderhead (rain)
| Move | New |
|---|---|
| Lightning | **Lightning Rod:** after a charge-up the bolt hits the square your cursor is on; keep moving |
| Downpour | Keep |
| Flash Flood | Keep |
| Thunder Roll | Keep |
| Umbrella | **Hailstorm:** 8 hailstones fall one after another, each knocking out its letter unless you click it in flight |

### Sir Squall (sky)
| Move | New |
|---|---|
| Gale | Keep |
| Twister | Stronger: a wind vane on screen shows the flipping direction; click it to lock |
| Loop the Loop | Stronger: a biplane flies a loop and the board does a 3 s barrel roll with it |
| Cloud Cover | **Cloud Cover:** click a cloud to pop it into rain |
| Jet Stream | **Dogfight:** three drones circle the boss; each gives it a letter when it lands, so click them first |

### Sphinx (desert)
| Move | New |
|---|---|
| Riddle | **Riddle:** the Sphinx asks a riddle with 3 answers; a wrong or late click locks two words |
| Sand Blast | **Scarab Swarm:** scarabs crawl across and carry off letters; click to crush them |
| Mirage | **Twin Clues:** every clue shows two versions side by side, one a lie; click the true one |
| Dune Shift | **Sand Wall:** a wall of sand sweeps the board in 3 s and buries what it passes for 4 s |
| Scorpion Sting | Stronger: the scorpion crawls visibly over the board; click to crush it |

### Ringmaster (carnival)
| Move | New |
|---|---|
| Funhouse Mirror | **Carousel Row:** one row spins sideways; type only when your letter's square comes round, or click to stop it |
| Confetti Cannon | **Balloon Bunch:** 8 balloons float up, each hiding a square; click to pop them, but one is a bomb |
| Shell Game | **Shell Game:** three cups drop over three of your squares and shuffle; click the cup with your letter |
| Cannonball | Keep |
| Ringmaster's Call | Keep |

### Glitch (arcade)
| Move | New |
|---|---|
| Glitch | **Dead Pixels:** 6 squares go dead and spread to a neighbour every 2 s; click one to repair it |
| Lag Spike | Keep |
| Combo Breaker | **Idle Penalty:** the boss gains a letter every second you go without a right one |
| Echo Bug | Keep |
| Corrupted Font | **Beat Gate:** a metronome ticks for 10 s and only keys on the tick count |

### Mega Unit X (robot)
All five kept (Autocorrect renamed Over-Correct, to free the name for its ultimate).

### Phantom Librarian (the user: Haunting and Haunted Clue were too lackluster, Flying Books can work)
| Move | New |
|---|---|
| Haunting | **Ghost Hand:** a ghost trails your cursor for 8 s, and each letter you type lands in a neighbouring square with a pale copy where it went; click the ghost twice to banish it |
| Lights Out | **Guttering Candle:** the page goes dark but for a candle at your cursor that gutters out every 3 s; click it to relight |
| Possession | **Shifted Hand:** for 8 s each key types the next letter (A gives B), with a "+1" chip; finish a word to banish it |
| Poltergeist | **Flying Books:** books swoop across the whole screen in curves, each knocking out the letters it passes over the board; click a book to catch it, and they get faster |
| Torn Pages | **Scraps:** clues rip off the list and flutter down; drag each scrap back to its clue |

### Magma Wyrm (volcano)
| Move | New |
|---|---|
| Wyrm's Gaze | Keep |
| Wildfire | Keep |
| Pressure Build | **Lava Bomb:** a molten bomb arcs over the screen and lands after 2.5 s; click it in the air |
| Wyrm Eggs | Keep |
| Devour | Keep |

### Void (space)
| Move | New |
|---|---|
| Gravity Well | Keep |
| Solar Flare | **Flare Burst:** three flares pop at random, each whiting out 3x3 squares for 5 s; click a flare while it charges to dim it |
| Collapse | **Orbit Catch:** the pulled-out letters orbit a black hole; click each as it passes to put it back |
| Warp Speed | Keep |
| Event Horizon | Renamed **Vowel Void** (to free the name for its ultimate) |

### Secret bosses (60 moves): mostly kept, they already have their own thing to do
- **Change:** Giant Squirrel's Hoard Count (**Acorn Haul**: acorns fly toward the boss, click them in flight) and Shell Game (**Walnut Shuffle**, 3 shells swap over your squares), Overdrive's Signal Jam (**Tune the Dial**: drag a frequency slider to clear the static).
- **Film first, then decide:** Giant Squirrel's Splinters and Overdrive's Overvolt.

**Count:** 51 of the first 75 are changed or made stronger, 24 kept; 3 of the secret 60 are changed, 2 to be checked.

## Librarian: built (2026-12-18), replaces the Librarian rows in Pass 1 and Pass 2

The user asked for more variety than "click in time". Ghost Hand and Shifted Hand were dropped (Key Swap already remaps keys, and a typed
incantation is Captcha, and the user has reserved typing a code for Glitch's ultimate). The five that were built, each a different verb:

| Move | What happens | What you do |
|---|---|---|
| Haunted Word | a ghost takes one of your words (violet, jittering) and shuffles the letters you've put in it every ~1.2 s, never into a finished word | **Type it right in order**, first letter to last, with no wrong letter: the run is counted in keystrokes. A slip starts you over and costs a right letter elsewhere. Done: the word is set right and the boss is stunned 2 s. Time out: the word is wiped and goes dark for 10 s |
| Banshee | she sweeps three passes along winding paths she shows first (pass 2 and 3 appear only just before they run) and wipes every letter she crosses | **Drag** one of three salt piles from the shaker under the board onto a path square: she turns back at the pile. All three turned away stuns the boss 2 s |
| Graveyard | a stone grows on every right letter you type (and the ghost adds one every ~2.4 s), freezing nothing but slowing your hands 90 ms per stone (up to 720) | **Finish words**: a finished word's stones crumble. Clear 3 words and the boss is stunned 1.5 s. Stones only grow on right letters, so no word can be locked wrong |
| Poltergeist | 7 books fly across the screen in curves, each knocks out up to 3 letters it crosses | **Swipe** the pointer through a book to catch it |
| Torn Pages | 5 clues rip off the list (the clue bar too) and flutter | **Drag** each scrap back onto its clue, in the list or onto the upper clue bar (it pulses gold when the scrap matches the clue showing there) |

The user's round 2 (2026-12-18): "remove lights out, haunting and séance, then add these three": the three above replace the first Librarian
trio. Lights Out and Séance are gone everywhere (kind keys `lights`, `seance`); the Haunted Word keeps the kind key `haunting`.
Kind keys now: haunting, banshee, graveyard, books, scraps (the old fakeclue, wordthief, oneword, lights and seance are removed everywhere).

Round 3 (the user's notes after watching the first build):
- **Haunted Word is easier:** 3 to 5 letter words that already have a letter, 18 s, shuffles every ~1.9 s; a slip sends the run back two letters (no letter lost); if time runs out the word is wiped and dark for 6 s. No pop-up over the board: a thin timer bar along the word, violet jittering squares, green squares for the run, and the dark word's countdown inside its own first square.
- **Banshee has a new model:** long violet hair, claw hands, a tattered gown of seven tails, hollow eyes with teal pupils, tear streaks and a gaping mouth.
- **Graveyard ends with a bang:** when it ends with stones left, each swells and bursts a 3x3 of squares (staggered), wiping the loose letters in it (marked like any boss hit). Finishing words first clears the stones, so nothing bursts.

Round 4 (the user: friendlier, and a bigger burst):
- **The Banshee is a hoard of eleven tiny ghosts** (pastel, big eyes with a teal glint, cheeky brows, round "oooh" mouths, little raised arms) that follow one another along the path in a wobbling line. The leader wipes the letters; the hoard streams in from the board's edge and marches off the far end. Salt pops them one after another from the front.
- **The Graveyard burst lasts 1.5 s:** the stone shakes and glows while wisps wrap round its 3x3, the wisps and the stone collapse into a bright point (the squares darken as they're pulled in), then it flashes, throws two shockwaves, stars and orbs, and wipes the loose letters in the 3x3 (marked, shaking the screen). Several stones burst one after another, 0.22 s apart.

## Built so far, bosses 1 to 6 and two secret bosses (2026-12-18), replaces their Pass 2 rows

Every move below is its own thing in the scene, ends because of something the player does, and marks the board. Old move code (the previous kinds) stays in `campaign.js` as inert dead code; the new kinds are in the `mv*` kit. Checked in a real fight with sound recording: each move ran and ended with no script errors. Not checked: audio by ear, touch at 390 px, Frost Armor, `big` variants, stacked moves.

| Boss | Move (kind) | What you do |
|---|---|---|
| Big Eraser | Eraser Chase, Fold Lines, Blotting Paper, Marker Circles, Appeal | run, drag along a crease, drag the blotter over ink, scribble a circle out, click each mark |
| Queen Thistle | Thorn Hedge (hedge) | click each thorn |
| | Petal Storm (brush) | brush petals off the clue list with the pointer |
| | Aphid Swarm (aphids) | type the letter on an aphid's square to squash it |
| | Creeping Vine (vine) | click the vine's head |
| | Weed Wrap (weeds) | drag each weed off an ability button |
| Grumbleowl | Jumbled Clues (jumble) | tap the shuffled words in order, round after round |
| | Acorn Pinball (pinball) | click each bouncing acorn |
| | Nightfall (lantern) | type right letters to widen the light |
| | Talon Swoop (swoop) | click the shadow before the owl lands |
| | Stash Raid (raid) | catch the squirrel running off with one of your abilities |
| King Sourgum | Sour Splat (splat) | rub each splat clean |
| | Honey Pools (honey) | mash any key to pull free |
| | Gumdrop Rain (gumdrops) | pop in the air, rub off the ones that land |
| | Gum Bubble (bloat) | finish the sealed word before it bursts |
| | Butter Slide (butter) | drag the butter onto the plate |
| Kraken | Tentacle Grab (tentacle) | drag the tip away |
| | Whirlpool Drain (plughole) | drag the cork into the eye |
| | Crab Invasion (crabs) | swipe each crab off |
| | Riptide (current) | finish the whole row to anchor it |
| | Crush Depth (crush) | type right letters; wrong ones squeeze harder |
| Yeti | Ice Cubes (cubes) | type the right letter three times on each |
| | Snowdrift (drifts) | drop the shovel on each drift |
| | Icicle Fall (icicles) | click each icicle before it drops |
| | Cold Hands (cold) | keys chill you; click the warmer |
| | Ice Plates (plates) | drag each plate back to fuse it |
| Giant Squirrel (secret) | Acorn Haul (acornhaul) replaces Hoard Count | click each acorn in flight, or finish its word |
| | Walnut Shuffle (walnuts) replaces Shell Game | follow the glowing square's shell through the swaps and click it; a wrong or late pick wipes all three letters |
| Supercharged Glitch (Overdrive, secret) | Tune the Dial (tuner) replaces Signal Jam | drag the dial until the static clears and hold it there while the signal drifts |

Secret bosses' Splinters and Overvolt were not changed: they were not filmed first, as the plan said they should be.

## Pass 3: audit and rework (2026-12-18, the user: no menus, every move must do something, refined visuals, smooth movement, Librarian-level impact that scales with the boss)

How it was measured: every move was left alone for 8 seconds with no counterplay while the harness counted the letters on the board, and the moves that only bite when their own timer ends were left alone until they timed out. "Menu" means the move put a card, bar or widget over the page instead of acting on the board or the clue lists.

Rules for the pass:
- A counter happens in play: typing a right letter, finishing a word, rubbing or dragging a piece that is drawn on the board. No cards, no quizzes, no dials.
- A move that touches clues changes both the clue list and the top clue bar.
- A move that is left alone costs letters, on its own clock, and says so.
- Pace scales with the boss: counts, fuses and spread rates divide by `0.9 + k * 0.45` (`f.th.k`, 0 for the first boss to 1 for the last); a move also lasts longer on harder bosses through `f.th.power`.
- A move that times out runs `expire()` (the runner marks a real timeout with `f.timedOut`, so a counter or a cleanse never triggers it).

| Boss | Move | Before (8 s left alone) | Now |
|---|---|---|---|
| Big Eraser | Eraser Chase | 4 letters lost | walks in with momentum, rubs the letter, then erases it |
| | Fold Lines | blocked typing, knob widget | zigzag creases you iron flat, no knob |
| | Blotting Paper | ink did nothing (`f.inked` was never read) | ink wipes the letter it lands on and blocks typing there |
| | Marker Circles | 0 lost, locks words | unchanged, guard for a crash when the drag outlives the move |
| | Appeal | 0 lost in 3 s | unchanged (the fuse is longer) |
| Queen Thistle | Thorn Hedge | 5 lost | bramble art, wipes the letter it grows over |
| | Petal Storm | 0 lost | petals over the clue list and the top bar, leaf-fan cursor; petals left at the end smother letters |
| | Aphid Swarm | 13 lost | bugs crawl with spring physics and mark the square they will eat |
| | Creeping Vine | 0 lost | drawn stem; cut it or it strangles the squares it holds |
| | Weed Wrap | blocked abilities | drawn tendrils, torn off with a drag |
| Grumbleowl | Jumbled Clues | opened a word-picking card, 0 lost | scrambles the real clues in the list and the top bar; finish the word to unscramble; the rest cost a letter each at the end |
| | Acorn Pinball | swapped letters | unchanged |
| | Nightfall | blinds | unchanged |
| | Talon Swoop | 10 lost | unchanged |
| | Stash Raid | steals an ability | unchanged (falls back to nothing when no ability has uses: not fixed) |
| King Sourgum | Sour Splat | 0 lost, goo only blocked | goo lands in a staggered rhythm, the square puckers, then the letter is eaten; rub it off first |
| | Honey Pools | 0 lost | honey spreads to a neighbour and pools left at the end take their letters |
| | Gumdrop Rain | 0 lost | a gumdrop crushes the letter it lands on, with a ring and shake |
| | Gum Bubble | 0 lost until you mistype | swells on its own and with each letter typed elsewhere; bursts over a 3x3 |
| | Butter Slide | 0 lost | the pat slides along the word, and the word's letters slide if it is left |
| Kraken | Tentacle Grab | 0 lost | crushes a letter of the held word every few seconds |
| | Whirlpool Drain | n/a | letters fly into the eye, the radius grows (capped at half the board) and wipes everything inside |
| | Crab Invasion | n/a | crabs pinch the letter they stand on, every 1.3 to 2.6 s |
| | Riptide | shifts a row | unchanged |
| | Crush Depth | reacts to wrong letters | unchanged |
| Yeti | Ice Cubes, Snowdrift, Ice Plates | block squares | unchanged |
| | Icicle Fall | 4 lost | unchanged |
| | Cold Hands | meter panel and a warmer to click | frost creeps in from the board edges ring by ring, fingers freeze at full; finishing a word thaws it; frost left at the end takes letters |
| Thunderhead | Lightning Rod | 1 lost | unchanged |
| | Hailstorm | 8 lost | unchanged |
| | Downpour, Flash Flood, Thunder Roll | not audited | kept from the original build |
| Sir Squall | Twister | a crank widget on screen, 0 lost | a drawn funnel wanders the board, flips Across and Down, scrambles the letters under it; each right letter you type wears it down |
| | Cloud Cover | 5 lost | storm clouds settle on letters and rain on them |
| | Loop the Loop | 0 lost | unchanged |
| | Dogfight | blocks | unchanged |
| | Gale | not audited | kept |
| Sphinx | Riddle (now Hieroglyphs) | quiz card, 0 lost | carved glyphs seal letters one by one; retype the right letter to break each seal, sealed ones turn to dust at the end |
| | Twin Clues (now Mirage) | quiz card, 0 lost | the real clues in the list and the top bar are swapped for lies; finish the word for the truth; each lie left costs a letter |
| | Scarab Swarm | 8 lost | unchanged |
| | Sand Wall | buries squares | unchanged |
| | Scorpion Sting | 3 lost | unchanged |
| Ringmaster | Balloon Bunch | 0 lost | a balloon that floats off the top takes its square's letter |
| | Carousel Row, Shells | block | unchanged |
| | Cannonball, Ringmaster's Call | not audited | kept |
| Glitch | Idle Penalty | progress bar | a rim around the board that cools from blue to red as you idle |
| | Beat Gate | metronome bar and dot | the board's rim goes green on the beat |
| | Dead Pixels | 0 lost in 8 s | unchanged (eats letters when its timer ends) |
| | Lag Spike, Echo Bug | not audited | kept |
| Mega Unit X | all five | not audited | kept |
| Phantom Librarian | all five | n/a | the benchmark for this pass |
| Magma Wyrm, Void | moves | built by the other session | not part of this pass |

Not done in this pass, on purpose: the secret bosses' Tune the Dial (a dial widget, still a control), Stash Raid and Weed Wrap fallbacks when the player has no ability uses, Riptide and Crush Depth (reactive, they only bite when you misplay), and a full telegraph-build-up-hit-aftermath beat structure on every move (only the new and reworked ones have a glow, a layered sound and a shake; the rest keep their original single hit).

Not checked: audio by ear, touch at 390 px wide, Frost Armor, the powered-up (`big`) variants, two moves at once, the Java tests. Letters lost is not the same as damage done: a marked square comes back with one click, so judge impact by how long that recovery takes.

Filmed end to end (2026-12-18): all 70 moves of the 14 main bosses before the Void plus the Void's five, each played the way a player would counter it, in one video (`showreel/boss-moves-all.mp4`, about 20 minutes, a title card per boss). Every clip ran with no script errors. Cold Hands' frost depth was re-checked after the fix: it now creeps in ring by ring (the first ring only appears after several letters) instead of covering the board at once. Not filmed: the secret worlds' moves and the Cursed Angel's ten.
