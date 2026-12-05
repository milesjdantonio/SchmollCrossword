#!/usr/bin/env python3
"""Analyze campaign boss attempts for the difficulty model.

Input is one CSV row per boss phase attempt. All time fields are seconds.
This is an empirical analyzer, not a source of invented balance coefficients:
the game/test harness must provide the time-equivalent effects in the CSV.
"""
from __future__ import annotations

import argparse
import csv
import math
import random
import statistics
import sys
from collections import defaultdict
from pathlib import Path

REQUIRED = {
    "boss", "phase", "profile",
    "player_base_seconds", "boss_base_seconds",
    "player_penalty_seconds", "player_assist_seconds",
    "boss_delay_seconds", "actual_win",
}
NUMERIC = (
    "player_base_seconds", "boss_base_seconds",
    "player_penalty_seconds", "player_assist_seconds",
    "boss_delay_seconds",
)


def truthy(value: str) -> bool:
    return value.strip().lower() in {"1", "true", "yes", "y", "win", "won"}


def percentile(values: list[float], p: float) -> float:
    if not values:
        return float("nan")
    ordered = sorted(values)
    pos = (len(ordered) - 1) * p
    lo = math.floor(pos)
    hi = math.ceil(pos)
    if lo == hi:
        return ordered[lo]
    return ordered[lo] * (hi - pos) + ordered[hi] * (pos - lo)


def bootstrap_win_ci(wins: list[bool], rounds: int, rng: random.Random) -> tuple[float, float]:
    if not wins:
        return float("nan"), float("nan")
    n = len(wins)
    rates = []
    for _ in range(rounds):
        sample = [wins[rng.randrange(n)] for _ in range(n)]
        rates.append(sum(sample) / n)
    return percentile(rates, 0.025), percentile(rates, 0.975)


def load_rows(path: Path) -> list[dict]:
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        fields = set(reader.fieldnames or [])
        missing = REQUIRED - fields
        if missing:
            raise ValueError("CSV is missing required columns: " + ", ".join(sorted(missing)))
        rows = []
        for line, raw in enumerate(reader, start=2):
            try:
                row = {key: raw[key].strip() for key in REQUIRED}
                row["phase"] = int(row["phase"])
                for key in NUMERIC:
                    row[key] = float(raw[key])
                    if row[key] < 0:
                        raise ValueError(f"{key} cannot be negative")
                row["actual_win"] = truthy(raw["actual_win"])
                # Positive margin means the modeled player finishes before the boss.
                player_effective = (
                    row["player_base_seconds"]
                    + row["player_penalty_seconds"]
                    - row["player_assist_seconds"]
                )
                boss_effective = row["boss_base_seconds"] + row["boss_delay_seconds"]
                row["margin_seconds"] = boss_effective - player_effective
                row["predicted_win"] = row["margin_seconds"] > 0
                rows.append(row)
            except Exception as exc:
                raise ValueError(f"Invalid row {line}: {exc}") from exc
    return rows


def summarize(rows: list[dict], bootstrap: int, seed: int) -> None:
    groups = defaultdict(list)
    phase_groups = defaultdict(list)
    for row in rows:
        key = (row["boss"], row["profile"])
        groups[key].append(row)
        phase_groups[(row["boss"], row["phase"], row["profile"])].append(row)

    rng = random.Random(seed)
    print("BOSS, PROFILE, ATTEMPTS, OBSERVED_WIN_RATE, 95%_CI, MODELED_WIN_RATE, "
          "MEAN_MARGIN_S, P10_MARGIN_S, MEDIAN_MARGIN_S, P90_MARGIN_S, "
          "MEAN_PLAYER_PENALTY_S, MEAN_PLAYER_ASSIST_S, MEAN_BOSS_DELAY_S")
    for (boss, profile), items in sorted(groups.items()):
        wins = [r["actual_win"] for r in items]
        margins = [r["margin_seconds"] for r in items]
        lo, hi = bootstrap_win_ci(wins, bootstrap, rng)
        values = [
            boss, profile, str(len(items)),
            f"{statistics.mean(wins):.3f}",
            f"[{lo:.3f}, {hi:.3f}]",
            f"{statistics.mean([r['predicted_win'] for r in items]):.3f}",
            f"{statistics.mean(margins):.1f}",
            f"{percentile(margins, .10):.1f}",
            f"{statistics.median(margins):.1f}",
            f"{percentile(margins, .90):.1f}",
            f"{statistics.mean([r['player_penalty_seconds'] for r in items]):.1f}",
            f"{statistics.mean([r['player_assist_seconds'] for r in items]):.1f}",
            f"{statistics.mean([r['boss_delay_seconds'] for r in items]):.1f}",
        ]
        print(", ".join(values))

    print("\nPHASE BREAKDOWN")
    print("BOSS, PHASE, PROFILE, ATTEMPTS, OBSERVED_WIN_RATE, MEDIAN_MARGIN_S")
    for (boss, phase, profile), items in sorted(phase_groups.items()):
        print(
            f"{boss}, {phase}, {profile}, {len(items)}, "
            f"{statistics.mean([r['actual_win'] for r in items]):.3f}, "
            f"{statistics.median([r['margin_seconds'] for r in items]):.1f}"
        )

    mismatches = sum(r["predicted_win"] != r["actual_win"] for r in rows)
    print(f"\nModel direction mismatches: {mismatches}/{len(rows)} "
          f"({mismatches / len(rows):.1%})")
    print("Interpretation: modeled win is margin_seconds > 0. This is a diagnostic, "
          "not a calibrated win-probability prediction.")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_file", type=Path, help="one row per boss phase attempt")
    parser.add_argument("--bootstrap", type=int, default=2000, help="bootstrap rounds (default: 2000)")
    parser.add_argument("--seed", type=int, default=2114, help="reproducible bootstrap seed")
    args = parser.parse_args()
    if args.bootstrap < 100:
        parser.error("--bootstrap must be at least 100")
    try:
        rows = load_rows(args.csv_file)
        if not rows:
            print("No attempt rows found.", file=sys.stderr)
            return 2
        summarize(rows, args.bootstrap, args.seed)
        return 0
    except (OSError, ValueError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
