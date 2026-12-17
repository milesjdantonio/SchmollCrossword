# Major Update: Progress

Update this file with everything you have to do and every time you complete something, check it off. It will be
deleted after everything is done.

## START HERE: where things stand (written 2026-12-17/18, while the user was away)

**The three jobs only the user can do** are in [LAUNCH.md](LAUNCH.md), step by step: (1) the Render dashboard, (2) Supabase and
Google sign-in (and the daily e-mail variables), (3) merging to `main`. Everything else on the plan that does not need
the user's eyes, ears or a decision has been done and pushed to `major-update` (the only branch besides `main`).

**Done this round (all tests green: tsc, vitest, node, mvn):** the Leaderboard is its own page (`#leaderboard`, in the
account menu; Stats lost its two leaderboard tabs); Standard-mode phase saves resume at the phase reached; mode menu
bullets; the Thunderhead Umbrella; the boss column fits; boss messages close with a click; the Atlas ignores a hidden
(0x0) resize; the You Are Here marker hides when the hero is out of view; the Everbook boss page scrolls normally; the
old Hardcore achievement is "Hard Solver"; the Magma Wyrm ultimate (rules, tests, lava surge cutscene); Share picture
limit and `GET /api/admin/client` (to check the client address behind Render); the arrival/reveal scenes' chrome copy
and keyboard skip (where finished: see REVIEW.md); **hand-written dailies for 2026-11-30 to 2027-02-27** (six files a
day, no API calls, clues from `clue-bank/`; the tool is `tools/daily-batch/`, make more before 2027-02-27).

**Still waiting on the user (these are the user's own final review, not forgotten work):**
- Browser checks, which need the user's OK for test browsers (an earlier crash): Atlas with the Zoom slider (and then
  opening the Atlas), level backgrounds showing the hero and boss at several sizes and Zoom levels, the boss column
  at 1366x768, the Umbrella, the Magma Wyrm surge, a phone playthrough (daily, boss, Atlas, corruption level), typing
  lag, page and world switching, the first ten minutes as a new player. Listed in LAUNCH.md part 5 and REVIEW.md.
- The 15 other boss ultimates: BOSS_ULTIMATES.md says to show the Magma Wyrm and get a yes first. Not built.
- The boss moves review (BOSS_MOVES_REVIEW.md) needs the user's choice between replacements. Not done.
- Cutscene rework beyond the chrome fix (new composed cues, a stage pass): CUTSCENE_PLAN.md, after launch or with the
  user's OK.
- Listening to the human-made songs, the playtests (combo rule, boss difficulty), journey vehicle pictures.
- Changelog "Update 0.8", Google sign-in walk-through, the offline test.

**Branches:** only `main` and `major-update` remain on origin when this is finished. The three old local-only
branches with unmerged work (`frontend-rewrite`, `browser-chatgpt-prototype`, `daily-server-prototype`) are kept as
local tags `archive/<name>` (not pushed).

## Where to pick up (coordinator, saved 2026-12-10 for Tuesday)

**Feature freeze (the user, 12/10/26): no new features until after launch.** If the user asks for something new, remind
them of this before adding it; it will probably go into a later update. Fixes and the changes already planned here are
not new features. **The game needs this major update as soon as possible.** **Everything listed in this plan must be done before launch** (the user, 12/10/26): nothing is deferred, the new ultimates included.

**Recommended checks the user added to the plan (12/10/26), in order of importance:**
1. Ready-made dailies ended 2026-11-29: write a few more months by hand (no API calls).
2. Phone playthrough (daily, boss fight, Atlas, corruption level); fix the Lava Cave rune stones off screen and the
   Dunes furrow tap.
3. Typing lag on big boards (66 to 81 ms; target 30).
4. Slow switching between pages and worlds.
5. Difficulty: the user plays boss fights in both modes and tries the combo rule.
6. The first 10 minutes as a brand new player (erase data: intro, mode menu, hero maker, first level).
7. Listen to the longer Librarian songs; lengthen the Rift reveal in the cutscene video (about 1 s).

- **First: redo the boss ultimates** from the user's picks (top of `BOSS_ULTIMATES.md`). Magma Wyrm first, their yes before the rest.
- **Then: review the ordinary boss moves** (`BOSS_MOVES_REVIEW.md`), the Librarian first.
- **UI fixes the user asked for (2026-12-10, planned only):**
  - Island page, the boss page in the side book: scrollable again and in the same format as the other book pages (undo the sticky header and sections of `0b09ad14`).
  - Boss fight: the side column (boss picture, name, the boss's puzzle) a little smaller, so it never needs scrolling.
  - Thunderhead's Umbrella move: the user picked **a real umbrella that swings open in front of the boss; the ability visibly bounces off it with a splash**. Drop the large text on the left saying it blocks.
  - In general: the left column of a boss fight must never need scrolling, however many effects are running (proposed: effects as small icon chips with timers in a fixed space, full text on hover or tap).
  - Every message that appears over a boss fight (warnings, notices, banners, tips, companion bubbles): check each one against what the code really does, and make each one removable with a click. Where it says to click something, check that clicking it works.
  - **Atlas and the Zoom setting, still broken** (the user, on localhost, with the earlier fix in place): the icons and the whole map jumble when the setting is moved either way. Reproduce it by moving the slider (with the Atlas open, and then opening it) in a real window at their size; the old check only loaded at fixed values.
  - **Bug, Standard mode phase saves:** reach phase 2, leave, come back, and the boss starts at phase 1. It should resume at phase 2 (Hardcore still starts over). Check every way out: the back button, Home, Give Up, a reload, closing the tab, and every boss with more than one phase.
  - Mode menu bullets, exactly: **Standard:** Standard Words & Clues / Phase Saves on Bosses. **Hardcore:** Harder Words & Clues / No Phase Saves on Bosses.
  - Level backgrounds: the hero and the boss in the scene behind a level must always be visible (not hidden by the board, clues or side panels), at every screen size and Zoom setting, in every world. Move the scene, not the puzzle (the user had boards that moved aside removed).
  - Atlas: the You Are Here marker shows only while the hero is in view (the Where Am I button stays for finding them).
  - Mode achievements have no rewards yet; rewards were suggested to the user (their pick pending). Rename the old "Hardcore" achievement (solve a Hard puzzle).
  - **Requested 2026-12-12 (the user: part of the review, not a new feature; planned only, not started):** move the leaderboard out of Stats into its own page, as a new entry in the drop-down (`#me-pop`) beside the account banner on the main menu. Stats keeps its other tabs; the Friends Leaderboard and the weekly board (Today, This Week, Weekly Puzzle) go with it. Check that Remove My Name and the links from Home's leaderboard card still land on the new page.

Goal the user set: finish everything so only three things are left: the final review, the Render dashboard setup, and the merge to `main`.
Only `main` and `major-update` remain as branches when that is done.

- Everything is merged into `claude/frontend-rewrite` (sessions' branches `claude/boss-ultimates`, `claude/ux-pass`, `claude/corruption` are fully merged at each check).
- Last full test run: commit `f2bb9f45` (modes, repeating ultimates, checkpoint panel): node, tsc, vitest (450) and mvn all passed. Results are saved in `target/testrun/` (git-ignored; `run.sh` reruns all four in the background). Run it again on the final merged state before moving `major-update`.
- Each session wrote its own "Where to pick up" section: miles-0a and miles-c2 in `PERF_PLAN.md`, miles-0b in `REVIEW.md`. Read those first.
- The user's list (2026-12-09 evening) and where each stands: Atlas zoom and the Zoom-setting cut-off (fixed, verified at 100/80/60%); boss screen fit (not verified); How to Play Ultimates (done); repeating, stronger ultimates (done, unit-tested; browser recheck queued); Standard and Hardcore modes, the mode menu before the hero menu, Reset Campaign after a finish, 13 new achievements (done; the mode menu is browser-checked, the reset and repeated-ultimate checks are queued); black lines on Everbook text (none found; a mirrored-digit bug was fixed); Everbook boss page (reorganised); corruption panels off the board (done; the Lava Cave drips and Rift feather moved; tap-by-touch run done: the Lava Cave rune stones sit off screen and the Dunes furrow hit test is off, see REVIEW.md); board no longer moves aside for secret bosses (done); Return to Main Menu removed inside a world (done); seahorse turned (done); combo rule 2 s per step capped at 10 s (done); page and world switching lag (in progress: style recalc of ~2000 elements on html custom property or data-view changes).
- Still open for Claude: the browser re-run of the mode menu after Reset Campaign (fixed, not re-run), the two touch findings above, the rift reveal length in `showreel/cutscenes.mp4` (about 1 s, probably cut short), typing p95 target of 30 ms (66-81 ms measured), Home startup long tasks, Everbook/Collection tab style cost, removing the dead `placeAside` code in `web/js/worlds.js`.
- Final steps (mine): merge the last pushes, run the full tests, fast-forward `major-update` to `claude/frontend-rewrite` and push, remove the extra branches and worktrees (note the last commits of `frontend-rewrite` (old local, 1,129 commits), `browser-chatgpt-prototype` and `daily-server-prototype` first: they hold unmerged work), write the Render dashboard checklist (variables, plan, disk, first-deploy checks), then hand over.
- The user's own steps: watch `showreel/cutscenes.mp4` and `showreel/ultimates.mp4`; playtest the combo rule and the two campaign modes; the final review of REVIEW.md; Render dashboard setup; merge to `main`. Daily email needs SPRING_MAIL_HOST, SPRING_MAIL_USERNAME, SPRING_MAIL_PASSWORD, REPORT_EMAIL_TO; Google sign-in needs the Supabase and Google accounts (steps in REVIEW.md) and SUPABASE_URL and SUPABASE_ANON_KEY.
- Servers started for the user's review (stop them when they are done): Java on 8095 and the new frontend on http://localhost:5300; both outlive the session. `powershell -NoProfile -File tools/stop-server.ps1 -List` to see them; stop only your own.
- The user deleted the three showreel videos on 2026-12-09. REVIEW.md in the main checkout may hold the user's own ticks: never overwrite it; commit it before merging.

## Remaining (audit of this file, 2026-12-09: everything not yet done or not yet verified, one line each)

The boxes below that are still `[ ]` are listed here, plus things marked done that were only built or measured, never seen or heard.
"The user" items need their eyes, ears or a decision; "browser" items need a test-browser run (one at a time, lock released between runs).

Needs the user (decisions, ears, outward-facing)
- Merge `claude/frontend-rewrite` to `major-update`, human review, merge to `main`, remove the update page, delete this file: the user's call.
- Deploy on Render: the user's call. Live checks still open: the client address through the static site's `/api` rewrite (rate limits, reports and leaderboard depend on it), POST bodies and 429/503 passing through, share-link previews, `/demo` off online, plan name and disk.
- Before merging to `main`: daily email setup, Google sign-in walk-through, the offline test, the "Update 0.8" changelog (on hold with the user).
- Music to listen to: the human-made songs (Poseidon, Sandworm, Lava 3-5, Rift 4, Rainy City 3, Phantom Librarian, Glitch's 4 levels) are measured, not heard; the Lava 3/4 choruses and the level joins most of all.
- Music: nothing left to find. Rift 4 ("Frozen Star", Kevin MacLeod, CC BY), Rainy City 3 ("Coffee House Bump", OatCog, CC0) and Glitch's four level songs are human-made and credited; the Ringmaster and Magma Wyrm 2 loop picks were made by the user (REVIEW.md). Only listening is left (above); whether Glitch's levels want more intense tracks is the user's ear to judge.
- Sounds not heard or loudness-checked: Magma Wyrm and Lava Beast moves, the Sandworm, Mega Unit X, Glitch and the Lava Cave corruption.
- Playtests: boss restart feel (5-phase checkpoints), the Void's phases 2-5 pace (x1.4474 then x0.94 per phase, untested), boss difficulty order (Lava Beast slightly above the Void, the Cursed Angel clearly harder), Atlas on the user's machine.
- Combo rebalance (the plan is written under "Open now"): to be done after the next Void playtest.
- Journey vehicles: Atlantis needs the user's picture (a shell chariot is built from the decisions in REVIEW.md; not seen); the camel (Dunes) and the car (Overdrive) are built, not seen.
- Which "secret door" on the parent islands to remove (the gold ring or the warp gate): still to be confirmed with the user.
- Delete `showreel/` videos and record one video of only the ability changes (the user said yes; large and local: not done).
- The Apple Music playlist import and Google sign-in setup (the user does them, once the music is final).

Needs a browser (built or measured, never looked at)
- The Great Hollow, Atlantis and Rift corruption levels: built, not seen in a browser (the ultimates are; see Closed below). The Friends New Code button: only appears once a name is saved and the saving did not take in the test run (needs a name saved against the server), so not seen.
- Error pages (`web/error/`, 404/5xx) and error cards: built, not seen in a browser.
- Boss-fight frame audit with `frontend/scripts/budget.mjs` (every boss, wide and phone); the worker and page medians exist for the worlds only.
- Typing cost: key-to-frame is now about 40-60 ms (p50) on a busy machine, down from 65-90; the 30 ms p95 target is not reached or verified on a quiet machine (PERF_PLAN.md). Phone at 4x CPU after the latest render change: not re-measured.
- Performance items 5 and 6 above: the broad repaint audit continues (journey layers and the world canvas filter are the biggest left); the worker covers 20 worlds, paper and Classic stay on the page. Repeat the controlled trace on the main menu, the Atlas, the collection and a boss fight.
- Long-session recording in a real boss fight (5 and 10 minute runs were flat; a full boss-fight recording is still to do).
- Touch input on a real phone for the corruption games and boss moves (checked by emulated touch at 390x667 only).
- Cutscene visual rework ("major visuals reworks"): started by other sessions; see REVIEW.md "state of my work".
- Today's Daily and Daily Boss in the full browser pass (not covered, they would pay for a new puzzle).

Closed 2026-12-09 (seen in the test browser at 1366x768, and 390x667 where noted)
- Everbook, every tab at 1366 and 390: no sideways overflow; fixed the Abilities count (read 69 / 65) and the 28-30 px shop and skill buttons on phones. (frontend/scripts/everbook.mjs)
- The boss ultimates: all 16 fired once at 1366 (frontend/scripts/ultimates.mjs): each shows its banner ("The Boss Is Using the Page"), its page with art, a chip with a countdown and a board effect. Nothing blank or broken. Not shown at the frames taken: Library ("Shut x0": no word shut yet) and Cave ("8 to cast": shows once you type); Space (Unwritten) dims the board heavily while it works. Overdrive logged one 400 for a resource. The ultimates were not played through (tearing one out, the achievement).
- The main menu glitch bar: the star count glitches while Neon Overdrive holds the Arcade's place (g-campaign-w.png).
- The Atlas at full size: compass lines faint, islands and roads sharp (g-atlas-w.png).

Unfinished when this branch was wrapped up (2026-12-09)
- Typing key-to-frame p95 ≤ 30 ms: not reached (about 66-81 ms wide, p50 about 41); the journey scene is about half of what is left, then the effects canvas. Phone 4x CPU p50 about 190 ms: to re-measure after that. Details at the end of PERF_PLAN.md.
- Friends New Code button: not verified (needs a name saved against the server first).

Not built, or only partly
- Checkpoints for the 5-phase fights: built and tested in a browser once; the visuals to support them are still wanted.
- The other ultimates' visuals: finish (the first set is built).
- Friends New Code: verified 2026-12-09 (see Closed). Friends: removing a friend removing both sides needs a server-side record (the list lives in the browser today); update legal.js and the privacy text if that changes.
- Page-level code splitting/bundling for start-up speed: not started (not justified as a steady-state fps fix).
- `tools/difficulty-rank.py`: checked 2026-12-17 against `campaign.ts`; it already has the current curve (PHASE_PACE 1/1/.86/.74/.64/.56, x0.94 a phase, the Void's x1.4474, BOSS_SPEEDUP .77, threat 34 to 15 s). It does not model the enraged boss's 35% shorter cooldown (`RAGE_COOLDOWN`). Regenerating docs/DIFFICULTY-RANKING.md was not run.
- The remaining worlds behind the gates: the user's later decision.
- The zip review's other leftovers: licences (the user's), and the findings still listed in Phases 3 and 11.

## Review notes sent mid-task, 2026-12-05 (do after the request below)

Word for word in [docs/NEXT-REQUEST-review-2026-12-05.md](docs/NEXT-REQUEST-review-2026-12-05.md). Everything in
REVIEW.md not listed here was passed.

- [x] Campaign Atlas: the gray lines that go across are too much (built, not seen in a browser: the compass lines are half as many and much fainter)
- [x] Islands: raise the resolution of the path (built, not seen in a browser: the island ground is painted at 1.5x)
- [ ] Supercharged Glitch: its levels may need whole new intense tracks; the main menu's bar shows glitched for its 5 levels (the bar: built, not seen in a browser; the tracks are still to do) **[the bar glitches (seen 2026-12-09) and every Glitch level has a human-made song; needs the user: whether they want more intense tracks is for their ears]**
- [x] Friends: just a friends list where you can remove friends, plus cycling your friend code (removing was there;
      New Code is new; not seen in a browser)
- [x] Puzzle of the Week: the Claude API takes over past June 20, 2027 (`WeeklyMaker`; tested with a pretend maker, no
      paid call made)
- [x] Icons and banners: check each movement's axis (a spinning star turns on its own centre) (built, not seen in a browser: the star, the shooting star's sparks and the flame's embers)
- [x] A new song for Celestial Rift level 4 (2026-12-09: "Frozen Star" by Kevin MacLeod, CC BY 4.0, human-made; in CREDITS.txt, credits.json and NOTICE.md)
- [x] A new song for Rainy City level 3 (2026-12-09: "Coffee House Bump" by OatCog, CC0; "Giant Steps but Smooth" is gone from the game and the credits)
- [ ] Performance (note for later, the user: "put it in progress.md for now"): much more work to keep the page **[measured and cut in rounds, see PERF_PLAN.md; the typing p95 <= 30 ms target is not reached (about 66-81 ms wide, phone 4x p50 about 190 ms)]**
      efficient and not laggy; may need rewrites, as another of their repos did
- [x] (sent later) Coins buy only Common and Uncommon rewards; Rare, Epic and Legendary only come from boxes

On hold with the user: clue writing and difficulty review; changelog; Render split and the Chrome bug (at the final
push); their API key on the host.

Reminders for the user
- Once the music is final: start Google sign-in (they do it), and the Apple Music playlist import (they import)
- Remind them to test offline
- Right before merging to main, last of all: walk them through the daily email and Google sign-in

## Where to pick up (2026-12-08, late: saved because usage was running out)

Done on `claude/frontend-rewrite` (in `web/` and the TypeScript ports), seen in the test browser on the old site only:
- A boss's page in the docked book is two columns and fits without scrolling on wide screens (phones still scroll).
- The "?" door is gone: each secret world has its own way in (`WAYS` in campaign.js): a rift in the sky, Atlantis rising,
  a hollow tree, a sand sinkhole, a lava cave mouth. Phone placement measured, not looked at.
- Root Bind and Ringmaster's Call can't be escaped (`Game.setHold`); 2 finished words calm an enraged boss for 20 s;
  Eye of the Storm has clouds and lightning; the performance bar only shows with `?perf` and is never remembered.

Still to do, in order:
- [x] Run the old/new browser comparisons again (2026-12-09: parity.mjs 32 screen/size pairs, only the achievement count differed because the 8090 server was stale; boss.mjs paper 78 steps, play.mjs 68 steps wide and phone, 0 differences, 0 errors)
- [x] Look in the browser: the boss ultimates (all 16 fired and looked at 2026-12-09; merged)
- [ ] Look in the browser: the Great Hollow, Atlantis and Rift corruption (`claude/corruption`), then merge **[needs the user: not looked at in a browser yet (the ultimates, Atlas and Everbook were)]**
- [x] Look at the Atlas lines, island sharpness, main menu glitch bar and the Friends New Code button (2026-12-09: all seen; New Code asks, then the code changes, e.g. PT8F-Z52X to 8Z7H-P6GS; frontend/scripts/friends-code.mjs)
- [ ] Finish the other ultimates' visuals; performance (phone measurements, typing lag on big campaign boards) **[the ultimates are all built and seen (2026-12-09); phone and typing measurements are in PERF_PLAN.md; typing target not reached]**

## The 2026-12-05 request: abilities, rankings, errors, music (START HERE)

Word for word in [docs/NEXT-REQUEST-abilities-and-more.md](docs/NEXT-REQUEST-abilities-and-more.md).
The user is editing REVIEW.md while this is done: don't touch or commit REVIEW.md until they say.

General
- [x] Music credits area organized by world, two worlds on a row
- [x] Difficulty ranking of all bosses, all worlds and the standard daily difficulties on one scale: docs/DIFFICULTY-RANKING.md
      (estimates from the game's numbers, tools/difficulty-rank.py)
- [x] Boss moves that cover the side clues must cover the top clue bar too (find them all)
- [x] All boss ability sounds reviewed: none too harsh; no sound reused between moves (recordings de-duplicated; levels were measured earlier; new samples unmeasured, see REVIEW.md)
- [x] Clean up the extra text every ability shows in gameplay (left and top)
- [x] No boss icon clipped in gameplay (Sourgum's staff was; check all)
- [x] A board broken by a boss eases back when the effect times out (all moves)
- [x] Answer: what is the combo for today? (answered at the end of REVIEW.md)
- [x] Silver Lining gives 2 right letters
- [x] Ringmaster's cannon: 5x5 area
- [x] Error pages and messages: always a next step (404, dailies can't load, ...) (see REVIEW.md; not seen in a browser)

Bosses
- [x] Mega Unit X: all moves reworked, more punishing (Autocorrect, Laser Grid, Captcha, Power Drain, Factory Reset;
      the old locks, Firewall cover and Data Wipe are gone)
- [x] Magma Wyrm: all moves reworked, more punishing; keep Pressure Build; more moves with a duration (Wyrm's Gaze,
      Wildfire, Wyrm Eggs, Devour). Their synth sounds are new; levels get measured in the sound pass
- [x] Giant Squirrel (corruption levels still to do): Thieving Squirrels (new running squirrel art, new board mark, scurry away from the mouse,
      2 clicks); Root Bind animation while active; one acorn move becomes the cluster Acorn Bomb (6 small acorns,
      click before each blows a 3x3; it replaced Acorn Roll); corruption nearly all new (with the other corruptions)
- [x] Poseidon (corruption still to do): Tide Chart marks wrong letters; kelp digging shows kelp; Trident throw
      (leaves its icon, sticks in the board, charges 5 letters, 3 clicks break it; no counter circle). New: Hold Your
      Breath (replaces Deep Pressure), Tsunami (anchor letters), Eye of the Storm, Giant Clam, Siren Song; Maelstrom
      keeps turning; Barnacle Reef spreads; Drowned Words takes a whole word; Undertow kept. Own synth sounds
- Noticed (not asked): leaving a boss fight and coming back ends whatever the boss had on your board
- [x] Sandworm: sand tornado looks better, own sound; weak moves replaced; corruption all new
      Moves done and seen in the test browser (2026-12-05): Sand Tornado wanders, carries letters off, 4 clicks; new
      Tremor Sense (replaces Worm Sign), Excavation (replaces Scarab Swarm; brush by sweeping, touch too: untested),
      The Pharaoh's Scales (replaces Sand Pillar); own sounds for all.
      Corruption (done, seen in the test browser): all in `web/js/corruption-dunes.js` through `Corruption.extend`:
      drag the Letter Thief's ball home, hold the flute for the Cobra, draw the Worm Furrow, repeat the Cartouche,
      type the Sealing Word; four new spells stopped by dragging them into the worm's window; letters pour down
      columns. The other worlds' corruption can plug in the same way (one file each). Checked by emulated touch at
      390x667; not on a real phone.
- [x] Lava Beast: Magma Core ability 5th not 10th and the falling Lava Columns (done earlier); moves much
      stronger. Four are new: Boulder Drop (drag the rocks off), Crystal Prism (your typing is copied opposite),
      Magma Heart (strike it on the beat), Fault Line (the halves slide apart). The other six hit harder, and a
      column still hot at the end now burns. Lava Lamp reworked: up to 8 wrong letters float up their column like wax;
      one that finds a square above needing it settles there, locked, and the rest melt. Checked in the test browser, boulders and heart by emulated touch at
      390x667; sounds not listened to or loudness-checked yet
- [x] Lava Cave corruption all new, in js/corruption-cave.js: slide a bucket under Lava Drips, wind the Pressure
      Valve, slash the Crystal Growth, match the Rune Stones, line up the Cave Lock, pump the Bellows; four new spells
      (Tremor, Magma Vein, Cave Echo, Crystal Bloom) stopped by resting the pointer on them; the heat warps
      letters into look-alikes. Checked in the test browser, and by emulated touch at 390x667; not on a real phone, sounds not heard
- [x] Supercharged Glitch: no "glass cannon" wording anywhere; Feedback Loop replaced; reused moves, effects, sounds
      replaced, hits more often; corruption fixed (visual bugs) and the reused ones replaced
      [x] Boss: the copied or look-alike moves are all new (Remote Access, Key Swap, Virus Scan, Forced Download,
      Slot Reels, Hard Defrag's draggable shards, Overload Cross on the diagonals), each with its own effect and
      sound; attacks about 17% more often. Checked in the test browser and by emulated touch; sounds not heard.
      [x] Corruption, all new in js/corruption-overdrive.js: close the Pop-Up Storm, vent at Redline, light the Short
      Grid, hammer the coolant at Overclock, swap Crossed Wires; spells Rollback, Interlace, Pixel Sort and
      Copy-Paste, stopped by ending the busiest process; a stuck key types a letter twice. The omen that hid behind
      the raised word is fixed (all worlds). Checked in the test browser and by emulated touch; sounds not heard
      [x] Balance run with a scripted typist that knows every answer (3 s a letter): clicking erased letters back and
      sometimes hitting the target, it beat Glitch in 2:51 (boss at 47%) and Lava Beast phase 1 in 3:46 (boss at
      61%); doing neither, it lost both. Glitch corruption (5 s a letter): fought, solved in 3:51; ignored, lost at
      3:41. Only phase 1 of the Lava Beast was played, one run each; no numbers changed
- [x] Every corruption level (all secret worlds): own mechanics and art, same level of visuals, nothing reused.
      The last three (built, not seen in a browser): js/corruption-hollow.js (slingshot a hornet hive, rub off moss,
      level a log, follow silk, hold still for a fox; spells flicked away; seep tumbles), js/corruption-atlantis.js
      (lamp in the dark, count fish, ease off an eel, find the false starfish, steer a contrary crab; spells ringed; seep
      eddies across), js/corruption-rift.js (keeps feather, whisper, seal and Corrupting Touch; unscramble a word,
      ring bells that add up, light a constellation; Fallen Star, Confusion of Tongues, Schism)
- Journey vehicles: [ ] Atlantis special vehicle [ ] Sunken Dunes: the hero rides a camera (camel?)
      [ ] Neon Overdrive: futuristic car

Music (nothing we already use; options on /demo to pick)
- [x] Poseidon 3: put the "Before" song back (kept)
- [x] Human-made songs in the game (2026-12-05, the user's letters): Poseidon 1 B, 2 A, Sandworm 3 A, Lava 3 A,
      4 B, 5 C, Celestial Rift level 4 B, Rainy City level 3 A. Built by boss-music/drafts/build_picks.py (this
      computer only; the replaced songs are in drafts/replaced-2026-12-05). Lava 3 and 4 are verse, breakdown,
      chorus like the angel's phase 3 (3 layers the author's 8-bit version; 4 has none, so its chorus is made from
      its own recording). Measured, not heard: the user to listen, mostly to the level joins and the Lava choruses
- [x] Good as they are: Lava 1-2, Sandworm 1-2, Squirrel 2, the level songs
- [x] Remove the guitar sound option

Last
- [ ] Delete the videos in showreel/, then record one video of only the ability changes **[needs the user: these are their large local files and the new recording is a long manual-length job]**

## Supercharged Glitch (started 2026-12-05)

The request is word for word in [docs/NEXT-REQUEST-glitch-and-music.md](docs/NEXT-REQUEST-glitch-and-music.md).
Design: a new world `overdrive` ("Neon Overdrive", boss "Supercharged Glitch") that takes the Neon Arcade's place.
- It spawns once library level 4 is open (library 3 cleared), or with the beta's Unlock All. The next time the Atlas
  opens, its scene plays: Glitch supercharges and steals the Arcade page back (`data.heists.overdrive` when seen).
- It sits where the Arcade was on the road and in the Atlas; later worlds stay open. Both looks are in the world
  picker. Progress counts drop the Arcade's 5 levels (shown glitched) until the new boss is beaten.
- 5 levels (corruption on 1-4), 4 abilities (one a level), a one-phase boss with 10 moves (solves and
  attacks faster; every word you finish knocks letters off its board), its song "Great Boss". Companion: Bit.
- Added while building: "make a whole new background page for the Supercharged Glitch, not just a supercharged neon
  overdrive" (done: `worlds/overdrive-scene.js`) and "also add the overcharge to the secret world reveal".

Order (commit after each): [x] server and puzzles  [x] world, spawn, counting  [x] scene, Atlas swap and look
[x] corruption  [x] its own new background and journey scenery
[x] boss, moves, abilities, music  [x] its lair and arena
effects  [x] companion text and rewards
(icons and banners for both, hero gift, achievements, How to Play)  [x] tests and browser pass
[x] its scene added to showreel/secret-world-reveals.mp4 (last of six, 1:10; recorder: scratchpad
rec_reveal.mjs + asm_reveal.py)
[x] its own video: showreel/supercharged-glitch.mp4 (3:15; recorder gv/rec.mjs + gv/asm.py in the scratchpad)

- [x] Sent during the build (2026-12-05), verbatim: "just dont forget to add the icons and banners for the
  supercharged variants of the companian and the boss" (part of the rewards step) "and great job on the Supercharged
  Glitch".
- [x] Sent during the build (2026-12-05), verbatim: "i think the only other screen thats outdated for our design
  philosophy is the boss intro page". Plan: after the Glitch boss and before the videos (so they show the new one);
  design options on /demo for the user to pick.
  [x] The user's pick (2026-12-05): "A for normal bosses, B for secret bosses". In the game: `tornPage` and
  `lightsOut` in web/js/bosses.js (secret list includes Supercharged Glitch), css/boss-intro.css; checked at 1400 wide,
  390 wide and with Effects Still. The demo page is gone.
- [x] Sent 2026-12-05, verbatim: "make the pick a world screen in the main menu follow the same order as the order in
  which the worlds come in" (`WORLD_ORDER` in app.js, world-order.test.mjs).
- [x] Sent 2026-12-05, verbatim: "ima go to bed so just get as much work done for everything as you can, it might just
  be mainly the videos either start or give progress update on that 2hr video?" Overnight order: Glitch video, the
  ability video (the long one), music, the Apple Music playlist.
- [x] Next, in this order: the Supercharged Glitch video; the music list (docs/NEXT-REQUEST-glitch-and-music.md and
  the later notes: Poseidon phase 3, Sandworm phase 3, Lava Beast 3-5); then, sent 2026-12-05, verbatim: "after the
  music, can you update the apple music playlist" (the songs are copied in docs/secret-boss-music with SONGS.txt).

## Performance and boss backgrounds (2026-12-04, after usage reset)

- [x] Performance (the user: "a major drop in performance recently"): Home's moving leaderboard banners and icons and
      the sparkling quest boxes were about half its main-thread work (88% busy to 29%); world scenes, boss weather and
      chaos now paint at 60 a second at most (`U.pacer`), and arena particles no longer use canvas shadows.
- [x] Boss backgrounds calmer (2026-12-05, the user's pick B, "but do movement where it makes sense"): each lair is
      the still painting, dimmed, with a few moving parts; drifting layers gone, fewer weather particles. All 20 fought
      in the test browser at 200%: no errors, 79-119 fps.
- [x] Ability video: recorded in full 2026-12-05, see below.

## Paused here (2026-12-04, usage low)

- [x] **Next big request:** Supercharged Glitch and the new music (docs/NEXT-REQUEST-glitch-and-music.md): done.
- [x] **Ability video** (every player ability, boss move and corruption trick/spell/seep): done 2026-12-05,
      `showreel/ability-video.mp4` (270 clips, 78:50, 874 MB) with `ability-video-contents.txt`. Recorder in
      `tools/ability-video/` (local; its `S` constant names the scratchpad it ran in).

## Requests of 2026-12-04, evening (the user is away: "keep working until usage is gone ... if you run out of things to do, open progress.md and get as far as you can")

- [x] "make creative new boss backgrounds for every boss fight": a painted lair for all 20 bosses (js/lairs.js and
  lairs-a..d.js; gallery at /demo/lairs.html; test lairs.test.mjs). Checked as rendered pictures, not in a browser.
- [x] "make sure every boss ability works and also has effects that easily tell you when its active": all 109 boss
  moves and the abilities checked by reading the code (test boss-signs.test.mjs keeps it so). New signs: chips for
  Barnacles, Molten Letters, Glitch, Dune Shift, Wish, Sapling, Lava Lamp; Kelp on the boss's board; outlines on
  squares you can still repair. Fixed: barnacles, melting and running letters stayed through Clear Water and new
  phases; Heatwave did nothing in campaign fights (now a heat haze); Firewall did nothing in the Boss (now takes
  abilities); Reboot did nothing with nothing locked. Then every one of the 109 moves was forced in a real fight in
  the test browser (2026-12-04): all land with no script errors.
- [x] "use more professional noises for the secret world reveals": all five reveals have their own soundtrack now
  (orchestra, impacts, recorded sounds, timed to the picture) in static/audio/sfx/scene/, replacing the synth beeps.
  Made by boss-music/drafts/composed-2026-12-04/reveals.py (synth in boss-music/drafts/synth). The old secret-*.mp3 songs are unplayed now (kept for the user to decide). Claude can't listen;
  the user should. showreel/secret-world-reveals.mp4 re-recorded with them.
- [x] "yes, write harder clues for the expert and secret worlds": about 2,700 clues in 1,279 campaign files get a
  harder replacement (src/test/js/harder-clues.tsv: one for the challenge-size secret worlds, one for expert, one
  for the Rift), and the 117 shipped dailies lose their vague one-word clues (harder ones in the Hard dailies).
  Tests in clues.test.mjs. Lesson levels for trick, double, wordplay and synonym clues are as before.
- [x] "finish the entire progress.md execpt merging": done 2026-12-04. What's still open below needs the user: the
  Render deploy and its checks, the loop picks and "Giant Steps but Smooth" (their ears), and the merge into `main`
  (then deleting this file).

- [x] "make the quests run off of randoms that restart daily/weekly ... an extremely large bank": done 2026-12-04
      (`js/quests.js`: 751 daily and 803 weekly quests from families, picked by date in turns; simulated two years:
      no quest back within 17 days, or 17 weeks)

## The user's first review (2026-12-04)

Their words, then the state. Work in this order; commit after each.

- [x] "make it so to the right of the account button, theres a drop down arrow that opens a menu thats holds stats(leave
      the access at the streak page), daily archive, and collection, remove the other places to access these"
- [x] "move puzzle maker to one of the options on the top bar, call it the \"Builder\" and change every refernce to that"
- [x] "move the weekly puzzle to the bottom as a weekly quests, but make it as wide as 4 quests boxes and make" (the
      sentence broke off: built as a full-width tile that gives two boxes; the question is in REVIEW.md)
- [x] "make name inputs one bar rather than first name last initial, and you must set it in account which auto sets for
      the leaderboard": one Name box on the account page (letters and spaces, 16 at most, checked by the server);
      the leaderboard posts under it by itself, and changing it renames every score already posted
- [x] "Make it so you can friend people in the account section, see relevant stats, then also add a new leaderboard
      where its friends leaderboard (in the stats page)": a Friends card on the account page (your code, Copy Invite
      Link, Add a Friend, each friend's Today / This Week / Days Played / Day Streak, Remove) and Stats > Friends
      Leaderboard (Today, This Week, Weekly Puzzle). `js/friends.js`, `POST /api/friends[/board]`
- [x] "New How to Play could use a little clean up" (also: match all of the above): picking a later chapter no longer
      scrolls the animation off the top (only the list scrolls); the Normal list is in sections (Solving, Every Day,
      Rewards, Campaign and More); Weekly and Friends is two chapters, with the friend code and Friends Leaderboard;
      the Abilities chapter's notice no longer sits on the abilities
- [x] "clean up the overlap on the top box in stats": a worn banner is its own strip along the top of the card (its art
      sat under your face, name and rank), and three-figure streaks fit the flame
- [x] "after openeing a box, make the \"Use it\" buttom and prompt appear like a chat bubble above the reward so that
      leaves only the open later and continue opening buttons at the bottom"
- [x] Music review: "heres what didnt pass: Ringmaster, Magma Wyrm Phase 2". "these song replacements are for the secret (the user picked Ringmaster option D and Magma Wyrm 2 option B (REVIEW.md); in the game)
      bosses" (the song ideas are still coming: don't change secret bosses' music before them). "you can work on the
      looping ones now": my reading is that the other loop proposals passed: those 12 are applied; Ringmaster and Magma
      Wyrm 2 have three new options each on /demo/loops.html for the user to pick
- [x] "make a folder that has all of the secret boss music in docs just so i can access it quickly": 
      `docs/secret-boss-music/` (git-ignored copies, 18 songs, SONGS.txt)
- [x] "also in docs, this is a really long task make a video that shows every player ability, corruption ability, and (done 2026-12-05: showreel/ability-video.mp4, see above)
      boss ability and wait 1 second after the ability animation and visuals are fully over to start the next one"
      (the video goes in `docs/`, git-ignored)

## How to pick up after a break

- The work happens on the git branch **`major-update`** (`git checkout major-update`). `main` only has the
  "under development" page. Merge into `main` only when the user says it's ready.
- Commit and push `major-update` after every finished task (`git push origin major-update`), so nothing is lost.
- The plan is [MAJOR_UPDATE.md](MAJOR_UPDATE.md). Things the user has to look at are in [REVIEW.md](REVIEW.md).
- Rules from CLAUDE.md still apply: no heavy disk scans, one test browser at a time through
  `tools/browser-test/cdp.mjs`, stop the server after each check (`tools/stop-server.ps1`), never read the API key.
- The design skills (taste-skill, Impeccable, UI UX Pro Max...) come from the user's TerraSim repo
  (github.com/milesjdantonio/TerraSim, `.claude/skills`). RhythmArchitect (github.com/milesjdantonio/RhythmArchitect)
  has the worker renderer, Rive tools and perf code to borrow from.
- The review zip (`SchmollCrossword-review.zip`, 9 reviewers, 2026-10-15) is summarised in `.claude/REVIEW-STATUS.md`.
  Some of its findings are fixed by removing Unlimited; the rest are in Phase 3 and Phase 11 below.

## Open now (the user, 2026-12-04, while other work was running)

- [x] **Secret-world reveal scenes** repainted (painted backdrops, shaded ground and props); video re-recorded.
- [x] **The bigger board hides the boss:** in Atlantis, Dunes and Lava Cave the puzzle moves right and the painted
      boss stands beside it; in fights the boss stands large above its panel.
- [x] **Boss fight backgrounds:** fights are staged in the world's own painted scene (boss-colour veil, weather and
      chaos on top); also fixed a pale box behind the fight title and a sideways scrollbar in the boss panel.
- [x] **Prepare to split Render into a static site and a web service** (below; what's left needs a real deploy).
- [ ] **Rebalance the combo (the user, 2026-12-05; do it after the next Void play test, so it doesn't blur that test).** **[needs the user: do it after their next Void playtest, as they asked]**
      Today the combo (boss fights only; `onWord`, `COMBO_GAP` in campaign.js) is almost cosmetic: a chip, a bigger burst,
      a best-combo line, Combo King (x5) and the Vent ability. The plan the user chose:
      - Each right word that extends a combo pushes the boss's next attack back (`f.nextMove`): about +1 s per combo
        step, at most about 5 s per word. It only removes pressure: no change to the boss's solve speed, damage or
        attack frequency, and it stacks with blocking.
      - Widen the combo window on big boards (15 s now; words on a 9x9 come about every 20 s or more, so a combo above x2
        or x3 hardly happens there and Combo King is nearly out of reach): scale `COMBO_GAP` by board size/word count,
        to about 25-30 s on 9x9.
      - Show the delay on the combo chip (it already counts down) and in How to Play; keep Vent, Lucky Rainbow and
        Combo Breaker working; add a test for the delay and the window; re-run the node and Java tests.
      - Not chosen: boss damage (skilled players would snowball) and freezing the boss (too close to abilities).

## Icons and banners move like the real thing (the user, 2026-12-04)

"make sure all the icons and banner movements are relevant to what it actually does" (a firework should explode,
not bob; a robot arm should move its arm, not spin).

- [x] Every player icon moves as its object does (js/icon-acts.js; test `icon-acts.test.mjs`)
- [x] Every banner's traveller moves as its object does (and crosses as it would, or stays)
- [x] Boss and companion icons: drawn one by one already; Mega Unit X's arm animation does move its claw arm.
- [x] A browser look at the new movements and banner crossings (Collection photographed mid-move, no errors).

## Prepare the Render split: static site + web service

Goal: the website's files served by a Render **Static Site** (fast, free, no cold starts); Java kept for the API.

**render.yaml: yes, make one.** A Blueprint keeps both services, their routes and headers in the repo, so the setup
can be reviewed and rebuilt; secrets are listed with `sync: false` and typed in the dashboard.

- [x] Reorganize, narrowed: the website moved from `src/main/resources/static/` to `web/`, and pom.xml copies it
      into the jar as `static/` (the Dockerfile copies `web/` too), so the server, its fonts and today's live service
      work as before. The `server/` folder is not made: moving pom.xml and src/ would only add breakage risk.
- [x] A small build step (`node web-build/build.mjs [source] [dist]`, test `src/test/js/build.test.mjs`): hashed
      copies under `v/`, index.html and font links rewritten, plain names kept; sw.js accepts `v/` names.
- [x] `render.yaml` written (both services; test `src/test/js/render.test.mjs` keeps its headers like
      SecurityHeaders and its rewrites covering every server address), and `SITE_URL` for share links. Not tried on
      Render and not run through Render's validator.
- Render docs (read 2026-12-04): a rewrite's destination may be a full URL, but the docs do NOT say it keeps the
      method, POST body, headers or 429/503 status: test on a real deploy first (fallback: an API subdomain and CORS).
      Header paths take `*` globs (`/v/*`); what happens when two rules match isn't documented. The client IP header
      through a rewrite isn't documented. `autoDeploy` is deprecated (`autoDeployTrigger`). Docker: dockerfilePath,
      dockerContext, healthCheckPath, disk {name, mountPath, sizeGB}, envVars `sync: false`. Node: NODE_VERSION.
- [x] Same origin: the static site rewrites `/api/*` and `/r/*` to the web service (the admin page is a static file
      that calls `/api/admin`), so the front end keeps calling relative URLs. No CORS.
- [x] Static headers in render.yaml: the SecurityHeaders, a year's cache for `/v/*` and no-cache for every plain
      name. Supabase's address must be added to `connect-src` when sign-in is turned on.
- [ ] (Server side done: `server.forward-headers-strategy=native`, so the client address comes from X-Forwarded-For; whether Render's rewrite passes it needs a live check.) Check before trusting it: the player's real address through the rewrite (RateLimiter, reports and leaderboard
      limits depend on it), POST bodies and 429/503 responses pass through, share-link previews (ShareController
      makes HTML and pictures), /demo stays off online.
- [x] Web service (render.yaml): Docker, health check `/api/health`, a disk at `/data` (uid 10001), the keys,
      Supabase and mail settings typed in the dashboard (TZ, PUZZLE_DIR and SHOW_DEMO come from the Dockerfile).
- [x] Local development stays one command: `mvn spring-boot:run` (after editing `web/`: `mvn -q process-resources`).
- [ ] Deploying is the user's call (outward-facing); `main` is what's live.

## Now: the user's batch of 2026-12-03

"Continue work, there's some unfinished parts, also make a log in page that works through google (like sign in with
google) we can plan to have a database for that with supabase. Also make the atlas in the campaign the main form of
choosing which map, no more bottom bar, and the atlas has to have no empty space, like just the atlas and the book on
the right side. Then make the islands for the worlds just as detailed as the atlas."

- [x] The unfinished win-animation performance fixes (garden.js, space.js) committed and pushed
- [x] Sign in with Google through Supabase (needs the user's setup to switch on, see REVIEW.md): off until `SUPABASE_URL` / `SUPABASE_ANON_KEY` are set; a `#account`
      page; supabase-js self-hosted; CSP; database plan (SUPABASE.md, supabase/schema.sql); legal text; tests
- [x] The Atlas is how you choose a world: the campaign opens on it, no bottom strip of worlds, the map fills all the
      room beside the book (no empty space, no map edge), the book docked on the right
- [x] The world islands painted as richly as the Atlas (`js/isle-paint.js`: ground, landmarks and the rock underneath,
      painted in a worker with the Atlas's brushes; all 20 worlds checked, ~70 fps at 200% scaling)
- [x] Browser check of all three, How to Play, docs
- [x] (added mid-task) The star puzzle on Deep Space is gone: the Celestial Rift opens by itself when the Void falls,
      with its arrival scene. Off-screen leaks fixed: the omen's blinking sounded inside levels (its timer never
      stopped), and the Everbook page's companion portrait kept redrawing every frame in levels and on Home
- [x] Campaign (added mid-task): "Return to Main Menu" at the top left of the Atlas and the island (the book's arrow
      is gone); "Where Am I"; the side islands only take you to unlocked worlds (also arrow keys and swipes)
- [x] Campaign: the Atlas stays fully zoomed out (the wheel and a drag scroll it; no zoom buttons), a big "You Are
      Here" pin with your hero's face; "Where Am I" scrolls the map to you, darkens the rest and rings the spot
- [x] Campaign: the Atlas's book page redrawn: a shelf of the 15 pages, a framed picture of the world with its boss,
      arrows to the next worlds, the five levels as a road, the abilities won there; it fits 720 tall without scrolling
- [x] Campaign: the rock under each island starts at the slab's rim and follows it round, with the island's earth
      spilling over the join; strata and hanging things curve with it (checked at tilt extremes and 720 tall)
- [x] Account: its own square-like card beside the top bar, your icon on your banner (default: the game's logo on a
      crossword-squares banner in the world's colour); just the icon under 1240 wide; checked 1440 to 340
- [x] Boxes: nothing cut off (the lid flies free, the reel clears the stage for the prize), black behind the rewards,
      the finished-puzzle screen's box panel updates as boxes are opened; the Paint Box is now the Colour Box (it gives
      board colours: nothing was called paint), "Letter Styles" are Fonts, and each box says what's inside
- [x] Quests: 8 a week besides the badge, and 8 a day (read "weekly daily" as both: say if the days should stay 6);
      the badge goal is a band across the bottom of the card
- [x] Start screen: the boss parade along the bottom is gone
- [x] The lava cave map (read as the secret Lava Cave world): its background repainted, with a colossal horned head
      pouring lava, basalt columns, lava falls, broken stone bridges with chains, drifting crust, bursting bubbles,
      falling rocks, a fire geyser and glowing crystals; it's a real cave in light mode too
- [x] (added mid-task) Your whole hero stands on the Atlas under the "You Are Here" pin (on phones the pin drops
      its face circle so the hero fits); the quest goal reads "Finish All Eight Weekly Quests"
- [x] (added mid-task) No boss move or ability shrinks the board: the cause was the effect chips taking a row above
      it. Chips, abilities, items, timer and Check/Reveal now sit in a side column; an effect poking past the screen
      no longer brings a scrollbar. The drawn props in effects (pens, erasers, acorns...) are sized by the board
      (`Spells.unit`). Boards that a move warps on purpose (Crumple, shakes) still do
- [x] (added mid-task) A bigger board everywhere: the tall spotlight strip is one fixed-height line (clue, crossing
      clue, answer so far), and `--fit` (game.js, `.board-slot`) makes the board the largest square that fits
      (1440x900: boss 486px -> 600px, levels and dailies about 690px; 1920x1080 about 830-870px)
- [x] (added overnight) The whole Stats page reworked from scratch (`js/stats.js`, `css/stats.css`): a player card
      (your hero, rank by daily points, the streak flame and week, total points) over six tabs. Overview (today's five
      as big squares, figures, a year of squares, records, next achievements), Times (a line chart per difficulty with
      average, best and hover; best/average bars; rings for how you solve; hardest, with Replay), Campaign (rings and
      every visible world with its boss and level squares; new), World Leaderboard (loads only when opened),
      Achievements (rings by group, latest, grouped badges), History (a row of five squares a day, 14 days then Show
      Older). The 2026-11-26 and 11-27 Stats entries below are replaced by this
Their last message before bed (2026-12-04): "also the boss abilities need to be up to the design level of
everything else (if not already) and same for the chaos animations, also make sure they trigger properly, normally and
in daily." No questions can be answered until they're back.

- [x] Chaos triggers checked and fixed: campaign bosses had none until phase 2, so the five single-phase bosses never
      had any. Now every fight's arena stirs from the first phase (level 0.4), each later phase is wilder, and it
      surges once a phase when the boss is 85% done; the Daily Boss starts at 1. Checked: daily, campaign, leaving
      (stops), coming back and reloading (restarts)
- [x] Chaos animations brought up to the design level of the rest: the flat shapes in all 20 worlds repainted
      (`js/chaos-art.js`, props painted once): a furred squirrel tail, an armoured sandworm with a ringed maw, shaded
      tentacles and rolling waves, owls with feathered wings, candy, gears, snowballs, clouds and sandstorms, spectres,
      books and candles, lava pours and geysers, laser emitters, spotlights and two-shell fireworks; 60 fps at 200%
- [x] Boss abilities and moves brought up to the design level of the rest. All 109 moves and 65 abilities screenshotted:
      the weak ones were the flat covers a boss lays on the board (now painted, js/cover-art.js: snow, sand, confetti,
      cloud, paper, gum, ink, water, rain, honey, barnacles, sinkhole, stone column, lava, coals), the avalanche and
      honey pour, jagged splats, the Rift's Constellation and Wish, the Oasis and Ember Trail; Angel Chorus had a bug
      (notes drawn 900px wide). The other effects were judged on a par with the rest
- [x] (added 2026-12-04) Secret bosses reveal themselves automatically when their parent world's boss falls (no
      omens or riddles), each with a story scene: e.g. after the owl, tiny squirrels snatch the page and carry it
      into the tree, the Giant Squirrel's cry, then the secret world; after the octopus, a trident speeds through
      the sea and takes the page. The page moves to the secret boss (it has no page of its own; you get that page
      when you beat it). Update all UI for the page switching hands.
      Done: the scenes are `js/heist.js` (squirrels, trident, sandworm, lava hand); the omens, riddles and their cards
      are gone. campaign.js `thiefOf`/`parentPage`/`pageHolder`/`pageWon`/`revealPending` decide who holds each page;
      `data.heists` = scene seen, `data.visited` = secret world arrived at. The Rift keeps its own arrival.
- [x] (added 2026-12-04) Poseidon: missing from the Atlas (an attribute written twice made his picture invalid there;
      `bosses.test.mjs` now guards every boss) and a white oval swinging round him (his whirlpool ring was spinning)
- [x] (added 2026-12-04) Stats: secret worlds read "<Secret>" until unlocked
- [x] (added 2026-12-04) Remove the per-world emoji shown in the top-bar logo
- [x] (added 2026-12-04) AFK button in the main menu's top-left corner (not moving anything on the top row): hides the
      page below the top bar and plays that world's music
- [x] (added 2026-12-04) A unique companion for every secret world (the Rift, Hollow, Atlantis, Dunes, Lava Cave),
      each fully working with all new text of its own; companions in the icons and banners too
- [x] (added 2026-12-04) Boss player icons and banners remade: one for every boss (secret ones too), each with a
      brand-new animation of its own (attacking, doing something), not the boss's idle pose; far more interesting,
      interactive and cool. Iterate on these a lot.
      Done: `js/boss-looks.js` + `css/boss-looks.css` (20 attacks; press for a burst, leans after the pointer; a scene
      that isn't playing has no animations at all). Companions too: `js/mate-looks.js` (canvas, the companion's own
      rig, 20 tricks that write a word; one loop that stops when nothing live is on screen)
- [x] (added 2026-12-04) The other icons and banners: more interesting and interactive too
      Done: every plain icon has an act (11 kinds) with themed pieces flying off it; every plain banner has someone
      crossing it (6 ways) with a tail and a shower; all tilt toward the pointer and burst when pressed. Nothing
      that isn't playing has an animation (`cosmetics.css` "stillness")
- [x] (added 2026-12-04) Dynamic, moving board colours (new rewards that animate on the board)
      Done: 17 living boards (Board Colours > Living; `css/living-boards.css`, layer put in the board by
      `collection.js liven()`); they surge when a word lands and run hot on a solve
      Rewards refresh too (more creative, moving, new): 12 board shows, win effects where the solved squares perform
      (`js/board-shows.js`); 12 acted typing trails (`js/trail-acts.js`); 12 fonts that move as they land and fidget
      afterwards; 11 highlights that draw something moving on the square or along the word (`css/cosmetics.css`)
- [x] (added 2026-12-04) AFK: a click anywhere leaves it
- [x] (added 2026-12-04) Atlas page: make the hero smaller, about 35% of its current size
- [x] (added mid-task; rebuilt 2026-12-04 after the first pass kept the old layouts) The Sunken Dunes and Atlantis
      rebuilt like the Lava Cave: the Sandworm rearing from a whirlpool before an eclipsed sun (night: a blood moon)
      with stone kings and sandfalls; the sea king rising from the abyss before a turning rune gate, with colonnades,
      bubble columns and drifting slabs. 60 fps at 200%
- [x] (2026-12-04) The changelog is one undated entry, "Update 0.8", with no changes listed: the user's rule is that
      everything in this update goes under it, and it stays empty until the whole update is done. Don't add lines to it
      before then. At release: give it a date and write its changes (js/changelog.js)
- [x] Changelog (added overnight): "a changelog that shows in settings, with every change made ever with the version
      and date; players that played before an update, then getting on for the first time will be prompted with 'An
      Update While You Were Away', with the version at the bottom and two options, open changelog, or close; if a
      player is totally new and an update came out recently, they don't get the changelog notice"
      Done: Settings > Help & Legal > Changelog (`js/changelog.js`: add new releases at the top); the notice shows
      once to returning players on Home, Stats or Settings, never to new ones, and waits while the update page is on
- [x] Rewards (added mid-task): player icons and banners for accounts, shown on the leaderboards; at least 50 options
      for every reward kind; moving ones (a moving rainbow highlight, animated boss banners); box kinds: keep General,
      remove Daily and Weekly, and sometimes a box for one reward kind (Banner Box, Font Box...), General most common
      Done: 65 icons, 62 banners, 100 board colours, 52 fonts, 50 win effects, 50 trails, 51 highlights
      (`js/cosmetics.js`, `css/cosmetics.css`); icons and banners on the account card and page, Stats and the leaderboard
- [x] Rewards (added mid-task): "clean up some visuals for the boxes (for example the getting coins image is poor) and
      they're already really cool, but make them cooler"
      Done: drawn coins, a sack and a chest; light that gathers while the box shakes, a column of light as the lid
      flies off, a shower of coins for coin prizes and a grander prize frame

## Older: the Atlas (the user, 2026-11-16: "horrid performance and UX issues")

**Done (2026-11-25, commit e202813):** the Atlas is drawn on ONE canvas by `js/atlas.js` (`AtlasView.create`):
islands from cached bitmaps (each boss/prop/hero/gate SVG turned into an ImageBitmap at a few sizes, made a few ms a
frame, never while drawing), slab/sea/road/page light drawn directly, name plates are real buttons moved over it.
campaign.js `atlasSea` says what's on the sea; `warmAtlas` makes the pictures and loads the plates' fonts while you're
on the island; `Worlds.cover(true)` stops the world background while the Atlas covers it.
Measured in the test browser on this PC's GPU (Radeon 860M), 1440x900, frame times:

| | before | after |
|---|---|---|
| opening | 0.5 s freeze, then ~27 fps | one ~0.1 s frame (a brand-new browser profile: ~0.4 s, the GPU compiling its programs once) |
| Whole Map glide | p50 33 ms (~30 fps), worst 150 ms | 60 fps |
| dragging | p50 33 ms, worst 83 ms | 60 fps, worst 17 ms |
| wheel zoom | worst 50 ms | 60 fps |
| elements | 2,563 | 151 |

UX changes made with it (my guesses; the user hasn't confirmed which problems they hit): the point under the pointer
stays under it while dragging (plus a flick); the wheel and pinch zoom around the pointer; scrolling in past the closest
zoom travels to the focused island (the wheel already opened the Atlas from the island); the sea is centred in the room
left by the page of the atlas, and plates behind the page are hidden; it opens on where you are and the next island;
Whole Map fits everything (also on phones now); plates stay readable at any zoom (`.far` drops the star line); locked
islands' plates said "undefined" (an old bug) and now name the boss.

**The user, 2026-11-25:** still laggy with scrolling ("unless the local host needs a restart"); "finish the campaign
and build the new sections"; bosses' speech bubbles cut off at the top; "review the performance on every campaign
thing"; a new animation for switching pages in the Everbook's shop; "celestial rift isn't treated like a secret world
like the rest of them"; a different picture than "what looks like a ss" in the dock. All done (commits 2308cd2 to
c212d72), except the new sections (below):
- Atlas scroll-zoom at 200% scaling: canvas capped at 1.25 px per CSS px and steps down when slow, picture sizes made
  only once the camera stops, idle animation at 30 fps, the sea's glow in CSS. A third of frames late -> none.
- The boss's bubble is placed on the stage beside/above/below the boss, so it's never clipped.
- The Everbook: sections turn a leaf over the spine (backward for an earlier section); the shop's Items/Abilities
  switch slides a marker and only the list (only its page is redrawn). Phone: Close was blank (the rule hiding its
  label hid its icon too) and had no name.
- The Rift is a secret like the others (`SECRETS` id "rift", parent "space", `world: "rift"`): after the Void, four
  fallen stars blink in turn on Deep Space (repeat the order), riddle HALO, a gate that opens (`enterSecret`: the
  arrival scene the first time), a branch island off Deep Space in the Atlas. `secretOpen()` = found (or Unlock All,
  or any rift-* record). Beating the Void announces nothing.
- The dock's windows: `AtlasView.thumb` draws the boss on a little island of the world's colours (a shadow while
  locked), from the Atlas's picture cache, instead of 16 live scene previews.
- Performance on every campaign screen at 200% (scratchpad `perf-all.mjs`, `prof-type.mjs`, `trace-type.mjs`,
  `layers.mjs`): typing in a level ~50 ms frames -> ~23 ms (U.restart no longer forces a restyle; render() writes only
  changed letters; `--solve` on its users, not :root; `--bw` instead of a container query; journey/FX measure less);
  world background 1.25x and adaptive, effects/spells/chaos 1.5x, empty effect canvases hidden; the Everbook has no
  backdrop blur and pauses the world (scroll: 55/80 late -> 20/102). Still ~23 ms while typing at 150-200%: what's
  left is GPU compositing (~100 layers, 4 full-screen) and SVG animations inside board decorations (Candy's pops).
  Ideas if needed: an automatic Lite when frames stay slow; fewer journey layers; fewer full-screen layers.
- How to Play's Campaign chapter shows the island, the boss holding its page, the Everbook (Shop/Skills/Hero) and
  the Atlas.

**The user, 2026-11-25 (later):** "push to main a timer until shutdown ... once it reaches Nov 29 the page is instead a
page that says Sorry for the inconvenience ..." (done: `main` 025812f; the countdown, then a closed page with no way
past it; the server refuses every paid Claude call from Nov 29 New York time, `CLOSED_FROM`); "leave it on" (the Beta
strip stays); "playable version of all" (the four secret worlds first as playable versions, then polish).

**The four secret worlds are playable (commits 5f0593f, 877e03a).** What's done and what's still a stand-in:
- Done: server sections, lessons, phases (2/3/3/5), 25 puzzles a level (825, from the clue bank: plain clues, no lesson
  styles yet; local tool `src/test/java/com/crossword/SecretBatch.java`, git-excluded); scenes (light/dark), colours,
  bosses (art, lore, 10 moves, 7 of them new kinds), 4 abilities each (existing kinds renamed), corruption on levels,
  companion lines, omen -> riddle -> gate -> arrival, Atlas islands, dock, neighbours.
- Stand-ins to replace: music (parent's level songs; boss phases on existing songs: `SONGS_OF` in campaign.js), the
  arrival scene (the parent's: `KIN` in travel.js), arena scenery and chaos (parent's), the title card, sounds and
  board decorations (parent's or none), abilities that are other worlds' kinds renamed, 3 borrowed moves per boss
  that other bosses have too (the original rule: every move different), no staged visuals for the 7 new move kinds,
  no hero gifts, no achievements, no How to Play chapter, plain (not lesson-styled) clues.

## The user's decisions (2026-11-07)

- **Update page:** pushed to `main`; it looks like the intro and has a **Play the Current Version** button, so the
  current game stays playable. Work goes on the `major-update` branch.
- **Testing:** the local server and the safe test browser are allowed (with the safety tools, stopped after each use).
- **Paid Claude test calls:** up to **$5** in total. Keep a running total in the log at the bottom.
- **Unlimited** (and the Unlimited Boss and Allow Harder Words) is removed. Players' Unlimited data is **erased**
  (the game is in beta; no data needs saving). **Online multiplayer rooms** are removed from the plan.
- **Replaces Unlimited:** a free **Daily Archive** (replay past dailies for practice; no points or streak).
- **Social features that stay:** share result cards, leaderboard improvements, friend challenges, custom puzzle maker.
- **Puzzle bank** becomes **dailies made ahead**: a scheduled job writes and checks dailies weeks ahead; offline,
  the site, the campaign and opened puzzles keep working; a daily email reports the job and the stock.
- **Redesign:** a new look for the whole app (Home, Daily, results, Stats, Settings, How to Play, campaign map, level
  sheets, boss screen); the 16 worlds keep their scenes and characters inside the new system. **UX matters most.**
  Show **2-3 directions** first and wait for the pick (keep working on fixes meanwhile).
- **Libraries:** allowed, **self-hosted, no build step**; the game stays plain JavaScript. World backgrounds can move
  to a worker like RhythmArchitect's.
- **Order:** fixes first (reliability, dailies ahead, rule changes), then the redesign, then audio/visual polish,
  stats and quests, social features, secret worlds last.
- **Boss enrage:** when your progress is **2.5x** the boss's (was a 25-point lead).
- **Time bonus:** +10 a minute: under 1:00 = +90, 1-2 min +80, 2-3 +70, 3-4 +60, **4-5 = +50**, ... 8-9 = +10,
  9:00 and up 0. Bigger grids get longer bands in proportion to their size.
- **Points:** Easy 5 a square, Medium 8, Hard 10, Challenge 8, Boss 8. Check 1 a square. Reveal 5 a square (a
  wrong or empty square costs 5 and is replaced; a right letter is locked for free).
- **Daily Boss score:** 8 a square, +50 a star, -50 per attempt lost before the win; no time bonus.
- **Midnight:** a daily finished within **15 minutes** after the player's midnight still counts for the day before;
  after that, finishing it is practice.
- **Secret worlds:** a step harder than the world they branch from; each world's **own companion** goes with you.
- **Music:** free-license songs (CC0/CC BY), and composed ones where needed. The user listens; I measure.
- **Synonym clues:** fix **everything**: the AI prompt, the shipped dailies and every campaign clue.
- **Credits bug** (after the Cursed Angel): the roll shows boss screens, and its caption says the background
  changed when it didn't.
- **Chrome:** the world background looks stretched; check every page and size.
- **Weekly quests reward:** hero parts, badges and world colour variants (not coins).
- **Puzzle of the week:** a bigger **11x11 or 13x13** grid (needs generator work).

## Checklist

### Phase 0: Set up
- [x] Read MAJOR_UPDATE.md, the code, TerraSim, RhythmArchitect and the review zip; ask every question
- [x] PROGRESS.md (this file)
- [x] REVIEW.md
- [x] Update page (looks like the intro, Play the Current Version button) on `main`; fix the two broken `<meta>`
      tags that stop link previews showing the image; test in the browser; commit and push `main`
- [x] Branch `major-update` from `main`, push it
- [x] MAJOR_UPDATE.md: remove Unlimited and online multiplayer, write in the decisions
- [x] Copy TerraSim's design skills into `.claude/skills/` (local, git-ignored); no hooks without asking
- [x] CLAUDE.md "current work" note + a memory pointing here

### Phase 1: Remove Unlimited
- [x] Frontend: Home card, menu tab, `#unlimited` route, picker (`showPicker`, `#un-picker`), New Puzzle button,
      "x of 10 left", Unlimited Boss (`playSpecial("unlimited")`, Rematch/New Boss, `UNLIMITED_TRY_COINS`),
      Allow Harder Words setting, Unlimited stats rows, How to Play, legal.js text, CSS
- [x] Erase saved Unlimited data in players' browsers (progress slot `unlimited`, `counts.unlimited`, the
      `unlimited10`/`unlimited50` achievements, `data.playing` Unlimited Boss state) with a one-time migration
- [x] Two new achievements in place of Can't Stop and Marathon: Time Traveler and Archivist (10 and 50 Daily
      Archive solves; they unlock once the Archive exists in Phase 7)
- [x] Backend: `/api/unlimited`, `/api/unlimited/left`, `/api/boss?kind=unlimited` (keep the Daily Boss and its free
      board), `RateLimiter` use for Unlimited, `PuzzleStore` recent-Unlimited code, `hardWords`, the
      `UNLIMITED_*` settings, README, tests
- [x] `mvn test` passes; browser check of Home, Daily, Campaign, Stats, Settings with no errors

### Phase 2: Redesign directions (early, so the user can pick while the fixes go on)
- [x] Read the design skills (taste-skill, Impeccable, UI UX Pro Max); screenshot every current screen (desktop
      and phone); write a UX audit of today's game (what's confusing, slow or hard to find)
      (audit, in short: no clear next step on Home; Check/Reveal below the fold; Across/Down hard to see; the map shows
      ~4 levels at a time with tiny unlabeled world icons and an 8-button top bar; the boss screen is overloaded and the
      companion's bubble covers the abilities; emoji icons differ by device; kickers, hard offset shadows, glows)
- [x] 2-3 directions as clickable mockups (Home, a puzzle, the campaign map), desktop and phone; add to REVIEW.md
      IN PROGRESS: Design canvas https://claude.ai/artifact/LzQzyKbpcskqALsXQzCaAM (local files in the session
      scratchpad `redesign-canvas/`; if lost, rebuild from this note). Directions: A Passport (tickets, stamps,
      Big Shoulders Display + Figtree), B Transit (departures board, line diagram, Atkinson Hyperlegible; my pick),
      C Storybook (the Everbook, spreads, table of contents, Alegreya + Alegreya Sans). Stylesheets uploaded as
      assets: a.css /_blob/f6068e7ae09e1ddc49f167c02fb96be6, b.css /_blob/d546a5f2effa8760a8b5e30722a40d24,
      c.css /_blob/4290894908d6e860f2bf63a369264d23. All 19 boards published (Main overview + Home/Puzzle/Map, computer and phone, for
      A, B and C; phone boards dc-import the computer board with sfx="-Phone"). c.css was re-uploaded as
      /_blob/fe092ad3c43491db6bd745c47244dbec (the C boards use it). A local copy of every file is in
      `.claude/design/redesign-canvas/`.
- [x] The user's answer (2026-11-07, after seeing the canvas): **the campaign screen needs a huge redesign** (the
      whole thing: map, level sheets, boss screen); **Home is fine: a refresh, not a remake**; the resources from the other repos (TerraSim's
      design skills, RhythmArchitect's renderer and tools) can come into play. **From now on, show options to pick
      at a local `/demo` page** (on the local server) and tell the user when they're ready. A, B, C weren't picked
      as such; take what fits the campaign from them.

### Phase 3: Reliability and backend (P0)
- [x] **Dailies made ahead:** a scheduled job (`DailyMaker`) writes and checks the next N days of all five dailies
      plus the boss board, saves them atomically, retries with backoff, never two at once, can be turned off;
      requests never wait on Claude if a made-ahead daily exists; a spare-puzzle fallback when generation fails
      Done: `DailyMaker` (@Scheduled hourly; MAKE_DAILIES_AHEAD days, default 0 = off; MAX_DAILIES_PER_RUN 12; makes yesterday to today+N, all 6 kinds). Spare-puzzle fallback left out on purpose, the user's call: serving another day's puzzle under today's date would repeat answers (the 30-day rule) and mix two puzzles on one leaderboard, so a failed generation answers 503 with a countdown instead, and `MAKE_DAILIES_AHEAD` is what keeps it from happening.
- [x] `PuzzleStore`: per-puzzle locks instead of one global lock; lock-free reads of shipped/saved files; ignore
      damaged files; remember a failure for a short time and answer 503 + Retry-After
      Done: `generateOnce` (lock per file, lock-free reads, 2-minute failure pause -> `Unavailable` -> 503 + Retry-After in PuzzleController), `save` (atomic), `readSaved` (damaged files moved to .damaged). The solver keeps its class lock (shared caches).
- [x] `ClueWriter`: one shared client, timeouts, 1 SDK retry, fall back to Haiku only on overload/5xx/timeouts,
      skip the review if it fails, tidy clue text, "gives away the answer" by whole word, rewrite only flagged clues,
      throw instead of returning bad clues; a fake Claude for tests
      Done: shared client (90 s, 1 retry), `ClueWriter.asker` for tests, `fallsBack` (429/5xx/IO/no answer), review skipped on failure, `buildFixPrompt` + `merge` (only flagged clues), `givesAway` whole words, `tidy`, `CluesFailed`, model IDs from CLAUDE_FAST_MODEL / CLAUDE_STRONG_MODEL / CLAUDE_REVIEW_MODEL, per-model `USAGE` and `estimatedCost()`.
- [x] Dailies avoid 30 days of answers (not 3), saved or shipped
- [x] Fix the shipped dailies that repeat (2026-12-04, on this branch, for the Daily Archive): 18 dailies got new
      grids (5 grids had run twice, and more pairs shared 5 to 10 answers); clues from the hand-written clue bank, no
      API. `ShippedPuzzlesTest.dailiesDontRepeat`: no grid twice, at most 4 shared answers. Saved games are checked
      against the puzzle, so a player's old letters on a changed date are dropped, not shown wrong
- [x] Synonym-clue rule in the AI prompt and the review prompt
- [x] Test the new prompt live (within the $5) and put sample clues in REVIEW.md
- [x] Rewrite the bare-synonym clues in the shipped dailies (2026-12-04: on this branch, where they feed the Daily
      Archive; the live site closed Nov 29, so nothing went to `main`)
- [x] Clear error messages: `U.fetchJson` (knows offline / network / status / Retry-After), `U.describe` (the
      words) and `U.failCard` (Try Again, Home, Report by email; a 503 counts down and retries by itself, offline
      retries when the connection is back). Used by the Daily and campaign puzzle loader, the campaign map, the Home
      campaign card (retries every 20 s) and the Boss button. Saving: `U.saveRaw` tells the player once a visit
      if storage is blocked or full (progress first drops finished puzzles to make room). The email address is in
      the report dialog, the FAQ and the Privacy Notice (Contact)
- [x] Found while testing: leaving the map during the story intro or an arrival scene left it playing over the next
      page and froze that page's clock. `FX.cinematic(run, { stayOn })` skips it on leaving; it plays next visit
- [x] Midnight rollover: `dailyStanding(day)` in score.js (today / grace for 15 minutes / past). A daily or Daily
      Boss won after the grace is practice (no score, streak, leaderboard or daily achievements; "PRACTICE" on the
      results). `checkMidnight` in game.js asks "It's a New Day" (Keep Playing / Go to Today's) once at midnight and
      again when the grace ends; also when a tab left open is looked at again; a finished old daily is simply
      replaced. Visiting another screen during the grace keeps the puzzle. Checked in the test browser with a moved
      clock, and `dailyStanding` in 5 time zones across clock changes and the new year. (Server/browser
      disagreement: the server already accepts a date within a day of its own.)
- [x] Share: the preview tags and `preview.png` (1200x630) were right; added `og:site_name` and a canonical link.
      Share text (`shareText` in game.js): date, difficulty, time and points (or Practice), an answer-free grid
      (🟩 typed, 🟨 checked, 🟦 revealed, ⬛️ black), No Hints, streak, schmollcrossword.com. The Daily Boss can share
      too (stars). Touch screens use the share sheet; elsewhere the clipboard; if that's refused, a "Copy Your
      Result" box with the text selected (instead of `prompt()`)
- [x] Saves: boot.js moves any unreadable save (or one that should be an object and isn't) to
      `schmoll-damaged.<name>` and the game starts that part fresh with a notice; a saved game that doesn't fit its
      puzzle is skipped (`sane` in game.js). What's stored where: the Privacy Notice lists it for players
- [x] Saves: the storage keys are listed at the top of boot.js
- [x] Reports: categories (wrong answer, unclear clue, typo, offensive, technical, other; details optional unless
      "other"), 10 an hour per person, and the email address in the dialog. Admin page `/admin.html` (`ADMIN_KEY`,
      `REPORTS_KEY` still works; the key goes in the `X-Admin-Key` header, kept in sessionStorage; without a key
      every admin URL is 404): reads reports (filter by kind; a daily's report has "Switch Off This Daily"),
      switches a daily off (`POST /api/admin/daily/disable`: a saved one is moved to `.disabled`, a shipped one is
      skipped by its hash in `$PUZZLE_DIR/disabled.txt`, the next request or the made-ahead job makes a new one),
      hides a name from a day's board (`POST /api/admin/leaderboard/hide`)
- [x] Health: `GET /api/health` (no key) for the host; `GET /api/admin/status` (`HealthReport`: dailies in stock,
      the last made-ahead run and its error, Claude calls and estimated cost by model, API key set or not, players
      today/yesterday, reports, uptime); a daily email at 08:00 (`DailyEmail`, spring-boot-starter-mail; off unless
      `SPRING_MAIL_HOST`/`USERNAME`/`PASSWORD` and `REPORT_EMAIL_TO` are set; failures only logged). Logging is SLF4J
      throughout (made, failed, moderation)
- [x] Content: family-friendly answer filter (`family-words.txt`, 42 words: sex, nudity, drinking, crude words,
      insults; `App.loadFamilyWords`, skipped at every difficulty; the clue prompt asks for family-friendly clues).
      Campaign pool: 77 variants with those answers removed (each level keeps 20-25; `PuzzleStore.poolPuzzleOrNext`
      falls through to the next variant), 56 files re-clued (PEE "Letter between O and Q", BRA "Support group
      member?"). Shipped dailies left as played (the Daily Archive should hide ones with family-list answers).
- [x] A bigger leaderboard name blocklist (`name-blocklist.txt`: hate terms; plus the family words), and it sees
      through accents and look-alike letters (`plain()`: NFD, Cyrillic/Greek look-alikes to Latin)
- [x] Security: the rate limiter counts an IPv6 /64 as one person (`RateLimiter.person`), never remembers a
      refused request, and sweeps at most once a minute. Docker runs as user `schmoll` (uid 10001, owns `/data`)
      with a `HEALTHCHECK` on `/api/health`; the status page and email say if the data folder can't be written
      (a host disk owned by root would). With Unlimited gone no player request pays for Claude (dailies are made
      once; campaign puzzles come from the pool), so the caps don't need to survive restarts. Daily Archive must
      only serve saved or shipped dailies, never make one (Phase 7)
- [x] Leaderboard: the initial is optional ("Miles" or "Miles D."); standings cached until the day's file
      changes; days older than 30 are deleted every night (`KEEP_DAYS`, stated in the Privacy Notice)
- [x] Leaderboard timing check: `POST /api/leaderboard/start` gives a signed start ticket (HMAC, secret in
      `$PUZZLE_DIR/leaderboard/ticket-secret.txt`, survives restarts; nothing about the player). game.js asks for one
      when today's daily starts (or a restored one under 90 s), keeps it in the saved game and the score; the post
      sends it. Server: a time longer than the time since the start (+120 s) is refused; no valid ticket = no speed
      bonus; faster than 6 s (12 s Challenge) counts as that. FAQ and Privacy Notice updated. Forget is quick enough
      now that only 30 days are kept
- [x] Found while testing: the leaderboard's cached board could miss a change (its file stamp could collide), so a
      removed name sometimes stayed for a moment. Own writes now drop the cache (`changed`), and the stamp can't
      collide

### Phase 4: Rule changes and gameplay fixes
- [x] Re-check the point-based achievements: Perfect Score is now "every point a Hard daily offers" (full time
      bonus, no Check or Reveal), since 300 depended on the puzzle's square count; Big Scorer (1,000) still fits
- [x] Scoring (score.js `SCORING`, `scoreBreakdown(puzzle, ...)`, `bossScoreBreakdown(puzzle, ...)`): white squares
      x 5/8/10/8, time bonus 90 - 10 a band (a band = 60 s x size²/25: 1:00, 1:58 on 7x7, 3:14 on 9x9), Check 1,
      Reveal 5 (right letters locked free, as before), Daily Boss 8 a square + 50 a star - 50 a lost try. Server:
      `LeaderboardController.points(difficulty, size, squares, ...)` reads the daily's own grid
      (`PuzzleStore.dailyShape`, never makes one). Checked in node (15 cases match the server) and in the browser
      (a Hard daily: 319 in the browser and on the leaderboard). How to Play, the mascot tips and the results tally
      ("23 Squares × 10", "Time Bonus") updated
- [x] The daily's timer shows the current bonus and the time left before it drops (`#time-bonus`, `timeBonusNow`;
      red in the last 10 s; hidden for practice, campaign and after the win)
- [x] Reveal Puzzle completes the puzzle's state consistently: checked in the browser on a daily (board = answers,
      saved game solved + surrendered, the score, Home's "Revealed" chip, all the same after a reload). The Daily
      Boss treats it as a lost attempt (`lose("reveal")`). After the midnight grace a surrender saves nothing. The
      Daily Archive must do the same when it's built (Phase 7)
- [x] At most 10 Reveal Words per boss phase (`REVEAL_WORDS_PER_PHASE` in game.js; the button reads "Word · 7";
      `render()` used to re-enable it, now `drawRevealWords` decides)
- [x] Boss enrage at 2.5x the boss's progress, once you've done 15% (`RAGE_RATIO`, `RAGE_FLOOR`); How to Play says so
- [x] Later phases attack more often: `PHASE_PACE` = 1, .86, .74, .64, .56 of phase 1's gap (was 0.88 each)
- [x] Boss sheet: "2 Phases · About 14 Minutes" (`fightEstimate`: each phase at your average on levels of the same
      difficulty and size, else par, capped at the boss's own time; the tooltip says which)
- [x] Pop-ups close when clicked or tapped: every toast (achievements, new abilities, items, lessons...), and the
      fight's notice box ("It Hit You", "Enraged"; `.can-close`); an incoming attack's warning stays
- [x] Items: all six share one row in equal buttons; the shop and Give Up together below; under 380 px two even
      rows of three (checked at 1366, 700, 390, 340 px)
- [x] Achievements fire correctly (and once) in every mode, boss fights included; progress survives reloads.
      Found: the speed ones could be earned by revealing every word fast; they now need no Reveal. Practice and the
      Daily Boss don't earn daily-only ones. Tests: `src/test/js/achievements.test.mjs` (node --test, with a stand-in
      for browser storage; a "reload" loads the script again on the same storage)
- [x] 10 time-based achievements (Hard Charger, Sprint Summit, Bonus Collector, Quick Week, Hourglass, Ten Hours,
      Triple Time, Getting Faster, Just in Time, Weekend Warrior); the clock's rules are in the comment above them
      (runs only while the puzzle is on screen, saved with the game, grace after midnight counts). game.js gives the
      win `day`, `grace` and `trio`. 10 node tests; `src/test/js/score.test.mjs` (points = the server's, the grace in
      5 time zones, streaks). README says how to run them
- [x] Coin icon drawn as our own SVG (`U.icon("coin")`, `.ic`): the campaign bar, the shop and its buy buttons, the
      results, How to Play. Points are shown as "pts" text, the same on every device. (Achievement, move and item
      icons are still emoji; the redesign decides those)
- [x] Zoom: 60%-140% with 100% in the middle of the slider, on every screen (`applyZoom`). Zooming in stops where
      the zoomed layout would be narrower than its breakpoint needs (`roomNeeded`: 981/781/500 px; checked at 430,
      600, 900, 1024, 1280 and 1920 px with no spill), so phones zoom out only (their pinch zoom still zooms in).
      Found: on touch screens a too-wide page widens the reported window, so there the screen's width is used
- [x] Typed letters visible in every world: measured in all 17 worlds, light and dark (contrast 9.5:1 or more). The
      thing that hid them: Shatter's `translateX(var(--sx, 0px))` was on every square all the time, which put each
      square on its own layer, so board decorations (the Garden's vines) drew over the letters. It's now only on
      while Shatter is (`.shattered`), and the deal animation's class comes off once the squares are dealt
- [x] Difficulty slope: measured and charted; the user picked option A (done), and secret bosses are paced after their parents
- [x] The world-arrival animation plays when you move on after a boss or pick the next world's level (2026-11-26:
      Next after a boss opens the map, where `heroOnMap` plays it; going to that world yourself (dock, arrows, Atlas)
      now plays it too, `go()`. Checked: Notebook's boss, then Next and the map, both show the Garden arrival. The
      Rift's is now its gate's: it's found like the other secret worlds)

### Phase 5: The redesign (the user's answer: the campaign screen, big; Home stays)
- [x] `/demo` on the local server (`DemoPages`, `src/main/resources/demo/`): served when `SHOW_DEMO` is on (default
      on; the Dockerfile sets it off), never cached; `/demo/` pages may be framed by the site itself (the phone frame)
- [x] Campaign redesign options at `/demo` (Impeccable followed by hand: its launcher downloads a program, so it
      wasn't run; code-led, no image generation). All three load the game's own scripts (worlds, bosses, hero,
      powers, companions) on the real `/api/campaign/map` with sample progress (`demo/campaign/common.js`), wear
      each world's tokens and faces, and work on a computer and a phone (checked in the test browser):
      **A World Stage** (`a.*`: one world per screen, its road of five stops, a level panel beside it / a peeking
      sheet on a phone, a strip of named worlds, one Pack for shop/skills/hero/book/help; my pick),
      **B The Everbook** (`b.*`: the story's book; a contents spread, a two-page spread per world, bookmark tabs),
      **C Journey Line** (`c.*`: today's scroll, one screen per world, a named world rail, details beside the
      stop, Continue always there). Front page `demo/index.html` with screenshots, phone frame `demo/phone.html`.
      Found while building: the game's `main { margin: auto }` and `body { min-height: 100vh }` (on phones 100vh
      is taller than the screen) both need overriding on full-screen pages; a grid column needs `minmax(0, 1fr)`
      or a long title widens the page
- [x] The user's pick (2026-11-07): "mix of A and B, up to your discretion" -> **D, Stage and Everbook**
      (`demo/campaign/d.*`, first on /demo): A's stage (one world, its road, hero, the strip of worlds, the phone
      sheet) + the panel as that world's Everbook page (parchment, gold page number, "Held by X" / "Page Won Back"
      seal, boss in a gold plate) + an Everbook button opening the book (contents with Continue, bookmarks)
- [x] Built into the game, and pushed much further at the user's word (2026-11-16: "huge campaign rework, something I
      look at and go woah", "preferably doesn't look at all like what it looks like now"): **the Island**.
      Each world is a floating 3D island (`#cm-isle` > `#cm-plane`, CSS 3D: a tilted plane with a layered slab and a
      shadow; `BIOMES` gives its ground, sides and road colours; the old map's scenery sprites `PROPS` stand on it).
      The road winds from the near edge back to the boss, who stands whole at the far end holding its glowing page
      (a silhouette while the world is locked; a gold seal once beaten). Stops, scenery, hero and boss are upright
      "billboards" (`--rx`/`--rz` undo the plane's tilt); the island turns with the pointer (`leanTo`), floats, and
      sails off / in when the world changes (`go`). A stop that opened since your last visit gets a show (`openStop`:
      the road runs on, the hero walks, a ring and stars; `data.shown`). The world's name is large in the sky with its
      stars; the bar floats; the level is a floating page of the Everbook that turns when you pick a stop (boss: you vs
      it in a gold plate, threat, fight length, its moves as buttons, your abilities, Fight always in view); the worlds
      are a dock of round windows onto their scenes. Keys: arrows, 1-5, Enter, B. Phone: the island fills the screen,
      the page is a sheet, swipe changes world.
      **The Everbook** (`openBook`, one layer for everything that isn't a level): Contents (continue, tallies, every
      world in its own face), Pages (the story you've won back, each boss's lore, Watch the Story Again), Shop (items /
      abilities, your three keys, Swap), Skills (the course, jump to a level), Hero (gifts won and to win), Help. In a
      level it opens at the Shop (Shop and Help only). The old map, shop, skill-book and ability-picker code and CSS
      are gone. Checked in the test browser at 1440x900, 1280x620 and 390x844: no errors; play, buy, equip, keys, jumps.
      Port note: 8080 on this PC is often another project (HokieBikeRack); run ours with `PORT=8090`.
- [x] More of the same (the user, 2026-11-16: "i like the changes ... keep adding to them to make a wow factor"):
      **the Atlas** (`openAtlas`: the map button in the dock, M, or the mouse wheel: every island at once along a
      golden thread, each with its boss, locked ones as shadows; pick one to go there), the **neighbouring worlds as
      small islands in the distance** (`miniIsle`, the prev/next buttons), a **dive into the stop** when you press
      Play (`dive`), mist drifting past, a beam of light from the stolen page, and the boss answering when you pick
      it (`bossSay`). Checked at 1440x900 and 390x844: no errors.
- [x] How to Play's Campaign chapter shows the island, the Everbook and the Atlas (2026-11-25)
- [x] Island follow-ups: boss fight screen and level screen redesigned (the play stage and the boss stage, below);
      the Beta strip stays (the user, 2026-11-25)
- [x] Build the picked campaign design (the Island, the Atlas, the Everbook, the boss stage): map and level selection (clear completion, optional challenges,
      secret-world branches), level sheets, the boss sheet and fight screen, shop, skills, hero, book
- [x] Home, Stats and Settings without the generated look (2026-11-26; the user: "use the skills to make the pages
      not look AI generated"; design-taste-frontend's app-screen run, style "editorial greeting", seed 1170179221,
      worlds' own colours and type kept). `css/pages.css`: flat panels in the world's colours (no shadows, gradients,
      blur or icon badges), a left-aligned title row on every screen with one line of data under it. Home: the
      greeting is the title with what's left today ("Good Morning. Three Left Today"), Campaign leads with its
      figure, the dailies are rows with a small grid of their size and Play on the right, the streak is a figure,
      the week a row of crossword squares in the world's board colours (the day where a clue number goes, how many
      solved written in), then the latest achievements (or the next three). Stats: a finding under the title
      ("Solve one today to keep your 2-day streak."), the headline figures in one panel split by hairlines, plain
      difficulty labels, no padlock on every locked achievement. Settings: two columns of panels as tall as their
      content, neutral segmented choices, switches on in ink, the world in use marked In Use, Reset last. The top
      bar's current screen is a tone step, not the world's colour. Checked with the skill's inspector (run through
      `tools/browser-test/cdp.mjs`: its own launcher tracks only the first Edge process) in Garden, Classic and
      Deep Space dark at 1440, 768 and 390. Kept on purpose: the soft halo on titles written on the scene, the
      crossword's dark grid ink, each world card's own lettering. The Daily page (the play stage) wasn't part of it.
- [x] The puzzle screen (the user, 2026-11-16: "make some major advancements to the actual crossword gameplay ... it
      feels like its lacking behind now"; built straight in, no demo). `css/play.css`, game.js:
      **the play stage** (a computer-sized window, not a boss fight: `html[data-view="game"]:not(.boss-stage)`): the
      site's bar goes, a back button, the board as a thick slab as big as the window allows that leans toward the
      pointer, the clues in a panel down the side, Check/Reveal and the items on one line each.
      **The spotlight** (`drawSpotlight`, every layout except boss fights, whose moves hide letters and clues): under
      the active clue, the answer so far in letter slots and the clue crossing your square.
      **Pencil** (`game.pencil`, the Pencil button or Shift + a letter: guesses shown lighter; saved; they still
      count). **Something's Not Right** (`notQuite`: the board shakes with a red ring and a notice when every square
      is filled but it isn't solved). **Per-clue progress** (a bar under each clue, `--k`). **Flow** (`flowType`: 6+
      letters without a 3.5 s pause or a Backspace: a chip and a glow round the board; only for feel).
      `boss-stage` on the root (campaign.js `syncHelp`) marks a boss level before its panel arrives.
      Checked at 1440x900 (daily, 5x5 and 6x6 levels, a boss) and 390x844: no errors.
- [x] The play stage's show (the user, 2026-11-16: "now give it some sort of wow factor"): a real 3D board (the word
      you're on rises out of it, your square higher: `translate` z on `.cell.in-word` / `.selected`), a wave through
      the board when a word is finished (`ripple`), the board landing from above (`.board-wrap.drop`), the world
      behind faded at the start and getting its colour back as you fill squares (`--solve` on the root, a filter on
      `#world-bg`), a pool of stage light, and in campaign levels your hero beside the board, hopping at a finished
      word, cheering at a win, wobbling at a full-but-wrong board (`.ps-hero`, `Campaign.hero()`).
- [x] **The journey** (`js/journey.js`, play.css; the user, 2026-11-16: "it needs a scene, i want to feel like im
      traveling through an active world trying to save something important"; their answers: side-scrolling AND flying
      forward, atmosphere only (nothing can lose the level), campaign levels only, full spectacle but light by the
      board and never covering it). Behind campaign levels 1-4 on the play stage: the land scrolls past in four
      layers built from the world's `BIOMES` colours and `PROPS` scenery, always moving and faster while you type;
      the hero walks the road; the boss stands on the horizon with its page and beam and comes nearer as squares fill
      (`--solve`); the Void's shadow with torn pages trails at the left and falls back; loose letters blow across the
      sky; a finished word surges you forward (speed lines from the page, the land swells) and its letters fly to the
      page as light; the boss answers back now and then. It goes by squares FILLED, never by right letters.
- [x] The journey's way of travelling fits the world (the user: "space doesnt have a road ... it uses a rocket
      ship"): `MODES` / `RIDES` in journey.js. On foot along a road (Notebook, Garden, Acorn Woods); a cart on rails
      (Candy Hills, Carnival, Robot Factory; over lava on Volcano Island); a submarine with bubbles (Coral Reef); a
      sled (Snow Day); a boat on flooded streets (Rainy City); a balloon (Sky Kingdom); a flying carpet (Desert); a
      hoverboard over a neon line (Neon Arcade); a flying book (Haunted Library); a rocket through open space with
      no land, scenery at every height and stars streaking by (Deep Space); a star (the Celestial Rift).
- [x] **Secret worlds: how they're found** (the user: "make creative ways to introduce the secret worlds that are
      planned", "the atlas might need huge work for this to work, and other UI"). `SECRETS` in campaign.js. Nothing
      says they exist; once a world's boss is beaten an omen turns up on its island, each handled its own way:
      Acorn Woods, a giant acorn that hops away (catch it 3 times); Coral Reef, a bottle bobbing beside the island
      (pull the cork); Desert, an oasis that vanishes when the pointer comes near (the 4th time it's real); Volcano, a
      boulder with a glowing crack (press and hold). Each gives a torn scrap with a riddle answered by typing the
      word (hints after 2 and 4 wrong tries), then a reveal (eyes in the dark, the name, a teaser). Found: a gate on
      the island, a "?" on its dock window, a branch island in the Atlas (an unfound omen is a faint glimmer there),
      and a Secret Places list in the Everbook's contents. `data.secrets`.
      **The worlds behind the gates are NOT built** (Phase 9): a gate says its door opens in a coming update.
- [x] **The Atlas rebuilt** (the user: "rework the atlas page heavily ... a full rework"): the grid of small islands
      on a dark sheet is gone. `openAtlas` now builds an archipelago on a tilted sea under a dusk sky (`.at`, CSS 3D):
      world 1 nearest, four islands a row, each row further off, the Void toward the horizon; every island has its
      slab, scenery, boss and the page it holds (locked: grey under mist, the boss a shadow, the page still shining);
      the golden road shows how far you've come; found secret worlds are rocks with gates off their islands (an
      unfound omen is a glimmer). A camera (`at`: x, y, zoom, eased): drag to look around, wheel or + / - to zoom,
      Whole Map, arrows step along the journey. Picking an island opens its page of the atlas (stops with their
      lessons and stars, the secret, Travel Here); picking it again, Travel or Enter flies down into it. Phone: the
      page is a sheet. Checked at 1440x900 and 390x844: no errors.
- [x] Boss fight boards need a UX pass (the user, 2026-11-27: "boss boards need work for better UX, it missed out on
      previous updates and doesnt feel good"). Done 2026-11-27: the boss stage (play.css, `html[data-view=game]:is(.in-boss,
      .boss-stage)`, computer-sized windows): no site bar, a back button, the title and the race bar on one line, your
      board as big as the window allows with your abilities in a column beside it (moved out of the boss panel:
      `abDock` in campaign.js; on phones they sit under the board), items on one line, the clues and the boss panel
      down the side scrolling inside (981-1240 px: clues over a compact boss panel). Checked at 1440x900, 1280x720,
      1100x800 and 390x844 (Queen Thistle 5x5, the Magma Wyrm 9x9).
      The clue bar's answer slots and crossing clue show in fights too (the user: "does the clue and empty spaces show
      up at the top ... include if there is anything on those spaces, like ink"): each slot shows its square's effect
      (the same CSS: `:is(#board .cell, #clue-bar .cb-slot).snowed`...), fake letters, the boss's marks, and the
      board-wide covers where they cover (`coverAt`, `syncSlots` in campaign.js); the crossing clue follows the clue
      tricks and hides while the clues are stolen or inked.
      Still open: the board doesn't lean in 3D like a level's (effects aim at the squares), the attack warning covers
      the top of the clue list while it shows.
- [x] Puzzle screen follow-ups: boss fights on the play stage (the item above); How to Play chapters for Pencil and
      the clue bar (2026-12-04); the phone's Pencil key (2026-11-27)
- [x] Phone layout review (all screens)
      - [x] The puzzle on a phone (2026-11-27): opening a puzzle scrolls the timer row to the top (`fitPhone` in game.js),
        so the clue, the whole board, Check/Reveal and the keyboard are all in view (the keyboard covered the last two
        rows); the difficulty buttons are one row (swiped sideways if they must); the keyboard has a Pencil key.
      - [x] The other screens at 390x844 (2026-11-27): Home, Stats, Settings, the hero maker, the Everbook: nothing
        wider than the screen, buttons in reach (the Atlas was checked on 2026-11-16).
- [x] Renderer (ideas from RhythmArchitect): quality tiers from measured frame time (resolution 1.25, 1, 0.75,
      then half the frame rate, added 2026-12-04) and nothing drawn while the page is hidden or covered. Backgrounds
      in a worker: decided against. The scenes build their layers with page canvases and settings, and win moments
      reach into the running scene (the volcano erupting), so all 21 worlds would need rewriting for a gain that
      hasn't shown up as a need. (REVIEW.md, if you want it anyway.)
- [x] Loading: fewer requests, versioned files with long caching, lazy-load story/credits/how-to
      - [x] Versioned files (2026-11-27): `IndexPage` serves index.html with every script and stylesheet named by
        its content hash (Spring's resource chain, `spring.web.resources.chain.strategy.content.*`; CSS font links
        too), `LongCache` keeps those names a year (`immutable`, never a 404); the page and plain names stay
        no-cache. The chain's cache is off locally and on in the Dockerfile (`RESOURCE_CACHE`). `StaticFilesTest`.
      - [x] Lazy (2026-11-27): the arrival scenes (travel.js, 235 KB) and the story (story.js) aren't run at start-up:
        index.html lists them as `<link rel="prefetch" data-lazy>` (versioned, fetched when idle) and `U.need(name)`
        runs one on first use (campaign.js's three places). How to Play, Credits and Legal wire their own buttons as
        they load, so they stay as they are.
      - [x] Fewer requests: decided against, measured 2026-12-04: a first visit is 112 scripts and stylesheets,
        1,272 KB gzipped; as one file it would be 1,211 KB (5% less). Over HTTP/2 (Render) the requests share one
        connection, and repeat visits fetch none of them.
- [x] Accessibility and settings (2026-12-04): Settings > Accessibility has Text Size (clues and letters; the
      board itself grows with Zoom), a Mistake Counter and Boss Assist (campaign bosses 35% slower, not the Boss of
      the day, whose points are ranked); Effects has Still (no animation, as the system's reduced motion does); Keys
      rebinds Switch Direction, Next Word, Previous Word and Pencil (hidden on touch screens); Show Timer and the
      screen reader grid were there already

### Phase 6: Audio and visual polish
- [x] Volume: default 80 sounds like today's 100; 100 is louder (2026-11-26: Master Volume has its own curve in util.js,
      `masterGainOf`: 80% = full, 1% = 50 dB below, 100% = +6 dB (2x), sound.js's compressor in front of the speakers;
      saved volumes move to the same loudness on it (`soundV: 3`, `masterPosOf`: 96% -> 77%); new players start at 80%)
- [x] Loop fixes: applied 2026-12-04 for every song the user passed (and Rift 1 earlier). Only Ringmaster and Magma (the user picked Ringmaster D and Magma Wyrm 2 B; every loop is applied)
      Wyrm 2 are left, waiting on the user's pick from /demo/loops.html (see the first review above).
- [x] Cursed Angel: swap phases 3 and 4 (2026-11-26: rift-p3 is now Determined Pursuit, rift-p4 the Boss Battle #2
      chorus; files, songs.json loops, credits.json and CREDITS.txt swapped together)
- [x] Chrome stretched background (2026-11-26: the world background and the effects layer were drawn for innerWidth,
      which counts Chrome's classic scrollbar, and shown at 100%, which doesn't, so every frame was squeezed sideways;
      Vivaldi's overlay scrollbars take no room. They now use the shown size, and follow a scrollbar coming or going
      (ResizeObserver). Measured 1.000 drawn-to-shown on pages with and without a scrollbar. Asked in REVIEW.md)
- [x] Deep Space: no black box behind the black hole (2026-11-26: not found on the island, the Atlas or the scene
      in either mode; it was most likely on the old scrolling map, which is gone. Asked in REVIEW.md)
- [x] Celestial Rift: chains attached to the blocks beside them (2026-11-26: every lantern hung from the same point,
      which was air beside the column, inside the arch and under the wing; each ruin now has its own hook on the
      stone (`HOOK` in rift.js) with a gold ring, the cord hangs straight down, and the column's rock base is no
      longer cut off its picture)
- [x] Credits after the Cursed Angel: no boss screens; the caption matches the background (2026-11-26: the fight's
      `.in-boss #world-bg { opacity: 0 }` was still on, so the world never showed while the caption named each one,
      and the angel's arena stayed up; credits.css now hides a fight's arena and shows the world while the roll is on,
      and the ending roll (`Credits.show({ ending: true })`) has the worlds only. Checked by faking a fight's end)
- [x] World scenes and win animations brought up to the Celestial Rift's detail (15 worlds, staged). The user,
      2026-11-26: "add a refresh to every worlds background and win animation with rive and motion ... make the whole
      thing more detailed, less plasticy". How it's done:
      - **Rive** (`vendor/rive/`, @rive-app/canvas 2.49.0) and **Motion** (`vendor/motion/`, 14.9.0), MIT,
        self-hosted, loaded on first use by `js/anim.js` (`Anim.play(name, { follow, rect, ms })`, `Anim.motion()`,
        `Anim.warm()` from the idle warm-up; a world's `rive:` names its file). CSP has `'wasm-unsafe-eval'`.
        The .riv files are made in code: `tools/rive/` (local only; the writer `riv.mjs` + `defs.json` from
        RhythmArchitect, `helpers.mjs`, one art script per file in `tools/rive/art/`, `node tools/rive/build.mjs
        [name]` writes `static/rive/<name>.riv`). Clipping works (`ab.add('ClippingShape', { sourceId }, node)`).
      - **Every scene** gets a finish in worlds.js (`finish`: fine grain in overlay, a soft edge falloff).
      - A world's scene goes in its own file when rebuilt (`js/worlds/<world>-scene.js`).
      - Done: **Garden** (garden-scene.js: countryside with fields, hedgerows, farmhouse and smoke, windmill,
        pond, shaded clouds and their shadows, five wildflowers, butterflies, bees, seeds; night with moon, stars,
        mist, lit window, fireflies; win: Rive wreath `garden-win`, Motion bloom from the middle, a glowing rainbow).
        **Notebook** (paper-scene.js: lamplit paper with fibres, steel spiral, mug with steam, pencil, eraser,
        sticky note, clip; blueprint by night with drafting tools and a title block; graphite doodles; win: Rive
        `paper-win` pencil circle, doodles and gold-foil stars, the stamp with a Motion press).
        **Rainy City** (rain-scene.js: cloud deck lit by far lightning, three depths of skyline, windows lighting
        up at night, café with awning, neon and drips, lamps, a wet street mirroring the lights, ringing puddles,
        umbrellas, cars; win: Rive umbrella `rain-win`). **Desert Caravan** (desert-scene.js: striped mesas, lit
        pyramids, oasis, sculpted dunes with shaded far sides, caravan, saguaros, tumbleweed, vultures; Milky Way,
        moon, lanterns, campfire by night; win: Rive treasure chest `desert-win`).
        **Big Top Carnival** (carnival-scene.js: shaded big top, carousel, Ferris wheel, coaster, booths, popcorn
        cart, pennants, balloons; bulbs, searchlights, fireworks by night; win: Rive strength tower `carnival-win`).
        **Robot Factory** (robot-scene.js: steel hall, bay door, girders, catwalk, steam pipes, lamps, gears,
        console, conveyor, articulated arms, welding sparks, drone; win: Rive trophy `robot-win`). **Sky Kingdom**
        (sky-scene.js: islands with roots, crystals and waterfalls, castle, village, rope bridge, airship, cloud sea,
        balloons; win: a Rive hot-air balloon `sky-win` beside the board). **Volcano Island** (volcano-scene.js: a
        stratovolcano with gullies, scree, basalt flows, scrub and jungle, crater rim, reflection in the lagoon,
        jungle foothills, islets, a sail; shallows over coral, a beach with grain, ripples, footprints, driftwood,
        tide-pool rock, shells, a crab, tiki torches, swaying palms, monstera, ferns, hibiscus; gulls, a canoe, a
        dolphin; night: crescent moon, crusted lava rivers, red-lit smoke, lava bombs, glow on the water; win: the
        eruption pours the rivers by day too, two Rive tikis `volcano-win` either side of the board (the right one
        mirrored: `Anim.play(..., { flip: true })`), Motion jolts the letters).
        **Neon Arcade** (arcade-scene.js: nebula sky, ringed planet, a striped sun shimmering in the heat with its
        reflection on the floor, low-poly mountains with neon ridges and wireframe, a skyline with lit windows and
        beacons, a highway with dashes, palm rows sweeping past in perspective, neon-rimmed corner palms, shooting
        stars, motes, the UFO; day = pastel vaporwave with shaded pixel clouds; win: a Rive neon marquee
        `arcade-win` draws itself round STAGE CLEAR with a joystick, buttons and coins, Motion powers up the squares).
        **Haunted Library** (library-scene.js: a two-storey hall in true perspective, bookcases full of spines with
        gilt and labels, a gallery with balusters, a rolling ladder, a ribbed ceiling, a chandelier, a gothic
        stained-glass window with lancets and a rose, coloured shafts and a pool of light, a grandfather clock
        showing the real time with its pendulum swinging, a runner with medallions, cobwebs, a book stack with a
        candle, a globe; moonlight, floating candles, lit sconces, wisps and a ghost by night; win: a Rive grimoire
        `library-win` bursts its clasp and riffles out runes, Motion turns the squares like pages).
        **Candy Hills** (candy-scene.js: a lemon-drop sun, a sugared sour-belt rainbow, spun-sugar clouds, frosted
        mountains with icing drips, a candy castle with wafer walls, swirled cone towers and gumdrop domes (lit
        windows by night), a layer cake with a chocolate waterfall into a winding glossy river, a wafer bridge,
        sugar-dusted gumdrop hills, cotton-candy and ice-cream trees, lollipops, a frosted meadow with sprinkles,
        peppermint stones, candy corn, a donut, striped candy canes; win: a Rive star piñata `candy-win` with tissue
        fringe swings in, cracks at each whack and bursts into sweets; Motion jiggles the squares).
        **Coral Reef** (ocean-scene.js: a seamless caustic net at the surface and sliding over the sand, swaying
        shafts, reef ridges fading blue, a sunken ship, lumpy bommies covered in brain, staghorn, table and tube
        corals, sea fans and sponges, anemones with clownfish, kelp with bladders, sea grass, shells, a starfish and
        an urchin; schools, tangs, butterflyfish, angelfish, a detailed turtle, a manta, a whale; jellyfish, an
        anglerfish and plankton by night; win: a Rive giant clam `ocean-win` opens its frilled mantle and lifts a
        glowing pearl, Motion bobs the squares). Candy's and the Reef's old DOM props stay as invisible anchors
        (`visibility: hidden`) that place the bursts.
        **Snow Day** (snow-scene.js: a low sun with a halo and sun dogs, ice clouds; alpine peaks with snowcaps, a
        broken snowline and lit/shaded faces split along each spine, forests on the lower slopes; a frozen lake
        with cracks and a skater; a village with cabins and a chapel, chimney smoke; drifts with blue shadows, big
        pines and birches, a fence, a sled, a winterberry bush with the cardinal perched; Milky Way, aurora, a ringed
        moon and lit windows by night; win: a Rive snowman `snow-win` builds itself (rolling base, squash, scarf,
        coal face, carrot, top hat, waving arm) instead of the SVG one).
        **Acorn Woods** (squirrel-scene.js: a golden sky with clouds lit from below, hills stippled with autumn
        woods, mist, trees at two depths with canopies built of thousands of leaves lit gold on the sun's side, a
        path winding off between them, pre-painted light shafts with dust, leaf litter, a mossy log with shelf
        fungi, toadstools, chanterelles, bronze ferns, a stump with acorns, the great oak with ridged bark, its
        hollow and its branch; a harvest moon, fog, fireflies and the owl by night; win: a Rive squirrel
        `squirrel-win` with strand-drawn fur throws a golden acorn that cracks open in light, backflips and dashes
        off; Motion sways the squares in the leaf tornado).
        **Deep Space** (space.js, upgraded in place: a finer nebula with soft wisps, star-forming knots and ragged
        dust lanes, a distant spiral galaxy, bright stars with diffraction spikes, a gas giant with turbulent bands,
        a ring gap and the rings' shadow, cratered asteroids tumbling past; by day a sun with granulation, faculae,
        sunspots with penumbras and limb darkening, a smooth corona, each planet with its own surface and night
        side, rocky belt, a comet with ion and dust tails, a ringed giant rising in the lower left; win: a Rive
        retro rocket `space-win` flies out of the warp and off the screen (artboard `clip: false`, full-screen
        rect), Motion flashes the squares).
        **Classic** (its win only: a Rive seal `classic-win` draws its ring, pops a blue disc, strokes a check and
        flicks out ticks with a shine; Motion runs a wave across the squares in reading order).
      - All 16 worlds done (2026-11-27).

### Phase 7: Retention
- [x] Daily Archive (2026-11-27): `#archive` (js/archive.js) is a month calendar drawn as a crossword grid (each day a
      square with its date as the clue number, black squares for days without puzzles, four pips for Easy / Medium /
      Hard / Challenge, filled once solved on the day or in practice), the picked day's puzzles beside it (Play,
      Continue, On the Day · time, Solved · time, Revealed), Surprise Me (a random unsolved one), arrow keys on the
      calendar. A puzzle plays on `#past` (game.js `playPast`; mode "archive", slots `archive-<date>-<kind>`, the 12
      latest games saved, practice solves in `schmoll.archive`, the day's own scores untouched; Time Traveler and
      Archivist count them). Server: `ArchiveController` (`/api/archive/days`, `/api/archive?date=&difficulty=`)
      serves only saved or shipped dailies (never makes one), a day only once it's over everywhere (noon UTC the
      next day), and leaves out switched-off dailies and any with a family-filter answer (Nov 23's Hard). Home's
      Daily card links to it. Tests: `ArchiveControllerTest`; 170 JUnit pass. Offline: with the service worker (later).
- [x] (reopened and replaced by the new Stats page) Detailed Stats page (2026-11-27): three new cards under the heatmap and times (`drawDeep` in app.js):
      How You Solve ("Saved in This Browser": days played since your first, all five in a day, no-hint solves,
      squares checked and revealed, mistakes per puzzle, given up, Archive practice), Records (fastest at each
      difficulty with its date, best Boss, best day, best streak) and Hardest for You (the solves furthest over
      your own average, each with Replay into the Archive).
- [x] Better results screen (2026-11-27): dailies and Archive puzzles show Hints (checked / revealed), Mistakes (wrong
      letters typed) and your average at that difficulty, then your recent times as bars (this one lit up) with its
      rank and how it compares with your average (`howItWent` in game.js; the New Personal Best badge stays). Scores
      and practice solves now save `mistakes` too (for the Stats page).
- [x] Weekly quests (2026-11-27): js/quests.js, css/quests.css. Three a week (one each from the daily, campaign
      and skill pools), picked by the week's Sunday so everyone has the same, new at Sunday midnight; counted from
      game.js's "win" (sets for "different days/worlds"); each gives its reward the moment it's done, marked given
      and saved before it's applied (no double rewards on reload), and finishing all three gives the week's badge
      (a medal drawn from the week's date). Rewards: four board colours (Gold, Midnight, Rose, Mint: any world's
      board, chosen on Home's card), six hero parts drawn for it (Laurel Wreath, Explorer Hat, Star Sash, Quest
      Satchel, Golden Pencil, Compass; locked in the hero maker until won), then 50 coins once everything's won.
      Home has a Weekly Quests card (the quests, progress, rewards, the badge, board colours, your badges); the
      results card lists the quests a solve moved. Privacy Notice updated.
      Then (the user: "make daily quests too", "add more board colors like 100 total and add another type of reward
      ... make a new selection menu for board color", "make the unlock all button unlock the board colors"):
      Daily Quests (three a day, the same for everyone, 20 coins each and a board colour for all three) on the same
      card; js/collection.js, the Collection: 100 board colours in 7 families (common / rare / epic / legendary),
      23 letter styles (the board's lettering, in the game's own fonts; `--letter-scale`), the quest hero parts;
      bought with coins (80 / 200 / 450; legendary only from Weekly Quests) or won; a menu with tabs, family
      filters and a preview of each (from Home's card and Settings > World); the one in use is written as one small
      style rule. The beta's Unlock All owns everything.
      Then (the user: rewards as boxes with "a cool spin experience ... spin after an unboxing", "make 3 more",
      "ordered from common to legendary ... a button for commons, rares, uncommons", "the top selection ... only All
      and Owned"): six Daily and six Weekly Quests; every quest gives a box (js/boxes.js): it drops in, shakes and
      bursts, then a reel of ~50 rewards spins past a marker (ticks, eases to a stop) and lands on the prize, chosen
      first by the box's odds (Daily: common 52 / uncommon 30 / rare 14 / epic 4; Weekly: uncommon 18 / rare 44 /
      epic 30 / legendary 8; some coin prizes) from what you don't own: never a repeat. All six weekly: 3 more
      Weekly Boxes and the badge; all six daily: one more Daily Box. Boxes are saved unopened (`boxes` in
      schmoll.rewards). A fifth rarity, Uncommon (130 coins). The Collection is sorted common to legendary, with
      All / Owned on top and a rarity rail on the right.
      Then (the user: "make 3 new rewards"; "make the boxes, from the challenge, actually show what type of box it
      is"): three new kinds in the Collection and the boxes: Win Effects (13: a burst over the board on a solve),
      Typing Trails (10: a puff from each letter typed) and Highlights (15: the square and word you're on), each with
      rarities, a picture (drawn particles; press a win effect or trail to see it play) and its own tab. The quest
      tiles name their reward: a blue "Daily Box" or a purple "Weekly Box" chip. 167 things to collect in all.
- [x] Standard sounds (2026-11-27, the user: "make a lot of the clicks just standard click sounds, not the realistic thing ... consider that for all sounds"): every everyday sound is now from Kenney's Interface Sounds (CC0, audio/sfx/ui/, 61 files: clicks, selects, switches, confirmations, errors, glass dings), the same in every world (no per-world materials; the Neon Arcade keeps its chiptune). The foley set (audio/sfx/rec/) is gone; the demo sound board and CREDITS.txt follow.
- [x] Offline (2026-11-27): static/sw.js. Installing it keeps the page and everything it links to; the page and
      the puzzle APIs (daily, archive, campaign, boss) are network-first and kept, so any puzzle you've opened works
      offline; files named by content are used at once (old versions let go when a new page arrives), music, sounds
      and pictures are kept when first used; the leaderboard, reports and posting stay network-only. app.js
      registers it, keeps today's four dailies once a day in the background, and shows an "Offline" note (tap to
      hide). Tested by stopping the server: Home, the quests, today's dailies and the Archive all opened. Privacy
      Notice says what's kept.

### Phase 8: Social
- [x] Share result cards (2026-11-27): `ShareController` serves /r/<date>/<kind>?t=&c=&r=&s=&p= (a page with
      og/twitter title, description and picture for link previews, then on to the puzzle: /?play=... opens today's
      daily or that day in the Archive) and /r/.../card.png (1200x630, drawn on the server from the link's numbers
      and the puzzle's shape only: never an answer, a name or typed text; only saved or shipped dailies are read).
      The results card's Share opens a sheet with the picture, Share (phones), Copy Link and Copy Result (the
      emoji grid + the link). Campaign levels keep the plain text. Tests: `ShareControllerTest`.
- [x] Leaderboard: weekly rankings (Stats > World Leaderboard: Today / This Week, Sunday to Saturday)
- [x] Friend challenges (2026-12-04: Share > Challenge a Friend makes a link with your result; it opens the same
      daily with "beat this", shows both side by side when finished, and sending a link back gives the first player
      the comparison. Nothing is stored on the server. `js/challenge.js`)
- [x] Custom puzzle maker (2026-12-04: Home > Puzzle Maker, grids of 5, 7, 9 or 11; the server checks the grid and
      every word against the family, blocked and name lists, no links; stored in PUZZLE_DIR/custom, deleted after 90
      days unopened or by its maker; reports reach the admin page, which can switch a puzzle off. No points, quests
      or achievements for these. `CustomController`, `js/maker.js`)
- [x] Puzzle of the week (2026-12-04): 30 grids of 11x11 made ahead (weekly/<sunday>.json, Nov 29 2026 to Jun 20
      2027, clues from the hand-written bank, no API), its own page (#weekly) and Home line, 10 points a square plus
      the time bonus, a leaderboard per week (Stats > World Leaderboard > Weekly Puzzle). Apart from streaks and
      daily points. More puzzles are needed before 2027-06-27.

### Phase 9: Campaign expansion (100 levels)
- [x] Map: secret branches off Acorn Woods (3), Coral Reef (5), Desert (9) and Volcano (14); unlock after that
      world's boss; optional (come back any time)
- [x] All four playable (2026-11-25); the stand-ins listed in "START HERE" still to replace
- [x] Secret world 1: the giant squirrel (hidden Acorn Woods), 2 phases
- [x] Secret world 2: Poseidon (Atlantis), 3 phases; trident that takes 5 letters to its board, unmarked
- [x] Secret world 3: the Sandworm (desert), 3 phases; sand tornado, sand dive, sand ball
- [x] Secret world 4: the lava beast (Lava Cave), 5 phases; lava columns
- [x] Next to their parent world in the dock and the Everbook's contents (commit bf94677)
- [x] Unique abilities (16) and boss moves (6 each, 24), none a copy of another world's (bf94677)
- [x] Own arenas, chaos, hero gifts (4 tops, outfits, items) and arrival scenes (d4fc08c)
- [x] Own music: 16 level songs, 13 boss phase songs, all CC0, credited (a67f791; listening copies in
      `boss-music/17-hollow...` to `20-cave...` and `boss-music/levels (secret worlds)`)
- [x] Every move and ability has its own staged effect (`js/spells-secret.js`, 033a11b; tested in real fights)
- [x] Board decorations: a mark per typed square, a trim along finished words (`deco` in secret-worlds.js, `hw-`,
      `at-`, `dn-`, `lc-` in worlds.css)
- [x] 2026-11-26 (the user: "as detailed and grand as Celestial Rift", "the sunken dunes needs a full rework", the
      bosses "need some serious work", "re color the corruption bar", music, "each song for each level is unique"):
      new backgrounds in `js/worlds/secret-scenes-a.js` (Hollow, Atlantis) and `-b.js` (Dunes rebuilt with a breaching
      worm, Cave); the four bosses redrawn in bosses.js; every secret world's level meter is its own (corruption.js
      THEMES: window, meter name, tricks, spells, seep, sounds, lines, colours, balance, easiest Hollow to hardest
      Rift); composed boss songs (Poseidon 1-2, Sandworm 1-3, Lava Beast 1-5; kit and script copied to
      `boss-music/drafts/composed-2026-11-26/`); Atlantis level 4 swapped (Aquaria was also Coral Reef 3); light
      modes made readable (--bg was dark under dark text).
- [x] Speed (the user: "lags out for 3 seconds when switching light to dark"): scene warm-ups draw into a 1x1
      canvas (worlds.js `scratch`), world cards paint a few a frame and are cached (app.js `previewCache`). Found:
      the first visit to each page in a browser session costs ~1.3 s of GPU raster (shader/glyph warm-up), then
      ~0.2 s. Not fixed yet: an idle-time warm-up of the Campaign and Daily pages (they build on demand and the
      campaign switches worlds, so it needs care).
- [x] Faster page and world switches (2026-11-27, the user: "improve performance significantly when switching pages and
      backgrounds"; measured at 200%): the last 3 scenes are kept (worlds.js `kept`), so going back to a world takes
      7-30 ms instead of 100-300 ms; first builds are cheaper (Acorn Woods 257 -> 176 ms: canopies painted once and
      stamped; Volcano 228 -> 154 ms: specks and waves batched by colour, jungle crowns stamped; colour blends cached);
      world cards are painted only near the screen and saved between visits as small WebPs (encoded when idle), so
      Settings opens in ~40 ms after the first visit; Stats no longer forces two layouts (scroll first, the heatmap's
      width from a ResizeObserver): 166 -> 48 ms of script. Still slow: the very first Settings visit in a browser
      (~2 s of GPU raster painting every card in the headless test).
- [x] The Carnival redrawn (2026-11-27, the user: "the carnival could use more updates"): carnival-scene.js
      rewritten at the other worlds' level (far hills and town, a coaster with a running train, a drop tower, a
      trussed Ferris wheel as a turning sprite, a big top in perspective, a carousel with horses in depth, game
      booths, walkers, a popcorn cart, lamps, a balloon seller; night bulbs, searchlights, fireworks). ~30 ms to build.
- [x] Ominous music when a secret world is found (2026-11-27, the user: "when stuff like this is said there needs
      to be ominous music"): `audio/music/secret-<id>.mp3`, composed for the game (scratchpad `omen/compose_omens.py`,
      copied to `boss-music/drafts/composed-2026-11-26/`), played by `showSecret` in campaign.js and stopped when
      the card goes; the fight clock no longer stops `secret-` songs. Credits updated.
- [x] The Atlas is a real map (2026-11-26, the user: "make the campaign atlas like an actual map, design the map, and
      dont put the locations in a grid"): `js/atlas-map.js` paints one illustrated continent once (coast, shallows,
      rivers, each world's country in its colours with its own pictures, Volcano Island, the sky at the top edge
      where Deep Space and the Rift hang, sea names, serpent, ship, compass, frame); every world has a hand-placed
      spot (`AtlasMap.SPOT`); atlas.js `flat` mode draws it from straight above with map markers, an inked trail
      (the way you've come in red) and fog over places not reached; zoom capped at 0.9 so it stays sharp. 60 fps.
- [x] Gold for a secret waiting (the user: "if the player beat the boss in an area that has a secret world but hasnt
      started the secret world, highlight the area in gold..."): `secretWaiting(si)` in campaign.js; the country
      glows gold with a turning gold ring at its base, its plate and Atlas page count the secret world's 5 levels.
- [x] Secret worlds next to their parent on the abilities pages (`BOOK_ORDER` in campaign.js; WORLD_ORDER still sets
      prices). No secret-world icon until the secret world is started (no "?" badge, no dock tile, no Atlas glimmer
      or rock); the parent world gets the gold instead (dock: a spinning gold ring `.ws-tile.gold`; Atlas: a solid
      gold disc and ring with a sweeping shine and circling sparkles). The user, 2026-11-26.
- [x] The Atlas map designed properly (the user, 2026-11-26: "really design this atlas map and put a lot of effort into
      its design"): `js/atlas-paint.js` paints it in a worker (atlas-map.js runs it; in the page where workers can't
      draw): countries with wandering, blended borders in a map palette, hill shading, coast contour lines, deepening
      sea, compass lines, wind curls, beaches and hatched cliffs, rivers with names, mountain ranges and foothills,
      every world's landmark scene (ruled Notebook with a pencil, patchwork Garden and windmill, the autumn forest and
      the oldest oak, peppermint Candy Hills, the reef and lighthouse, Snow Day's lake and igloo, walled Rainy City,
      the Sky Kingdom's floating isles, dunes, oasis and pyramids, the Sunken Sands' ribs and worm trail, the
      fairground, the neon Arcade, the Library's gothic towers, the Factory and rails, the Volcano and the Cave),
      the open country filled (hills, copses, hamlets), the sky with constellations and planets, the sea pouring off
      the edge of the world, sea names, serpent, Kraken, ships, compass rose, title ribbon, scale, patterned border.
- [x] No emoji anywhere (the user, 2026-11-26: "remove all emojis and instead create your own icon everywhere"):
      `js/glyphs.js` draws ~130 icons for the game (shape lists, the same data as inline SVG, canvas sprites and CSS
      images `--g-name`) and maps all 224 emoji the game used to them (`Glyph.EMOJI`). It hooks every way text reaches
      the page (an element's text or HTML, strings given to append/prepend/replaceChildren/before/after; titles and
      labels lose their emoji), FX's text sprites draw the icon, three canvas spots draw icons, the CSS ::after
      pictures use `var(--g-name)`, index.html's symbols are `<i class="gi gi-...">`. The emoji in the source are only
      names now. A browser sweep of every page, the Everbook, a boss fight and How to Play found none left.
- [x] The refresh of the non-campaign pages (done 2026-11-26; see "Home, Stats and Settings without the generated look" above; the
      Daily page is the play stage, already redone).
- [x] First-visit lag (2026-11-26, the user: "fix the first-visit lag on campaign and daily"): the first opening of a
      page made the GPU build its programs for everything on it (gradients alone were half). While Home sits idle
      (2.5 s after it settles, in idle time), `Campaign.warmStage` draws the stage once at 0.4% opacity (and warms
      the Atlas), then `Game.warmStage` draws a stand-in of the play stage (the screen's markup, a sample board, the
      play.css rules copied onto `.warm-play` through a constructed sheet) and plays the world's title card unseen
      and unheard (`warmTitleCard`: sounds, bursts and shakes held back for that moment). Nothing is fetched but the
      free map. Measured at 200% scaling: Campaign's first open 0.51-0.67 s of stall down to 0.06-0.09 s (Classic:
      0.61 to 0.12, the rest is building the world's scene), Daily's 0.21 to 0.07-0.1 s.
- [x] Own title cards and screen transitions (2026-12-04): a knot-hole in the oak (rings of bark close), a marble
      tablet with a trident (a whirlpool), a stone heaving out of a dune (sand fills and drains), a slab of black
      glass (slabs slam over lava). Sounds stay the shared interface sounds (the user wants standard ones)
- [x] 10 boss moves each (2026-12-04: four more each, with counterplay and staged effects; checked in real fights)
- [x] How to Play: a Secret Worlds tab, shown once one has opened (2026-12-04). (Achievements done
      2026-11-26: four each, hidden like the Rift's until won: a level cleared, a level with its meter never above
      25%, the boss, every level at 3 stars; `hw-`, `at-`, `dn-`, `lc-` in achievements.js, 81 in all.)
- [x] For each: world look (scene light/dark, board, win, transition, fonts), lore + an animation explaining why to
      go, an arrival animation, 4 levels + boss, corruption on every level, 4 player abilities (one per level, like
      the Rift), 10 boss moves with counterplay, arena and chaos, music (per phase + levels), hero gifts,
      achievements, companion lines, How to Play, credits
- [x] Puzzles: 25 per level, a step harder than the parent world, unique boards, hand-written clues (no API); plain
      clues rather than lesson-styled ones
- [x] Collection gallery (2026-12-04: a Gallery tab in the Everbook: hero, a card a world with boss and companion,
      counts, a way into the Collection)
- [x] Skill encyclopedia (2026-12-04: each skill opens to a tip, a worked example and a Practise button)
- [x] World-completion rewards (2026-12-04: three stars on every level pays 150 coins and 2 reward boxes, once;
      remembered with the rewards, so erasing the campaign can't pay a world twice)

### Phase 10: Clue rewrite
- [x] Rewrite the bare-synonym clues in every campaign puzzle (2026-12-04). First the 600 commonest one-word clues
      (about 3,230 clues; `vague-clues.tsv`, `harder-clues.tsv`), then the 3,559 rarer pairs judged one by one: 820
      were vague and got a plain and a harder rewrite (about 3,500 clues in the campaign and dailies;
      `rare-clues.tsv`; a reread then fixed 21 of those pairs whose new clue was wrong or awkward). The fair one-word clues stay (one answer each), as do the lesson levels for trick, double,
      wordplay and synonym clues. All three lists are tested in `clues.test.mjs`. Rule for new clues: a one-word
      synonym only when it points to one answer; otherwise a specific definition, an example or a fill-in-the-blank

### Phase 11: Leftovers from the review zip
- [x] The zip's JS bugs (2026-11-26, each checked in the code first: the old notes said some were fixed and they
      weren't): **keyboard trap** (on a button or link, Space/Enter/Tab do their usual job instead of moving on the
      board; a mouse-clicked button in the puzzle lets go of focus so Space goes back to the board); **Boss Fight
      Effects at 0** (a silent sound returns before its volume ramp, which threw RangeError); **Escape closing the
      wrong dialog** (`U.dialog` stack: the window-level Escape handlers of the question, Legal, hero maker,
      credits, story book, Copy and Report act only when theirs is on top; one Escape on a question over the Privacy
      Notice closed both before); **Report pausing the boss** (the fight's clock stops only for the end screen, a
      cinematic or a hidden tab, not the Report form or a question); **reload skipping a Daily Boss attempt** (a
      fight is marked live when it starts, `daily-<date>-live`; starting another while it's still marked counts the
      abandoned one as lost). All checked in the test browser.
- [x] Two tabs overwriting campaign progress (2026-11-27): a tab takes in another tab's save (`storage` event,
      `mergeCampaign`): best result per level, further along, secrets and attempts kept, coins/items from the newest
      save, its own fight and place kept; it saves the mix only if it adds something (no ping-pong). Checked in the page.
- [x] The grid for screen readers (2026-11-27): each square has a spoken label (row, column, number, letter or
      blank, pencilled, locked), black squares are hidden from readers, and a polite live region reads the clue, its
      length and its letters when the word changes, and "Solved" at the end. (No ARIA rows: the board's DOM stays flat
      for the worlds' decorations.)
- [x] Ops: CI (`.github/workflows/test.yml`, 2026-12-04: both test suites and the static build on every push;
      passes in a fresh copy here; check the Actions tab for the first real run)
- [x] The zip's other leftovers: licences ("Giant Steps but Smooth" is the user's to listen to; CC BY credits done) ("Giant Steps but Smooth" is gone (Rainy City 3 is Coffee House Bump, CC0); the CC BY credits are in CREDITS.txt, credits.json and NOTICE.md)

### Phase 12: Finish
- [x] README, NOTICE.md, legal.js (and its date), How to Play match the game
      (2026-12-04: README brought up to date; privacy notice checked against account.js and the leaderboard; How to
      Play now also shows the Puzzle of the Week, friend challenges and the Puzzle Maker; NOTICE.md lists the weekly
      puzzles; the Candy Hills song credits ISAo, not "LSAo")
- [x] `mvn test` passes; a full browser pass (every screen, world, phone sizes) (2026-12-04: every screen and book
      tab at 1366 and 390 wide, every world in light and dark, a level and a boss fight in all 20 campaign worlds at
      both sizes; no script errors. Fixed what it found: phones scrolled sideways in Neon Arcade and in Arcade and
      Acorn Woods levels, the level's lesson label was squeezed to a sliver, the date over a puzzle was hard to read
      on busy scenes, and leaving a boss intro put an error over the next level. Not covered: today's Daily and Daily
      Boss, which would pay for a new puzzle)
- [x] CLAUDE.md updated
- [ ] With the user's OK: merge `major-update` into `main`, remove the update page, push
- [ ] Delete this file

## Log

- 2026-11-07: questions asked and answered; plan written. Paid calls so far: $0.
- 2026-11-07: update page pushed to `main` (6b0ee02); branch `major-update` made. The test browser helper was broken
  by Edge 156 (its launcher process exits at once and the watchdog then killed the real browser); fixed in
  `tools/browser-test/` (local), see CLAUDE.md "Running things safely".
- 2026-11-07: Phase 1 done. Unlimited, the Unlimited Boss, Allow Harder Words, `/api/unlimited*` and the
  `UNLIMITED_*` settings are gone; boot.js drops their saved data once (`schmoll.noUnlimited`). 118 JUnit tests pass;
  the browser check found no errors. Home's Daily and Your Streak now sit side by side.
- 2026-11-07: Phase 2 directions published for the user to pick (REVIEW.md). Waiting on the pick; Phase 3 next.
- 2026-11-07: Phase 3 backend core done (ClueWriter, PuzzleStore, DailyMaker); 138 JUnit tests pass.
- 2026-11-07: live clue test: 9 calls, about $0.04. Paid calls so far: about $0.04 of $5.
- 2026-11-07: family filter done; 142 JUnit tests pass (3 skipped: paid).
- 2026-11-07: Phase 3 done except the two `main`-only daily fixes (waiting on the user's OK in REVIEW.md): admin
  page, health/status, daily email, report kinds, leaderboard moderation/tickets/retention, rate limiter, Docker
  user + health check, error cards, save recovery, midnight grace, share. 155 JUnit tests pass (3 skipped: paid).
  Browser checks (admin, errors, midnight, share, ticket) found and fixed: `window.FX` (always undefined: FX is a
  `const`), the story intro playing on after leaving the map, a flaky leaderboard cache. Paid calls: still $0.04.
- 2026-11-16: the campaign map rebuilt as the Island and the Everbook (Phase 5). JS tests pass (14); Java untouched. Paid calls: still $0.04.
- 2026-11-25: the Atlas on one canvas (js/atlas.js), 60 fps; see "START HERE". JS tests pass (14). Paid calls: still $0.04.
- 2026-11-25: `main`: countdown to Nov 29, then closed; no paid calls from then. The Rift found like the other
  secrets. The four secret worlds playable. 158 JUnit, 14 JS tests pass. Paid calls: still $0.04.
- 2026-11-25: campaign performance pass, the Rift as a secret world, dock pictures, Everbook page turns, How to Play's
  campaign chapter. JS tests pass (14). Paid calls: still $0.04.

## The saved request: music from the user's links (done 2026-12-04)

- [x] hollow-p2, dunes, dunes-p2 (215+216 joined), atlantis-p3 (stage 9), 8 level songs (rift-4 now has its own).
      Built by `boss-music/drafts/build_oga.py`; sources in `boss-music/drafts/oga-2026-12-04/` (local only).
- Supercharged Glitch's boss uses **Great Boss** (Spring Spring, opengameart.org/content/great-boss): kept in
  `boss-music/drafts/oga-2026-12-04/for-supercharged-glitch/` (also `git show 9ad6682a:web/audio/music/atlantis-p3.mp3`).
  Its credit line and songs.json entry have to come back with it. Don't rerun compose_secret.py as it is: it would
  overwrite dunes.mp3 and dunes-p2.mp3 with the old composed songs.
- [x] Composed (2026-12-05): Sandworm 3, Poseidon 1-2, Lava 1-4, and Lava 5 arranged from 006. Scripts in
      `boss-music/drafts/composed-2026-12-04/` (studio.py, lava.py, orch.py, stage_f.py; demo_page.py fills
      /demo/loops.html). Don't rerun compose_secret.py: it would overwrite all of these.
- [x] Magma Wyrm 2 loop B and Ringmaster option D applied (the user's picks).
- [x] Then Supercharged Glitch and its video (the boss background pick came: B, done).
- [x] Lava Beast 5 is the song from before again ("keep the before"), retitled The Mountain's Heart.
- [x] Compose anew from recordings (in the game 2026-12-05, awaiting the user's ears: REVIEW.md): Poseidon 3 (keep Stage 9's intro: `build_oga.build_up`), Sandworm 3 (from dunes and
      dunes-p2), Lava 3 and 4 (from other songs). Draft first, and not while a video is recording.
      Scripts written, nothing rendered yet: `boss-music/drafts/composed-2026-12-05/` (poseidon3.py, sandworm3.py,
      lava34.py; each builds to its `out/` and only touches the game with `--game`). Sources: Poseidon 3 = Stage 9;
      Sandworm 3 = dunes + Stages 6/7; Lava 3 = rift-p4 + volcano-p3; Lava 4 = rift-p5 + volcano-p2.
      Intensity (`onsets`) must climb: dunes-p3 above dunes-p2; cave p3 between p2 and p4, p4 between p3 and p5.
      Then: /demo/loops.html with Before rows, credits (say which recordings), REVIEW.md.
- [x] Apple Music playlist rebuilt: `boss-music/Schmoll Crossword Boss Music 2/` (49 songs, secret worlds too), by
      `boss-music/drafts/playlist.py` (new covers: `playlist-covers.mjs`, run from a scratchpad with tlib.mjs). The user
      imports the .m3u; run both again if songs change after their review.
      Rebuilt 2026-12-05 with the newly picked boss songs (49 songs); waiting to hear back.

## Merged `difficulty-model` (2026-12-05)
- The Void's campaign boss solves at x1.4474 in phase 1 (the owner's play test: lost at 43%, "fair, just hard"), then the old x0.94 per phase; every other boss and the Daily/Unlimited Boss are unchanged (`web/js/boss-pace.js`). Phases 2-3 of the Void are untested.
- World-themed clues that misled were rewritten by hand in the saved campaign puzzles (answers and grids unchanged); retired clues are listed in `ShippedPuzzlesTest`. The clue writer's prompts, editor and lesson checks (`ClueQuality`) now treat a theme as optional context.
- `tools/difficulty-rank.py` still has the old phase curve: update it before regenerating the ranking.
- Boss Assist (the Settings > Accessibility switch that slowed campaign bosses 35%) was removed at the user's request (2026-12-05). The docs under docs/DIFFICULTY-*.md still mention it as history.

## The user's planning answers (2026-12-05): details only, NOT a work order
The user: "dont work on all of these i just know you needed these details". Do these only when they ask.
- **Done now:** the Void is back to 5 phases (`Campaign.phases`; its p4/p5 puzzles and songs already existed; `RiftTest`,
  tools/difficulty-rank.py). Phase pace stays 1.4474 x 0.94^(phase-1); phases 2-5 are untested.
- **Checkpoints for the 5-phase fights (Void, Lava Beast, Cursed Angel):** the user likes the idea (a loss on phase 4
  restarts at phase 4) and wants good visuals to support it. Not built.
- **Performance drops the longer a game lasts** (the user noticed; where it happens is not yet known): investigate with
  a long-session measurement (frame time, DOM nodes, listeners, timers, canvases) in boss fights and the campaign.
  Needs the user's OK for browser tests (tools/browser-test). Long 5-phase fights will make it worse.
- **Boss difficulty order:** Lava Beast only slightly harder than the Void; the Cursed Angel clearly harder.
  (Retune after the Void's later phases are played.)
- **Corruption rebuilds (Giant Squirrel, Atlantis):** answered 2026-12-08: just decide. The user had answered "no" to proposing mechanics for
  them to pick, and meant that the designs are ours to choose.
- **Journey vehicles:** a camel for the Sunken Dunes and a car for Neon Overdrive (Atlantis still needs the user's picture).
- **Supercharged Glitch:** the main menu bar must NOT really glitch (no real glitch of the menu).
- **Friends:** removing a friend removes both people from each other's lists (needs a server-side record or a signal,
  because the list lives only in the browser today: update legal.js and the privacy text if that changes). "Cycle code"
  gives a new code and the old stops working; for people who don't want to be saved by others.
- **Error pages and messages:** surprisingly silly and interactive, but informative, with next steps.
- **Weekly puzzles after 2027-06-20:** the paid API makes them (rate-limited, saved once like the dailies).
- **Before merging into `main` (everything except the Render deploy):** daily email setup, Google sign-in, the offline
  test, the "Update 0.8" changelog; remind the user.
- **Videos:** yes, delete the old showreel videos and record one of the ability changes only.
- **Boss sounds:** the user will say which are harsh. **Remove the secret doors on the parent islands** (asked later;
  which thing this is still needs checking: the gold ring that marks a world with a secret to find, or the warp gate).

## Performance branch (`performance`, from major-update; the user, 2026-12-05: "constantly running at 120 fps, on my computer")
The user wants all six options, in this order. Goal: 120 fps in menus, levels and the Atlas; 90-120 in boss fights; no stutters.
- [x] 1. The overlay: `web/js/perf.js` (add `?perf` to the address; `?perf=0` turns it off; no cost otherwise). Shows fps, the
      slowest 1%, JS time per animation loop (named file:line), elements, listeners, timers, memory; `Perf.report()` and
      `Perf.history` (one row a second) for tests.
- [x] 4. Find what grows in a long session (the user noticed the drop): record a long boss fight with the overlay. DONE 2026-12-09: 5 min idle and 10 min busy on the new build, flat after the first rounds (heap 28.5 MB, numbers in PERF_PLAN.md). Code inspection found and fixed a Rive follow-animation listener leak; LONG RECORDING DONE 2026-12-09 (frontend/scripts/long-fight.mjs, rain, 5 and 10 minutes): flat apart from the one step a new fight adds, see PERF_PLAN.md.
- [x] 2. One shared animation loop for the canvas systems: a single `requestAnimationFrame` clock, 6 ms shared budget, gameplay FX ahead of decorative Worlds, per-task 60/30 fps, and a one-frame deferral limit so decoration is never starved.
- [x] 3. Automatic quality: Worlds already adapts scene resolution/frame rate; FX now also steps down its full-screen canvas resolution and future particle counts after sustained slow frames. Lite uses a 1x FX canvas and 45% particle count; Still suppresses effects/scene animation.
- [ ] 5. (2026-12-09: idle Home is cheap, layout 9 ms/s, style 40 ms/s after a session; the Garden level while typing is the one to trace.) Cut repaint work (per-letter repaints, shadows/blurs, hidden layers). The measured Void star repaint regression was already fixed in 7409a6e; FX canvas resizing now avoids reallocating an unchanged surface. Continue the broader repaint audit after a real browser trace. **[the keypress and typing costs are cut and measured (PERF_PLAN.md); the journey scene and effects canvas remain, target not reached]**
- [x] (2026-12-09, measured on a quiet machine, PERF_PLAN.md "Quiet-machine results": every boss fight p95 <= 17 ms and the Atlas p95 9 ms with 0 long tasks, so the main thread is not the limit there; not justified, not done.) 6. Heaviest canvases to a worker (only if the measurements say the main thread is the limit).
The user explicitly approved browser measurements on 2026-12-06. This session has GitHub and CI access but no browser automation/browser-test tool, so a real boss-fight recording still needs to be made on the user's machine (or in a future browser-enabled session).
- 2026-12-06: fixed a Rive follow-animation leak: stopping an animation now removes its scroll/resize listeners immediately and clears its duration timer.
- 2026-12-06: improved `?perf` listener accounting (deduplicates by target/type/listener/capture; handles once and AbortSignal), added long-task totals, and made storage access safe when blocked.
- 2026-12-06: added `src/test/js/perf.test.mjs` for listener counting, capture mode, once/abort cleanup, and the disabled-overlay path.
- 2026-12-06: FX now adapts its own full-screen canvas resolution and future burst sizes after 46 consecutive slow frames; Lite uses a 1x canvas, and resizing no longer reallocates an unchanged canvas.
- 2026-12-06: added `U.frames`, a shared 6 ms frame-budget scheduler; migrated Worlds and FX to it, with FX priority over the decorative world scene and fair deferral at a 30 fps floor. Rive still uses its runtime's internal animation loop.
- 2026-12-06: added `src/test/js/frames.test.mjs` for 60/30 fps cadence, budget deferral/fairness, the 30 fps floor, cancellation, and self-finishing tasks.
- The prior measured Void repaint fix (7409a6e) changed per-star twinkling to two fading SVG layers; the recorded result was about 105 fps instead of falling from about 105 to 66 over a phase.


### 2026-12-06 full-codebase performance pass
- [x] Campaign page: removed per-pointer-event `getBoundingClientRect()` reads and inherited CSS-variable updates across the large 3D stage; pointer tilt now updates the plane transform only, at up to 60 fps.
- [x] Atlas: precomputed island hit-test order, cached host bounds and projected tag positions, and capped interaction/render updates at 60 fps. The map now pauses its RAF when the tab is hidden.
- [x] Animation lifecycle: capped decorative canvas/DOM loops at 60 fps (Lite uses 30 fps where appropriate), paused hidden-tab work, resumed active effects on visibility changes, and stopped the How-To/Credits clocks while idle or paused.
- [x] Companion rendering: `MateLooks` now iterates only visible companion icons when IntersectionObserver is available, rather than scanning every `.mate` element on each frame; its canvas loop is capped at 60 fps.
- [x] Motion settings: `html[data-motion]` now reflects the effective setting (including OS reduced-motion preference), so existing Lite/Still CSS rules actually apply. Lite suppresses selected paint-heavy Ocean/Space and corruption effects.
- [x] CSS: converted the Space scanline from `top` animation to compositor-friendly `transform`.
- [x] Instrumentation: `?perf` now times event handlers (including pointer handlers), named shared-frame tasks, and API fetch/header plus response-body/JSON time. This fixes the earlier blind spot where `jsMs` did not include ordinary pointer event handlers.
- [x] API responses: cached immutable shipped daily/campaign puzzle JSON and recently read generated puzzle JSON (validated by file timestamp and size, with a bounded saved-file cache). Existing leaderboard ranking and static-page caches remain in place.
- [x] Added a saved-puzzle cache invalidation test. Latest CI run 47688620356 passed.
- [x] (2026-12-09: re-run through `scripts/budget.mjs`, three rounds on a quiet machine; home mouse, Atlas idle, mouse and pan p95 9 ms, 0 long tasks; the island (p95 25) and typing (p95 49-58) are still over: see PERF_PLAN.md.) Browser validation after these changes: the 20-second campaign sample before the pointer fix fell from 119.5 to 47.8 fps while the mouse moved; JavaScript callback timing was only ~0.60 ms/frame because pointer handlers were not yet instrumented. Re-run on the updated branch and compare pointer-event time, frame p95/p99, and the `frame worlds` / `frame effects` / `raf atlas` callers.
- [x] (2026-12-09: done with `scripts/budget.mjs`: main menu, Atlas, collection, Everbook, Stats, typing in a level and all 21 boss fights, three rounds; numbers in PERF_PLAN.md. Still over: the island, typing, Collection and Everbook tab switches, Stats scroll; these are listed under "Not done" there.) Repeat the same controlled trace on the main menu, representative puzzle worlds, Atlas, collection, and a boss fight. Do not remove visual effects or move work to workers until the trace identifies a remaining bottleneck.
- [x] (measured 2026-12-09, skipped: see the end of PERF_PLAN.md) The site still loads many individual JS files up front; page-level code splitting/bundling is a separate startup optimization, not yet justified as a steady-state FPS fix.
- WebGPU is not currently justified: there are still ordinary CSS/DOM/canvas and animation-lifecycle optimizations to measure first. Revisit only if browser traces show a sustained GPU/compositing bottleneck after these fixes.


### 2026-12-06 additional shared-clock migration
- Atlas no longer asks for a browser RAF callback on every display refresh: its 60 fps update task now uses `U.frames`, while the canvas retains its 30 fps ambient paint cadence. Hidden-tab and destroy cleanup cancel the shared task.
- Campaign stage pointer tilt now uses the shared 60 fps task instead of repeatedly requesting RAF callbacks and discarding every other frame on high-refresh displays.
- Migrated the active Spells, Mascot, Chaos boss-arena, and Journey animation loops to `U.frames`. Their existing 60 fps Full / 30 fps Lite cadence and visibility / reduced-motion behavior are preserved; gameplay effects and boss chaos are scheduled ahead of decorative mascot/Journey work.
- These are code-level scheduling optimizations. The browser's real frame pacing, paint/composite cost, and long-session behavior still require actual browser traces; this session has no browser automation tool. Do not mark the browser-validation, broader repaint, or conditional worker items complete without those measurements.

- Also moved the hover-only world-card previews and their 30 fps lazy preview-build queue onto the shared clock; campaign hero walks, road reveals, and visible companion portraits now use shared scheduled tasks rather than per-display-refresh RAF loops.

## New request (the user, 2026-12-08): boss ultimates

Not started. Build it when this is merged with the major update, unless taken on sooner.
- Every boss builds up an **ultimate meter**; when full it releases an ultimate ability.
- Much stronger and cooler looking than anything else the boss uses.
- It looks like the boss is **using its page of the Everbook** to cast it.
- Called out as **"The Boss Is Using the Page"**.
- Existing rules apply: a lasting effect needs a chip or mark and a reset (`boss-signs.test.mjs`), and some way to
  fight back. A good first showcase for GSAP and PixiJS.

**Their answers (2026-12-08), to the questions in BOSS_ULTIMATES.md and DEPLOY_PLAN.md:**
- Three finished words stop an ultimate completely.
- The first five bosses (Eraser, Thistle, Grumbleowl, Sourgum, Kraken) have **no** ultimate.
- On a replay no boss uses it (you hold its page), unless the player turns it on in the boss's own menu before the
  fight; off by default.
- The Cursed Angel holds the whole book: show that.
- One achievement for tearing one out. Ultimates last 12 to 15 seconds.
- "Tell me your plan for all of them, then I'll approve and you build all." **Approved (2026-12-08):** all 16, new
  frontend only, on `claude/boss-ultimates` (the Daily Boss never uses one).
- Libraries: "keep whatever is more code efficient". The `?pixi` particle trial stays out of the first release.
- Render is prepared later. The site switches to the new frontend once review is done and it's merged into `main`.

## Where to pick up (2026-12-09, afternoon, written when usage ran low)

Branch `claude/frontend-rewrite` has everything merged (boss-ultimates, ux-pass, music, corruption). Tests green at the
last full run: node 100/100, vitest 431, `mvn test`. Final steps the user listed: merge to `major-update`, human review,
prepare Render, merge to `main`.

Done today: deploy switch to `frontend/dist`; boss tuning the user picked (power cap 1.6x, enraged speed 1.3x in phases
4-5, Overdrive calm hint); 5-phase restart (tested in a browser once); Atlas at full resolution, pan on a base canvas, new
art for every world's map; error cards and real 404/5xx pages (`web/error/`, not yet seen in a browser); clue variety
(two rounds); 16 world backgrounds in a worker (`js/scene-worker.js`; `?noworker` turns it off); human-made music for the
Phantom Librarian, Supercharged Glitch (4 levels) and Rainy City level 3 (not listened to).

Open: cutscene visual rework (the user: "major visuals reworks"; miles-0b/miles-0a were starting it, check REVIEW.md
"state of my work" notes); remaining scenes to the worker (space, volcano, squirrel, rift, paper); boss-fight frame audit
(`frontend/scripts/budget.mjs`; needs the browser lock); Rift level 4 song; the user's playtests (boss restart feel, combo
rebalance, Atlas on their machine); Render checks (forwarded address, plan name, disk); `frontend/scripts/serve-new.mjs 5300`
serves the new build (needs the Java server on 8090 behind it).

## 2026-12-09: campaign modes, repeatable ultimates, combo buff (worker on claude/boss-ultimates)

- [x] Combo buff: 2 s of delay per combo step, 10 s at most (`frontend/src/campaign/combo.ts`). The old cap of 1.5 attack gaps
  would have cut a 10 s buff to about 7.5 s on a short gap, so the cap is now 2 gaps.
- [x] Two campaign modes. **Standard**: each boss phase saves, one checkpoint per boss (`data.checkpoints[<world>-5]`, many at
  once, as the Daily Boss keeps attempts): losing in Phase 2 or later restarts at that phase with the right words kept; a win
  clears only that boss's. **Hardcore**: no checkpoints at all (a lost fight starts over at Phase 1) and the harder pool:
  `/api/campaign?...&mode=hardcore` serves `src/main/resources/campaign-hard/`, the campaign as it was before it was made
  about a quarter easier (the 2026-10-11 pool: harder words and the clues that went with them), 12 puzzles a level,
  filtered by today's checks (family-list answers, blocked words in clues, retired clues, answer-as-word-root: 84 files out).
  A level with none of its own (the secret world, and a few Deep Space levels that lost most of theirs) gets the normal pool.
  `ShippedPuzzlesTest` covers the new folder; `CampaignTest.hardcoreUsesTheHarderPoolWhereThereIsOne`.
- [x] Mode menu (`chooseMode` in campaign.ts, `modes.ts`): two cards before the hero maker on a new campaign. A campaign that
  already has a hero and no mode is Standard, silently.
- [x] Checkpoint panel on a boss's sheet (`checkpointPanel`): each phase as a pip (Beaten / Saved / To Come), what is kept,
  Restart From Checkpoint and Start Over; Hardcore says it has no saves. The lose card says so too.
- [x] Reset Campaign (Everbook > Pages, once every level is cleared): confirm, then levels, stars, coins, items, abilities, checkpoints
  and companions start again and the mode is asked again; the hero, Collection rewards, scores, streaks, achievements, the account
  and today's Boss attempts stay.
- [x] Achievements (`core/achievements.ts`): Standard Issue, No Safety Net, Back on Your Feet (a boss beaten after a checkpoint),
  Cover to Cover, Hardcore Champion, Unsaved (a Hardcore boss), and secret ones: Diamond Hands (Hardcore boss at 3 stars), New
  Chapter (reset after a finish), Both Sides (finish both), Final Edition (three ultimates in one fight); Page Fright, Not This
  Page (stop one) and Second Printing (face one twice).
- [x] Boss ultimates repeat in a fight: the page is blank again 4 s after one and fills sooner each time (0.85x, down to 0.4 of the
  time); each time lands one step harder (two steps at most: `HARDER`, per effect, e.g. +2 seals, faster bolts, a bigger sentence,
  two words to send a quarter home), with a "Again / Once More" call, a deeper sound and a shake. How to Play and the boss sheet say so.
- [x] The video of all 16 ultimates (`showreel/ultimates.mp4`, filmed in real time; contents list beside it).

## 2026-12-17 (boss-work session): launch backlog, boss items
- [x] Mode menu bullets reworded exactly as asked (`campaign/modes.ts`).
- [x] Standard phase-save bug: the checkpoint is now written when a phase begins and after every right word (`keepCheckpoint` in campaign.ts), so back, Home, Give Up, a reload or closing the tab all resume at that phase; Hardcore and the Daily Boss keep none. Unit tests pass; **not yet tried in a browser** (every exit, every multi-phase boss).
- [x] Umbrella: a drawn umbrella swings open in front of the boss and stays until an ability hits it; the ability bounces off with a splash. The big text banner and the status line are gone (`boss-signs.test.mjs` now looks for `ward-brolly`). **Not yet seen in a browser.**
- [x] Boss column: pieces shrink with window height on desktop; the effects line and chip row keep a fixed one-line space (full text in the title). **Not measured in a browser** (needs a run at 1366x768 with many effects).
- [x] Every boss-fight message closes on a click: the boss's speech bubble and the 85% warning now do (the notices, toasts and companion bubble already did). Not covered: the ultimate's banner and the click-targets (they are part of the fight).
- [ ] Boss ultimates redo (Magma Wyrm first): **not started.** It is a full cutscene plus a new lasting effect, and BOSS_ULTIMATES.md says to show the Magma Wyrm live and on video and get the user's yes before the others.
- [ ] Ordinary boss moves review (BOSS_MOVES_REVIEW.md): **not started.** It needs the user to choose between replacements.
- [x] Magma Wyrm ultimate (Rising Lava + Meteor Shower, rules, marks, tests, a 3.6 s lava surge on arrival). Not seen in a browser; the others wait for the user's yes (REVIEW.md).
- [x] Atlas: a resize while its host is hidden is ignored (the Zoom slider on Settings no longer sets a 1 px view). **Not reproduced in a browser.**
- [x] Phone: the corruption tray scrolls into view for later pieces (Lava Cave stones); Dunes furrow noted as by design (REVIEW.md).
- [x] Atlas "You Are Here" marker hides when the hero is out of view.
- [x] Everbook boss page header is no longer sticky; the page scrolls like the other book pages.
- [x] The Hard-puzzle achievement is now "Hard Solver".
- [ ] Level backgrounds: hero and boss always visible behind a level (needs a browser pass at several sizes and Zoom settings).

## Lag check, 2026-12-17 (the user: "i had a lot of lag even when just going through the game")

Measured with `scripts/perf.mjs` (new build, wide 1366x860 and phone 390x667 at 4x CPU) and `scripts/typing.mjs` (7x7 space level, key-to-frame):
- Fine at 60 fps: every world idle (95th percentile 17 ms), the Atlas, both boss fights on wide (phone: 50-83 ms 95th).
- **Typing in a campaign level is the lag:** wide 95th-percentile frame 67 ms, 9 long tasks, style+layout 341 ms/s (phone: 217 ms, 60 long tasks). 3-run medians: 45-51 fps with the journey scene behind the level, 59 fps with `.jr` hidden (`nojr`); hiding the world background 53, no animations 58, no clue panel 56. Pausing the journey's animations, removing its filters, `contain`, or hiding its far layers each gained little, so it is the scene's size, not one effect.
- Wins are heavy: garden 714 ms/s main thread, volcano 464; phone wins have 13.7 long tasks.
- Load: first visit 2.1 s wide / 3.3 s phone (985 KB of script before gzip... 1.8 MB over the wire), second visit 0.9 s wide but 3.4 s phone (script time 2.2 s: parsing, not network).
- Next steps if wanted: render the journey scene to one canvas (as the Atlas was), or freeze it while a key is down; cheaper garden/volcano win; split the start-up script on phones.
