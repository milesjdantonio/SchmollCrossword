# Boss difficulty model and simulation plan

Status: model specification, not calibrated results.

This document separates what can be calculated from the current source from what still requires play-test telemetry. It deliberately does not assign invented seconds-saved values to every ability or claim simulated win rates are real.

## 1. The three measurements

Keep three outputs separate:

1. **Raw board difficulty (D)** — the existing ranking score. It describes the puzzle and encounter pressure for one board, without player equipment.
2. **Effective phase margin (seconds)** — estimated time advantage after player assistance and boss disruption are included. Positive means the player is expected to finish first; negative means the boss is expected to finish first.
3. **Encounter burden** — number of phases and total estimated minutes. This is workload, not intensity.

Do not fold encounter minutes into D. Do not subtract a guessed flat number from D to represent abilities.

### Phase margin

For phase p:

`margin_p = (boss_base_time + boss_delay_from_player_tools) - (player_base_time + player_delay_from_attacks - player_time_saved)`

The model should report the median and spread of this margin across runs, not just one point estimate. A positive margin is not automatically a guaranteed win: puzzle variance, clue difficulty, timing, attack selection, and player execution create uncertainty.

The encounter's most dangerous phase is its lowest phase margin. Also report average margin and total time; averaging phases alone can hide a single severe final phase.

## 2. Exact campaign resource rules

Source of truth: `web/js/campaign.js`, `web/js/powers.js`, and `src/main/java/com/crossword/Campaign.java`.

- There are 69 ability definitions in `Powers.ABILITIES`. The header comment in `powers.js` still says 48 and is stale.
- There are 135 boss move definitions: five for each of the 15 main worlds and ten for each of the six secret/remix worlds.
- A normal world unlocks its three abilities at levels 1, 3, and 5. The level-5 ability is earned only after beating that world's boss. Therefore a player entering a normal world's boss has that world's first two abilities, not all three.
- A secret/corrupted world unlocks four abilities at levels 1, 2, 3, and 4. All four are available before its boss.
- Each unlock grants two uses. Uses persist and are consumed; they are not automatically refilled for each campaign boss.
- The campaign boss loadout has three slots. The player can equip any three unlocked abilities, including abilities from earlier worlds. The automatic loadout fills from the current world's unlocked abilities first, then the newest unlocked abilities. A custom loadout can replace that selection.
- Extra uses can be purchased. An ability's extra-use price is `30 + 8 × its index in WORLD_ORDER`.
- The Daily Boss is a different ruleset: it gets the three abilities from its own world, with three uses each per attempt. Do not apply this refill rule to campaign bosses.
- Shop items are also persistent purchases. Relevant boss effects include Time Stop (10 seconds of boss freeze), Word Reveal (fills the selected word), Letter Reveal (fills one square), and Lock Right (protects right letters from boss attacks). Level Clear cannot be used on bosses.

The simulator must therefore track a player's actual remaining inventory. “Two uses per ability” is only the initial unlock grant, not a guaranteed stock at every later boss.

## 3. Exact boss pressure rules

From `Powers.threat(si, 15)`:

- Attack interval interpolates from 34 seconds to 15 seconds across the 15 main-world positions.
- Wind-up interpolates from 4.2 seconds to 2.2 seconds.
- Attack effect power interpolates from 0.80 to 1.35.
- Enrage speed interpolates from 1.10 to 1.40.
- Double attacks are enabled from threat position 60% onward.
- First attack interpolates from 20 seconds to 8 seconds.

Later phases multiply the normal attack interval by `PHASE_PACE = [1, 1, 0.86, 0.74, 0.64, 0.56]`. The boss also solves 6% faster per additional phase through `botTimeFor`.

Additional mechanics:

- The boss can catch up by up to 45% speed when sufficiently behind.
- It becomes enraged after the player has completed at least 15% of their board and is 2.5 times as far through their board as the boss.
- Enrage reduces the attack cooldown by 35%.
- Some attacks can chain while enraged.
- Correctly completing a word during an attack wind-up blocks that attack.
- Certain attacks can be reversed by clicking a moving counter target. Counter targets require one to three clicks depending on the move; the Supercharged Glitch reduces them to one.
- Boss Assist multiplies boss solve time and attack intervals by 1.35 in campaign fights. It is not applied to the Daily Boss.
- Secret side-worlds are appended after the 15 main worlds. Their threat index is clamped to maximum, so they receive maximum base attack pressure. Their boss solving pace is separately derived from their parent world plus one position. This is an intentional-looking but important asymmetry to test.
- Neon Overdrive is a remix replacing the Arcade's map position, not a side-world appended after the main 15. It has its own Supercharged rules: half boss solve time, half attack interval, 0.8 wind-up multiplier, half time to first attack, two-times ability effects, one-click counter targets, and player words also damage the boss.

## 4. What can be quantified directly

The first implementation should convert only effects with explicit, deterministic quantities:

- Boss freeze/stun duration in seconds.
- Boss slow duration and speed multiplier, converted into equivalent lost boss progress.
- Letters removed from the boss board, converted using that phase's measured bot progress rate.
- Letters supplied to the player, converted using that player's measured letters-per-second rate.
- Attacks fully prevented by shields, reflects, counters, or completing a word during wind-up.
- Attacks mitigated by Frost Armor or Lock Right, based on the actual number of letters or seconds they would otherwise cost.
- Corruption-related time loss, measured from the actual level run rather than assumed from the meter peak alone.

Do not treat all letters as independent: crossword letters overlap across words, and removing a letter can invalidate a completed word. Use actual board state or measured bot progress to value letter removal. Do not assign a universal “seconds per letter” without measuring it.

Effects that are conditional, reactive, or player-skill-dependent must be modeled as probabilities or measured outcomes, not guaranteed benefits. Examples include moving counter targets, abilities that depend on the selected word, effects that only trigger after an attack, and effects whose value depends on current board state.

## 5. Standardized player profiles

Run each encounter with at least these profiles:

| Profile | Loadout and supplies | Purpose |
|---|---|---|
| Unassisted | No abilities or items | Raw race baseline |
| Automatic progression | Game's default three-slot loadout; only uses actually remaining | Typical no-customization progression |
| Prepared | Best three unlocked abilities; only uses actually remaining; items recorded separately | Tests how much planning changes difficulty |
| Resource-rich | Prepared loadout plus a declared coin/item budget | Measures the upper end of shop assistance |

Do not silently assume every player has two uses of every unlocked ability or unlimited coins. For a reproducible comparison, record the save inventory at the start of the fight.

For skill differences, use observed player pace distributions (for example, slower, median, and faster campaign players). Do not define “beginner” or “expert” with arbitrary multipliers and then present the results as measured.

## 6. Simulation inputs and outputs

### Required inputs per attempt

- World, boss, phase, puzzle ID, difficulty, and grid size.
- Player's baseline solve-time estimate for that puzzle or skill tier.
- Actual player finish time and boss finish time.
- Starting player and boss board state, or enough progress samples to reconstruct it.
- Attack kind, scheduled time, wind-up, whether it landed, was blocked, or was countered.
- Ability loadout, remaining uses before/after, ability-use timestamp, and effect outcome.
- Item inventory before/after and item-use timestamps.
- Boss Assist setting, corruption peak, and phase transition.
- Win/loss result.

### Outputs

- Raw D by phase.
- Effective phase margin distribution (median, 10th–90th percentile).
- Predicted phase and whole-encounter win rate, clearly labeled simulated until validated.
- Contribution from abilities, items, attack blocks/counters, and corruption, shown separately.
- Resource cost per win and remaining inventory.
- Worst phase and total encounter burden.

## 7. Existing data and current limitations

The current ranking document contains estimated per-phase player time, boss time, attack interval, pace ratio, and raw difficulty. These are useful starting inputs, but the document explicitly says its weights are judgment calls rather than play-test measurements.

The fight results object in `campaign.js` already assembles some useful summary fields (hits, blocks, combo, ability/item uses, kinds, closest race position, life used, and phase-two status). That is not yet a complete attempt-level dataset: it does not by itself provide the timestamped events and player pace distribution required to estimate effective difficulty reliably.

There is no supplied or tracked dataset of campaign boss attempts and win rates in this branch. Therefore this first pass cannot honestly produce measured win probabilities or final player-adjusted D scores.

## 8. Initial findings to test first

1. **Snow Day / The Yeti** is the first large encounter-length and phase-difficulty jump. Test whether its second phase remains fair with the two abilities available at that point and the actual inventory carried into the fight.
2. **The Great Hollow / Giant Squirrel** is an especially useful test case: its raw score is modest, but it receives maximum secret-world attack threat while its solving pace is tied to its early parent-world position.
3. **The Void** is the main-campaign endgame baseline: three phases, with increasingly short attack intervals and faster boss solving.
4. **Lava Beast and Cursed Angel** are the highest-burden tests: five phases, 54 estimated minutes, and final-phase raw scores of 474 and 484. They also have four world-specific abilities available before their bosses.
5. **Supercharged Glitch** must be evaluated separately. Its one phase, doubled ability effects, player word damage, and faster attacks make its mechanics fundamentally different from a conventional boss.

These are test priorities, not verdicts that any of these fights are unfair.

## 9. Decision rule

Do not rebalance a boss based only on raw D. Collect attempts across the standardized profiles first.

A likely balance issue is supported when a boss has a consistently negative effective phase margin or unusually low win rate for the intended skill tier, even with the expected progression loadout. If the unassisted profile struggles but the prepared profile performs well, the issue may be discoverability or resource economy rather than raw boss tuning.

Only after the model predicts held-out attempts reasonably well should an adjusted difficulty score be derived from phase margin and win probability. Until then, publish raw difficulty, phase margin, and encounter burden as separate measurements.


## 10. Running the empirical analyzer

A first CSV template is at `docs/boss-attempt-template.csv`. The analyzer is `tools/analyze-boss-difficulty.py`.

Run it from the repository root:

```bash
python tools/analyze-boss-difficulty.py path/to/boss-attempts.csv
```

One row represents one player's attempt at one phase. The CSV requires:

- `boss`, `phase`, and `profile`.
- `player_base_seconds` and `boss_base_seconds`: baseline race times before combat effects.
- `player_penalty_seconds`: measured time-equivalent cost of attacks/corruption on the player.
- `player_assist_seconds`: measured time saved by player-side abilities/items.
- `boss_delay_seconds`: measured time added to the boss by player abilities/items.
- `actual_win`: whether the player won that phase.

The analyzer calculates the effective margin, observed win rate with a bootstrap confidence interval, modeled win direction, and phase-level breakdown. It also reports how often the sign of the modeled margin disagrees with the actual result.

Important: populate the effect-seconds columns from event measurements or a separately validated conversion model. Do not fill them with guesses just to get output. The current CSV is a template, not a dataset.
