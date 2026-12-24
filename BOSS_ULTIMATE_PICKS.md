# Boss ultimates: Miles's picks (2026-12-21)

A/B/C refer to BOSS_ULTIMATES_EPIC.md. Notes in quotes are Miles's words; they override the design.

| Boss | Pick | Changes |
|---|---|---|
| Yeti | B, Ice Age | "a full scale blizzard takes the entire screen and if you let the yeti break it before you do a bunch of letters break, and your mouse is slippery" |
| Thunderhead | A, The Storm Breaks | "make the whole board flood and lighting strikes it to destroy a ton of letters ... maybe theres two rods and the player can move them to get them away from their letters" |
| Sir Squall | A, Sky Fortress | |
| Sphinx | new, The Sand Tomb | A (The Pharaoh's Curse) was built, then: "make a different ul for sphynx and lava beast" |
| Ringmaster | new | "a whole show with lions fireworks popcorn cannons balancing, a whole circus show" |
| Glitch | A, Total System Crash | |
| Phantom Librarian | A, The Last Chapter | |
| Mega Unit X | A, Factory Overload | |
| Magma Wyrm | B, Dragon Armada | |
| Void | new | "take the solar system and each planet it throws does something different, like the sun for a heat ray, saturn for rings that steal lettes, etc etc for every planet ... holds the solar system before throwing it" |
| Cursed Angel | new | "use the book to turn its abilities into only other ultimates for 3 minutes" |
| Giant Squirrel | B, Nut Meteor Shower | "it must take a lot of the board" |
| Poseidon | new | "really feels like hes using the ocean againts you, maybe a fleet of ocean creatures like whales seals etc" |
| Sandworm | new | "a sandworm ride across the screen taking 3 rows, then people riding the sandworm like dune hop off and use sand bombs and tools to destory more letters" |
| Lava Beast | new, The Obsidian Titan | A (Core Meltdown) was built, then replaced at the same time as the Sphinx's |
| Supercharged Glitch | A, Kernel Panic | |

Build order: Magma Wyrm first (the template the others follow), chosen by Claude at Miles's request.

## Built (2026-12-22 on)

Letters lost, left alone / fought perfectly, with two thirds of the board filled in. "Real board" is the boss's own
size; `frontend/src/ultimate/real.test.ts` checks it. Videos are in `showreel/`. `reworked-ultimates.mp4` has the
Sand Tomb, Obsidian Titan, Fleet, Sandworm and Book as they are now; their clips in `new-ultimates.mp4` are old.

Changed 2026-12-24, after that video (looked at in still pictures; the video still shows the old ones):
- Sand Tomb: the order shows for 1.3 s, then sand covers it and it's pressed from memory; a wrong key starts it again.
  A held wall also costs more: a third of the edge column, plus 2-3 letters further in, where the finale doesn't reach.
- Sandworm: the thumper is now an apple on a rod.
- Fleet: the orca no longer swims upside down from the right.
- Book: every chapter plays to its end (five a fight; each used to be cut before its finale), and spares some squares.
- Click markers everywhere are a thin ring, with a small hand until two have been clicked.

| Ultimate | Commit | Real board | 6x6 test board | Video |
|---|---|---|---|---|
| The Obsidian Titan (Lava Beast) | e7c509b0 | 9x9: 95-100% / 41-49% | — / 41% | `reworked-ultimates.mp4` at 1:40 |
| Nut Meteor Shower (Giant Squirrel) | f4fb2848, 0174652e, 868115d4 | 7x7: 100% / 34% | 100% / 36% | `new-ultimates.mp4` at 0:53 |
| The Sand Tomb (Sphinx) | e7c509b0 | 9x9: 100% / 57% | 100% / 48% | `reworked-ultimates.mp4` at 0:00 |
| Factory Overload (Mega Unit X) | f4fb2848, 868115d4 | 9x9: 100% / 43% | 100% / 37% | `new-ultimates.mp4` at 2:40 |
| The Last Chapter (Phantom Librarian) | 970c3e78, 868115d4 | 9x9: 100% / 44% | 100% / 35% | `new-ultimates.mp4` at 3:33 |
| Fleet of the Deep (Poseidon): each animal does its own thing | 970c3e78, d0761485 | 7x7: 100% / 44% | 100% / 39% | `reworked-ultimates.mp4` at 3:21 |
| The Sandworm Ride (Sandworm): riders leap off, or stay on and shoot | 095378b5, 7be5dfca | 9x9: 100% / 46% | 100% / 45% | `reworked-ultimates.mp4` at 5:02 |
| The Greatest Show (Ringmaster) | 095378b5 | 7x7: 100% / 46% | 100% / 46% | `new-ultimates.mp4` at 6:14 |
| Total System Crash (Glitch) | 0ccd74e7 | 7x7: 100% / 38% | 100% / 39% | `new-ultimates.mp4` at 7:07 |
| Kernel Panic (Supercharged Glitch) | 0ccd74e7 | 7x7: 100% / 38% | 100% / 35% | `new-ultimates.mp4` at 8:01 |
| The Unwritten Book (Cursed Angel): a book, 3 minutes of six other ultimates | 693a3fc7, 6d5519b9 | 9x9: 88% / 57% | not measured | `reworked-ultimates.mp4` at 7:33 |
