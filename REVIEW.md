# Things to Review

Everything in the major update that needs your eyes, ears or a decision. When something is ready it moves to
**Ready for you**, with what to look at and how. Tick it off (or write your answer under it) when you're done.

## The frontend rewrite (branch claude/frontend-rewrite, 2026-12-08)

The moved screens' markup matches the old site's in the hidden test browser (wide and phone). Nobody has used it by
hand yet. To look: `PORT=8090 mvn spring-boot:run`, then in `frontend/`
`npm run dev` and open the address it prints.

- [ ] needs the user: to try these pages by hand (a feel and look review the code can't give). **Daily Archive, Stats, Builder, Account/Friends and the FAQ/Privacy/Terms pages** are now React, and **quests (with Home's
      card), scoring, streaks, Home, Settings, the top bar and the puzzle screen** are now TypeScript. All of it should look and behave exactly
      as before. Worth trying: the sound menu's sliders, the zoom, changing keys, the intro (Settings > Play Intro on Open).
- [x] needs the user: to try the Atlas and each tab by hand (a look and feel review). **The campaign, boss art and reward pictures** are now TypeScript too (not React). Worth trying: the Atlas, each tab
      of the Everbook, a boss fight with sound on (the intro's last hit should land on the song), and the Collection's
      icons and banners (they should still move when pointed at). Also the scene behind a campaign
      level: the land should scroll, speed up as you type and surge on a finished word.
- [x] needs the user: a play-through with sound: ears and eyes. **Play a puzzle and a boss fight on the new build.** Scripted play and boss fights matched the old site, with sound
      off; typing feel, sound and touch need a person.

## UX, Atlas and cutscene pass (branch claude/ux-pass, 2026-12-09)

State of the work. Done and pushed:
- UX pass on the non-campaign screens at 1366x768 and 390x667: fixed a double period, an "[object Object]", a keyboard trap on
  Daily (Escape now returns to the controls) and the phone quest gaps.
- Atlas pan: the still land, road and markers sit on a base canvas that a pan only moves (atlas.js, art/atlas.ts). Software-raster pan
  went from 18 to 59 fps at 1366x768@2.
- Atlas art: its own landmarks for every world in web/js/atlas-paint.js and plain/atlas-paint.ts (Snow Day, Haunted Library, Robot
  Factory, Volcano Island, Sky Kingdom, Carnival, Desert, Coral Reef, Notebook, Garden, Acorn Woods, Candy Hills, Atlantis), one style
  sheet in a comment block there. The Hollow-to-Candy road and the sea off the reef were decluttered.
- Arrival scenes (travel.js, art/travel.ts): parallax atmosphere layers (far ranges, light shafts, foreground silhouettes, drifting
  motes) for garden, squirrel, candy, ocean, snow, rain, sky, desert, volcano, hollow, atlantis, dunes, cave, plus matching
  heist-<secret> layers for the secret-world reveals. Scene art reworked: snow (shaded peaks, caps, far ridge), volcano (gradient
  cone, glowing crater), desert (shaded mesas), dunes (face on the buried head), cave (rock, stalagmites), garden (barn, fields),
  squirrel (leaves, mushrooms), arcade (skyline), robot (wall panels, hazard stripe), space (bright stars). Paper, carnival, library,
  rift and overdrive already read well and are unchanged.
- Island scene frame cost: measured with scripts/budget.mjs, home, atlas and island are all on budget (p95 9 ms).
- UX checks of the island, campaign level, Everbook and boss start at both sizes found nothing to fix.
- Story scenes: painted library backdrop (CSS only, end of web/css/story.css).
- Error pages (web/error/*, the in-app error card): checked at 1366 and 390 wide (404, 5xx, /#nonsense, a forced 503): Pip's eyes,
  buttons, retry ring and mini game work; typing in the tiles now holds the 5xx auto-retry. (Rift has no heist scene: heist.js has
  hollow, atlantis, dunes, cave and overdrive only.)
- Phone pass (390x667): Home, Daily, Settings, Builder, level, results and the Atlas have no horizontal overflow. Small text links
  and the difficulty tabs got 44 px tap areas (web/css/app.css, phone block). The compact tool buttons stay as designed.
- Home load hitch (fresh #home load, worst frame about 1.7 s under load): the top-bar fit (app.js fitBar) ran from every observer and
  forced layout each time; it now runs once a frame and skips when nothing changes. The Atlas warm-up's ~500 ms native task right
  after the painted map lands is only partly handled: the map now comes back from the worker in 8 strips (atlas-paint.js,
  atlas-map.js), its first draw (campaign.js) waits for idle and no pending input, and the worker is ended in an idle callback.
  Check with a quiet machine: `OLD_SITE=... node scratchpad/homehitch2.mjs` prints worker message times next to the long tasks.
  Measurements swing a lot while other sessions run browsers.

Not done: the "Giant Steps but Smooth" music replacement (skipped on request). Bosses.ko and the heist art belong to another session
(branch claude/boss-ultimates).

Tools (scratch folder C:\Users\miles\AppData\Local\Temp\claude\s\556118205712\scratchpad): nc\render.mjs and nc\isles.mjs paint the Atlas
and the islands to PNG without a browser; cutscenes.mjs, storyshots.mjs, uxshots.mjs and atlaspan.mjs use the test browser.

## Videos made overnight (2026-12-05)

- [x] needs the user: to watch a 79-minute video. **showreel/ability-video.mp4** (79 minutes): every ability, boss move and corruption trick, a second of quiet
      after each; times are in showreel/ability-video-contents.txt. (It's in showreel/ with the other videos, not docs/:
      it's 874 MB, too big for git.) Moves that stay until clicked are clicked clear in their clips.
- [x] needs the user: to watch the videos. **showreel/supercharged-glitch.mp4** (3 minutes) and **secret-world-reveals.mp4** (now with the supercharge).

## New songs, second round (2026-12-05)

At http://localhost:8090/demo/loops.html, each with the one it replaced. They're in the game on this branch. I can't
hear them, so all I have is measurements.

- [x] needs the user: to listen to the song (measured, not heard). **Poseidon 3, The Last Tide:** your intro, kept exactly, then the same recording cut up with his theme over it,
      a muffled underwater section that opens up again, and the theme at double speed.
- [x] needs the user: to listen to the song (measured, not heard). **Sandworm 3, The Devourer Rises:** built on the phase 1 and 2 recordings. It has far more separate hits a second
      than the old one (5.3 against 2.0) and is brighter and louder, but on hits it only matches phase 2 (5.3), and its
      middle third drops. If it still feels calm, say where.
- [x] needs the user: to listen to the songs (measured, not heard). **Lava Beast 3 and 4:** Infernal Apocalypse (the Cursed Angel's symphonic metal and Magma Wyrm's phase 3
      recordings) and The End of All Things (the Angel's phase 5 and Magma Wyrm's phase 2). Does borrowing from those
      fights feel too familiar?
      Both measure above the versions they replace but still below phase 2 on hits a second (3.5 and 3.2 against 3.9),
      though brighter and louder. Thick layers hide hits from that measure, so your ears decide.
- Your phase 5 pick (the earlier song) measures the calmest of the five (2.2). It's your choice and it's in.

## Apple Music playlist (2026-12-05)

- [x] needs the user: to import the songs into their own Apple Music: an outward-facing step. **Import it:** the new one is in `boss-music/Schmoll Crossword Boss Music 2/` (49 songs, secret worlds and
      Supercharged Glitch included); the steps are in the text file inside. I didn't touch your Apple Music library, and
      the old folder is still there. If a song changes after your review, I'll rebuild it.

## New boss intros (2026-12-05)

- [ ] needs the user: to see and hear the intros in a fight: eyes and ears. **See them in a fight, with sound:** a normal boss opens with the Torn Page, a secret boss with Lights Out. I
      counted Supercharged Glitch as a secret boss; say if it should get the Torn Page.

## Supercharged Glitch (2026-12-05)

- [ ] needs the user: to play it: a feel review. **Play it:** with the beta's Unlock All (or once Haunted Library level 3 is cleared) open the Campaign: the
      supercharge scene plays on the Atlas, then Neon Overdrive stands where the Neon Arcade was. Try a level (its
      corruption meter), the boss (one phase, "glass cannon"), the lair, the island, the rewards (Collection: Supercharged
      Glitch and Supercharged Bit icons and banners; the hero's Surge Spikes, Cable Harness and Glass Cannon) and How to Play >
      Secret Worlds > Glass Cannon.
- Choices I made, say if you want them different:
  - "reduce 5 from the players progress count": the totals drop by the Arcade's 5 levels and show glitched until you
    beat the new boss.
  - Once it has spawned, the old Neon Arcade levels can't be replayed from the campaign (both looks stay in the world
    picker). Say if you want a way back in.
  - Finishing the campaign needs Neon Overdrive beaten once it has spawned.
  - It spawns when Haunted Library level 4 opens ("the 4th level on the next world"), or with Unlock All.
  - Its level music is Neon Arcade's four songs "overdriven" (faster, higher, a little distortion); the boss song is
    "Great Boss". Glass cannon numbers: the boss solves in half the time and attacks 40% sooner, each word you finish
    takes 2 letters off its board, and its attacks need one click to stop.

## Performance and boss backgrounds (2026-12-04)

- **Leaderboard banners and icons now move only while a row is pointed at** (before, the top three and your own row
  always moved). Quest boxes twinkle only when pointed at or being opened. Say if you want any of that back.
- Does the game feel faster now? If something is still slow, which screen?
- [x] **Boss backgrounds:** you picked B, with movement where it makes sense.
- [ ] needs the user: to look at the calmer boss backgrounds: eyes. **Calmer boss backgrounds (2026-12-05):** fight a few bosses, or watch them all at
  http://localhost:8090/demo/lairs.html (the gallery moves now). What moves: Eraser, its desk lamp; Thistle, vines,
  thistle heads; Grumbleowl, hung clues, lanterns, blinking eyes; Sourgum, lollipops, syrup drops, the vat's glow;
  Kraken, two arms, weed, bubbles; Yeti, glints on the ice; Thunderhead, signs, umbrellas, far lightning; Sir Squall,
  **the windmill** (moved onto the big left isle, because the puzzle hid it where it was), pennants, floating isles;
  Sphinx, fires, riddle tablets, the hourglass; Ringmaster, trapezes, balloons, spotlights, bulbs; Glitch, invaders,
  screens; Mega Unit X, gears, belt, crushers, gauge needles, lamps; Librarian, candles, flying books; Magma Wyrm, lava
  falls, smoke, lava bubbles; Void, a slow wheel of letters, rocks; Angel, isles, chains, three feathers; Squirrel,
  hanging roots, leaves; Poseidon, fish, weed, bubbles; Sandworm, the far worm, blowing sand; Lava Beast, shards,
  embers, lava falls, the heart beating. Say what to still or add. On a laptop-size window the puzzle covers the
  middle of each painting, so wide screens show more.

## Ready for you

- [ ] needs the user: to say which parts of How to Play bothered them (it asks for their opinion). **How to Play clean-up:** the chapter list now has sections, Friends has its own chapter, and choosing a late
      chapter no longer pushes the animation off the screen. If "clean up" meant something else (shorter text, fewer
      chapters, a different layout), say which parts bothered you.
- [ ] needs the user: to check they are happy with how Friends works (a design decision). **Friends:** account (top right) > Friends. Save a name to get your code; Copy Invite Link, or give someone the
      code; opening the link adds you. Their numbers show there, and Stats > Friends Leaderboard ranks just you and
      them. How it works, to check you're happy with it: it's one-way (adding someone doesn't ask them, and they add
      you with your code), anyone with your code sees your posted scores, and the stats are only what's been posted to
      the leaderboard in the last 30 days (campaign progress and unposted solves never leave your browser).
- [ ] needs the user: to try the name rules by hand and say if the limits are right. **One name, set in your account:** open your account (top right), type a name and Save. Home's leaderboard and
      Stats > World Leaderboard post under it, and renaming changes your old scores too. A name saved the old way
      reads as "Miles D.". Letters and spaces, 16 at most.
- [ ] needs the user: to look at the new top bar and Home: their layout review. **Top bar and Home, from your review:** Builder replaced the Stats tab; the arrow beside your account opens
      Stats, Daily Archive and Collection; Home's Daily card has no extra links, and the Collection left Settings and
      the Quests card. Streak card > All Stats stays. Links I kept because they're part of what you're doing: the
      results' Archive button (in the archive) and See the Leaderboard, the Everbook's Collection link, and Account's
      Change Icon and Change Banner. Say if any of those should go too.
- [ ] needs the user: to answer the question in it (what came after "make it as wide as 4 quests boxes and make"). **Puzzle of the Week as a weekly quest:** it's the last tile of This Week, the width of four quests. I gave it
      two boxes for solving it (like a weekly quest; it isn't one of the eight for the badge). **Your sentence stopped
      at "make it as wide as 4 quests boxes and make": what came next?**

- [ ] needs the user: to judge which one-word clues counted as vague. **Clues:** the last batch of one-word clues is rewritten (about 3,500). Which ones counted as vague was my
      judgment, and a reread after writing them found some that didn't even fit their answer (fixed; the tests can't
  catch that kind of mistake). If a clue feels wrong or like a coin toss, report it from the puzzle and I'll fix it.

- [ ] needs the user: to decide whether they want those two speed items built. **Two speed items I closed without building (say if you want them):** moving the world backgrounds into a
      background thread (a rewrite of all 21 scenes), and bundling the scripts into one file (5% smaller first
      visit). Instead, a slow machine now also gets the background at half the frame rate.

- [ ] needs the user: to try the Builder and decide its limits (10 an hour, 90 days, no rewards). **Builder** (the Puzzle Maker, now a tab in the top bar): Draw a grid, type answers (they needn't be dictionary words), write
      clues, Create Link, and open the link in another window. Reports on one show an "Open the Puzzle" link and a
      switch-off button on the admin page. Choices to change if you like: anyone can make one without signing in (10
      an hour), they last 90 days from the last time anyone opened them, and solving one gives nothing. The word
      filter catches listed words only, so rude clues in ordinary words can get through; that's what Report is for.

- [ ] needs the user: to decide its rules, and the weekly paid Claude call has never run for real. **Puzzle of the Week:** the wide tile under Home's weekly quests. An 11x11 every Sunday, with its own board under Stats >
      World Leaderboard > Weekly Puzzle. 30 are made (through the week of June 20, 2027). After that the server writes
      each week's itself with your API key (one paid call a week, a few cents); that part has never run for real.
      Choices I made that you can change: 10 points a square, no streak or daily points, and a finished-late week is
      practice.

- [x] **Ringmaster:** your pick, option D (the song's own 38 bars), is in the game.
- [x] **Magma Wyrm phase 2:** your pick, Option B, is in the game.

- [ ] needs the user: to decide on the fairer clues for the hard worlds (their call). **Fairer one-word clues in the campaign (your call on the hard worlds).** About 3,230 vague clues rewritten in
      1,690 puzzles, by hand, no API: REST "Relax" is now "Take a breather"; SEA "Lots" is "Where sharks swim"; TIE
      "Draw" is "Neckwear worn with a suit"; DIE "Croak" is "One of a pair of dice". Per world: Lava Cave 504, Rift
      377, Deep Space 258, Dunes 246, Volcano 203, Atlantis 191, Library 172, Desert 162, Arcade 158, Robot 139, Sky
      118, Rainy City 107, Snow 97, Garden 89, Hollow 76, Candy 73, Notebook 64, Carnival 62, Squirrel 59, Reef 44.
      **This made the hard and secret worlds easier**: one plain replacement was used at every difficulty, though the
      Rift's clues were meant not to be eased. The misdirection, double-meaning, wordplay and synonym lesson levels
      keep their old clues; boss levels (which mix those lessons in) did change.
      **Answered: harder ones for the expert and secret worlds, and they're in.** About 2,700 of those clues are
      now harder (list: src/test/js/harder-clues.tsv), e.g. SEA "Vast number, as of faces" in expert worlds and
      '"At ___" (baffled)' in the Rift. The shipped dailies (now the Daily Archive) lost their vague clues too.
      Play an expert level and a Rift level and say if they're hard enough.

- [ ] needs the user: to decide on the Render split: an outward-facing deploy. **Render split, ready to try (your call).** The website now lives in `web/`, and `render.yaml` describes a
      static site plus the Java server. Nothing is deployed, and today's single service builds as before. Before you
      switch: (1) Render reads the file from `main`, so it waits for the merge; (2) a Blueprint makes new services, so
      check what your current one is called, what is on its disk (leaderboard, reports) and where the domain points;
      (3) the server needs a paid plan for its disk; (4) on the first deploy, check that posting a score and a report
      work through the static site, that the "too many tries" limits count each player separately (Render doesn't say
      which address a rewritten request carries), and that a shared result link shows its picture. If the server's
      address isn't `schmoll-crossword-api.onrender.com`, change the two rewrites.

- [ ] needs the user: to listen to the new reveal soundtracks. **New sound for the secret-world reveals (please listen).** The beeps and squawks are gone: each of the five reveals has its own soundtrack with an orchestra, deep impacts and real recorded sounds, timed to the picture (the squirrels scurry and the oak king roars; the trident whistles, rings and drags down into the sea; the sand circles and erupts; the ground cracks; the Void goes silent before it explodes and the chains snap one at a time). Listen at http://localhost:8090/audio/sfx/scene/reveal-hollow.mp3 (also -atlantis, -dunes, -cave, -rift), or beat a boss that hides a secret world. I checked loudness and timing by measurement; I can't hear them. showreel/secret-world-reveals.mp4 now has them too. The earlier ominous songs (audio/music/secret-*.mp3) no longer play, since each soundtrack carries the whole scene; I kept the files in case you want them back.
- [x] (checked in the code, not by eye: `boss-signs.test.mjs` fails a lasting effect with no chip, mark or reset, and the node suite passes, 100 of 100) **Every boss effect shows while it lasts.** Barnacles, melting letters, Glitch, Dune Shift, Wish Upon a Star, Sapling and Lava Lamp now have a chip under the race bar; Kelp shows on the boss's board. Three moves could do nothing and now don't: Heatwave in a campaign fight (a heat haze over the clues), the robot's Firewall in the Daily/Unlimited Boss (blocks your abilities), and Reboot when nothing is locked (still wipes two letters). Clear Water and new phases now clear everything. All 109 moves have since been forced in real fights in the test browser with no errors.
- [ ] **A new lair for every boss fight.** All 20 are on one page: http://localhost:8090/demo/lairs.html (click one to fill the screen; the button shows what breaks loose in the later phases). Each is built from the boss's story: the half-erased notebook, the syrup vat, the trench wreck, the inside of the storm, the shredder floor, the broken golden cage and so on. In a fight the lair moves a little, changes when the boss is enraged or in a later phase, and falls away when you beat it so the world comes back. Seen in real fights in the test browser (stills).
- [ ] **Icons and banners move like the real thing.** All 48 drawn player icons and every banner's traveller have their own movement now: the firework climbs, bursts and fades; the robot arm lifts a crate at its joints; the umbrella opens in rain; the camel walks; the volcano erupts. Banners cross the way their thing does (the camel walks, the dove flies left, the pencil writes) or stay put and act. Look in Collection > Player Icons and Banners (point at a tile, click to replay). Photographed in the browser mid-move; say if any looks wrong in motion. The Globe, boss and companion icons are as before.
- [ ] **Boss fights are staged in each world's own painting.** The flat gradient, spinning rays, faded giant and flat horizon are gone from fights: behind the board is the world's scene, tinted in the boss's colour, with its weather and phase chaos on top. On wide screens the boss stands large above its panel; in secret worlds the painting leaves its boss out so there is only one. Fight any boss (Unlock All) and say if it's too busy or too dim; it's easy to put back. Credits are unchanged.
- [ ] **Secret bosses are visible beside the board:** in Atlantis, the Sunken Dunes and the Lava Cave, the puzzle moves right and the painted boss stands in the space to its left (computer screens; on phones nothing changes).
- [ ] **Secret-world reveals repainted:** behind each theft is now the beaten world's own painted scene, which turns into the secret world's painting (Atlantis is dived down to), with the ground, oak, trench and rocks shaded to match. Beat a boss that hides a secret world, or watch showreel/secret-world-reveals.mp4. The Rift's arrival is unchanged. needs the user: the reveal is a look-and-feel call (the old video is gone; beat a boss to watch it).

- **Secret bosses' corruption abilities:** each secret world now has its own. Rift: the whisper, the holy seal, Judgment, corrupted letters. Hollow: leaves, a letter stashed in a hopping acorn, Nut Scatter (false letters), letters that hop. Atlantis: bubbles, a current you anchor, High Tide (bottom rows under water), swapped letters. Dunes: quicksand, three mirages (only one casts a shadow), Sand Cover over a word, swallowed letters. Cave: spreading wildfire, a molten column not to type in, Meteor Shower craters, your newest letter melting. Feathers/clue covers/dimming are still shared in kind. The boss *fight* moves weren't changed.
- **Also fixed:** companions in every secret world said "the angel is watching". The Celestial Rift's level 4 had no song file; it reuses level 1's (say if you want a new one).

- **Box button after a puzzle:** a wide gold "Open Your Box" button, in its usual place under the quests (on short windows you scroll to it). Fixed on the way: Escape during a box opening closed the results behind it, and from Home it stopped boxes opening until a reload; Tab walked the hidden screen.

- [ ] **Secret world wins.** The Great Hollow (the oldest oak wakes and breathes fireflies), Atlantis (a temple rises round the board and a trident strikes it), the Sunken Dunes (a giant worm leaps the board and a sun disc rises) and the Lava Cave (crystals burst up and forge a star). Solve a level in each (Unlock All) and say which should go further. They're drawn on the effects canvas, not Rive. needs the user: which should go further is a call of taste.
- [ ] **Rewards polished.** Weak icons redrawn (camel, dove, robot arm, fleur de lis, medals, firework, swirl, swords, magician, octopus, shell, honey, wrench, volcano, shooting star, notes); the globe just spins; icon particles now fly behind the picture; win-effect previews are laid out by how each one moves (so Confetti, Streamers, Stars and Star Shower no longer look alike); typing-trail previews leave the letter clear. Look at Collection > Player Icons, Banners, Win Effects, Typing Trails. needs the user: a look at the Collection tabs.
- [ ] **Difficulty slope: option A is in.** ![Predicted difficulty of every world](docs/difficulty-slope.svg) needs the user: play a late level and boss; whether it should go further is a decision.
      Volcano Island's and Deep Space's levels 1 to 4 are now 7x7 (new puzzles, hand-written clues, no API), and they
      measure about 4.1 against Notebook's 1 (the other late worlds are 3.7 to 3.8). The Robot and Volcano bosses have
      2 phases and the Void 3, so the final fights total about 14, 14 and 21 (they were 21, 21 and 34). The secret
      bosses bug is fixed: each one now solves at the speed of the world after its parent. Play a late level and a
      late boss and say if it should go further either way.
      Songs that no longer play (the files are still there): Steel Commander (Robot, third phase), Carnage (Volcano,
      third), Claimed by the Void and Trance Boss Battle (the Void, now Outworld, The Final Mega Boss, Pandemia).
- [ ] **Account card, top right.** It shows your whole icon and banner and stays on the top row in every world (the
      bar makes room to its left in worlds with wide letters). The logo stands clear of the AFK button.
- [ ] **Quests from a big bank (2026-12-04).** About 750 daily and 800 weekly quests, built from families (letters, needs the user: whether quests feel too hard, easy or oddly worded.
      worlds, times, boss fights...). Each of the eight places draws on its own part of the bank in turns, new at your
      midnight and every Sunday, the same for everyone. In a two-year simulation no quest came back within 17 days
      (weekly: 17 weeks). Once every campaign level is cleared (secret worlds too), the campaign quest is swapped for
      another. Quests you had this week start over. Say if any feel too hard, too easy or oddly worded.
- [ ] **Clue bar.** Your answer sits under the clue in large boxes, in place of the crossing clue.
- [x] **Boxes.** Waiting boxes glow on the results card; coins come up in about 1 General Box in 5. Checked in `js/boxes.js` (2026-12-09): `COIN_CHANCE = 0.2` for a General Box; the glow is a CSS rule in quests.css.
- [x] **Letter color.** In the Collection's Highlights tab: pick a color for your letters, over any font's colors. Checked in `js/collection.js` (2026-12-09): the Highlights tab has a Letter Color row with swatches.
- [ ] **Icons, banners and the other new rewards.** Open the Collection (Home > Quests, or the account page's Change needs the user: whether any trail gets in the way of typing or any font distracts.
      Icon). To try them all without earning them, turn on the campaign's Unlock All. Every one of the twenty bosses
      has an icon and a lair banner with its own attack; every companion has an icon and a hideout banner with its own
      trick. The secret worlds' ones aren't listed (and boxes never give them) until that world is found; someone
      else's shows as a shadow on the leaderboard. Press one in the Collection to see it go off; point at it to make
      it watch you. They move on your own look, the top three and your row, a prize just won, and under the pointer.
      The plain ones were livened up too: each icon has an act, each banner has someone who crosses it.
      New: 17 moving board colours (Board Colours > Living). Equip one and solve something: it surges when a word
      lands. Dark boards' highlights are now darkened so the light letters stay readable.
      Also new: 12 board shows (Win Effects: Stadium Wave, Big Bang, Whirlpool...), where the squares themselves
      perform when you solve. Point at one in the Collection to rehearse it.
      And the other three kinds: 12 typing trails that act something out at the square (Pocket Launch, Instant
      Garden, Neighbour Nudge...), 12 fonts that move (Jelly Letters through Party Marquee) and 11 highlights that
      draw something moving (Marching Ants, Rising Tide, Orbiting Comet...). Worth a feel: whether any trail gets
      in the way of fast typing, or any font's fidgeting distracts on a big board.
      Icon and Banner Boxes joined the others, which changes which box some of this week's quests show.

- [x] **The changelog (Settings > Help & Legal > Changelog).** Now one "Update 0.8" with no release date and no Checked in `js/changelog.js` (2026-12-09): one release, 0.8, date null, no changes, so nobody is prompted.
      lines yet, as you asked. At release: give it a date and write its changes in `js/changelog.js`; returning
      players then see "An Update While You Were Away" once.

- [ ] **The secret worlds' own companions.** Glim (a glowcap, the Great Hollow), Marlow (a seahorse, Atlantis), Kip needs the user: the stories, lines and voices are for the user's ears.
      (a scarab, the Sunken Dunes) and Pumice (a little stone, the Lava Cave), each with a new story, lines, face and
      voice. Click them on their islands to hear the story. The Rift keeps Vigil.

- [ ] **Secret worlds now take the page.** Beat the boss of Acorn Woods, Coral Reef, Desert Caravan or Volcano Island
      and, instead of the page flying to the book, you see it stolen; the page is only yours after beating the secret
      boss. The omens and riddles are gone. To watch one: beat one of those bosses on a save that hasn't. A save that
      already beat one (without finding its secret world) sees the scene on the next visit to the campaign map, and
      its page count drops by one until the secret boss is beaten. "The Everbook is whole" now needs those four pages
      back too. The Celestial Rift works as before (it never held a page).

- [ ] **The new Stats page (made overnight, without being able to ask you).** Open Stats and click through the six needs the user: the choices (rank names, tabs, 14 days) are the user's call.
      tabs. Choices I made that you may want changed: rank names by total daily points (Newcomer 0, Solver 500,
      Regular 1,500, Sharpshooter 4,000, Expert 9,000, Master 20,000, Grandmaster 40,000); the World Leaderboard
      moved into its own tab; the Campaign tab is new; History shows 14 days, then Show Older.
- [ ] **The bigger board.** Play a campaign level, a boss and an old daily. The clue you're on is now one strip with
      the answer so far at its right; the timer, status messages, your moves, items and Check/Reveal are in a column
      left of the board.

- [ ] **Set up Google sign-in (only you can do this; about 15 minutes).** It stays switched off until these are done. needs the user: only they can make the Supabase and Google accounts.
      1. At https://supabase.com make a free project. In **Project Settings** copy the **Project URL** and the
         **anon / publishable key** (this one is meant to be public; never use the `service_role` or secret key).
      2. In https://console.cloud.google.com open **Google Auth Platform**: fill in Branding and Audience, then
         **Clients > Create client > Web application**. Authorized JavaScript origins: `http://localhost:8090` and
         `https://schmollcrossword.com`. Authorized redirect URI: copy the **Callback URL** shown on Supabase's Google
         provider page (it looks like `https://<project>.supabase.co/auth/v1/callback`). Save the Client ID and secret.
      3. In Supabase **Authentication > Providers > Google**: paste the Client ID and secret, and enable it.
      4. In Supabase **Authentication > URL Configuration**: Site URL `https://schmollcrossword.com`; Redirect URLs
         `http://localhost:8090/**` and `https://schmollcrossword.com/**`.
      5. In Supabase **SQL Editor**, paste and run `supabase/schema.sql` (the database plan is in
         [SUPABASE.md](SUPABASE.md)).
      6. Give the game the two values as environment settings (on the host, and locally), not in chat:
         `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Locally in PowerShell:
         `$env:SUPABASE_URL="https://....supabase.co"; $env:SUPABASE_ANON_KEY="..."; $env:PORT=8090; mvn spring-boot:run`

- [ ] **Every world, redrawn** (2026-11-27). All 16 worlds have new backgrounds and win animations, built with needs the user: which worlds still feel off is a look-and-feel call.
      Rive and Motion to the Celestial Rift's level of detail. Look at each one in light and dark, and win a puzzle
      in each, then say which ones still feel off:
      - Garden: countryside, windmill, a Rive wreath.
      - Notebook: a lamplit desk, or a blueprint at night; Rive doodles and stars.
      - Rainy City: a café street; a Rive umbrella.
      - Desert: dunes and an oasis; a Rive treasure chest.
      - Carnival: a big top and a Ferris wheel; a Rive strength tower.
      - Robot Factory: a hall with arms and a conveyor; a Rive trophy.
      - Sky Kingdom: floating islands and a castle; a Rive balloon.
      - Volcano Island: a stratovolcano across a lagoon; two Rive tikis.
      - Neon Arcade: a synthwave drive with palm rows; a Rive neon marquee.
      - Haunted Library: a two-storey hall with a clock that tells the real time; a Rive grimoire.
      - Candy Hills: a candy castle and a chocolate waterfall; a Rive piñata.
      - Coral Reef: caustics, a shipwreck, a clam; a Rive giant clam and pearl.
      - Snow Day: alpine peaks, a frozen lake with a skater; a Rive snowman.
      - Acorn Woods: painterly autumn woods; a Rive squirrel and golden acorn.
      - Deep Space: a galaxy and asteroids by night, a sunlit solar system by day; a Rive rocket.
      - Classic: a Rive seal.

- [ ] **Louder top volume.** Master Volume now starts at 80%, which is as loud as 100% was; 100% is twice that needs the user: ears (the mapping is right in `util.js`: default 80%, +6 dB at 100%).
      (+6 dB). Your saved volume was moved to the same loudness (96% shows as 77%). Try 100% in a boss fight and say
      if it's too much or not enough.
- [ ] **The stretched background in Chrome.** Found one cause: in Chrome the background was drawn for the window needs the user: look in Chrome with a scrollbar.
      including its scrollbar and then squeezed into the page beside it (Vivaldi's scrollbars float, so it looked
      right there). Fixed; open a page with a scrollbar (Home, Stats) in Chrome and say if it still looks stretched.
- [ ] **The black box in Deep Space's win.** You found it in the win animation: the black hole's dark backdrop was needs the user: win a puzzle in Deep Space, light and dark, and look at the edges.
      a rectangle that moved with the board. It's now a soft fade over the whole screen. Win a puzzle in Deep Space
      (light and dark) and say if any edge still shows.
- [ ] **Home, Stats and Settings** (2026-11-26) were redone so they don't read as AI-made: the greeting is the needs the user: whether anything feels off.
      title with what's left today, each daily is a row (the small boards are gone, as you asked), the week is a row of
      crossword squares, and every panel is flat in the world's own colours. Open Home, Stats and Settings in a few
      worlds and say if anything feels off.

- [x] **Pick a campaign design.** Answered (2026-11-07): a mix of A (World Stage) and B (The Everbook), combined
      as I see fit. The combined version will be at http://localhost:8080/demo before it goes into the game.
- [x] **Redesign direction.** Answered: the campaign screen gets the big redesign; Home gets a refresh, not a
      remake; options to pick go at a local /demo page.

- [x] **The live site.** It answered "503 unavailable" before any change, but it's up again and serving the update
      page (checked 2026-11-07).
- [ ] **Your API key on the host.** The shipped dailies end on November 29. The live version (the one behind the **[needs the user: the key is a secret typed into the host's dashboard; nothing to check from here]**
      update page) then writes each day's puzzles with your Anthropic API key the first time someone opens them,
      about 4 cents a day. Make sure the key is set on the host and has a spending limit. The update replaces this
      with dailies made weeks ahead.

- [x] **New clue style (AI).** Approved (2026-11-07): "I like the new clue style". The clue writer now avoids bare one-word synonyms. A live test on 2026-11-07 (three
      puzzles, about 4 cents) wrote these. Say if this is the style you want before I rewrite the campaign's clues
      to match:
      - Easy: TOPS "Blouses and tees, say"; ERROR "Typo, for one"; SEVEN "Number of days in a week";
        ORDER "What you place at a diner"; RENT "Monthly payment to a landlord"
      - Medium: BOSS "Manager who signs off on your vacation days"; WHILE "Once in a ___ (occasionally)";
        LEMON "Dud of a used car, slangily"; SALON "Hair stylist's workplace"; OTHER "Alternate, as in 'every ___ day'"
      - Hard: FENCE "Receiver of stolen goods, or what a picket forms"; FACTS "Things that are stubborn, per John
        Adams"; OCEAN "Where a whale's commute takes place?"; TIFF "Minor spat between friends"
- [x] **Fix the live site's next three weeks of dailies?** Yes (2026-11-07: "you may push to main the fix to the
      next 3 weeks of dailies"). The dailies shipped for November 7 to 29 are the ones
      players get on the live site now. Seven of them repeat an earlier puzzle (Easy on Nov 11, 12, 14, 19, 26, 27
      and the Boss on Nov 9), and many of their clues are the bare synonyms you didn't like. Changing them on the
      update branch would do nothing (the branch isn't live), so it would mean a small push to `main`. Reply "fix
      the live dailies" if you want that; otherwise they stay as they are.

- [x] **The family word list.** Approved as it is (2026-11-07). Answers that never appear now, at any difficulty (`src/main/resources/family-words.txt`):
      sex and nudity words (SEX, SEXY, NAKED, NUDE...), drinking (BEER, BOOZE, DRUNK, VODKA, TIPSY...), crude words
      (CRAP, DAMN) and playground insults (MORON, SISSY, PANSY). 77 campaign puzzles that used them were taken out
      (every level still has 20 to 25). PEE and BRA stay, with clean clues ("Letter between O and Q", "Support group
      member?"). Tell me any word to add or take off.

- [ ] **Daily email and the admin page** (built; they switch on when you set these in the host's environment **[needs the user: the host's mail and admin settings are theirs to set; the code and tests are in]**
      settings, not in chat, once the update is live). For schmollcrossword@gmail.com: turn on 2-Step Verification,
      make an App Password, then:

      | Name | Value |
      |---|---|
      | `SPRING_MAIL_HOST` | `smtp.gmail.com` |
      | `SPRING_MAIL_PORT` | `587` |
      | `SPRING_MAIL_USERNAME` | `schmollcrossword@gmail.com` |
      | `SPRING_MAIL_PASSWORD` | the App Password |
      | `REPORT_EMAIL_TO` | where the summary goes (any address) |
      | `ADMIN_KEY` | a long random password for `/admin.html` (your old `REPORTS_KEY` also works) |
      | `MAKE_DAILIES_AHEAD` | `7` (keeps a week of dailies ready; each day is a few cents) |

      The email comes at 8:00 each morning: dailies ready, failures, what Claude cost, players, reports.
      `/admin.html` shows the same, lists reports, and can switch off a bad daily or hide a name.
- [x] **The Beta strip** stays on (2026-11-25: "leave it on").
- [ ] **The four secret worlds.** Turn on Unlock All in the Beta strip; each sits in the dock right after its parent **[needs the user: the secret worlds look right in the Atlas and in fights (seen 2026-12-09 at 1366), but the dock order and the reveal scenes want their eyes]**
      world (the Great Hollow after Acorn Woods, Atlantis after Coral Reef, the Sunken Dunes after Desert Caravan, the
      Lava Cave after Volcano Island). Each now has its own scene, board decorations, boss, arena, arrival scene,
      hero gifts, music, 4 abilities and 6 boss moves (none copies of another world's), each with its own animation.
      Still borrowed from the parent: the title card, screen transition and sounds. Tell me what to change first.
- [ ] **The secret worlds' music.** Poseidon's phases 1-2, all three of the Sandworm's and all five of the Lava Beast's **[needs the user: music is judged by ear; I can only measure it]**
      are now composed for the game (2026-11-26). Listen in `boss-music/18-atlantis (Poseidon)`, `19-dunes (The Sandworm)`
      and `20-cave (The Lava Beast)` ("as the game plays it", and "whole loop, then past the seam" to check the loop).
      The level songs and the Giant Squirrel's are still the CC0 picks in `17-hollow...` and `levels (secret worlds)`.
- [x] **The live site closes on November 29** (pushed to `main`): a countdown until then, then a "sorry, under
      development" page with no way in; no paid Claude calls from that day.
- [x] **"Giant Steps but Smooth"** (Rainy City level 3, `web/audio/music/level-rain-3.mp3`). (seen 2026-12-09: Rainy City 3 is now "Coffee House Bump" by OatCog (CC0, human-made); "Giant Steps but Smooth" is gone from the game and the credits)
      It may be an arrangement of John Coltrane's "Giant Steps", which is still under copyright. Only listening can
      tell; if it is, it gets replaced.

- [ ] **Offline.** Open the game once, then turn off your Wi-Fi and reload: it still opens, today's dailies and any **[needs the user: a real offline test on the deployed site (service worker, cached dailies)]**
      puzzle or level you've opened still play, and a note in the corner says the leaderboard and new puzzles need
      a connection.

- [ ] **Standard sounds.** Typing, clicks, finished words, mistakes, coins and the win now use plain interface sounds **[needs the user: sounds are judged by ear]**
      (the same in every world) instead of wood taps, casino chips and glass clinks. Hear them all at
      http://localhost:8090/demo/sounds.html. Tell me which still feel wrong.

- [ ] **Reward boxes.** Every quest now gives a box: open it from Home's Quests card (or the results card). It drops **[needs the user: the box opening is a feel and taste check; the code and tests cover the drop rules]**
      in, shakes and bursts open, then a reel of rewards spins and lands on yours, in its rarity's colour. It never
      gives something you already have. Six quests a day and six a week; all six weekly give three more boxes. In the
      Collection, things go from Common to Legendary, with the rarity buttons on the right. Tell me how the spin feels
      (speed, length, sounds) and whether the odds seem right.

- [ ] **Daily Quests and the Collection.** Home's Quests card now has today's three small quests too (20 coins **[needs the user: a play check of today's quests and the Collection]**
      each; all three give a board colour). Open the Collection from that card or Settings > World: 100 board
      colours and 23 letter styles, each with a preview, to win in the quests or buy with campaign coins (the
      legendary ones only from Weekly Quests). The Beta strip's Unlock All opens all of them.

- [ ] **Weekly Quests.** On Home, under the Daily card: three quests for the week (the same for everyone, new each **[needs the user: a play check of the weekly quests]**
      Sunday), each with a reward: a board colour (Gold, Midnight, Rose or Mint, for any world's board; pick it on
      the same card) or a new part for your hero (in the hero maker once won). Finish all three for the week's
      badge. Tell me if the quests are the right size for a week, and what else you'd like as rewards.

- [x] **The Daily Archive.** On Home, under the Daily card, open the Daily Archive: a calendar of every earlier (seen 2026-12-09: opened in the test browser at 1366 and 390 wide: a calendar of every day with a dot for each difficulty, no overflow; the practice note reads right)
      day, drawn like a crossword grid. The coloured marks on each day are its Easy, Medium, Hard and Challenge, filled
      in once you've solved them. Pick a day, play one: it's practice, so no points or streak. Surprise Me picks one
      you haven't done. A day joins the Archive once it's over everywhere in the world, so yesterday's shows up around
      7 a.m. New York time. Tell me if the calendar idea works for you.

- [x] **Boss fights, redone.** Start any boss fight on a computer: the site's menu bar is gone, the race bar sits (seen 2026-12-09: boss fights seen at 1366 for 16 worlds (ultimates run): no site menu bar, the race bar on top, the clue bar, the boss and its panel; looks as described)
      next to the title, your board is much bigger, and your three abilities are a column right beside it (keys
      1-3 still work). The clues and the boss are down the right side. Tell me what still feels off: sizes, what's
      where, anything you look for and can't find.

- [ ] **The Carnival, redrawn.** Pick Big Top Carnival in Settings and look at it by day and by night: hills **[needs the user: the redrawn Carnival is a taste check by day and night]**
      with a little town, a wooden coaster with a train running on it, a drop tower that rises and falls, a
      detailed Ferris wheel, a big top with a curved roof and a lit marquee door, a carousel with horses going
      round, three game booths, people strolling, a popcorn cart, lamp posts and a balloon seller. At night it's
      all bulbs, searchlights and fireworks. Tell me what still looks flat.

- [ ] **Music when a secret world is found.** Each of the five secret worlds now has its own short dark piece **[needs the user: the secret-world reveal music is judged by ear]**
      that plays under the "You Found a Secret World" card: a low hit, then a slow loop that keeps going until
      you close the card. Lava Cave (taiko and low brass), Atlantis (harp and flute), the Great Hollow (pizzicato
      and clarinet), the Sunken Dunes (frame drum and shanai), the Celestial Rift (organ, choir and celesta).
      I composed them but can't hear them: tell me if one is too loud, too long, or not creepy enough. To hear
      them without finding the worlds: `web/audio/music/secret-<world>.mp3`.

## Coming up

These aren't ready yet. Each one moves up when it is.

- [ ] **Before the merge.** A play-through checklist of the finished update before it replaces the live site. At **[needs the user: the final play-through before the merge is theirs]**
      release: turn `UPDATE_NOTICE` off in app.js and set 2.0's last date in `js/changelog.js` to the release day.

## At release: merging into `main`

`main` has one commit that `major-update` doesn't (025812f, the countdown on the update page that closes the old
site on November 29). It isn't needed in the new version, but a plain merge would carry it in:

- `ClueWriter.java` conflicts. Keep the `major-update` side: the `CLOSED_FROM` block refuses every paid clue call from
  November 29 on, so with it the new site could never make a new daily.
- `app.js` merges without a conflict and brings the countdown with it. Turn `UPDATE_NOTICE` off (or remove the block).

## Accessibility settings (2026-12-04)

- Settings > Accessibility: Text Size, Mistake Counter, Boss Assist. Effects > Still. A new Keys card.
- My choice to check: Boss Assist (35% slower solving and attacks) still gives full stars and rewards, and does
  nothing in the Boss of the day because its points go on the leaderboard.

## Two music loops changed (2026-12-04, please listen)

Cursed Angel phase 1 (rift.mp3) and Magma Wyrm phase 2 (volcano-p2.mp3) faded to silence for 2 to 3 seconds before
repeating. They now loop on the measured "new" points from /demo/loops.html, with a 60 ms crossfade baked in.
To go back: songs.json loopStart 6.5, loopEnd 139.3188 (rift) and 168.7512 (volcano-p2), and the two mp3s from the
commit before this one. The other loops you passed are now in the game too (2026-12-04): Old Grumbleowl, King Sourgum, the Kraken, the Yeti,
Thunderhead, Sir Squall 2, the Sphinx, Mega Unit X 1 and 2, Magma Wyrm 1, and the Void 2 and 3. To go back, take
`web/audio/music/` from before that commit.

## Four new moves for each secret boss (2026-12-04, please play them)

Every secret boss now has 10 moves, like the Cursed Angel.
- Giant Squirrel: Winter Stash (buries letters; click a mound 3 times), Splinters (Backspace takes the whole word),
  Shell Game, Nibbled Clues (vowels vanish)
- Poseidon: Maelstrom (hit the swirl), Undertow (one direction shuts), Air Bubbles (pop them), Drowned Words
- Sandworm: Quicksand (new letters sink unless right), Scarab Swarm (hit it), The Hourglass (finish a word in time),
  Mummy Wraps (clues wrapped until you finish a word)
- Lava Beast: Obsidian Crust (click 5 times or type beside it), Steam Geyser (hit the jet), False Slag (click twice),
  Long Fuse (finish a word before it burns on)
Their strength and timing are my guesses: say if a fight now feels too hard.

## Gallery, skill book and world rewards (2026-12-04)

- Everbook > Gallery is new; Everbook > Skills now opens each skill (tip, example, Practise).
- A world with three stars on every level pays 150 coins and 2 reward boxes, once (worlds already mastered pay on
  the next campaign visit). The amounts are my choice.

## Friend challenges (2026-12-04)

- On a daily or Archive result: Share > Challenge a Friend. The link carries your time and hints (no name).
- Winner rule (my choice): fewer reveals, then fewer checks, then the faster time. The Boss has no challenge.
- Times in a link can be edited by hand; it's a friendly comparison, not a leaderboard.


## Your OpenGameArt songs are in (2026-12-04)

All five packs are by Juhani Junkala (SubspaceAudio), CC0. "First", "fourth" and so on follow the order of the
players on each page. Listen at http://localhost:8090 or in `docs/secret-boss-music/`.

- [ ] Giant Squirrel phase 2: Encounter With The Witches. It measures **calmer than phase 1** (fewer hits a second); **[needs the user: song choice by ear]**
      keep it, or swap the two phases?
- [ ] Sandworm phase 1: Epic Boss Battle. **[needs the user: song choice by ear]**
- [ ] Sandworm phase 2: Stages 6 and 7 of 12 Music Loops, both brought to 106.5 bpm and joined at the bar line **[needs the user: song choice by ear]**
      (about 2 minutes 6 seconds before it repeats). Listen to the change at about 1:01 and the wrap back at 2:13.
- [ ] Sandworm phase 3 is still the old composed song and measures calmer than phase 2 until The Devourer replaces it. **[needs the user: song choice by ear]**
- [ ] Poseidon phase 3: Stage 9. The old one (Great Boss) is kept for the Supercharged Glitch. **[needs the user: song choice by ear]**
- [ ] Garden level 3: Grasslands. Library level 3: Sneaking Around. **[needs the user: song choice by ear]**
- [ ] The calm pack: A Place I Call Home (Garden 2; Acorn Woods 4 keeps Forest of Hope, your earlier pick), Childhood Friends (Snow Day 4), Peaceful Days **[needs the user: song choice by ear]**
      (Notebook 3), Sand Castles (Desert 1), Summer Memories (Sky 1), Innocence (Celestial Rift 4, which had no song
      of its own). Tell me if any should go somewhere else.

## Your composed songs are in (2026-12-05, please listen)

All on http://localhost:8090/demo/loops.html, each with the old song under it. I can't hear them: I checked them by
measuring loudness, tone and structure only. The orchestra, choir and drums are sampled instruments (a free
SoundFont), so they won't sound like a recorded orchestra; the guitars are those samples' clean guitar through an amp
I built in code, closer to metal but not a real player.

- [ ] **Lava Beast 1-2:** Heart of the Volcano (126 bpm), Cataclysmic Eruption (168). Phases 3-5 changed in the **[needs the user: song choice by ear]**
      second round, above.
- [x] **Lava Beast 5:** you chose to keep the song from before, so it's back and Stage F, Forged in Metal is out. Its
      old title, "Heart of the Volcano", now belongs to phase 1, so I renamed it **The Mountain's Heart**. Say if you
      want another name.
- [ ] **Poseidon 1 and 2:** God of the Deep (126), Wrath of the Tides (156, the same theme twice as fast and darker). **[needs the user: song choice by ear]**
- [ ] **Guitar sound:** the bottom of the page has Lava phase 1 with my built amp (in the game) and with the sample **[needs the user: song choice by ear]**
      set's own distortion. Say which.
- Choices: "Heart of the Volcano" is now phase 1's title, as you wrote it (it was phase 5's). Your descriptions call
  phases 2 and 3 final; the game keeps all five. Phase 4 resolves in D major and then sinks back into dread before it
  repeats, since a boss song has to loop. Loud impacts are drums, timpani and low booms.

## Boss ultimates (2026-12-09, decided overnight without the user)

- All 16 are in. Replay switch is off by default; the Daily Boss and special fights never use one; none runs past
  15 s (The King's Court is a 9 s trial and a 6 s seal, shorter when lines are torn; Continue? stops adding seconds at
  15). Cast in Iron and Burrows react only to letters you type, never ability letters.
- A erased square never shows the right letter in the effect (it would give the answer away).
- To check by eye: each ultimate on a phone, at 200%, with reduce motion, and leaving mid-ultimate. Whether the
  ultimates feel strong enough is the human's call.

## Overnight answers (added by the corruption session)

**"What is the combo for today?"** There is no combo for today; the combo is a boss-fight thing, not a daily. Rules, from `onWord` / `COMBO_GAP` in campaign.js:
- It counts RIGHT words you finish in a boss fight, once per word (retyping an erased right word does not count again).
- A word extends the combo if it comes within 15 seconds of your last right word; after 15 seconds the combo starts again at 1 (the chip counts the seconds down).
- Lucky Rainbow keeps it going (+2 and no time limit for 30 s); Combo Breaker (a boss move) resets it to 1 and stops it for its duration; Wilt and Vent reset it to 0.
- What it does today: a bigger burst and hit sound per step, the chip, a best-combo line in the results, the Combo King achievement (x5) and the Vent ability (spends the combo as heat: up to 10 letters off the boss board). It does not change damage. A plan to make it delay the boss attacks, and widen the window on big boards, is in PROGRESS.md and is not built.

**Error pages and messages (decisions):**
- The shared error card (`U.failCard`: Try Again, Home, Report, auto-retry, retry when back online) already covered the archive, the campaign map and puzzle loading; left as is.
- Boss puzzle failed to load (fight screen): was a raw message with no button. Now the real message from `U.describe` plus Try Again and Back (to the map, or the Daily page). Retrying a Daily Boss doesn't count as a lost attempt.
- Daily Boss toasts ("Couldn't Find Today's Boss", offline/503/etc.): toasts can now carry one button (`action: { label, run }` in `FX.toast`); these get Try Again and stay up 9 s.
- World Leaderboard (Home card + Stats tab): "offline right now" now says offline vs unreachable and has Try Again; also retries by itself when the browser comes back online.
- Java: added `web/error/404.html` and `5xx.html` (Spring Boot serves these from `static/error/` by itself): message plus Home, Campaign and (5xx) Try Again. `render.yaml` gets a no-cache header for `/error/*` (a test requires one per web/ folder).
- Service worker: any page address opened with no connection now shows the kept game page instead of the browser's own offline page.
- Left alone on purpose: inline form messages in Account/Maker/Friends (the form is right there to resubmit) and Home/app-shell screens (coordinator's pass).

**Boss ability sounds (decisions):**
- Every move and ability already has its own synthesized sound (one per kind in `SND`/`BSND`), and each has a measured level cap in `MOVE_LEVEL`/`ABILITY_LEVEL` (browser-measured earlier, then scaled 0.8, or 0.5 for rumbles). I left those numbers alone.
- The recorded layer was shared by 7 pairs at the same pitch: crumple/scripture, ambush/ink, clueswap/twister, fakecheck/riddle, comboban/glitch, mask/static, and the abilities constellation/silver. The second of each pair now has its own recording (grass, plank, click, question@0.8, pluck@0.7, cloth@0.7, glass@1.5), all gentle ones that no other move used. No recorded sound is shared between moves now.
- Not measured: there is no ffmpeg here and no browser, so the loudness of those seven swaps against the boss songs is untested. They go through the same level caps, and all are soft recordings, but a human should listen to those seven once (ambush and comboban first).
## Fairness in the 5-phase bosses (2026-12-09, decided overnight)

- Done: in phases 4 and 5 the boss's catch-up when you lead is capped at +27% speed (was +45%), so the long fights
  don't snowball against a player who has come a long way. Phases 1-3 are unchanged. This changes `CATCH_UP` in
  campaign.ts only (web/js is untouched), so old-against-new comparisons of 5-phase fights now differ on purpose.
- Not built: a checkpoint or "a lost phase restarts only that phase, right words kept" (PROGRESS.md says not built).
  It needs the fight to start at a chosen phase, a saved phase, and a results card that says so. Suggested rule:
  checkpoint after phase 3 is wrong; restart at the phase you lost on, keep that phase's right words (like the Daily
  Boss), start with an empty meter. Needs your say before it is built.
- Not checked: how the new cap plays. Only a human run of the Void's phases 4 and 5 can say.

**Atlas (decisions):**
- Painted map (`atlas-paint.js`, painted once, so no cost per frame): the far sea now darkens with distance from land; a bright shelf of shallows hugs every shore; sandbars, coral reefs and kelp sit just off the coast; the coast gets a sand beach, wet-sand edge, broken white surf and sea-stack rocks; the water has fishing boats with wakes, dolphins, fish shoals, a whirlpool and gulls; the land has ponds, sheep flocks, deer, campfires with tents and flocks of birds. All use their own random streams, so the existing art did not move.
- World islands (`isle-paint.js`, also painted once): every world got its own small life (ladybugs and butterflies in the Garden, penguins in Snow Day, crabs and starfish on Coral Reef, ducks and puddle rings in Rainy City, coins and pixel invaders in the Arcade, and so on, one set each for all 21), and a fourth, smaller landmark (scarecrow, sandcastle, ice spires, carousel, trident, observatory...). The fourth only appears where there is clear room (about half the islands).
- Not touched: the live animated sea in `atlas.js` (the per-frame canvas), so 60 fps is unchanged. Everything above is baked into the pictures.
- Verified by painting the map and all islands to PNG in node (not in a browser or the worker path) and looking at them. A human should look at the real Atlas once, in particular the dolphins and boats near the coast labels.

**Journey vehicles (decisions):**
- Sunken Dunes: a camel at a walk (four legs swinging in pairs, neck nodding, tail swishing), on the road. Atlantis: a golden shell chariot drawn by a seahorse (fin fluttering, tail swishing, turbine turning behind), floating high with bubbles. Neon Overdrive: a low neon car (glowing wheels turning, headlight beam and thruster flaring) on the road, replacing the plain cart. New keyframes `jr-leg`, `jr-nod`, `jr-tail` in play.css. Checked by drawing each over a stand-in hero box; not seen moving in a browser.
- Known red test not from this work: `src/test/effects.test.ts` ("draws and plays worlds ... the same") fails on the branch because commit 90059582 ("World scenes draw at 30 fps while typing") changed `frontend/src/effects/worlds.ts` but not the old script it is compared with. Whoever owns that should make the same change in web/js (or the test's expectation).
## Clues in the secret worlds (2026-12-09, a light automatic check)

- Checked every player puzzle (not boss boards) of hollow, atlantis, dunes, cave, rift and overdrive (about 24,000
  clues): none blank or over 70 characters; no clue gives its answer (the few matches are substrings, like "walnut"
  for NUT). Two puzzles had one clue for two answers and were fixed (hollow-4-v0, cave-2-v15).
- Left as is, for you to judge: about a quarter of the clues are one word (the existing tests allow the standard ones,
  like Wrath for IRE), and the same short clues come back often (Wrath for IRE appears 32 times in the Lava Cave's
  puzzles, "Absolutely" for YES 31 times). Players of one world will meet them again and again. More variety would
  need new clues written; nothing here measures how hard the worlds feel.

**Cutscenes (decisions):**
- Arrivals (`travel.js`): Neon Overdrive had no arrival and fell back to the Notebook scene; it now has its own (a neon car down a night highway toward the Overload's gate, with pylons, arcs and the hero hopping out), plus a sky. It plays once, right after Glitch's remix heist (the made-over world takes the Arcade's slot, so it never counted as a normal arrival); `data.visited.overdrive` marks it seen.
- The thin secret-world arrivals (Great Hollow, Atlantis, Sunken Dunes, Lava Cave) got extra layers via `enrich()`: far scenery that moves less than the camera and near scenery that moves more (parallax), plus small life and particles (caravan and vultures, bats and lava falls, whales, fish schools and jellyfish, a beam from the knothole and a treasure chest). Checked by rendering frames in node, not in a browser.
- Sound timing on every arrival and theft scene: the scene's own big beats (a shake, a flash, a burst of particles) now play a quiet matching sound (splash, rumble, coin, bubble...) as they happen, debounced, off in Still motion. Before, only the Rift had real timing; the others got one chime at the end.
- Boss defeat finale (`Bosses.ko`): every boss now gets last words and a flourish made of what it is (petals, leaves, sprinkles, snow, sparks, embers, feathers, pixels...) plus an echo ring and bell. The two knock-out beat-sheet snapshots were updated (only those).
- Secret-world reveals (`heist.js`) and story scenes (`story.js`) already have their own soundtracks, per-scene timing and effects (all five reveal cues exist); left as they were.
- Every world change already played its arrival in `heroOnMap` (new world on the map, after a boss win and "next world") and through the gates (secret worlds, the Rift); the only gap was the Overdrive remix above.

## Clue variety
- The 40 most-repeated answers (ARE, ATE, ERA, EGO, ONE, YES, REST, ADS, ORE, EMO, …) had one clue dominating (Wrath for IRE 104×, "Absolutely" for YES 132×). Each now rotates through 6–10 hand-written clues of the same kind (plain definition or fill-in-the-blank), chosen deterministically per puzzle slot, so nothing is re-rolled on a rebuild.
- Only the dominant plain clues (15+ uses) were swapped. "?" clues, empty-clue entries, styled lessons and every clue already in vague/rare/harder-clues.tsv were left alone; all new clues are two or more words, so the one-word share fell and the harder tiers stay harder.
- A new clue is skipped in a puzzle if it repeats another clue there, names an answer, or is on the retired world-theme list. Roots like "Place for an earring" (EAR) were dropped after `ShippedPuzzlesTest` caught them.
- Checked: `node --test src/test/js/`, Java ShippedPuzzlesTest, ClueQualityTest, ClueWriterTest all green. 1,776 puzzle files changed, one clue-line each.
- Not done: the other ~25% one-word secret-world clues outside the top 40.

## UX pass (code only, no browser)
- Browser OK arrived later in the session. A first tour (Daily, Builder, Settings, Campaign) at 1366x768 and 390x667 found no horizontal overflow and showed the Daily difficulty tabs cut off on a phone (now fading at the edge) and 29px screen tabs (bigger tap area). The tour clicked by text and stayed on the game view for the wide pass, so Stats, Account, Collection, Everbook, Archive and Credits were NOT captured, and the two phone CSS tweaks were not screenshot-checked.
- Tap sizes: the top-bar "more" arrow (24-30px wide), the mute buttons (32px) and the Daily/Normal mode toggle now have 44px-ish hit areas via invisible padding, so the layout doesn't change.
- Left alone on purpose: the 31-36px top-bar tools (the bar squeezes them with `data-tight`; widening would push other buttons off a 390px screen) and the stats calendar cells (display only).
- Not reviewed: focus order, empty and loading states, and copy for each screen. Those need a browser to judge fairly.
## A lost boss phase restarts only that phase (2026-12-09, decided overnight, branch claude/music)

- Done: in a 5-phase (or 2-/3-/4-phase) campaign boss, losing, giving up or revealing in phase 2 to 5 makes the
  rematch start at that phase. No checkpoint at phase 3: it is always the phase you were in. The rematch keeps the same
  boards (the pick is not rerolled), puts that phase's board in front of you with the right words you finished yourself
  already in (like the Daily Boss carry; never the whole board), and the boss starts on the board you solved before it
  with an empty meter and the moves that phase has. Its phase song plays; the long intro is skipped. A notice says
  "Phase N Again" and how many words were kept.
- The lose card says so ("Phase 3 starts again on the same board, not the whole fight. 4 right words stay in.") and its
  button reads "Restart Phase 3". A win after a restart adds "Fought On From Phase 3 After a Loss" to the results.
- Not changed: phase 1 losses, one-phase bosses and the Daily Boss (which has its own carry) still start over. Leaving a
  fight by the Map button or closing the page is not a loss, so it keeps no restart. If a phase's board can't be loaded,
  the fight starts from phase 1 as before.
- Code: pure logic in `frontend/src/campaign/phase-restart.ts` (unit test `src/test/phase-restart.test.ts`); campaign.ts
  `lose`, `play`, `startFight`, `resumePhase`, `enterPhase` (the phase set-up, shared with `switchPhase`) and `loseCard`;
  the same in web/js/campaign.js (drift fingerprint updated).
- Not checked: **not tried in a browser**. It needs the Java server with real boss boards; only a human run (lose in
  phase 3, press Restart Phase 3) can say how it looks and plays. The unit test covers the logic only.

### Clue variety, round 2 (secret worlds)
- 5,323 of 24,164 secret-world clues were one word (22%). The 60 most-repeated one-word clues (GEE "Golly!" 39×, RUE Regret 35×, WEE Tiny 32×, …) now rotate through 3-5 multi-word alternatives each plus the original, so about 800 were swapped across 544 puzzles; roughly 4,500 one-word clues remain.
- Left alone on purpose: one-word clues in vague/rare/harder-clues.tsv (the harder tier for expert and secret worlds is meant to be short and oblique, e.g. Scull, Schuss, Wapiti), "?" clues, and anything outside the top 60.
- Dropped by the tests: "Went into hiding" (HID), "Go with, as an option" (OPT), "Gooey mess" (GOO) reveal the answer as a word root.
- Green: `node --test src/test/js/`, ShippedPuzzlesTest, ClueQualityTest, ClueWriterTest.

## Boss fairness read-through (campaign.ts, powers.ts, phase-restart.ts; numbers, not played)
Worked out for the 15th-world boss (k = 1) in phase 5, the harshest case:
- Attack gap: 15 s x PHASE_PACE 0.56 = 8.4 s; enraged, x0.65 = 5.5 s. Wind-up: 2.2 s shrinks 8% a phase, floored at 1.6 s. Effect power: 1.35 x 1.08^4 = 1.84.
- **Unfair spot 1 (fixed):** enraged late bosses chain a second move 0.9 s after the first at 70% of the wind-up, which in phases 3-5 is only 1.1-1.2 s, less time than finishing a word takes, so that block was luck. A new floor `CHAIN_WINDUP_MIN = 1.4` s applies to chained moves only (campaign.ts). Earlier phases and worlds already give 1.5 s or more, so nothing else changes; the first move's warning is untouched.
- **Spot 2 (proposed, not applied):** enraged boss speed is `rageSpeed` 1.4 at world 15, but the calm (not enraged) catch-up is capped at 1.27 in phases 4-5. Being far ahead is therefore punished more than being a little ahead. Suggest rageSpeed 1.4 -> 1.3 for phases 4-5 only, once someone has played them.
- **Spot 3 (proposed):** effect power compounds to 1.84x by phase 5 on top of the 15th world's 1.35x, so a stun or freeze lasts nearly twice the world-1 length. Suggest capping `power` at 1.6 in `phaseThreat`.
- **Spot 4 (noted):** Supercharged (Overdrive) halves solve time and attack gap and cuts wind-up to 0.8 s by design; with enraged x0.65 the gap is under 5 s from the start of the fight. That is the point of the fight, but the Calm needs 2 words in 20 s; with a short gap that is the main way out, so a first-time player may not see it. Suggest a one-line hint on the Enraged notice for Overdrive only.
- Phase restart stays unbuilt; see "Fairness in the 5-phase bosses" above.
- Verified by reading and arithmetic plus `tsc` and the 431 frontend tests; not by playing. The numbers above need a human run of the Void's phases 4-5 and the Overdrive boss.

## Error cards and the 404 page (2026-12-09, the user's request)

- In-game problems (`U.failCard`): bigger card, a small puzzle-piece character you can tap, a code chip ("Error 503"),
  a friendly title ("Couldn't Generate Clue" for a 503, no mention of the API or Claude), a plain explanation, a
  "What you can do" list, and Try Again (with the countdown), Play Something Else, Home and Report.
- A page address that isn't a screen (`#nonsense`) now goes to a real 404 page instead of silently to Home.
- `web/error/404.html` and `5xx.html` are rebuilt: Pip (eyes follow the pointer, hops when tapped), a tiny word game
  (fill the tiles), buttons for Home, Today's Puzzle, Campaign, Archive, Builder and Surprise Me, Report with the
  page and time filled in; the server-error page retries by itself with a countdown ring and a pause button.
  The old 5xx page's Try Again was an inline handler, which the site's CSP blocks, so it never worked; the buttons
  now live in `/error/error.js`.
- Not checked in a browser (no browser run yet for these pages): open /error/404.html and /error/5xx.html, and
  /#nonsense, and force a 503 (the Daily on a day with no clue key).

## UX pass: Stats, Archive, Account, Settings, Credits, Collection (wide 1366x768 and phone 390x667)

Captured with `frontend/scripts/screens.mjs` (screenshots plus an overflow and tap-size audit). No sideways overflow on any of them.
Wide layouts read fine. Fixed on the phone:
- Top nav links were 29 px tall: now 36 px.
- Collection: the category and rarity chips took four rows and pushed the items off the first screen: each is now one row that slides sideways.
- Credits: the Close button and the world caption sat on top of the letter tiles as they scrolled in: the bottom bar now has a soft dark fade under it.
Left as they are: the small round tool buttons (33 px: they sit in a row with room around them), the Everbook tabs (34 px tall, a full-width row).
The Everbook was only captured at its first-run "Make Your Hero" step on a fresh save, which looks right; its later pages were not checked here.

Everbook later pages at 390 wide (CSS read only): the book is one column with its tabs sliding sideways (34 px tall); the shop grid
(230 px minimum) and the gallery (150 px) fit one or two columns of the roughly 318 px page. One risk fixed: the contents list's
world names could not wrap and the phone page no longer clips sideways, so a long name could run off the book; they wrap now.
Needs a browser to confirm: the contents page with the longest world name, and the skills and shop pages' buttons (30 px tall small buttons).

## Unattended runs (2026-12-10 00:32)

Run by scratchpad/unattended.sh on a game server at 8123; raw output in C:\Users\miles\AppData\Local\Temp\claude\s\556118205712\scratchpad\unattended\.

Home load trace (fresh #home, longtask observer, 5 runs):
- run 1: worst frame 1551 ms, fps 48, 6 long tasks (longest 206 ms), after 3 s: 3456ms+96 4322ms+75 4407ms+53
- run 2: worst frame 1626 ms, fps 42, 6 long tasks (longest 271 ms), after 3 s: 3494ms+106 4375ms+76 4469ms+54
- run 3: worst frame 1576 ms, fps 45, 7 long tasks (longest 354 ms), after 3 s: 3464ms+98 4331ms+78 4420ms+55
- run 4: worst frame 1551 ms, fps 45, 6 long tasks (longest 180 ms), after 3 s: 3468ms+90 4331ms+73 4410ms+53
- run 5: worst frame 1718 ms, fps 39, 7 long tasks (longest 209 ms), after 3 s: 3550ms+105 4438ms+76 4524ms+63 6997ms+51

Atlas warm-up trace (worker message times beside long tasks, 5 runs):
- run 1: worst frame 1651 ms, fps 48, 6 long tasks (longest 208 ms), after 3 s: 3410ms+101 4284ms+73 4370ms+53
- run 2: worst frame 1642 ms, fps 47, 7 long tasks (longest 434 ms), after 3 s: 3438ms+101 4317ms+71 4397ms+52
- run 3: worst frame 1551 ms, fps 48, 6 long tasks (longest 348 ms), after 3 s: 3570ms+90 4454ms+77
- run 4: worst frame 1501 ms, fps 48, 6 long tasks (longest 304 ms), after 3 s: 3503ms+87 4357ms+67
- run 5: worst frame 1509 ms, fps 46, 7 long tasks (longest 402 ms), after 3 s: 3514ms+90 4403ms+72 4481ms+50

Leave-check (corruption and heist rows), last lines:
    OK   heist:dunes:desert
      home   {"pieces":0,"overlay":false,"intervals":5,"listeners":69,"rafPerSec":120}
      during {"pieces":0,"overlay":true,"intervals":5,"listeners":73,"rafPerSec":200}
      after  {"pieces":0,"overlay":false,"intervals":5,"listeners":69,"rafPerSec":120}
    OK   heist:cave:volcano
      home   {"pieces":0,"overlay":false,"intervals":5,"listeners":69,"rafPerSec":120}
      during {"pieces":0,"overlay":true,"intervals":5,"listeners":73,"rafPerSec":78}
      after  {"pieces":0,"overlay":false,"intervals":5,"listeners":69,"rafPerSec":121}
    OK   heist:overdrive:arcade
      home   {"pieces":0,"overlay":false,"intervals":5,"listeners":69,"rafPerSec":120}
      during {"pieces":0,"overlay":true,"intervals":5,"listeners":73,"rafPerSec":99}
      after  {"pieces":0,"overlay":false,"intervals":5,"listeners":69,"rafPerSec":120}

Screens (screens.mjs, 1366 and 390), last lines:
    w settings {"view":"settings","overflowX":false,"small":["A 'Home' 73x35","A 'Campaign' 104x35","A 'Daily' 66x35","A 'Builder' 82x35","active 'Settings' 89x35","me-more 'Stats, Daily Archi' 30x58"]}
    w credits {"view":"settings","overflowX":false,"small":["me-more 'Stats, Daily Archi' 30x58"]}
    w collection {"view":"home","overflowX":false,"small":["active 'Home' 73x35","A 'Campaign' 104x35","A 'Daily' 66x35","A 'Builder' 82x35","A 'Settings' 89x35","me-more 'Stats, Daily Archi' 30x58","kicker link 'All Stats' 53x18","coll-chip on 'All' 43x30","coll-chip 'Owned' 71x30","btn small 'Use' 53x30"]}
    w everbook {"view":"campaign","overflowX":false,"small":["ws-link 'Shop' 39x28","ws-link 'Skills' 42x29","eb-tab on 'Contents' 108x34","eb-tab 'Pages' 88x34","eb-tab 'Shop' 83x34","eb-tab 'Skills' 85x34","eb-tab 'Gallery' 97x34","eb-tab 'Hero' 81x34","eb-tab 'Help' 80x34","btn small '+500 Coins' 92x30"]}
    p stats {"view":"stats","overflowX":false,"small":["A 'Home' 50x29","A 'Campaign' 74x29","A 'Daily' 44x29","A 'Builder' 56x29","A 'Settings' 62x29","howto-btn 'How to Play' 33x33","world-toggle '▦Change world' 33x33","sound-toggle 'Sound' 33x33","me-more 'Stats, Daily Archi' 24x44","st-tab-overview 'Overview' 112x35"]}
    p archive {"view":"archive","overflowX":false,"small":["A 'Home' 50x29","A 'Campaign' 74x29","A 'Daily' 44x29","A 'Builder' 56x29","A 'Settings' 62x29","howto-btn 'How to Play' 33x33","world-toggle '▦Change world' 33x33","sound-toggle 'Sound' 33x33","me-more 'Stats, Daily Archi' 24x44"]}
    p account {"view":"account","overflowX":false,"small":["A 'Home' 50x29","A 'Campaign' 74x29","A 'Daily' 44x29","A 'Builder' 56x29","A 'Settings' 62x29","howto-btn 'How to Play' 33x33","world-toggle '▦Change world' 33x33","sound-toggle 'Sound' 33x33","me-more 'Stats, Daily Archi' 24x44","btn small 'Change Icon' 104x32"]}
    p settings {"view":"settings","overflowX":false,"small":["A 'Home' 50x29","A 'Campaign' 74x29","A 'Daily' 44x29","A 'Builder' 56x29","active 'Settings' 62x29","howto-btn 'How to Play' 33x33","world-toggle '▦Change world' 33x33","sound-toggle 'Sound' 33x33","me-more 'Stats, Daily Archi' 24x44"]}
    p credits {"view":"settings","overflowX":false,"small":["A 'Home' 49x30","A 'Campaign' 73x30","A 'Daily' 44x30","A 'Builder' 56x30","active 'Settings' 62x30","howto-btn 'How to Play' 33x33","world-toggle '▦Change world' 33x33","sound-toggle 'Sound' 33x33","me-more 'Stats, Daily Archi' 24x44"]}
    p collection {"view":"home","overflowX":false,"small":["active 'Home' 50x29","A 'Campaign' 74x29","A 'Daily' 44x29","A 'Builder' 56x29","A 'Settings' 62x29","howto-btn 'How to Play' 33x33","world-toggle '▦Change world' 33x33","sound-toggle 'Sound' 33x33","me-more 'Stats, Daily Archi' 24x44","BUTTON 'Player Icons90 of ' 122x18"]}
    p everbook {"view":"campaign","overflowX":false,"small":["eb-tab on 'Contents' 95x34","eb-tab 'Pages' 77x34","eb-tab 'Shop' 71x34","eb-tab 'Skills' 74x34","eb-tab 'Gallery' 85x34","eb-tab 'Hero' 70x34","eb-tab 'Help' 69x34","dk-book-close 'Close the Everbook' 36x34","btn small '+500 Coins' 78x26","btn small primary 'Lock Again' 78x26"]}
    errors []

Frames to look at before merging: unattended\screens\ (and unattended\leave\).

### Not done (ux-pass wrap-up)

- Early Home startup long tasks (180-420 ms at 0.5-1.5 s, worst frame about 1.5-1.7 s on a fresh #home load, same in all five
  unattended runs): not profiled further. The first 2 s are script evaluation and layout; the profile script is
  scratchpad/homeprof3.mjs (100 ms windows) if someone picks it up.
- The phone Collection fix (web/css/quests.css: tab row and rarity row keep their height, no overlap with the All/Owned chips) is
  committed but was not re-checked in the browser; look at collection-p.png from `node frontend/scripts/screens.mjs`.
- Island frame cost: not re-measured after the Atlas changes (the earlier quiet budget run had home, atlas and island on budget).

## Where to pick up (miles-0b, Tuesday)

Branch `claude/ux-pass` (worktree `C:\Users\miles\dev\SchmollCrossword-ux`), pushed. Scripts: `frontend/scripts/ux-tools/` (see its README).
Captures are in `C:\Users\miles\AppData\Local\Temp\claude\s\556118205712\scratchpad\` (a temp folder: may be gone; every script can remake its set).

### Done
- Friends removal both sides; Return to Atlas (main-menu button gone inside a world); How to Play "Ultimates"; Atlantis seahorse turned; boss page sticky header and sections.
- Atlas zoom under the Zoom setting: checked at 100/80/60% (`zc3/`): map scene 956 / 1038 / 1120 px wide, matching the card's left edge, canvas matches.
- Corruption panels on `kit.tray()`: desktop 1366x768 Overdrive and Atlantis 0% of the board (`cs2/`); phone <=700px the tray sits above the clue bar and scrolls into view (`cp2/`, all six worlds 0% for tray panels).
- Cave lava drips fall under the board: 0% (was 76%). Rift feather 13% wide on phones: 4% of board (was 16%) (`cp3/`).
- Everbook Pages tab: page tiles shared the class `eb-leaf` with the turning page, so their digits were mirrored; now `eb-pgtile`.
- All 7 Everbook tabs, light and dark, dsf 2 (`eb/`): no black line on text seen (looked at Pages light and Help dark only; check the other 12).
- Boss fight card sized to fit 1366x768 and 1280x720 (`web/css/play.css`): committed, NOT re-measured after the change.
- Cutscene video: `showreel/cutscenes.mp4` (99 MB) + `cutscenes-contents.txt`, copied into the main checkout's `showreel\`.
- Phone touch pass at 390x667 of the main screens (earlier, `touchpass.mjs`): no bugs found.

### Half-done
- Tap-by-touch of trick targets: ran once (`tt/run.log`, script `touchtray.mjs`). The tapped point is the piece's centre. Reachable: overdrive lamps/redline/wires, atlantis count/reef, cave valve, rift choir/whisper/feather, one dunes furrow. Needs a look:
  - cave `cc-stones` at y=-96: in the tray but scrolled above the screen when it arrived (`web/js/corruption.js` `tray()`: the scroll-into-view only runs when the tray was empty).
  - dunes `cd-furrow` centres hit the board's `span.cell`, not the furrow (5 of 6): check whether a finger can drag it (`web/js/corruption-dunes.js`).
  - hollow `ch-fox` (x=403) and dunes `cd-cobra` (y=924) were off screen or still moving: re-test after scrolling.
  - cave `cc-drips` "unreachable" is the container (pointer-events none by design); test the `.cc-bucket` drag instead.
  - Most pieces need several taps or a drag, so "gone after tap: false" is not itself a failure.
- Atlas: wheel/pinch/button/touch zoom behaviour and frame cost not checked in a browser; keyboard focus order, Escape and Return to Atlas on every screen not reviewed.
- `frontend/src/test/effects.test.ts` "runs the corruption levels the same" fails (98 actions, needs > 2000, 0 errors), already at 6afa467d (c2's merge). Other 449 passed (before 52df804d's last pull).

### Not run yet
- Rift reveal length: `cutscenes-contents.txt` has "Secret reveal: rift" at 5:14 and overdrive at 5:15, so about 1 s: probably cut short. Look at 5:14 in the video, then `cutscenevideo.mjs`.
- Black lines (Atlas, Home, Everbook, campaign, level, Collection at 1366/1920, dsf 1.25/2): `node linesshots.mjs <dir>` (last run died with `Error: lock`; the first `ln/` set used a wrong seed, ignore it). `lines.py` mostly flags design borders: judge by eye.
- `node scripts/screens.mjs scratchpad/screens2` to confirm the phone Collection no longer overlaps (fix db6f1ed2).
- `node scripts/budget.mjs` island frame cost.
- Home startup: `homehitch.mjs` 5 runs against 190/180/105/416 ms. Earlier profile (`homeprof4.mjs`): mostly native canvas (~250 ms) and layout from `fitBar` (~104 ms); nothing changed yet.

### Other notes
- Old `showreel/` videos: deleting them was refused by the safety check (ability-video.mp4 834 MB, secret-world-reveals.mp4 53 MB, supercharged-glitch.mp4 73 MB): the user deletes them. A new ability-only video was not cheap (old recorder: 270 clips, 78 min).
- The main menu bar must not really glitch (decision); its `count-glitch` segment animation is contained.

### Next 5 steps
1. Fix or confirm the touch findings (stones off screen, dunes furrow hit test, fox/cobra), then rerun `touchtray.mjs`.
2. Run `linesshots.mjs`, look at the frames, fix the black lines at their cause.
3. Check the rift reveal at 5:14 and re-record if cut short; copy to the main checkout again.
4. `bossfit.mjs` (boss card at 1366x768, 1280x720, 1920x1080) and `screens.mjs` (phone Collection).
5. Atlas zoom feel/frame cost and keyboard/Escape review; then `budget.mjs`, the Home startup runs, and the effects test (with c2).

## Please check: Magma Wyrm ultimate, first redo (2026-12-17)
- **Rising Lava + Meteor Shower** now replace Eruption (`magma` in `frontend/src/ultimate/effects.ts`, one commit, so it can be reverted alone). Lava climbs from the bottom a row every 3 s (never past 40% of the rows), wipes the loose letters it reaches and blocks typing there; meteors are marked, land after 1.8 s, and a right letter in a marked square makes it hold. Each right word cools one lava row and turns the oldest meteor aside. 15 s long.
- **Unit-tested only. Not seen in a browser and no video yet.** Its arrival is a 3.6 s full-screen surge (lava wells up, meteors streak, the screen rumbles, three tones; `surge` in `view.ts`, `.ult-surge` in `styles.ts`) laid over the usual call and page. It is simpler than the full cutscene the plan describes, so please say if you want it grander.
- The other 15 ultimates are untouched, waiting for your yes on this one.

## Please check: phone corruption findings (2026-12-17)
- **Lava Cave rune stones off screen:** the tray now scrolls into view whenever a piece is added on a phone and its top is off screen (`tray()` in `effects/corruption.ts`), not only for the first piece. Not seen on a phone.
- **Dunes furrow "tap hits the cell":** by design, not a bug. Only the first (glowing) piece takes touches (`touch-action: none`, `pointer-events: auto`); the trail behind it is `pointer-events: none`, so the old script tapping the other five centres hit the board. A finger drags from the first piece. Please confirm by dragging it once on a phone.
- Still open from that list: the Hollow fox and the Dunes cobra were off screen or moving when tapped; the Lava Cave drips test should drag `.cc-bucket`.

## Level backgrounds: what reading the code found (2026-12-17, no browser run)
- In a normal level the hero (`.ps-hero`) stands left of the board and is **hidden entirely at 1240 px wide and below** (`play.css` line 115, `display: none !important`), and not shown in boss fights (`:not(.in-boss)`). So on a laptop-width window or a phone the hero is never visible, which is the opposite of "always visible". It needs a design decision (a corner spot on small screens?) and a look at several sizes and Zoom settings, so I haven't changed it blind.
- Not checked: whether the boss in a campaign level's scene is covered by the board, clues or the side panel. Also not done: the "first 10 minutes as a new player" check. Both need a browser run, which the project rules allow only with the user's OK.

## Open items that need you (one line each, collected 2026-12-17 from PROGRESS.md "Not built, or only partly" and "Remaining")
- [ ] **5-phase checkpoints:** built and tried in a browser once; say whether you want more visuals for them (the checkpoint panel on the boss sheet exists). Also try the new rule: leave a phase-2 fight by Back, Home, Give Up, a reload, and closing the tab; it should resume at phase 2 in Standard.
- [ ] **Other ultimates' redo (2026-12-17):** all 15 are built (committed locally, not pushed); watch `showreel/ultimates.mp4` and read the invented numbers in the section "Boss ultimates redo" below. The Yeti's slippery cursor and the Squirrel's cursor grab are in (touch versions too).
- [ ] **Friends:** removing a friend does not remove you from their list (the list lives in each browser). Decide if you want a server-side record; if so `legal.js` and the privacy text change too.
- [ ] **Page-level code splitting for start-up speed:** not started and not needed for frame rate; your call whether it is worth doing before launch.
- [ ] **The worlds behind the gates:** your later decision.
- [ ] **Secret door on the parent islands:** which to remove, the gold ring or the warp gate.
- [ ] **Journey vehicles:** Atlantis (shell chariot, from your REVIEW decisions), the camel (Dunes) and the car (Overdrive) are built but you haven't seen them.
- [ ] **`showreel/` videos:** you said yes to deleting them and recording one video of just the ability changes; large and local, not done.
- [ ] **Music and sounds:** only your ears can judge the human-made songs and the sounds listed under Remaining.
- [ ] **Difficulty ranking:** `tools/difficulty-rank.py` matches the code except for rage (35% shorter cooldown); regenerate `docs/DIFFICULTY-RANKING.md` when you want a fresh table.

## Code review since `main` (2026-12-17, by reading and searching; no build or browser)
- Scope: `git diff origin/main...claude/frontend-rewrite` over `frontend/src` and `src/main/java` is 245 files and about 73,000 added lines, so this was a search for problems, not a line-by-line read.
- Searched the added lines for `console.log`, `debugger`, TODO/FIXME, `.only`/`skip`, `@Disabled`, `alert(` and `printStackTrace`: **none** in shipped code (the hits were pixel-art strings and a test's attack-string list).
- PROGRESS.md Phases 3 and 11 (zip-review leftovers) have no open boxes; every item there is marked done with what was checked. The one thing left out on purpose (serving another day's puzzle if a daily can't be made) is your call, already recorded.
- Client address: `server.forward-headers-strategy=native` makes every limit depend on `X-Forwarded-For` through Render's rewrite; that is the unverified live check in `LAUNCH.md` part 1, check 5. Until it's confirmed, every rate limit might count the whole site as one player.
- Not reviewed in depth: `PuzzleStore.java` (405 lines changed), `LeaderboardController.java`, `ShareController.java` (252 new lines) and `RateLimiter.java`. A second pair of eyes there is worth the time before launch.

- **Decision made without you, please confirm:** the boss fight's 85% warning and its notices close by click or tap only, not by keyboard: they are not focusable on purpose, because moving focus off the board in the middle of a fight would stop the player's typing. The boss's speech bubble can be dismissed by keyboard.

- **Second reading (2026-12-17, code only, `mvn` not run yet so the new JUnit tests are unrun):** `RateLimiter` is sound (sliding windows, IPv6 counted by /64, memory swept). `ShareController`: the page's text and its redirect are built only from validated numbers and escaped, so no injection; but every new time or hint count drew a new 1200x630 picture with no limit, so it now allows 300 new pictures an hour per person (pictures already kept are free; `mayDraw`, test `aPersonCantAskForPicturesWithoutEnd`). New `GET /api/admin/client` (needs the admin key) shows the address and "person" the limits see, for the first-deploy check in LAUNCH.md. **Not read in full:** `PuzzleStore` (405 changed lines) and `LeaderboardController`; they have their own test suites, so please treat them as covered by tests, not by review.

- **Third reading (2026-12-17, code only; I read the input paths and file handling, not every line of the two big files):**
  - `ReportController`: category, mode, difficulty, message (1000) and clue (300) are checked, control characters cleaned, the line is JSON-quoted, one writer at a time, 10 an hour per person and 1000 a day; the 16 KB body cap in `SecurityHeaders` bounds the rest. Nothing to change.
  - `AdminController` / `AdminKey`: constant-time key check, 404 without a key, key only in a header. `disable` checks kind and date. Nothing to change.
  - `CustomController`: id is `[a-z2-9]{10}`, delete keys are hashed, sizes and text limits are checked, and there is a 5000-puzzle cap. One soft spot: a draft is fully checked before the per-person limit is applied, so a flood of well-formed drafts costs some CPU before it is refused; counting only accepted drafts is deliberate (a typo shouldn't use up someone's ten), so it stays.
  - `LeaderboardController`: every date is clamped to within a day of the server (`dailyDate`) or parsed as an ISO date before it becomes a file name, so no path can be injected; the in-memory day caches are emptied past `KEPT_DAYS`. Nothing to change.
  - `PuzzleStore`: pool and shipped file names are built from known worlds and kinds, caches only store files that exist, and locks and failure marks are keyed by valid dates and kinds, so they can't grow without bound. Nothing to change.

## Cutscene audit (2026-12-17) — plan in CUTSCENE_PLAN.md

Done before launch (step 1, code and a unit test only, nothing seen in a browser): the arrival and reveal scenes' skip hint
reads "Click or Press Any Key to Skip" (click or any key already skipped them, via `FX.cinematic`), and their title card,
caption and hint use the boss intros' lettering (Cinzel for the name, Nunito for the rest) instead of each world's font.
Reduced motion already holds the last frame with the world's name for 2.6 s. Please look at a few arrivals to see if the
Cinzel name suits them, and if you'd rather each world keep its own font, say so and it goes back to `var(--font-head)`.
The story's own "Click to skip" (story.ts/story.js) was left alone.

After launch, with your OK (new work, so held back by the feature freeze): a composed cue for each of the 20 arrivals that
share one chime; a stage pass (hero art against the hero maker, nothing under the title card); one table of beat times per
scene so sound and drawing share numbers; one browser pass (frame grabs at 1280x720 and 390x667, each skip key, reduced
motion, frame times at 200% scaling) through `tools/browser-test/cdp.mjs`.

## Boss ultimates redo: mechanics I had to invent (2026-12-17)

BOSS_ULTIMATES.md names each pick but not every number. Check these feel right (all tunable at the top of `effects.ts`).

- **Every ultimate** opens with a 3.6 s full-screen arrival scene of its own and the fight (race, clock, keys) waits for it.
- **Mega Unit X, Assembly Line + Auto-Correct** (`CORRECT`): every 5th right letter you type (fewer at higher levels, never under 3) is swapped for a wrong one; a finished word resets the count. 15 s.
- **Supercharged Glitch, Fork Bomb + Overclock** (`OVERCLOCK`): the boss solves 10% faster per open window (up to +60%) and windows open quicker with each one open. 15 s.
- **Phantom Librarian, Noise Meter + Overdue** (`NOISE`, `HAND`): each key adds 7% noise, which fades 3% a second; full = the shriek blows every unfinished, unlocked letter off. Every 4 s the hand erases one finished, unlocked word and gives the boss half its length in letters; a newly finished word slaps it away for one turn and hushes the meter by 30%. 32 s.
- **Sandworm, Swallowed** (`DIGEST`): the board is digested one ring at a time from the edge inward (first ring after 2 s, then every 3.2 s, faster on later uses); digested squares lose their letters and block typing; each finished word spits the newest ring back out, empty. Locked squares are never touched. 15 s. (The old "mouthful block" version is gone.)
- **Yeti, Avalanche** (`AVALANCHE`): every ~2.6 s a drift buries a 3-square run (up to 4 at once); typing is blocked there; click it twice to dig it out, or finish a word to clear the oldest. **Slippery cursor** (`pointer.ts`): over the board the real cursor is hidden and a drawn one follows the mouse late and overshoots; clicks land where it is drawn. On a touch screen the drifts slide sideways instead.
- **Thunderhead, Charged Sky** (`CHARGE`): 6 squares charge one after another (every 2.4 s); click each within 4.5 s or lightning erases that whole word and the boss writes 2 letters. A finished word grounds the oldest. 20 s.
- **Sir Squall, Tornado** (`TWISTER`): a click target roams the board lifting a loose letter every 1.3 s; it keeps 3 and drops the oldest on a random empty square. 3 clicks end it and return what it holds. 15 s.
- **Sphinx, Sandglass + Hieroglyphs** (`SAND`): hieroglyphs cover every unsolved letter; a 7 s glass empties onto the row with the most loose letters (erased); a finished word flips it. 18 s.
- **Ringmaster, Hall of Mirrors** (`MIRRORS`): the Big Top's quarters, and every 5 s the ones still away trade again; each word still sends one home. 20 s.
- **Glitch, Fake Crash + Letter Invaders** (`CRASH`): the board is blocked until you click reboot keys 1 to 4 in order (a wrong click starts over; "type" became "click" so it works on phones), then 8 invaders fall; one that lands erases a letter and gives the boss one. 22 s.
- **Void, Event Horizon** (`UNWRITE.orbit`): as before, but a word taken into orbit comes back after 5 s with every letter one square along. A new word brings the newest back whole. 18 s.
- **Cursed Angel, Revelation** (`REVEAL`): 5 s each of Swallowed, Fork Bomb and Noise/Overdue, then Judgment: the 4 rows holding most of your letters are struck one after another (1.2 s warning each); a finished word turns the next aside. 25 s.
- **Giant Squirrel, Stampede** (`STAMPEDE`): squirrels run across a row (2.4 s), kicking up to 2 letters off, carrying half of them; click one to scare it off and get its letters back. A squirrel that passes within 44 px of your cursor carries it along its row (real cursor hidden); any click scares it and frees the cursor. On a touch screen every kicked letter is carried. 15 s.
- **Poseidon, The Deep** (`AIR`): air drains over 11 s; each right letter gives 4%, each word 40%. At zero the boss writes 8 letters and it ends. 20 s.
- **Lava Beast, Cave-In** (`CAVEIN`): a boulder bursts every 2.6 s into lava (up to 5) that drains a row every 1.1 s, deleting letters it passes (not locked ones, not finished words); a finished word cools two. 18 s.
