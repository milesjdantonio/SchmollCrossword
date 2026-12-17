// A boss fight with several phases restarts at the phase that was lost or given up, not from the first one: the
// board is the same, the right words you finished yourself stay in, the boss and its meter start empty.

export interface Restart { key: string; phase: number; seed: string; words: string[] }
export interface Threat { every: number; windup: number; power: number; [k: string]: unknown }

/** the right words finished on this board, as the ids ("across3") the board's entries have */
export function wordsOf(credited: Iterable<string> | null | undefined, seed: string | number): string[] {
    const pre = seed + ":";
    return [...(credited || [])].filter(id => id.startsWith(pre)).map(id => id.slice(pre.length));
}

/** what to remember when a fight ends in a loss: null in phase 1 (nothing to skip), in a one-phase fight and in the Daily Boss */
export function restartAfter(f: { key: string; phase: number; phases: number; special: boolean; credited?: Iterable<string> | null }, seed: string | number): Restart | null {
    if (f.special || f.phases < 2 || f.phase < 2) return null;
    return { key: f.key, phase: f.phase, seed: String(seed), words: wordsOf(f.credited, seed) };
}

/** the note to act on for this fight, if there is one */
export function restartFor(r: Restart | null | undefined, key: string, phases: number): Restart | null {
    return r && r.key === key && r.phase >= 2 && r.phase <= phases ? r : null;
}

/** the boss's moves from phase `from` to phase `to`: each phase attacks more often, winds up faster and hits harder */
export function phaseThreat<T extends Threat>(th: T, from: number, to: number, pace: number[]): T {
    for (let k = from + 1; k <= to; k++) th = { ...th, every: th.every * pace[k]! / pace[k - 1]!, windup: Math.max(1.6, th.windup * 0.92), power: Math.min(1.6, th.power * 1.08) };
    return th;
}

/** what the lose card and the results card say about it */
export function restartLine(phase: number, kept: number): string {
    return `Phase ${phase} starts again on the same board, not the whole fight.` + (kept ? ` ${kept === 1 ? "1 right word stays" : `${kept} right words stay`} in.` : "");
}
