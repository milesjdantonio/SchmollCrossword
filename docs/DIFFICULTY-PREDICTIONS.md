# Predictive boss balance pass

Status: prediction from current code and the existing ranking estimates. Not play-test results.

This pass is intended to support balance changes now. It uses the ranking document's phase-by-phase player and boss times, then applies the exact Boss Assist multiplier from the fight code. It does not pretend to know the exact benefit of every ability or attack counter.

## 1. Method

For each phase:

`race margin = boss solve time - player solve time`

- Positive: the estimated player finishes first.
- Negative: the estimated boss finishes first.
- **Assist off**: the current default. `Settings.DEFAULTS.bossAssist = false`.
- **Assist on**: multiply boss solve time by `BOSS_ASSIST = 1.35`. The same setting also multiplies the time between attacks by 1.35.
- Margins are shown in minutes and are calculated before ability effects, items, attacks that land, attack blocks, and counter-target success.

The times are estimates in `DIFFICULTY-RANKING.md`, not measured player or boss runs. The margin is therefore a useful race-pressure indicator, not a literal predicted win probability.

## 2. Every boss: race-margin comparison

The table shows the worst phase (lowest margin) and the average phase margin. A negative worst phase means at least one phase is predicted to be a race disadvantage.

| Boss | Phases | Worst, assist off | Worst, assist on | Average, assist off | Average, assist on |
|---|--:|--:|--:|--:|--:|
| Big Eraser | 1 | -0.3m | +0.4m | -0.3m | +0.4m |
| Queen Thistle | 1 | -0.1m | +0.8m | -0.1m | +0.8m |
| Old Grumbleowl | 1 | +1.0m | +2.6m | +1.0m | +2.6m |
| King Sourgum | 1 | +0.8m | +2.3m | +0.8m | +2.3m |
| The Kraken | 1 | +1.1m | +3.1m | +1.1m | +3.1m |
| The Yeti | 2 | -0.1m | +2.8m | +0.4m | +3.1m |
| Thunderhead | 2 | -0.4m | +2.2m | -0.2m | +2.6m |
| Sir Squall | 2 | -0.7m | +1.7m | -0.5m | +2.1m |
| The Sphinx | 2 | -1.4m | +2.0m | -1.2m | +2.1m |
| The Ringmaster | 2 | -1.3m | +1.3m | -1.0m | +1.5m |
| Glitch | 2 | -1.6m | +0.9m | -1.3m | +1.1m |
| Phantom Librarian | 2 | -1.9m | +0.9m | -1.7m | +1.3m |
| Mega Unit X | 2 | -2.2m | +0.5m | -1.9m | +0.9m |
| Magma Wyrm | 2 | -2.5m | +0.1m | -2.2m | +0.5m |
| The Void | 3 | -3.3m | -1.0m | -2.8m | -0.3m |
| Giant Squirrel | 2 | -0.3m | +1.9m | +0.2m | +2.3m |
| Poseidon | 3 | -1.7m | +1.6m | -1.0m | +2.0m |
| The Sandworm | 3 | -2.8m | +0.1m | -2.3m | +0.8m |
| Supercharged Glitch | 1 | -1.6m | +0.2m | -1.6m | +0.2m |
| The Lava Beast | 5 | -5.0m | -2.9m | -4.2m | -1.9m |
| The Cursed Angel | 5 | -5.3m | -3.3m | -4.5m | -2.2m |

## 3. The important patterns

### Early campaign: no obvious race problem

Old Grumbleowl, King Sourgum, and The Kraken have estimated player advantages of roughly 0.8–1.1 minutes without Assist. I would not make them easier based on the race data.

Big Eraser and Queen Thistle are close to parity. They are introductory bosses, so a small boss advantage is reasonable, particularly because the player has Paper abilities and can learn to block attacks during wind-up.

### Middle campaign: the race starts turning against the player

The Yeti is the first notable phase transition: its first phase is close to even, and its second phase is approximately even before abilities. Thunderhead through Glitch progressively move toward a boss advantage.

This is not necessarily a reason to slow every boss. Their abilities are increasingly useful:
- Snowball freezes the boss for 6 seconds; Blizzard can add up to 8 seconds of freeze if the player types correctly.
- Thunderclap can cancel a wind-up and stun the boss for 4 seconds.
- Puddle Splash removes up to six unfinished boss letters.
- Pie in the Face makes the boss lose its current word and prevents writing for 8 seconds.
- Sugar Crash makes the boss go twice as fast briefly, then prevents writing for 12 seconds.

These effects have real race value, but most are only available for two uses when first unlocked. They should not be counted as permanent speed bonuses.

### Late main campaign: the phase curve compounds pressure

The Void is the first major concern. Its phase margins without Assist are approximately:

| Phase | Player time | Boss time | Race margin |
|---|---:|---:|---:|
| 1 | 10.0m | 7.6m | -2.4m |
| 2 | 10.0m | 7.2m | -2.8m |
| 3 | 10.0m | 6.7m | -3.3m |

With Assist, the margins become +0.16m, -0.28m, and -0.96m. So even the optional 1.35× assist does not fully close the estimated gap on the final phase.

### Secret endurance bosses: highest priority

The five-phase fights are where the estimates become difficult to defend as fair races.

**Lava Beast, no Assist:** -3.4m, -3.8m, -4.3m, -4.7m, -5.0m.

**Cursed Angel, no Assist:** -3.7m, -4.1m, -4.5m, -4.9m, -5.3m.

Even with Assist, the last phase is estimated to be 2.9 minutes and 3.3 minutes behind, respectively. These are not small deficits.

However, these two bosses have much stronger local abilities than ordinary worlds:
- Lava Beast can be attacked by Magma Core (every fifth correct letter removes the boss's current word), Ember Trail (letters typed burn matching boss-board letters for 15 seconds), and Vent (removes up to ten boss letters based on combo).
- Cursed Angel has Wish Upon a Star (the next completed word removes a corresponding number of boss letters), plus Constellation and Angel Chorus, which help the player's board.

Those abilities could erase a meaningful portion of the predicted deficit. The exact value depends on the phase board, player typing rate, and when the boss has written the affected letters. Still, the baseline gap is large enough that I would not assume abilities fully solve it.

## 4. Why later phases become so punishing

Two independent curves intensify each phase:

1. Boss solve time is multiplied by `0.94^(phase - 1)`. By phase 5, the boss takes only about 78% of its phase-1 solve time.
2. Attack interval is multiplied by `PHASE_PACE`: phase 3 is 0.86×, phase 4 is 0.74×, and phase 5 is 0.56× the phase-1 interval.

So later phases both make the boss solve faster and make it attack more often. The second effect already increases pressure substantially. The first effect may be redundant, particularly in five-phase fights where the player is already solving five large expert boards.

## 5. Predicted balance changes

These are recommendations, not changes already applied to gameplay code.

| Priority | Change to test | Reason | Confidence |
|---|---|---|---|
| 1 | For five-phase bosses, remove or greatly soften the `0.94^(phase - 1)` boss solve-time acceleration. Keep the attack interval phase curve initially. | Avoids stacking faster boss solving on top of much more frequent attacks and a 54-minute encounter. | High |
| 2 | Give The Void a small phase-3 solve-time relief (for example, use 0.97 rather than 0.94 per phase for its solve-time curve). | Its final phase remains behind even with Assist, before accounting for abilities. | Medium |
| 3 | Review the attack sets for Lava Beast and Cursed Angel separately from their solve speed. Avoid simultaneously increasing attack frequency and attack disruption without a strong reason. | Their fight length and existing phase escalation already create a severe endurance test. | High |
| 4 | Keep early bosses unchanged for now. | Race estimates show the player already has a meaningful advantage from world 3 through Coral Reef. | High |
| 5 | Treat Boss Assist as a separate accessibility target, not the standard balance baseline. | It is off by default and changes both boss solve time and attack frequency by 35%. | High |

### Suggested first tuning experiment

Do not globally change `BOSS_SPEEDUP` yet. That would also slow the early bosses, which already favor the player.

Instead, test this targeted change:

- Keep the current solve-time curve for one- and two-phase bosses.
- For three-phase bosses, use a gentler phase factor such as `0.97^(phase - 1)`.
- For five-phase bosses, start with `1.00^(phase - 1)` (no phase-based boss solve acceleration).
- Keep `PHASE_PACE` unchanged for the first test, so attack pressure still escalates.

This isolates one variable: whether making the boss solve faster every phase is necessary when attacks already become more frequent. Re-run the same prediction table after the change before touching attack frequency.

## 5A. Applied phase-pace experiment (code change: `ff17d502`)

The experiment is now applied in `web/js/campaign.js`. It changes only boss solve-time pacing:

- The first five bosses and all two-phase bosses retain the existing phase factor.
- Poseidon and the Sandworm use `0.97^(phase-1)` instead of `0.94^(phase-1)`.
- The Void uses phase factors calibrated to the proposed 1.10x / 1.15x / 1.25x player-pace targets.
- The Lava Beast and Cursed Angel use explicit phase factors calibrated to their proposed targets.
- `PHASE_PACE`, attack intervals, wind-up, attack power, `BOSS_SPEEDUP`, and Boss Assist are unchanged.

The times below are the ranking document's estimates, rounded to 0.1 minutes. "Pace" is boss solve time divided by the estimated player's time for that phase. These are model outputs, not measured outcomes.

| Boss | Phase | Player estimate | Boss before | Boss after | Pace before | Pace after |
|---|---:|---:|---:|---:|---:|---:|
| The Void | 1 | 10.0m | 7.6m | 11.0m | 0.76x | 1.10x |
| The Void | 2 | 10.0m | 7.2m | 11.5m | 0.72x | 1.15x |
| The Void | 3 | 10.0m | 6.7m | 12.5m | 0.67x | 1.25x |
| Poseidon | 1 | 6.7m | 6.4m | 6.4m | 0.96x | 0.96x |
| Poseidon | 2 | 11.0m | 9.9m | 10.2m | 0.90x | 0.93x |
| Poseidon | 3 | 11.0m | 9.3m | 9.9m | 0.85x | 0.90x |
| The Sandworm | 1 | 11.0m | 9.3m | 9.3m | 0.85x | 0.85x |
| The Sandworm | 2 | 11.0m | 8.7m | 9.0m | 0.79x | 0.82x |
| The Sandworm | 3 | 11.0m | 8.2m | 8.7m | 0.75x | 0.79x |
| The Lava Beast | 1 | 11.0m | 7.6m | 11.0m | 0.69x | 1.00x |
| The Lava Beast | 2 | 11.0m | 7.2m | 11.8m | 0.65x | 1.07x |
| The Lava Beast | 3 | 11.0m | 6.7m | 12.5m | 0.61x | 1.14x |
| The Lava Beast | 4 | 11.0m | 6.3m | 13.3m | 0.57x | 1.21x |
| The Lava Beast | 5 | 11.0m | 6.0m | 14.2m | 0.55x | 1.29x |
| The Cursed Angel | 1 | 11.0m | 7.3m | 11.8m | 0.66x | 1.07x |
| The Cursed Angel | 2 | 11.0m | 6.9m | 12.5m | 0.63x | 1.14x |
| The Cursed Angel | 3 | 11.0m | 6.5m | 13.3m | 0.59x | 1.21x |
| The Cursed Angel | 4 | 11.0m | 6.1m | 14.2m | 0.55x | 1.29x |
| The Cursed Angel | 5 | 11.0m | 5.7m | 15.0m | 0.52x | 1.36x |

The phase factors for the Void and the two five-phase bosses are calibrated against the ranking document's estimated player times and current phase-1 boss time. That makes them explicit targets rather than a generic exponent. If the player-time estimates are wrong, the target calibration is wrong too; this is why real telemetry is the next priority.

This change makes the five-phase fights longer on the boss's clock, while leaving their attack cadence untouched. It is a deliberate race-balance experiment, not a claim that the full 54-minute player encounter becomes shorter. The ability kit and actual attack interruptions still need to be evaluated separately.

## 6. Ability-aware prediction: how to interpret the race margins

The table is intentionally a baseline without ability credit. It is not a claim that the player literally loses every negative-margin phase.

A useful way to think about ability value is in three bands:

- **Fixed time effects:** e.g. a six-second freeze or a four-second stun. These can be credited directly.
- **Progress effects:** e.g. removing five letters, erasing a word, or filling four player letters. Convert them using that phase's board and solve pace; do not assume every letter is worth the same amount on every board.
- **Conditional effects:** e.g. counters, combo-dependent effects, and buffs that trigger on correct letters. Give them a low/typical/high estimate based on how often their trigger condition is met.

The local ability kit on Lava Beast and Cursed Angel is strong enough that it deserves a dedicated high/typical/low scenario before changing those bosses' raw solve speed. The current race-only model is most reliable for identifying pressure hotspots, not for assigning an exact adjusted difficulty number.


## 8. Replacing estimates with real phase data

Record one compact result event per boss phase, not every keystroke. The client already knows when a phase starts, when the player completes their board, when the boss completes its board, and which abilities/attacks occur. Capture:

- A random attempt ID, world ID, phase number, puzzle/seed ID, board size, difficulty/clue tier, and answer count.
- Boss Assist setting and the player's equipped ability IDs.
- Monotonic timestamps for phase start, player completion, boss completion (if it occurs), and phase end. Store both elapsed wall time and foreground-active time; pause or mark intervals while the tab is hidden.
- Player outcome and progress at phase end. If the player wins before the boss finishes, record the boss's progress and elapsed time as a right-censored observation, not as a completed boss solve time.
- Ability IDs and use counts, item uses, attacks started/landed/blocked/countered, and the duration of boss effects such as freeze or stun.
- Whether the phase ended in a win, loss, quit, or disconnect.

Send the event once at phase end to a small authenticated server endpoint and persist it in a table such as `boss_phase_attempts`. Do not include names, email addresses, or puzzle answers. Use a random install/session identifier only if needed to group phases from one attempt; make collection disclosed and opt-in if it is not already covered by the game's analytics consent.

For balance analysis, calculate median and 25th/75th percentile player active solve time by boss, phase, board size, and a player-speed tier derived from their recent non-boss solves. Keep attempts with abilities separate from no-ability baselines; compare loadouts and count finite uses across the entire fight. Report win rate and phase abandonment alongside solve times so a slow but winnable fight is not mistaken for a fair one.

The first useful sample is not "all players average together." Aim for at least 30 completed phase observations per boss phase, with a spread of player-speed tiers and both assisted/unassisted attempts. Until then, show sample size and confidence intervals and keep the prediction table labelled as provisional.

## 7. Decision

My current prediction-based recommendation is:

1. Leave the first five main bosses alone.
2. Keep the middle campaign's overall direction, but watch the increasingly negative phase margins from Thunderhead onward.
3. Make The Void's final phase a little less aggressive.
4. Remove the extra phase-by-phase boss solve acceleration from the five-phase secret bosses before reducing their attack pressure.
5. Do not lower the Lava Beast or Cursed Angel's raw difficulty score blindly. Their local abilities may be designed to counter their large race deficit; evaluate those ability effects with a bounded scenario first.

This is a defensible first balance pass from the available code and estimates. It is not a substitute for play testing, but it is much more informative than comparing raw boss scores alone.
