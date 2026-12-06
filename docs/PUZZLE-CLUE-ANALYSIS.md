# Campaign word and clue difficulty analysis

## Scope and confidence

This is a source-based prediction analysis, not a player-performance study.

- Campaign: 99 playable baseline puzzles, using the `v0` puzzle for each level where available. The Library boss has no `v0` player puzzle, so `library-5-v1` was used. The six secret worlds have four playable levels, so their unused level-5 resource files are excluded.
- Daily: 32 shipped puzzles across eight dates (2026-10-11, 10-18, 10-25, 11-01, 11-08, 11-15, 11-22, 11-29), covering Easy, Medium, Hard and Challenge.
- The full pool has multiple variants per level. The analyzer added alongside this report reads every playable shipped variant and every shipped Daily puzzle. The figures below are the manually inspected baseline sample, not a claim about every variant.
- Clue length, punctuation and word-list membership are proxies. They cannot establish how long a real person takes to solve a clue or whether a clue is fair to a particular player.

## What the source code intends

### Answer vocabulary

The campaign deliberately uses an easier-first fill strategy:

- Small campaign Medium puzzles use Easy words.
- Big campaign Challenge puzzles try Easy words first, then Medium words.
- Big campaign Expert puzzles try Medium words first, then Hard words.
- The big-grid builder gives the easier-only word list a number of attempts before it allows fallback to the second list.

This is not a hard guarantee that every campaign answer is easier than Daily. Large grids can fall back to the Hard list. For example, the baseline Dunes level 2 contains `ENNUI`, which is in `too-hard-words.txt`.

Daily Challenge uses the Hard word list. Campaign Challenge has an easier-first fill strategy, but Expert campaign boards can still use Hard-list fallback words.

### Clue writing

Campaign lessons add special instructions on top of the base clue difficulty. Examples include:

- Wordplay: about one-third of clues should be puns ending in `?`.
- Synonyms: most clues should be short, one- or two-word synonyms.
- Speed: clues should be direct and quick to read.
- Crossings: Across clues should be harder, while Down clues should be very easy.
- Fill-in-the-blank: at least half of clues should complete well-known phrases.

The clue writer also has a Claude editor pass. It checks truth, exactness, whether another common answer fits, whether the clue is helpful/fair, grammar, fill-in-the-blank fairness, answer leakage, and family suitability. This is important: the system does have a semantic review; it is not only doing structural checks.

There are still gaps:
- The structural `findProblems` check does not measure lesson adherence or one-word-clue proportions.
- The editor is asked to consider the lesson focus, but does not explicitly calculate whether requested proportions were met.
- If the editor call fails, the draft is kept.
- If the editor flags clues and they are rewritten, the merged rewrite is checked structurally but is not sent through a second full editorial review.

## Measured baseline sample

### One-word clue frequency

| Puzzle group | Puzzles | Entries | One-word clues | Rate |
|---|---:|---:|---:|---:|
| Campaign playable baseline | 99 | 1,574 | 365 | 23.2% |
| Daily Easy | 8 | 80 | 10 | 12.5% |
| Daily Medium | 8 | 80 | 19 | 23.8% |
| Daily Hard | 8 | 80 | 18 | 22.5% |
| Daily Challenge | 8 | 162 | 52 | 32.1% |

This does **not** support the claim that campaign puzzles have more one-word clues overall than Daily. Daily Challenge has the highest rate in this sample. The issue is the uneven distribution: individual campaign lessons sometimes concentrate a lot of very short clues in one board.

One-word clues are not automatically bad. They are expected in a synonym lesson and can suit speed-solving. The ratio should be evaluated against the lesson, not used as a universal difficulty score.

### Examples of campaign outliers

| World / level | Lesson | One-word clues | Why it deserves review |
|---|---|---:|---|
| Garden 1 | Synonyms | 5/10 | Short synonyms are intentional here; check ambiguity rather than treating the rate alone as a defect |
| Squirrel 3 | Double meanings | 6/10 | Many terse clues despite the lesson being about alternate meanings |
| Cave 2 | Wordplay II | 13/30 | 43.3% one-word clues; also no `?` clues |
| Dunes 3 | Wordplay | 8/16 | 50% one-word clues; also no `?` clues |
| Hollow 4 | Speed | 7/12 | 58.3% one-word clues; short clues are intentional, but the concentration is extreme |
| Library 3 | Wordplay III | 7/16 | 43.8% one-word clues; it does include six `?` clues |
| Library 4 | Clean solve | 9/16 | 56.3% one-word clues despite the instruction to mix clue types |
| Overdrive 3 | Wordplay | 8/16 | 50% one-word clues; also no `?` clues |

### Wordplay lesson adherence

The course has nine baseline Wordplay lessons:

| World / level | Wordplay clues marked with `?` | Expected by lesson |
|---|---:|---|
| Candy 1 | 4/10 | About one-third |
| Rain 1 | 6/16 | About one-third |
| Carnival 1 | 4/12 | About one-third |
| Library 3 | 6/16 | About one-third |
| Volcano 2 | 6/16 | About one-third |
| Hollow 2 | 0/12 | About one-third |
| Dunes 3 | 0/16 | About one-third |
| Cave 2 | 0/30 | About one-third |
| Overdrive 3 | 0/16 | About one-third |

Five of the nine sampled lessons are close to the requested proportion. Four have no marked wordplay clues at all. That is a clear lesson-delivery inconsistency: players can be told to learn wordplay and then receive a puzzle that barely practices it.

## Grid-size contribution

The campaign grid sizes increase the total amount of solving:

| Grid | Entries |
|---|---:|
| 5×5 | 10 |
| 6×6 | 12 |
| 7×7 | 16 |
| 9×9 | 30 |

Daily Easy, Medium and Hard are 5×5 in the sample. Daily Challenge can also use 6×6, 7×7 or 9×9 boards, so it is the appropriate comparison for the largest campaign boards. A 9×9 campaign boss has three times as many clue entries as a 5×5 Daily Hard, but not necessarily more than a 9×9 Daily Challenge.

This matters in boss fights: the player is solving a large board while also racing the boss. Even if each clue is individually fair, 30 entries create a much larger cognitive and time burden than 10.

## Conclusions

1. **Do not globally lower campaign answer vocabulary yet.** The source already uses easier-first lists in campaign Challenge and Expert generation. The fallback means some harder words can still appear, so inspect the actual answer lists by variant before changing the vocabulary tiers.
2. **Fix lesson adherence first.** Wordplay lessons with zero `?` clues are not delivering the skill they advertise. The same principle applies to blanks, crossings and other lessons with explicit proportions or directional requirements.
3. **Use skill-aware clue-length checks.** Do not impose a universal one-word limit: it would conflict with the Synonyms lesson. Instead, flag unusually high one-word rates in lessons where short synonyms are not the objective, and have the editor check whether each terse clue has a uniquely fair answer.
4. **Review rewritten clues again.** A clue that was rewritten after the editor's review should receive the same semantic review before it is accepted.
5. **Treat 9×9 boss boards as a separate workload tier.** Their 30 entries are a major increase over Daily Hard. Keep their clues especially direct and avoid stacking several obscure or highly indirect clues in the same phase.

## Recommended next implementation step

Add deterministic, lesson-aware quality checks to puzzle generation:

- Wordplay: require approximately 25–40% of clues to be genuine wordplay clues ending in `?`.
- Fill-in-the-blank: require at least half the clues to be valid, familiar phrases.
- Crossings: verify that the intended Across/Down difficulty split is present.
- Synonyms: permit short clues, but require the editor to reject bare synonyms that fit several answers of the same length.
- Other lessons: validate their explicit focus instead of relying only on a general editorial prompt.
- Re-run the semantic review after any rewrite.

Do not change campaign word lists or boss timing based on this report alone. The next stronger prediction pass should analyze every shipped variant and then use future clue-level telemetry (solve time, wrong attempts, skips, and hint/reveal use) to calibrate the estimates.


## Implemented on `difficulty-model`

The branch now includes deterministic clue-shape diagnostics and lesson guardrails:

- `ClueQuality` reports average clue length, one-word rate, 1–2-word rate, question-mark rate, quote rate, blank rate and a transparent 0–100 *shape score*.
- The score is a comparative warning signal, not a prediction of actual solve time or human fairness.
- Fill-in-the-blank lessons require at least 50% blank clues.
- Wordplay lessons require 25–40% question-mark clues (the intended "about a third").
- Straight-definition lessons reject question-mark and blank clue forms.
- Synonym lessons require at least 60% of clues to be one or two words.
- Speed lessons target an average of four words or fewer.
- Speech lessons target quotation marks on at least 40% of clues.
- Category lessons require recognizable example/category framing on at least 25% of clues.
- Boss review boards are exempt from stacking all four lesson quotas across the entire board; their existing semantic prompt still asks for a spread of the four skills.

Failed deterministic lesson checks feed into the existing one-retry draft loop with a specific reason. After the semantic editor flags and rewrites clues, the complete merged clue set must pass structural and lesson checks and receive a second semantic review. If that second review fails or cannot run, the original draft is kept rather than silently accepting an unreviewed rewrite.

The thresholds are intentionally conservative first-pass guardrails. In particular, punctuation is only a proxy for wordplay, quote marks are only a proxy for spoken-answer clue style, and category phrasing is only a proxy for category clues. These should be calibrated after inspecting generated puzzles and collecting player data. The checks do not attempt to infer semantic ambiguity, validate Across-vs-Down difficulty, or guarantee that a long answer has a sufficiently direct clue; those still rely on the semantic editor and should be expanded with direction-aware puzzle context.
