// The campaign's two modes, chosen when a campaign begins (and again after Reset Campaign).
//   Standard: every boss phase saves. A fight lost in a later phase starts again at that phase, with the right words kept,
//             and every boss has its own checkpoint.
//   Hardcore: the harder pool of words and clues (the server's mode=hardcore), and no saves on bosses.

export type Mode = "standard" | "hardcore";

export const MODES: { id: Mode; name: string; text: string; points: string[] }[] = [
    { id: "standard", name: "Standard", text: "The way the campaign was made to be played.", points: ["Every boss phase saves", "A lost fight starts again at its phase", "Your right words stay in"] },
    { id: "hardcore", name: "Hardcore", text: "The same campaign, with nothing to fall back on.", points: ["Harder words and clues", "No saves on bosses", "A lost fight starts over at Phase 1"] },
];

/** the mode a saved campaign is in; a campaign begun before there were modes is Standard */
export const modeOf = (data: { mode?: string | null }): Mode => (data.mode === "hardcore" ? "hardcore" : "standard");

/** does a lost boss fight leave a checkpoint? */
export const savesPhases = (mode: Mode): boolean => mode === "standard";

/** the extra part of a campaign puzzle's address: Hardcore asks for its pool */
export const modeQuery = (mode: Mode): string => (mode === "hardcore" ? "&mode=hardcore" : "");

/** the saved checkpoints of the bosses lost in a later phase, one per boss */
export type Checkpoints<T> = Record<string, T>;

/** what a boss's checkpoint says on its sheet, or null when it has none */
export function checkpointLine(cp: { phase: number; words: string[] } | null | undefined, phases: number): { title: string; sub: string; done: number[]; now: number } | null {
    if (!cp) return null;
    const kept = cp.words.length;
    return {
        title: `Checkpoint · Phase ${cp.phase} of ${phases}`,
        sub: kept ? (kept === 1 ? "1 right word kept" : `${kept} right words kept`) : "No words kept",
        done: Array.from({ length: Math.max(0, cp.phase - 1) }, (_, i) => i + 1),
        now: cp.phase,
    };
}
