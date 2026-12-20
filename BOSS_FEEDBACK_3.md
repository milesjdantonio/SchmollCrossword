# Boss moves feedback, round 3 (2026-12-20)

The user was disappointed with round 2: many fixes were partial or not visible. Re-read this and
BOSS_FEEDBACK.md before each move. Each line is done only when it is SEEN working in the video.

- [ ] Gummy Bear (Bear Paw): did it even change? Make the change obvious (icon, paw, no spin).
- [ ] Skeleton Guards: they must move the arm and attack with the spear; the shield must move to block; show the sword vs shield clash. When they go away, drop into a pile of bones (not sand piles).
- [ ] Ringmaster cups (Shells): film a WRONG guess so the punishment shows.
- [ ] Bubble Net: no red ✕ until the whole move is over; until then the only way back is clicking the bubble.
- [ ] Ice Spears: grow faster; the player can cut them with the cursor; how much is cut sets how far down the icicle reaches.
- [ ] Whiteout: ignore letters already frozen; letters don't melt until the move is over.
- [ ] Big lightning (Downpour): strike twice, no big black box above it, no rain, no grey cloud, just the lightning strike. Rename it.
- [ ] Storm Drain: does it hit the top letter? (answer + fix)
- [ ] Twister: remove the grey box/oval at the bottom.
- [ ] Max Overheat (arcade overheat): should destroy letters.
- [ ] Lava Bomb column: leave by sinking down, not shrinking; no tip; only as high as where the bomb landed.
- [ ] Dragon Brood (little dragons): must breathe/shoot fire at letters, not just look then explode in fire.
- [ ] Dragon Fire (big dragons): fire attached to the dragon's mouth.
- [ ] Moon Crush: more damage; the Void's cracks break the moon, then the shards shoot at the board.
- [ ] Wormhole: follow Interstellar's wormhole (a sphere lensing the stars behind it, a glowing ring); currently doesn't.
- [ ] Holy Spears: preset crack shapes and preset throw points so no crack leaves the board; when the board fully cracks it must break into pieces, not just fall off.
- [ ] Tithe of Light: "click each coin to catch it", where are the coins?
- [ ] Forgetful Squirrel: more damage; it removes letters from squares that had none.
- [ ] Squirrel Stampede: destroys letters where no squirrel is; smaller squirrels, more per row.
- [ ] Hollow Tree: background still horrid; squirrels sit off the page; clue nibbling does nothing; nibble clues like the old move on main.
- [ ] Tsunami: visuals still among the worst.
- [ ] Maelstrom: nerfed too far; make it a smaller section of the board that it fully scrambles and spins (old function, smaller, placed somewhere on the board).
- [ ] Sand Spout: buff to the level of Sir Squall's tornado (Twister).
- [ ] Burrow Line: holes appear suddenly, last one lingers; sand must fly from the worm to the letters it destroys.
- [ ] Sand Ball: still looks like it does nothing.
- [ ] Sandpit: make it different from the Whirlpool.
- [ ] Sand Roar: sand columns in the same style as the lava columns.
- [ ] Crystal Prism: not shown; it vanishes the moment a letter is typed. Bugged?
- [ ] Lava Rise (lava floor): one cohesive lava floor, looking like the columns (not reused directly).
- [ ] Lava Shield: slower, and the effect not square by square.
- [ ] Cursor Overheat: reuse the nice magma columns.

Then review every other move against the same bar, and make a video of only what changed.

## Research notes (check frames against these)

- **Interstellar wormhole** (Double Negative / Kip Thorne paper "Visualizing Interstellar's Wormhole"): it is a SPHERE, not a
  tunnel mouth. Inside the sphere you see a distorted, lensed view of the galaxy on the far side; at its rim the background
  stars smear into a bright Einstein ring; stars around it are stretched and swirled along circles. Going through it: a
  tunnel of streaking, curved light.
- **Cartoon tsunami** (Moana crashing waves, stylised foam shaders): a crest that rises, steepens and curls over in stages;
  a white foam line along the lip; spray thrown from the peak; bold banded shading (deep body, lighter face, white foam);
  the wave front travels and crashes, then drains back.
- **Fire breath** (sprite effect packs): startup (glow gathering at the mouth), loop (a cone of banded flame tongues that
  starts AT the mouth, white-yellow core near the mouth, orange, red, smoke at the tip, flickering, embers), ending
  (sputter). The cone must stay attached to the mouth as the head moves.
- **Moon shattered** (Infinity War, Titan): energy cracks split the moon into chunks, then the chunks are flung down as a
  meteor storm, each with a trail and an impact.
