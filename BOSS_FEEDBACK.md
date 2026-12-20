# Boss move feedback, round 1 (user, 2026-12-20, after watching boss-moves-all.mp4)

Status key: [ ] todo, [x] done.

## Global rules
- [ ] G1 Any move where the player "holds" something replaces the STANDARD mouse cursor, not the highlight cursor (decisions made earlier keep that in mind).
- [ ] G2 The plastic circles must go, in every ability that uses them.
- [ ] G3 More clickable-target counters in moves that only have "finish a word" as a counter.
- [ ] G4 All emojis good; one duplicate emoji made no sense (find it).
- [ ] G5 Every move enters and clears smoothly and slowly (carried over).

## Outside bosses
- [ ] O1 Daily win page: the spirals in the back don't fit the size of the stats menu (boxes and stats card).

## Bosses 1-15
- [ ] 4.2 Gummy bear: better icon, better paw animation, must not spin.
- [ ] 5.x Bubble net: leaves red squares unless popped.
- [ ] 6.x Ice Spears: nothing seen in video (bugged?).
- [ ] 6.x Whiteout: freeze letters in the board, don't delete all of them.
- [ ] 7.2 Downpour: just the lightning strike that deletes a word.
- [ ] 8.2 Twister: random gray boxes behind it; its moving blocks; original square clickable to bring the letter back.
- [ ] 8.4 Dogfight: missiles destroy 3 letters max, bullets 1.
- [ ] 8.4/8.5 Dogfight and Drone Hoard: click to stop (they are strong).
- [ ] 9.x Beetle: clickable; makes it break what it already went over, then stop.
- [ ] 9.3 Skeleton guards: better visuals, easier sword, guards get off the horse, visibly attack with spear, block first sword attack, much lighter sand they rise from.
- [ ] 9.x Sandstorm visuals less boxy.
- [ ] 10.x Ace trick: show how much damage it did.
- [ ] 11.x Stuck key: clickable to stop? (answer + make it so).
- [ ] 11.x Overheat: visuals/effect minimal; reuse lava-column look.
- [ ] 14.x Lava columns (Lava Bomb): more realistic, matching game's design philosophy.
- [ ] 14.x Dragon Brood: animations too minimal.
- [ ] 14.x Fire breath animations in general much better (research).
- [ ] 15.1 Event Horizon: not chaotic enough while building.
- [ ] 15.4 Moon crush: Avengers Endgame Thanos moon crush; smoke not blocky.
- [ ] 15.5 Wormhole page background: Interstellar wormhole feel.
- [ ] 16.4 Holy Spears: land on the board sides; cracks belong to the board not the spear; final crack on the board; longer board-return animation.
- [ ] 16.x Tithe of Light: counter is counterintuitive, make it different.

## Secret worlds
- [ ] 17.x Forgetful Squirrel dugs: red square shown immediately gives away which hole.
- [ ] 17.x Squirrel Stampede: sometimes deletes letters with no squirrel there.
- [ ] 17.10 Hollow Tree: squirrels don't hold the board; background less detailed than main; tree with hole stays after entering; far more damage (nibble clues and ~75% of board).
- [ ] 18.2 Anchor chain: half cut off; letters must travel with chain; anchor falls to bottom of page with impact.
- [ ] 18.x Tsunami: full visual overhaul (research 2D silly style).
- [ ] 18.x Maelstrom: OP and jumbles so much it can't be read; changes the whole board.
- [ ] 19.x Sand spout: didn't start on a white square, didn't move or do anything.
- [ ] 19.x Burrow Line: much better bite visuals; show how it destroys words (shoots sand up that destroys a bunch).
- [ ] 19.x Sand Ball: click 3x impossible (moves too fast).
- [ ] 19.x Sandpit: letters it takes get red cross.
- [ ] 19.x Sand Roar: better visuals (research).
- [ ] 19.x Sandworm moves: more impactful, make the boss stronger.
- [ ] 20.x Thermal vents: column effect not noticeable.
- [ ] 20.x Magma Rocks: breaking apart not visible; should shoot rocks everywhere.
- [ ] 20.x Crystal prism: not shown in the video.
- [ ] 20.x Magma heart: destroying letters has no visual.
- [ ] 20.x Lava Rise: reuse the great lava column effect.
- [ ] 20.x Lava Shield: destroying blocks has no visual.
- [ ] 20.x Rock Minions: plural but spawns one.
- [ ] 20.x Cursor Overheat: reuse the better lava column effects.
- [ ] 18.x Storm drain: hard to see.

## Video
- [ ] V1 The last 4 minutes of boss-moves-all.mp4 froze.

## Next video (user, 2026-12-20)
- Fix what had to be tested (harness problems, so a move is actually shown working).
- Show ONLY the moves the user asked to change specifically (e.g. Storm Drain being hard to see). Global changes (target counters, cursor, plastic circles) are not filmed move by move.
- V1 cause found: the joined video track ends at 47:37 but audio runs to 51:50 (concat drift). Next join: normalise each clip's video and audio to the same length first (tpad clone + apad + -t).
