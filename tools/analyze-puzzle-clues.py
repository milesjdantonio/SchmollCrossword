#!/usr/bin/env python3
"""Analyze answer and clue characteristics in shipped Schmoll Crossword puzzles.

Run from the repository root:
    python tools/analyze-puzzle-clues.py
    python tools/analyze-puzzle-clues.py --json
    python tools/analyze-puzzle-clues.py --out puzzle-clue-analysis.csv

The script reads shipped puzzle JSON files; it does not call Claude or modify puzzles.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
from collections import defaultdict
from pathlib import Path

CAMPAIGN_FILE = re.compile(r"^([a-z]+)-([1-5])-v(\d+)\.json$")
DAILY_FILE = re.compile(r"^(\d{4}-\d{2}-\d{2})-(easy|medium|hard|challenge)\.json$")
WORD = re.compile(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*")


def load_word_set(path: Path) -> set[str]:
    if not path.exists():
        return set()
    return {line.strip().upper() for line in path.read_text(encoding="utf-8").splitlines()
            if line.strip()}


def puzzle_identity(path: Path, root: Path) -> dict | None:
    rel = path.relative_to(root).as_posix()
    match = CAMPAIGN_FILE.match(path.name)
    if match and path.parent.name == "campaign":
        return {
            "mode": "campaign",
            "world": match.group(1),
            "level": int(match.group(2)),
            "variant": int(match.group(3)),
            "date": "",
            "daily_difficulty": "",
        }
    match = DAILY_FILE.match(path.name)
    if match and path.parent.name == "daily":
        return {
            "mode": "daily",
            "world": "",
            "level": "",
            "variant": "",
            "date": match.group(1),
            "daily_difficulty": match.group(2),
        }
    return None


def analyze_puzzle(path: Path, root: Path, not_easy: set[str],
                   too_hard: set[str], very_hard: set[str]) -> dict | None:
    identity = puzzle_identity(path, root)
    if identity is None:
        return None

    puzzle = json.loads(path.read_text(encoding="utf-8"))
    entries = list(puzzle.get("across", [])) + list(puzzle.get("down", []))
    if not entries:
        return None

    answers = [str(entry.get("answer", "")).upper() for entry in entries]
    clues = [str(entry.get("clue", "")).strip() for entry in entries]
    clue_token_counts = [len(WORD.findall(clue)) for clue in clues]
    one_word = sum(count == 1 for count in clue_token_counts)

    result = {
        **identity,
        "file": path.relative_to(root).as_posix(),
        "difficulty": puzzle.get("difficulty", ""),
        "size": puzzle.get("size", 0),
        "entries": len(entries),
        "answer_letters": sum(len(answer) for answer in answers),
        "clue_words": sum(clue_token_counts),
        "one_word_clues": one_word,
        "one_word_rate": one_word / len(entries),
        "one_word_over_25pct": one_word / len(entries) > 0.25,
        "question_mark_clues": sum("?" in clue for clue in clues),
        "quoted_clues": sum(any(mark in clue for mark in ('"', "“", "”")) for clue in clues),
        "blank_clues": sum("___" in clue for clue in clues),
        "not_easy_answers": sum(answer in not_easy for answer in answers),
        "too_hard_answers": sum(answer in too_hard for answer in answers),
        "very_hard_answers": sum(answer in very_hard for answer in answers),
        "answers": ";".join(answers),
    }
    result["avg_answer_length"] = result["answer_letters"] / result["entries"]
    result["avg_clue_words"] = result["clue_words"] / result["entries"]
    return result


def summarize(rows: list[dict], keys: tuple[str, ...]) -> list[dict]:
    groups: dict[tuple, list[dict]] = defaultdict(list)
    for row in rows:
        groups[tuple(row.get(key, "") for key in keys)].append(row)

    summaries = []
    for group_key, group in sorted(groups.items(), key=lambda item: tuple(map(str, item[0]))):
        entries = sum(row["entries"] for row in group)
        one_word = sum(row["one_word_clues"] for row in group)
        summary = {key: value for key, value in zip(keys, group_key)}
        summary.update({
            "puzzles": len(group),
            "entries": entries,
            "avg_answer_length": round(sum(row["answer_letters"] for row in group) / entries, 2),
            "avg_clue_words": round(sum(row["clue_words"] for row in group) / entries, 2),
            "one_word_clues": one_word,
            "one_word_rate_pct": round(100 * one_word / entries, 1),
            "puzzles_over_25pct_one_word": sum(row["one_word_over_25pct"] for row in group),
            "question_mark_clues": sum(row["question_mark_clues"] for row in group),
            "quoted_clues": sum(row["quoted_clues"] for row in group),
            "blank_clues": sum(row["blank_clues"] for row in group),
            "not_easy_answers": sum(row["not_easy_answers"] for row in group),
            "too_hard_answers": sum(row["too_hard_answers"] for row in group),
            "very_hard_answers": sum(row["very_hard_answers"] for row in group),
        })
        summaries.append(summary)
    return summaries


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1],
                        help="repository root (default: detected from this script)")
    parser.add_argument("--json", action="store_true", help="print complete JSON results")
    parser.add_argument("--out", type=Path, help="also write per-puzzle CSV to this path")
    args = parser.parse_args()
    root = args.root.resolve()
    resources = root / "src" / "main" / "resources"

    not_easy = load_word_set(resources / "not-easy-words.txt")
    too_hard = load_word_set(resources / "too-hard-words.txt")
    very_hard = load_word_set(resources / "very-hard-words.txt")

    files = sorted((resources / "campaign").glob("*.json")) + sorted((resources / "daily").glob("*.json"))
    rows = []
    for path in files:
        try:
            row = analyze_puzzle(path, root, not_easy, too_hard, very_hard)
        except (OSError, json.JSONDecodeError) as error:
            print(f"Skipping {path}: {error}")
            continue
        if row is not None:
            rows.append(row)

    summaries = {
        "mode_and_difficulty": summarize(rows, ("mode", "difficulty")),
        "campaign_world_and_level": summarize(
            [row for row in rows if row["mode"] == "campaign"], ("world", "level", "difficulty")),
        "daily_difficulty": summarize(
            [row for row in rows if row["mode"] == "daily"], ("daily_difficulty",)),
    }
    result = {"puzzle_count": len(rows), "summaries": summaries, "puzzles": rows}

    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        fields = list(rows[0].keys()) if rows else []
        with args.out.open("w", newline="", encoding="utf-8") as output:
            writer = csv.DictWriter(output, fieldnames=fields)
            if fields:
                writer.writeheader()
                writer.writerows(rows)

    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(f"Analyzed {len(rows)} shipped player puzzles.")
        print("\nBy mode and difficulty:")
        for row in summaries["mode_and_difficulty"]:
            print(
                f"  {row['mode']:8} {row['difficulty']:9} "
                f"{row['puzzles']:4} puzzles | {row['entries']:5} clues | "
                f"{row['one_word_rate_pct']:5.1f}% one-word | "
                f"{row['puzzles_over_25pct_one_word']:3} puzzles over 25% | "
                f"{row['question_mark_clues']:4} '?' clues"
            )
        print("\nCampaign outliers (>25% one-word clues):")
        for row in rows:
            if row["mode"] == "campaign" and row["one_word_over_25pct"]:
                print(
                    f"  {row['world']:10} L{row['level']} "
                    f"{row['one_word_clues']}/{row['entries']} "
                    f"({100 * row['one_word_rate']:.1f}%)"
                )
        if args.out:
            print(f"\nPer-puzzle CSV written to {args.out}")


if __name__ == "__main__":
    main()
