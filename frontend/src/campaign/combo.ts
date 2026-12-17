// The combo: right words in a row in a boss fight. Each one that extends it pushes the boss's next attack back; the
// longer the board, the longer you have between words to keep it going.

/** ms between words that keep a combo going: 15 s on a 5x5, growing with the board (a 9x9 word comes about every 20 s) */
export function comboGap(size: number): number {
    return 15000 + Math.min(4, Math.max(0, size - 5)) * 3000;
}

/** seconds a right word that extends a combo to `combo` holds the boss's next attack back: 2 a step, 10 at most */
export function comboDelay(combo: number): number {
    return combo < 2 ? 0 : Math.min(10, (combo - 1) * 2);
}

/** the countdown to the next attack after that delay; never past two attack gaps, so the full 10 s always counts (it only removes pressure) */
export function delayedMove(nextMove: number, combo: number, every: number): number {
    const d = comboDelay(combo);
    return d ? Math.max(nextMove, Math.min(nextMove + d, every * 2)) : nextMove;
}
