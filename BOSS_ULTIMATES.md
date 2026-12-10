# Boss ultimates: "The Boss Is Using the Page"

## The redo (planned 2026-12-10; this replaces the designs below)

The user watched all 16 and found every one lacklustre. Their picks: each ultimate is a **full cutscene**; the
**ideas themselves** and the **effect on play** are weak; **one boss is built first** and sets the bar.

**Why they feel weak:** all 16 share one sequence (small banner, a card beside the boss, a tint or overlay on the
board), the boss barely moves, the effect is easy to ignore, and the sound is synth beeps.

**The shape of every ultimate**
1. **Cutscene, 3 to 4 s, whole screen.** A painted scene in the boss's world (the quality of the secret reveals): the
   page rises, the boss does something huge, and the blow travels into the real board. The race clock, the boss and the
   keyboard wait. Later casts in the same fight get a 1.5 s cut. Reduce motion: one still frame.
2. **The effect, 12 to 15 s.** It changes **how you play**, not just how the board looks. The whole screen stays in
   the attack (background, board, clues), and the boss is visibly doing it.
3. **The way out** is part of the picture (the user's rule: three finished words stop it).
4. **The end.** Its own moment: the thing breaks, the boss reels.
- **Sound:** a composed cue per boss for the cutscene, the fight music ducked under it, a loop or hits while it lasts.

**New ideas (draft, for the user to cut or change)**

| Boss | Cutscene | What changes in your play | Way out |
|---|---|---|---|
| Magma Wyrm | It dives into the volcano; the mountain blows | Lava floods the board from the bottom, one row every 3 s; sunk rows are gone | Each word cools the lava into rock and pushes it down |
| The Yeti | One roar freezes the whole screen | The board is solid ice: every square takes two key presses | Each word cracks off a third of the ice |
| Thunderhead | The sky goes black; the city loses power | Total darkness; you see only around your cursor, lightning shows all for a blink | Each word relights a block of the city |
| Sir Squall | A tornado rips the page up | The board spins a quarter turn every few seconds, clues blow about | Each word nails one side down |
| The Sphinx | It rises, huge, and asks a riddle | The puzzle is locked behind one new riddle word | Solve the riddle; three words weaken it |
| The Ringmaster | The tent drops over you | The board is cut into cards and shuffled like a shell game, then moves | Each word returns a quarter |
| Glitch | The game "crashes" to a fake error screen | You are inside its arcade: letters fall and you type them before they land | Catch a streak to reboot |
| Phantom Librarian | Shelves close in around the page | The clues are shelved away; one open at a time, picked by the ghost | Each word reopens a shelf |
| Mega Unit X | It assembles into a factory press | A press stamps wrong letters row by row on a beat you can see | Type a row before the press reaches it |
| The Void | The screen is swallowed into black | Your finished words are pulled off the board into orbit | Each new word drags two back |
| Cursed Angel | The Everbook opens; seven seals drop | Seven chained squares; the boss writes double speed while any stands | Words through a seal break it |
| Giant Squirrel | The ground gives way | The board falls underground; tunnels swallow letters and carry them to the boss | Each word caves a tunnel in |
| Poseidon | He raises the sea over the screen | A tide sweeps across and carries loose letters side to side | Words are anchors; three calm the sea |
| Sandworm | It erupts and swallows the board | You type inside its belly: clues only, the board half digested | Each word makes it cough up a section |
| Lava Beast | It forges your page on an anvil | Every hammer blow sets your last letter in iron, right or wrong | Each word melts two castings |
| Supercharged Glitch | It splits into copies | Three fake boards, only one takes real letters, and they swap | Each word deletes a fake |

**Tuesday**
1. The user reads the table and strikes or changes ideas.
2. Build **one** boss to full quality (suggested: the Magma Wyrm): cutscene, effect, way out, sound.
3. Show it live and as a video **with sound**. Nothing else starts until the user says it is "woah".
4. The other 15 follow that bar, a few at a time, each shown before the next batch.

**Still the user's to settle:** whether a stronger effect may last longer than 15 s or cost more than it does now.
Keep the performance rules below.

**Being built (approved 2026-12-08)**, in the new frontend only (`frontend/src/ultimate/`). What was decided overrides
the proposals below:

- 16 ultimates: none for the first five bosses (Notebook, Garden, Acorn Woods, Candy Hills, Coral Reef).
- The meter, the call and three lines over 7 s; three finished words stop it, one or two shorten it by a third each.
  It lasts 12 to 15 s, and nothing stretches one past 15 s. Locked squares are never touched.
- A replay (a boss already beaten) has none, unless switched on from that boss's level sheet. The Daily Boss never.
- The Cursed Angel holds the whole Everbook: it opens, the seven seals are its clasps, and it closes as they break.
- The Void's Unwritten takes the whole screen, as the demo did.
- One achievement for tearing a page out. One shared drawing layer (GSAP and PixiJS), downloaded only when needed.
- Built so far: the shared parts, Glacier, Unwritten and Seven Seals.

Choices made while building, to check by playing: any right word finished tears a line or serves as the way out; a
seal does not stop typing (a sealed square that couldn't be typed could make its word impossible); letters Unwritten
takes are marked like any boss hit, so a click puts one back; a word during the 2 s call tears nothing; Clear Water
doesn't remove an ultimate; leaving a fight ends one in progress.

## Where it stands (2026-12-09)

- **All 16 are in the game** and each was looked at in the test browser (desktop 1366x860; Sky, Glitch and Supercharged
  Glitch also at 390x667 by touch): the meter, the call, the effect's signs, and clean-up after 12 s all behaved.
  Unit tests cover each one's rules, signs and leaving nothing behind.
- **Not yet looked at in a browser:** 200% scaling, reduce motion, leaving mid-ultimate and coming back, and typing
  against each one for feel. Swallowed Whole's block sits still (it doesn't swim); Scattered Leaves' planes circle in
  an ellipse and cover the board's surroundings; Glitch's countdown digits overlap the boss portrait on wide screens.
- **Next:** those checks; make the effects stronger ("woah") with GSAP/PixiJS where cheap; shrink `ultimate.js`
  (about 157 KB gzipped, mostly PixiJS); keep "Its Page" fitting the two-column boss page with the longest text.

## The meter (proposal)

- A page-shaped gauge beside the boss's face on the race bar. Ink fills it from the bottom.
- It fills with time, tied to the boss's own pace (`botTimeFor`): full at about 60% of the time the boss needs for
  its board, so a close race always sees it and a very fast player may not.
- Enraged: it fills a third faster. Each right word you finish drains 3%, so playing well delays it.
- Once per phase, at most. It starts empty each phase. Daily and Unlimited Boss: once per attempt.
- It waits if a normal move is winding up or the game is paused; the two never overlap.
- Not in levels 1 to 4 or the corruption levels.
- At 80% the page flutters and your companion says so.

## Warning and fighting back (proposal)

1. **The call (2 s).** The screen edges darken, the boss holds up its page, and **The Boss Is Using the Page** is
   written across the top with the ultimate's name under it. Typing keeps working.
2. **The writing (7 s).** The page writes itself, line by line, three lines. **Each right word you finish tears one
   line out.** Three words: the ultimate is stopped, the page is torn from the boss's hand and it loses a few letters
   of its own board. One or two: it still comes, shorter (two thirds, then one third).
3. **While it lasts (12 to 18 s).** Every ultimate has its own way out, below.
4. **After.** The page falls blank; no new boss move for 4 s.

One normal block (a single word) does not stop an ultimate. Frost Armor and the like shorten it, never cancel it.
Locked squares (checked right or revealed) are never touched.

## One for each boss (proposal)

Each needs a chip or mark while it lasts and a line in `clearMe` (`boss-signs.test.mjs`). None repeats an existing
move's mechanic.

| Boss | Ultimate | What it does | Way out while it lasts | Sign |
|---|---|---|---|---|
| The Big Eraser | **Clean Sheet** | A white edge sweeps down the board over 12 s, erasing loose letters row by row. | Finish a word on the row it is about to reach: it stops there. | The edge itself, marked squares |
| Queen Thistle | **Overgrowth** | A hedge closes in from the edges, one ring of squares every 4 s; covered squares can't be typed. | A finished word cuts back every ring it passes through. | Hedge over squares |
| Old Grumbleowl | **Parliament** | Owls land on six clues and pass the clues round among themselves every 5 s. | Finish an owl's word and it leaves; its clue stays put. | An owl on each clue |
| King Sourgum | **Set in Syrup** | What you type is hidden under amber until the whole word is filled. | Two finished words crack the syrup. | Amber squares, chip |
| The Kraken | **Eight Arms** | Eight arms each pin one square; a pinned square can't be typed. | Finish a word that crosses an arm: that arm lets go. | The arms |
| The Yeti | **Glacier** | Ice slides over half the board; letters show through but nothing there can change. | Each word finished on the free half breaks off a third. | The ice sheet |
| Thunderhead | **Eye of the Page** | A bolt falls every 3 s on the square your cursor rests in, erasing it. | Keep moving; a finished word grounds the next two bolts. | A target ring on your square |
| Sir Squall | **Scattered Leaves** | The clue lists blow off as paper planes that circle the screen. | Click a plane to bring its clue back; a word calls back two. | The planes, empty lines |
| The Sphinx | **The Buried Half** | Every Across clue sinks under sand. | Each finished Down word digs up the Across clues it crosses. | Sand over the clues |
| The Ringmaster | **Under the Big Top** | The board's four quarters trade places on screen. Typing follows the squares. | Each finished word sends one quarter home. | Numbered quarter flags |
| Glitch | **Continue?** | A 12 s countdown. At zero your loose letters are lost. | Finish one word to end it; each right letter adds a second, up to 15 s in all. | The countdown |
| Mega Unit X | **Production Line** | The rows ride a conveyor, sliding one square sideways every 3 s and wrapping round. | A finished word jams the belt for 6 s and returns its row. | Moving belt under the rows |
| The Phantom Librarian | **Overdue** | Unfinished clues get due dates; one is stamped shut every 3 s. | A word crossing a shut one reopens it. | Red stamps |
| Magma Wyrm | **Eruption** | Six squares are marked; rocks fall on them one by one. | Fill a marked square with its right letter first: it holds, and shields its neighbours. | Glowing marks |
| The Void | **Unwritten** | Your finished words begin to unwrite, newest first, one every 4 s. | Each new word you finish stops it and gives one back. | Words fading to stars |

| Secret boss | Page it uses | Ultimate | What it does | Way out while it lasts | Sign |
|---|---|---|---|---|---|
| The Giant Squirrel | Acorn Woods', stolen | **Burrows** | Five holes open in the board and move every 4 s; a letter typed into one goes to the boss. | A finished word fills in the holes on it. | The holes |
| Poseidon | Coral Reef's, stolen | **The King's Court** | Three words go on trial: finish one within 9 s or all three are sealed for 6 s (4 or 2 if lines were torn). | That is the way out. | A trident over each, a timer |
| The Sandworm | The Desert's, stolen | **Swallowed Whole** | The worm takes a 3 by 3 block of squares and swims under the board with it. | Two words touching the gap: it spits the block back, letters and all. | The moving mound, the gap |
| The Lava Beast | Volcano Island's, stolen | **Cast in Iron** | The next eight letters you type set for good, right or wrong. | Go carefully; each finished word melts two wrong castings. | Iron squares, a count |
| Supercharged Glitch | The Neon Arcade's | **Fork Bomb** | Windows open over the board, one more every 2 s. | Click them shut; a finished word closes all of one colour. | The windows |
| The Cursed Angel | The whole Everbook's memory (see questions) | **Seven Seals** | Seven squares are sealed and the boss writes faster while any seal stands. | Finishing a word through a seal breaks it. | Seals, a count on the chip |

Phones: Sir Squall's planes and Fork Bomb's windows need big targets and must stay clear of the keyboard; Eye of the
Page needs a rule for touch (the last square tapped).

## The first demo: Clean Sheet (proposal)

`frontend/demo/ultimate.html`, seen with `npm run dev`; nothing of it is in the game. Building it added two rules
that this note didn't have: words you finish against the ultimate are safe from it, and a weakened sweep takes three
rows of five (one line torn) or two (two torn).

## How it looks, and what draws it

The same four beats for every boss, so players learn them: the page rises out of the Everbook, the boss's colour ink
writes it, the page bursts, the effect arrives. Each boss's page has its own paper, ink and seal.

- **GSAP:** the page's flight, the lines tearing out and the title, on timelines moved by the game's own frame clock,
  so they stop with the fight. Check GSAP's licence terms before shipping it.
- **PixiJS:** the particles only (ink, page scraps, each boss's matter). One canvas, reused, hidden when empty. There
  is no second 2D version.
- **Sound:** a cue per boss for the writing, with the burst on its last beat, through `Sound.bossLevel` so it sits
  just under the music. New cues, rendered like the reveal soundtracks.

## Performance rules (from CLAUDE.md; these are requirements)

- On the board, animate only transforms and opacity for anything on every letter.
- Anything not playing has `animation: none`; a paused CSS animation still costs a layer.
- Never set a CSS variable on `:root` or `html` per keystroke; never write unchanged text.
- No `backdrop-filter` over animated scenes; full-screen canvases at most 1.25 to 1.5 pixels per CSS pixel.
- No container queries on the board; `U.restart` must not force a reflow.
- Everything on a timer stops when the fight is left, and `resumeFight` redraws it; after any wait, check it is still
  the same fight.
- Measure at 200% scaling, on a 9 by 9 board with the effect running.

## Before building (proposal)

- Reduce motion: no flight or burst; the title and the effect appear at once, and moving ultimates move in steps.
- Players who can't tell colours apart: every sign has a shape.
- How to Play gets a chapter; each boss's level sheet names its ultimate.
- Build three first (Clean Sheet, Eight Arms, Unwritten), play them, then decide the rest.
- `boss-signs.test.mjs` should also require an ultimate, a sign and a reset for every boss.
