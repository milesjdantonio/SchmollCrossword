// How much the game draws. Settings > Performance picks a mode (Auto, Prioritize Visuals, Prioritize Performance), the
// mode sets every detail row, and a row the player changes keeps their choice until they pick a mode again.
//
// Auto starts from what the browser says about the computer, then watches real frames: a computer that can't keep
// MIN_FPS for a while goes down a level. What it settled on is remembered in the browser.

export type Level = 0 | 1 | 2;
export type Pick = "low" | "medium" | "high";
export interface Detail {
    /** the moving world behind the page */
    background: Level;
    /** particles, boss moves and win animations */
    effects: Level;
    /** how finely moving art is drawn (letters and clues are always sharp) */
    sharp: Level;
    /** blurred glass and film grain */
    glow: boolean;
    /** the small drawings on the board and in the boss arena move */
    decor: boolean;
    /** the most frames a second anything is drawn at */
    fps: 60 | 120;
}

export const NAMES: readonly Pick[] = ["low", "medium", "high"];
/** the settings a mode decides, and that picking a mode hands back to it */
export const ROWS = ["detailBackground", "detailEffects", "detailSharp", "detailGlow", "detailDecor"] as const;
export const isPerf = (key: string) => key === "performance" || (ROWS as readonly string[]).includes(key);

/** The detail to draw at: `values` are the saved settings, `auto` the level Auto has settled on. */
export function resolve(values: Record<string, unknown>, auto: Level): Detail {
    const mode = values.performance, level: Level = mode === "speed" ? 0 : mode === "auto" ? auto : 2;
    const row = (key: string): Level => { const i = NAMES.indexOf(values[key] as Pick); return i < 0 ? level : i as Level; };
    const flag = (key: string, usual: boolean) => (typeof values[key] === "boolean" ? values[key] as boolean : usual);
    return {
        background: row("detailBackground"), effects: row("detailEffects"), sharp: row("detailSharp"),
        glow: flag("detailGlow", level === 2), decor: flag("detailDecor", level === 2),
        fps: level === 2 ? 120 : 60,
    };
}

/** A first guess. Browsers that don't tell how much memory there is start at full detail and are measured. */
export function guess(cores: number | undefined, memory: number | undefined): Level {
    if (!memory || !cores) return 2;
    if (cores <= 2 || memory <= 2) return 0;
    return cores <= 4 || memory <= 4 ? 1 : 2;
}

export interface Settled { level: Level; at: number; drops: number }
const DAY = 86400000;
/** What a visit starts at. A computer that was once too slow is tried a level higher the next day, then after two, then four... */
export function startAt(saved: Settled | null, first: Level, now: number): Settled {
    if (!saved || ![0, 1, 2].includes(saved.level)) return { level: first, at: now, drops: 0 };
    if (saved.level < first && now - saved.at > DAY * 2 ** Math.max(0, saved.drops - 1)) return { level: saved.level + 1 as Level, at: now, drops: saved.drops };
    return saved;
}

const MIN_FPS = 50, WINDOW = 3000, SETTLE = 8000;
/** Watches frames and says when they have been too slow for long enough: two of the last three 3-second windows under
 *  MIN_FPS (or spent drawing every second frame to keep up). Gaps of a load or a hidden tab don't count. */
export function frameJudge(startedAt: number) {
    let sum = 0, n = 0, halved = 0, from = startedAt + SETTLE, seen: boolean[] = [];
    return {
        /** one frame: `gap` ms after the one before it; `half`: things are drawn at 30 for now. True when it's too slow. */
        frame(gap: number, now: number, half: boolean): boolean {
            if (now < from || gap > 400) return false;
            sum += gap; n++;
            if (half) halved++;
            if (sum < WINDOW) return false;
            seen = [...seen, n * 1000 / sum < MIN_FPS || halved > n / 2].slice(-60);
            sum = n = halved = 0;
            return seen.slice(-3).filter(Boolean).length >= 2;
        },
        /** was most of the time since the last rest() too slow? (a fight is judged whole, when it's left) */
        slow: () => seen.length >= 3 && seen.filter(Boolean).length > seen.length / 2,
        /** start over (the detail changed, or a new screen is loading) */
        rest(now: number, ms = 3000) { sum = n = halved = 0; seen = []; from = Math.max(from, now + ms); },
    };
}
