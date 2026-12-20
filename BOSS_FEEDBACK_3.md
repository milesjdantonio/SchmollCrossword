# Boss moves feedback, round 3 (2026-12-20)

The user was disappointed with round 2: many fixes were partial or not visible. Re-read this and
BOSS_FEEDBACK.md before each move. Each line is done only when it is SEEN working in the video.

- [x] Gummy Bear (Bear Paw): did it even change? Make the change obvious (icon, paw, no spin).
- [x] Skeleton Guards: they must move the arm and attack with the spear; the shield must move to block; show the sword vs shield clash. When they go away, drop into a pile of bones (not sand piles).
- [x] Ringmaster cups (Shells): film a WRONG guess so the punishment shows. (His move is Card Trick; the film picks a wrong card: joker, then the clown cannon wipes 4 letters.)
- [x] Bubble Net: no red ✕ until the whole move is over; until then the only way back is clicking the bubble.
- [x] Ice Spears: grow faster; the player can cut them with the cursor; how much is cut sets how far down the icicle reaches.
- [x] Whiteout: ignore letters already frozen; letters don't melt until the move is over.
- [x] Big lightning (Downpour): strike twice, no big black box above it, no rain, no grey cloud, just the lightning strike. Rename it.
- [x] Storm Drain: does it hit the top letter? No: each of its three drains pulls the BOTTOM letter of its column down; drains made larger and brighter.
- [x] Twister: remove the grey box/oval at the bottom.
- [x] Max Overheat (arcade overheat): should destroy letters.
- [x] Lava Bomb column: leave by sinking down, not shrinking; no tip; only as high as where the bomb landed.
- [x] Dragon Brood (little dragons): must breathe/shoot fire at letters, not just look then explode in fire.
- [x] Dragon Fire (big dragons): fire attached to the dragon's mouth.
- [x] Moon Crush: more damage; the Void's cracks break the moon, then the shards shoot at the board.
- [x] Wormhole: follow Interstellar's wormhole (a sphere lensing the stars behind it, a glowing ring); currently doesn't.
- [x] Holy Spears: preset crack shapes and preset throw points so no crack leaves the board; when the board fully cracks it must break into pieces, not just fall off.
- [x] Tithe of Light: "click each coin to catch it", where are the coins?
- [x] Forgetful Squirrel: more damage; it removes letters from squares that had none.
- [x] Squirrel Stampede: destroys letters where no squirrel is; smaller squirrels, more per row.
- [x] Hollow Tree: background still horrid; squirrels sit off the page; clue nibbling does nothing; nibble clues like the old move on main.
- [x] Tsunami: visuals still among the worst.
- [x] Maelstrom: nerfed too far; make it a smaller section of the board that it fully scrambles and spins (old function, smaller, placed somewhere on the board).
- [x] Sand Spout: buff to the level of Sir Squall's tornado (Twister).
- [x] Burrow Line: holes appear suddenly, last one lingers; sand must fly from the worm to the letters it destroys.
- [x] Sand Ball: still looks like it does nothing.
- [x] Sandpit: make it different from the Whirlpool.
- [x] Sand Roar: sand columns in the same style as the lava columns.
- [x] Crystal Prism: not shown; it vanishes the moment a letter is typed. Bugged?
- [x] Lava Rise (lava floor): one cohesive lava floor, looking like the columns (not reused directly).
- [x] Lava Shield: slower, and the effect not square by square.
- [x] Cursor Overheat: reuse the nice magma columns.

Then review every other move against the same bar, and make a video of only what changed.

Done 2026-12-20: every line above was seen working in `showreel/boss-moves-all.mp4` (13:31, 32 moves). Found on the way: seven CSS
animation names were defined twice (the later copy silently replaced the earlier), which had hidden the Skeleton Guards' sword
in the top-left corner and replaced the bosses' eye blink; the Sand Roar columns were mirrored above the board.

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
