// What each reward picture does when it plays: the thing itself moves, part by part (a firework climbs and bursts, a
// robot arm works at its joints, an umbrella opens in the rain). Player icons and banners (cosmetics.js) use these.
//   svg(key)          the picture as SVG with its moving parts (null if it has no act)
//   frame(key, t)     the same, still, as it looks t (0..1) of the way through (for tests and previews)
//   keys()
// A picture is a list of shapes (by number: that shape of the drawn icon, glyphs.js) and moving groups. A group's
// frames are { "percent percent": { x, y, r (degrees), s or sx / sy (size), o (opacity) } } around its pivot; at 0%
// nothing is moved, so the still picture is the drawn icon. Anything extra (a spark, a splash) starts unseen.

/** [path, fill, line width, line colour] */
export type Shape = [string, string, number, string];
type Point = [number, number];
/** where a group is at one moment: moved, turned, sized, and how solid */
type Pose = { x?: number; y?: number; r?: number; s?: number; sx?: number; sy?: number; o?: number };
export type Frames = Record<string, Pose>;
/** o is the pivot, d how long a turn is (in turns of the picture), delay how far behind */
type Options = { o?: number[]; d?: number; delay?: number; ease?: "linear" | "step" };
export type Group = Options & { frames: Frames; kids: Item[] };
export type Item = number | Shape | Group;
/** a numbered part of a picture: one shape, or several that move together */
export type Part = Shape | Shape[];
type Full = { x: number; y: number; r: number; sx: number; sy: number; o: number };
type Stop = [number, Full];

const INK = "#2b2233";
const n = (v: number) => Math.round(v * 100) / 100;
// shapes: [d, fill, line width, line colour], like glyphs.js
const C = (cx: number, cy: number, r: number) => `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`;
const E = (cx: number, cy: number, rx: number, ry: number) => `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;
const P = (...p: number[][]) => "M" + p.map(([x, y]) => `${n(x)} ${n(y)}`).join("L") + "Z";
const L = (...p: number[][]) => "M" + p.map(([x, y]) => `${n(x)} ${n(y)}`).join("L");
const star = (cx: number, cy: number, R: number, r: number, points: number) => P(...Array.from({ length: points * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / points, q = i % 2 ? r : R; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }));
const f = (d: string, fill: string, w = 1.4, s = INK): Shape => [d, fill, w, s];
const ln = (d: string, s: string, w = 2): Shape => [d, "none", w, s];
const spark = (x: number, y: number, R = 3, c = "#fff6c0") => f(star(x, y, R, R * 0.32, 4), c, 0.8);

const G = (frames: Frames, kids: Item[], opts: Options = {}): Group => ({ frames, kids, ...opts });
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const HIDE = { o: 0 };
// something unseen that appears at `at` percent, travels to `to`, and is gone `len` percent later
const fly = (kids: Item[], at: number, len: number, to: Pose = {}, from: Pose = {}, opts: Options = {}) => G({ [`0 ${at - 1} ${Math.min(99, at + len)} 100`]: { ...HIDE, ...from }, [at]: { o: 1, ...from }, [at + Math.round(len * 0.7)]: { o: 1, ...to } }, kids, opts);
// a glint that flashes at a point, once or twice a turn
const glint = (x: number, y: number, at: number, R = 4, c?: string) => G({ [`0 ${at - 8} ${at + 10} 100`]: { o: 0, s: 0.2, r: -40 }, [at]: { o: 1, s: 1.25, r: 10 } }, [spark(x, y, R, c)], { o: [x, y] });
// pieces thrown out from a point in a ring of directions
const throwOut = (x: number, y: number, count: number, at: number, reach: number, piece: (x: number, y: number, i: number) => Shape, drop = 0) => Array.from({ length: count }, (_, i) => {
    const a = i / count * Math.PI * 2 - Math.PI / 2;
    return fly([piece(x, y, i)], at, 24, { x: n(Math.cos(a) * reach), y: n(Math.sin(a) * reach + drop), s: 1 }, { s: 0.3 }, { o: [x, y] });
});
const dot = (c: string, r = 1.3) => (x: number, y: number) => f(C(x, y, r), c, 0.7);
// a swing to and fro that dies away
const sway = (deg: number, from = 15): Frames => ({ [`0 ${from} 92 100`]: {}, [from + 12]: { r: deg }, [from + 26]: { r: -deg * 0.85 }, [from + 40]: { r: deg * 0.55 }, [from + 53]: { r: -deg * 0.35 }, [from + 65]: { r: deg * 0.15 } });
const blink = (at: number, pivot: number[], kids: Item[]) => G({ [`0 ${at - 3} ${at + 4} 100`]: {}, [at]: { sy: 0.08 } }, kids, { o: pivot });
// a step that never stops: a to b and back, `d` times the picture's turn
const loop = (b: Pose, kids: Item[], opts: Options = {}) => G({ "0 100": {}, "50": b }, kids, opts);

const ACTS: Record<string, () => Item[]> = {
    // ---- sky ----
    star: () => [G({ "0 14 70 100": {}, "28": { s: 0.82, r: -8 }, "40": { s: 1.16, r: 6 }, "52": { s: 0.97 } }, [0, 1], { o: [16, 16.5] }), glint(27, 6, 42), glint(5, 24, 55, 3), glint(25, 26, 66, 2.6)],
    sparkle: () => [G({ "0 10 60 100": {}, "24": { s: 0.25, r: 45 }, "40": { s: 1.18, r: 90 }, "48": { r: 90 } }, [0], { o: [14, 15] }),
        G({ "0 28 74 100": {}, "42": { s: 0.1 }, "56": { s: 1.6, r: 90 } }, [1], { o: [25, 7] }),
        G({ "0 44 90 100": {}, "58": { s: 0.1 }, "72": { s: 1.7, r: -90 } }, [2], { o: [24, 25] })],
    sun: () => [G({ "0": {}, "100": { r: 90 } }, range(0, 7), { ease: "linear" }), loop({ s: 1.09 }, [8, 9], { d: 0.5 })],
    moon: () => [G(sway(13, 8), [0, 1], { o: [16, 4] }), glint(26, 7, 35, 3), glint(29, 15, 58, 2.2), glint(7, 5, 72, 2.4)],
    shooting: () => [G({ "0 12": {}, "20": { x: -3, y: 3 }, "40": { x: 12, y: -12, o: 0 }, "41": { x: -15, y: 15, o: 0 }, "50": { x: -11, y: 11, o: 1 }, "72 100": {} }, range(0, 5)),
        fly([spark(14, 20, 2.6)], 36, 30, { y: 3, s: 0.4 }, {}, { o: [14, 20] }), fly([spark(21, 14, 2, "#ffd23f")], 40, 30, { y: 4, s: 0.4 }, {}, { o: [21, 14] }), fly([spark(9, 26, 2, "#ffd23f")], 34, 28, { y: 2, s: 0.4 }, {}, { o: [9, 26] })],
    bolt: () => [G({ "0 12": {}, "16 30": { o: 0, sy: 0.05 }, "36": { o: 1, sy: 1.08 }, "40": { sy: 1 }, "44": { o: 0.15 }, "48": { o: 1 }, "53": { o: 0.3 }, "57 100": {} }, [0, 1], { o: [18, 2] }),
        ...throwOut(13, 29, 5, 37, 7, (x, y) => ln(L([x - 1.4, y], [x + 1.4, y]), "#fff1a0", 1.4), -2)],
    snowflake: () => [G({ "0": {}, "50": { y: 2.2, r: 90 }, "100": { r: 180 } }, [0, 1, 2], { ease: "linear" }), glint(27, 5, 30, 2.6, "#e8f6ff"), glint(5, 27, 68, 2.4, "#e8f6ff")],
    planet: () => {
        const moon = (front: boolean) => G(Object.fromEntries(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI * 2; return [i * 12.5, { x: n(Math.cos(a) * 14 - 14), y: n(Math.sin(a) * 5), s: n(1 + Math.sin(a) * 0.3), o: (Math.sin(a) >= -0.01) === front ? 1 : 0 }]; })), [f(C(30, 16, 2.4), "#f4f0ff", 1.2)], { ease: "linear", o: [30, 16] });
        return [moon(false), 0, 2, G({ "0 100": {}, "35": { r: -6, sy: 1.12 }, "70": { r: 5, sy: 0.9 } }, [1]), moon(true)];
    },
    galaxy: () => [0, G({ "0": {}, "100": { r: 360 } }, [1, 2, 3, 4], { ease: "linear", d: 1.6 }), loop({ s: 1.18 }, [5, 6], { d: 0.5 }), G({ "0 100": {}, "50": { o: 0.15 } }, [7, 9, 11], { d: 0.6 }), G({ "0 100": { o: 1 }, "50": { o: 0.2 } }, [8, 10, 12], { d: 0.45 })],
    cloud: () => [loop({ x: 1.2, y: -0.8 }, [0, 1]), ...[[10, 25], [16, 26], [22, 25]].map(([x, y], i) => fly([ln(L([x, y], [x - 1.2, y + 3.4]), "#8fd0ff", 1.8)], 10 + i * 9, 22, { x: -2, y: 6 })),
        G({ "0 52 70 100": { o: 0 }, "56": { o: 1 }, "60": { o: 0.1 }, "64": { o: 1 } }, [f(P([17, 22], [13, 28], [16, 28], [14, 33], [21, 26], [18, 26], [20, 22]), "#ffd23f", 1.2)])],
    rainbow: () => [...[0, 1, 2, 3].map(i => G({ [`0 10`]: {}, "16": { s: 0.05, o: 0 }, [`${22 + i * 9}`]: { s: 0.05, o: 0 }, [`${36 + i * 9}`]: { s: 1.08, o: 1 }, [`${44 + i * 9} 100`]: {} }, [i], { o: [16, 26] })),
        ...[[4.5, 26], [27.5, 26]].map(([x, y], i) => G({ "0 16": { o: 0, s: 0.2 }, [`${68 + i * 4}`]: { o: 1, s: 1.15 }, "80 94": { o: 1, s: 1 }, "100": { o: 0, s: 0.2 } }, [f(C(x - 2, y + 1.5, 2.4), "#fff", 0.9), f(C(x + 2, y + 1.5, 2.4), "#fff", 0.9), f(C(x, y, 2.8), "#fff", 0.9)], { o: [x, y] }))],

    // ---- fire and bangs ----
    firework: () => {
        const rays = range(0, 24), dots = range(27, 34);
        return [
            // the burst: seen at rest; it fades, and the next rocket's blooms out of the dark
            G({ "0 14": {}, "24": { o: 0, s: 1.12, y: 2.5 }, "25 53": { o: 0, s: 0.08 }, "56": { o: 1, s: 0.3 }, "66": { s: 1.16 }, "76": { s: 1 }, "90 100": {} }, rays, { o: [18, 12.5] }),
            G({ "0 14": {}, "26": { o: 0, s: 1.3, y: 4 }, "27 56": { o: 0, s: 0.1 }, "59": { o: 1, s: 0.4 }, "72": { s: 1.45 }, "80": { o: 0.3, s: 1.5, y: 1.5 }, "84": { o: 1, s: 1.25 }, "92 100": {} }, dots, { o: [18, 12.5] }),
            // the rocket's trail climbs from the ground to where it bursts
            G({ "0 16": {}, "24": { o: 0 }, "28": { o: 0, sx: 0.05, sy: 0.05 }, "30": { o: 1, sx: 0.1, sy: 0.1 }, "52": { o: 1, sx: 1.15, sy: 1.15 }, "58": { o: 0, sx: 1.15, sy: 1.15 }, "70": { o: 0, sx: 0.1, sy: 0.1 }, "84 100": {} }, [25, 26], { o: [3.5, 30.5] }),
            G({ "0 29": { o: 0 }, "30": { o: 1 }, "41": { o: 1, x: 4, y: -9 }, "53": { o: 1, x: 12.5, y: -17 }, "55 100": { o: 0, x: 14.5, y: -18 } }, [spark(4.5, 29.5, 3.2)], { o: [4.5, 29.5], ease: "linear" }),
            G({ "0 52": { o: 0, s: 0.2 }, "56": { o: 1, s: 2.4 }, "64 100": { o: 0, s: 3 } }, [f(C(18, 12.5, 4), "#fffbe0", 0)], { o: [18, 12.5] }),
            G({ "0 16": {}, "24 62": { o: 0, s: 0.1 }, "70": { o: 1, s: 1.7, r: 40 }, "80 100": { r: 0 } }, [35], { o: [24.5, 26.5] })];
    },
    firecracker: () => [
        G({ "0 14": {}, "18 40": { x: 0 }, "42": { x: -0.8, r: -3 }, "44": { x: 0.8, r: 3 }, "46": { x: -1, r: -4 }, "48": { x: 1, r: 4 }, "50": { x: -1.2, r: -5 }, "52": { s: 1.25 }, "54 82": { o: 0, s: 1.6 }, "83": { o: 0, s: 0.4 }, "92 100": {} }, [0, 1, 2, 5], { o: [14.5, 19] }),
        G({ "0 14": {}, "50": { o: 0 }, "51 83": { o: 0 }, "92 100": {} }, [3]),
        G({ "0 14": {}, "26": { x: -1.2, y: -0.4, r: 120 }, "38": { x: -3.2, y: 3, r: 250 }, "50": { x: -4.5, y: 6, r: 380 }, "51 83": { o: 0 }, "92 100": {} }, [4], { o: [26, 5.5] }),
        G({ "0 51": { o: 0, s: 0.2 }, "55": { o: 1, s: 1.25 }, "63": { o: 1, s: 1.05, r: 20 }, "74 100": { o: 0, s: 1.4, r: 30 } }, [f(star(15, 18, 13, 6, 9), "#ffb02e"), f(star(15, 18, 7, 3.4, 9), "#fff1a0", 0)], { o: [15, 18] }),
        ...throwOut(15, 18, 9, 54, 17, (x, y, i) => f(P([x - 1.6, y - 1], [x + 1.6, y - 0.4], [x, y + 1.6]), ["#e2483c", "#ffd23f", "#fff", "#5fd8ff"][i % 4], 0.7), 3)],
    flame: () => [G({ "0 100": {}, "14": { sx: 0.92, sy: 1.12, r: -2 }, "28": { sx: 1.08, sy: 0.9 }, "43": { sx: 0.95, sy: 1.08, r: 3 }, "57": { sx: 1.04, sy: 0.95 }, "71": { sx: 0.9, sy: 1.14, r: -3 }, "86": { sx: 1.06, sy: 0.93, r: 1 } }, [0], { o: [16, 29], d: 0.55 }),
        G({ "0 100": {}, "20": { sx: 1.12, sy: 0.84 }, "40": { sx: 0.86, sy: 1.2, r: 5 }, "62": { sx: 1.08, sy: 0.92, r: -4 }, "82": { sx: 0.92, sy: 1.12 } }, [1], { o: [16, 28], d: 0.4 }),
        ...[[10, 12, -3], [22, 10, 3], [15, 5, -1]].map(([x, y, dx], i) => fly([f(C(x, y, 1.2), "#ffd23f", 0.6)], 10 + i * 26, 34, { x: dx, y: -11, s: 0.3 }, { y: 4 }, { o: [x, y] }))],
    volcano: () => [G({ "0 14 78 100": {}, "18": { x: -0.6 }, "21": { x: 0.6 }, "24": { x: -0.7 }, "27": { x: 0.7 }, "30": { x: 0 } }, [4, 5]),
        G({ "0 14 90 100": {}, "30": { sy: 0.15, sx: 0.7 }, "40": { sy: 1.5, sx: 1.2 }, "50": { sy: 1.15, sx: 0.95 }, "58": { sy: 1.35, sx: 1.1 }, "72": {} }, [2, 3], { o: [16, 13] }),
        G({ "0 14": {}, "30": { o: 0 }, "44": { o: 0, s: 0.3, x: 4, y: 5 }, "56": { o: 1 }, "86": { o: 1, x: -3, y: -4, s: 1.3 }, "92": { o: 0, x: -4, y: -5 }, "93": { o: 0 }, "100": {} }, [0, 1], { o: [12, 7] }),
        G({ "0 36": {}, "40": { sy: 0.1 }, "76": { sy: 1.08 }, "84 100": {} }, [6, 7], { o: [16, 13] }),
        ...[[-12, 4], [-7, -8], [8, -9], [13, 2]].map(([x, y], i) => G({ "0 37": { o: 0 }, "38": { o: 1 }, "50": { o: 1, x: n(x * 0.7), y: n(y - 6), r: 90 }, "66": { o: 1, x, y: n(y + 9), r: 200 }, "70 100": { o: 0, x, y: y + 11 } }, [f(P([14.5, 11], [17.5, 10], [17, 13.5]), i % 2 ? "#ffd23f" : "#ff7a1f", 0.8)], { o: [16, 12] }))],

    // ---- water ----
    drop: () => [G({ "0 12": {}, "20": { y: 1, sy: 1.08 }, "36": { y: 8, sx: 0.88, sy: 1.14 }, "42": { y: 9, sx: 1.4, sy: 0.35 }, "46 70": { o: 0, y: 9, sy: 0.2 }, "71": { o: 0, y: -9, s: 0.1 }, "88": { o: 1, y: -2, s: 1 }, "94 100": {} }, [0, 1], { o: [16, 30] }),
        G({ "0 41": { o: 0, s: 0.2 }, "44": { o: 1, s: 0.6 }, "68 100": { o: 0, s: 1.5 } }, [ln(E(16, 30, 11, 2.6), "#e8f8ff", 1.4)], { o: [16, 30] }),
        ...[[-9, -7], [-5, -11], [5, -11], [9, -7]].map(([x, y]) => G({ "0 41": { o: 0 }, "42": { o: 1 }, "52": { o: 1, x, y }, "64 100": { o: 0, x: n(x * 1.35), y: n(y + 8) } }, [f(C(16, 28, 1.5), "#4fb3e0", 0.8)]))],
    wave: () => [G({ "0 100": {}, "50": { x: 2, y: -2, sy: 1.1 } }, [0, 1], { o: [16, 29] })],
    shell: () => [G({ "0 14 86 100": {}, "30 70": { y: -6.5, sy: 0.72 }, "36": { y: -5.5, sy: 0.75 } }, [0, 1], { o: [16, 9] }),
        G({ "0 18 80 100": { o: 0, s: 0.2 }, "32": { o: 1, s: 1.2, y: -1 }, "40 70": { o: 1, s: 1 } }, [f(C(16, 24, 4.6), "#fff6ee"), f(C(14.4, 22.4, 1.4), "#fff", 0)], { o: [16, 24] }), 2, 3, glint(22, 19, 48, 4, "#fff")],
    octopus: () => [...[[0, 1, 9, 17, 24], [2, 3, 13, 19, -20], [4, 5, 19, 19, 20], [6, 7, 23, 17, -24]].map(([a, b, x, y, deg], i) => G({ "0 100": {}, "30": { r: deg, sy: 0.85 }, "65": { r: n(-deg * 0.6), sy: 1.1 } }, [a, b], { o: [x, y], delay: -i * 0.06, d: 0.7 })),
        G({ "0 100": {}, "30": { y: -2.4, sx: 0.94, sy: 1.07 }, "65": { y: 1, sx: 1.05, sy: 0.95 } }, [8, G({ "0 44 54 100": {}, "49": { sy: 0.1 } }, [9, 10, 11, 12], { o: [16, 12] }), 13, 14], { o: [16, 12], d: 0.7 })],
    trident: () => [G({ "0 14": {}, "28": { y: 4, r: -4 }, "38": { y: -5, r: 0, sy: 1.06 }, "46": { y: -4 }, "52": { y: -4.6, r: 2 }, "74 100": {} }, range(0, 4), { o: [16, 30] }),
        ...throwOut(16, 1, 5, 39, 9, (x, y) => f(C(x, y + 2, 1.2), "#bfefff", 0.7)),
        G({ "0 100": {}, "50": { x: 3 } }, [ln("M-2 29q4.500 -4 9 0t9 0t9 0t9 0", "#e8f8ff", 2.2)], { d: 0.5 })],

    // ---- growing things ----
    seedling: () => [G({ "0 10": {}, "18": { sy: 0.15 }, "40": { sy: 1.12 }, "48 100": {} }, [0], { o: [16, 29] }),
        G({ "0 10": {}, "18 36": { s: 0.05, r: 50 }, "56": { s: 1.15, r: -9 }, "66": { r: 4 }, "74 100": {} }, [1], { o: [16, 16] }),
        G({ "0 10": {}, "18 44": { s: 0.05, r: -50 }, "64": { s: 1.15, r: 9 }, "74": { r: -4 }, "82 100": {} }, [2], { o: [16, 13] }),
        f(E(16, 29.5, 9, 2.4), "#8a5a2a", 1.4)],
    clover: () => [G(sway(11), [G({ "0 100": {}, "30": { s: 1.1, r: -10 } }, [0], { o: [16, 16] }), G({ "0 100": {}, "45": { s: 1.12, r: 9 } }, [1], { o: [16, 16] }), G({ "0 100": {}, "58": { s: 1.08, r: 10 } }, [2], { o: [16, 16] }), G({ "0 100": {}, "72": { s: 1.12, r: -9 } }, [3], { o: [16, 16] }), 4], { o: [24, 29] }), glint(27, 6, 62, 3.4, "#fff6c0")],
    leaf: () => [G({ "0 14": {}, "26": { x: -5, y: 2, r: -34 }, "40": { x: 5, y: 5, r: 24 }, "54": { x: -5, y: 9, r: -30 }, "66": { x: 3, y: 13, r: 16, o: 1 }, "72": { x: 3, y: 14, o: 0 }, "73": { y: -6, o: 0, s: 0.2 }, "90 100": {} }, [0, 1])],
    pine: () => [0, G(sway(7), [1], { o: [16, 24] }), ...[[8, 13, -3], [23, 15, 3], [12, 22, -2]].map(([x, y, dx], i) => fly([f(C(x, y, 1.8), "#fff", 0.8)], 30 + i * 8, 30, { x: dx, y: 12 }))],
    palm: () => [0, ...[[1, 18], [2, -16], [3, 13], [4, -12]].map(([i, d], k) => G({ "0 100": {}, "28": { r: d }, "52": { r: n(-d * 0.35) }, "72": { r: n(d * 0.5) } }, [i], { o: [15, 10], delay: -k * 0.035 })),
        G({ "0 40": {}, "54": { y: 16, r: 120 }, "58": { y: 13.5 }, "63": { y: 16 }, "74": { y: 16, o: 1 }, "78 88": { y: 16, o: 0 }, "89": { o: 0, s: 0.2 }, "97 100": {} }, [f(C(17.5, 12.5, 2.2), "#8a5a2a")], { o: [17.5, 12.5] })],
    cactus: () => [0, 1, 2, 3, G({ "0 18 86 100": { o: 0, s: 0.05, r: -90 }, "40": { o: 1, s: 1.3, r: 10 }, "50 74": { o: 1, s: 1 } }, [...Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2 - Math.PI / 2; return f(C(16 + Math.cos(a) * 3, 4.5 + Math.sin(a) * 3, 2.4), "#ff7ab0", 0.9); }), f(C(16, 4.5, 1.8), "#ffd23f", 0.8)], { o: [16, 4.5] }), glint(23, 3, 55, 2.8)],
    acorn: () => [G({ "0 10": {}, "22": { y: -9, r: -12 }, "36": { y: 1, sx: 1.18, sy: 0.82 }, "45": { y: -5, r: 14 }, "55": { y: 0.5, sx: 1.08, sy: 0.92 }, "63": { r: -16 }, "72": { r: 12 }, "80": { r: -7 }, "88 100": {} }, [0, 1, 2, 3], { o: [16, 28.5] }),
        ...throwOut(16, 29, 5, 37, 9, dot("#c8a070", 1), 4).slice(1)],

    // ---- food and treats ----
    cupcake: () => [0, 1, 3, G({ "0 12": {}, "24": { o: 1, y: -3 }, "25": { o: 0, y: -12 }, "30": { o: 1, y: -12 }, "46": { y: 0.8, sx: 1.3, sy: 0.75 }, "54": { y: -2.5 }, "62 100": {} }, [2], { o: [16, 11.5] }),
        ...([[9, 15, "#ffd23f", 40], [13, 13, "#5fd8ff", -30], [20, 13, "#7be36b", 65], [23, 15, "#fff", -55], [17, 15, "#a35fd6", 10]] as [number, number, string, number][]).map(([x, y, c, a], i) => G({ [`0 ${46 + i * 3}`]: { o: 0, y: -6 }, [`${54 + i * 3} 90`]: { o: 1 }, "100": { o: 0 } }, [ln(L([x - 1.2, y], [x + 1.2, y + Math.sign(a)]), c, 1.5)], { o: [x, y] }))],
    lemon: () => [G({ "0 14 80 100": {}, "30": { sx: 1.12, sy: 0.74 }, "36": { sx: 0.96, sy: 1.04 }, "48": { sx: 1.14, sy: 0.7 }, "58": { sx: 0.96, sy: 1.05 }, "66": {} }, [0, 1, 2]),
        ...[[30, 0, 0], [33, 3, -4], [48, 1, 2], [52, -3, -2]].map(([at, dx, dy]) => fly([f("M16 21C18 24 19 25 19 26.500A3 3 0 0 1 13 26.500C13 25 14 24 16 21Z", "#fff07a", 0.9)], at, 24, { x: dx, y: 9 + dy, s: 0.8 }, { y: -2, s: 0.5 }, { o: [16, 24] }))],
    candy: () => [G({ "0 14": {}, "24": { sy: 0.55, r: -26 }, "34": { sy: 1.1, r: 30 }, "44": { sy: 0.6, r: -20 }, "58": { x: -5, r: -15 }, "76": { x: -5 }, "90 100": {} }, [0], { o: [9, 16] }),
        G({ "0 14": {}, "24": { sy: 0.55, r: 26 }, "34": { sy: 1.1, r: -30 }, "44": { sy: 0.6, r: 20 }, "58": { x: 5, r: 15 }, "76": { x: 5 }, "90 100": {} }, [1], { o: [23, 16] }),
        G({ "0 52 86 100": {}, "62": { s: 1.25, r: -8 }, "72": { s: 1.12, r: 6 } }, [2, 3]), glint(24, 7, 64, 4, "#fff"), glint(8, 25, 70, 3, "#fff")],
    lolly: () => [0, 1, 2, G({ "0 12": {}, "70": { r: 720 }, "100": { r: 720 } }, [3], { o: [16, 11] }), glint(23, 4, 72, 3.6, "#fff"), glint(6, 15, 84, 2.8, "#fff")],
    honey: () => [0, 1, 2, 3, G({ "0 14 86 100": {}, "32": { x: 2, y: -2.5, r: 22 }, "40": { x: 2, y: -2.5, r: -10 }, "52": { x: 2, y: -2.5, r: 22 }, "70": { x: 1, y: -1 } }, [4, 5, 6], { o: [18, 8] }), 7,
        G({ "0 38 100": { o: 0, sy: 0.1 }, "42": { o: 1, sy: 0.2 }, "66": { o: 1, sy: 1.1 }, "74": { o: 0, sy: 1.2 } }, [f("M25 6C26 10 26.400 13 26.400 15A1.600 1.600 0 0 1 23.600 15C23.600 13 24 10 25 6Z", "#ffcc33", 0.9)], { o: [25, 6] }),
        fly([f(C(25, 16, 1.7), "#ffcc33", 0.9)], 70, 22, { y: 11 })],

    // ---- things that are worn, held and used ----
    book: () => [0, 1, 2, ...[0, 1].map(i => G({ [`0 ${14 + i * 28}`]: { o: 0 }, [`${15 + i * 28}`]: { o: 1 }, [`${27 + i * 28}`]: { o: 1, sx: 0.05, sy: 1.14 }, [`${40 + i * 28}`]: { o: 1, sx: -1 }, [`${41 + i * 28} 100`]: { o: 0, sx: -1 } }, [f("M29 7Q23 5 16 8V27Q23 24 29 26Z", "#fffdf6"), ln("M19 12Q22 11 26 12M19 16Q22 15 26 16M19 20Q22 19 26 20", "#a8b8d0", 1.1)], { o: [16, 17] }))],
    pencil: () => [
        ...[[[6, 29], [9, 27]], [[9, 27], [11, 30]], [[11, 30], [13, 27]], [[13, 27], [15, 30]], [[15, 30], [17, 28]]].map(([a, b], i) => G({ [`0 ${23 + i * 9}`]: { o: 0 }, [`${28 + i * 9} 86`]: { o: 1 }, "94 100": { o: 0 } }, [ln(L(a, b), INK, 1.8)])),
        G({ "0 12": {}, "22": { x: 0, y: 3 }, "31": { x: 3, y: 1 }, "40": { x: 5, y: 4 }, "49": { x: 7, y: 1 }, "58": { x: 9, y: 4 }, "67": { x: 11, y: 2 }, "74": { x: 8, y: -4, r: 8 }, "88 100": {} }, [0, 1, 2], { o: [6, 26], ease: "linear" })],
    wrench: () => [G({ "0 12 90 100": {}, "26": { r: 34 }, "34": { r: 30 }, "40": { r: 0 }, "54": { r: 34 }, "62": { r: 30 }, "68": { r: 0 }, "80": { r: 34 } }, [0, 1, 2], { o: [24.5, 9] }),
        G({ "0 12": {}, "26 40": { r: 34 }, "54 68": { r: 68 }, "80 100": { r: 102 } }, [f(star(24.5, 9, 3.8, 3.3, 3), "#8a94a8"), f(C(24.5, 9, 1.1), INK, 0)], { o: [24.5, 9] }),
        glint(29, 3, 30, 3, "#fff"), glint(30, 14, 58, 2.6, "#fff")],
    gear: () => [G({ "0": {}, "100": { r: 90 } }, [0, 1], { ease: "linear", d: 0.75 }), G({ "0": {}, "100": { r: -180 } }, [f(star(27, 27, 6.5, 4.8, 7), "#c8d0dc", 1.3), f(C(27, 27, 2), "#4a5260", 0)], { o: [27, 27], ease: "linear", d: 0.75 })],
    mitten: () => [G(sway(26, 10), [0, 1], { o: [15, 29] }), ...[[28, 6], [4, 9]].map(([x, y], i) => glint(x, y, 34 + i * 20, 3, "#e8f6ff"))],
    umbrella: () => [1, G({ "0 8": {}, "18": { sx: 0.14, sy: 1.12 }, "28": { sx: 0.14, sy: 1.12 }, "40": { sx: 1.14, sy: 0.9 }, "48 100": {} }, [0], { o: [16, 15] }),
        ...[[8, -7], [16, -2], [24, 5]].flatMap(([x], i) => [0, 1].map(k => fly([ln(L([x, 0], [x - 1, 3]), "#bfe8ff", 1.6)], 42 + i * 5 + k * 22, 12, { x: -2, y: 5 + Math.abs(i - 1) * 2 }, { y: -5 }))),
        ...[[5, 12, -4], [27, 12, 4]].flatMap(([x, y, dx]) => [58, 80].map(at => fly([f(C(x, y, 1.1), "#bfe8ff", 0.6)], at, 14, { x: dx, y: 5 }, { y: -3 })))],
    tophat: () => [G({ "0 14": {}, "30": { y: -6, r: -24 }, "42": { y: -7, r: -30 }, "52": { y: -6, r: -22 }, "70": { y: 1, r: 3 }, "78 100": {} }, range(0, 4), { o: [27, 23] })],
    magichat: () => [G({ "0 14": {}, "26": { y: 11 }, "27 40": { y: 11, o: 0 }, "56": { y: -4, o: 1 }, "64": { y: 1 }, "72 100": {} }, [G({ "0 66": {}, "72": { r: -12 }, "80": { r: 10 }, "88 100": {} }, [0, 2], { o: [13, 11] }), 1, 3, 4, blink(84, [16, 13.5], [5, 6]), 7]),
        8, 9, 10, G({ "0 44": {}, "56": { s: 1.7, r: 90 }, "68 100": { r: 90 } }, [11], { o: [27.5, 8] }), G({ "0 50": {}, "60": { s: 1.8, r: -90 }, "72 100": { r: -90 } }, [12], { o: [4.5, 11.5] }),
        ...throwOut(16, 15, 6, 48, 14, (x, y, i) => spark(x, y, 2, i % 2 ? "#ffd23f" : "#fff")).slice(0)],
    gift: () => [0, 2, G({ "0 12": {}, "16": { x: -1, r: -4 }, "20": { x: 1, r: 4 }, "24": { x: -1, r: -5 }, "28": { x: 1, r: 5 }, "32": {}, "46": { x: -7, y: -9, r: -34 }, "68": { x: -7, y: -9, r: -30 }, "82": { y: 1 }, "87 100": {} }, [1, 3], { o: [16, 11] }),
        ...([[-11, -9, "#ffd23f"], [-4, -14, "#5fd8ff"], [3, -12, "#7be36b"], [9, -14, "#ff7ab0"], [13, -6, "#fff"]] as [number, number, string][]).map(([x, y, c]) => fly([spark(16, 12, 2.8, c)], 40, 34, { x, y, r: 120 }, { s: 0.3 }, { o: [16, 12] }))],
    die: () => {
        const pips = (list: number[][]) => list.map(([x, y]) => f(C(x, y, 2), INK, 0));
        const face = (frames: Frames, kids: Item[]) => G(frames, kids, { ease: "step" });
        return [G({ "0 12": {}, "22": { x: -5, y: -6, r: -90 }, "30": { x: -7, y: 0, r: -180 }, "42": { x: -1, y: -7, r: -270 }, "52": { x: 5, y: 0, r: -360 }, "60": { x: 5, y: -2.5, r: -400 }, "68": { x: 3, y: 0, r: -360 }, "82 100": { r: -360 } }, [0,
            face({ "0": {}, "26": { o: 0 }, "68": {}, "100": {} }, [1, 2, 3, 4, 5]),
            face({ "0": { o: 0 }, "26": {}, "48 100": { o: 0 } }, pips([[11, 11], [21, 21]])),
            face({ "0": { o: 0 }, "48": {}, "68 100": { o: 0 } }, pips([[11, 10], [21, 10], [11, 16], [21, 16], [11, 22], [21, 22]]))])];
    },
    gamepad: () => [G({ "0 18": {}, "28": { r: -9, y: -2 }, "40": { r: 8 }, "52": { r: -5, y: -1 }, "64": { r: 4 }, "76 100": {} }, [0,
        G({ "0 14 100": {}, "22": { x: -1.2 }, "34": { y: -1.2 }, "46": { x: 1.2 }, "58": { y: 1.2 }, "70": {} }, [1], { ease: "step" }),
        G({ "0 100": {}, "24 34": { s: 1.9 }, "35": {}, "48 54": { s: 1.9 }, "55": {} }, [2], { o: [21, 15] }),
        G({ "0 100": {}, "36 46": { s: 1.9 }, "47": {}, "60 70": { s: 1.9 }, "71": {} }, [3], { o: [24, 17] })], { o: [16, 18.5] }),
        fly([spark(21, 9, 2.6, "#ff2bd6")], 24, 26, { y: -8 }), fly([spark(26, 10, 2.6, "#2bf0ff")], 38, 26, { x: 3, y: -7 })],
    trophy: () => [G({ "0 14": {}, "24": { y: 2, sx: 1.08, sy: 0.9 }, "40": { y: -6, r: -12, s: 1.08 }, "56": { y: -6, r: 11, s: 1.08 }, "68": { y: -6, r: -5 }, "82": { y: 1 }, "90 100": {} }, [0, 1, 2, 3], { o: [16, 28] }),
        glint(12, 6, 52, 4, "#fff"), ...throwOut(16, 4, 7, 40, 14, (x, y, i) => f(P([x - 1.3, y - 1.3], [x + 1.3, y - 0.6], [x, y + 1.6]), ["#e2483c", "#4f86d9", "#7be36b", "#ff7ab0"][i % 4], 0.6), 5)],
    goldMedal: () => [G(sway(24, 8), range(0, 5), { o: [16, 2] }), glint(22, 15, 50, 4.6, "#fff"), glint(9, 25, 72, 3, "#fff")],
    fleur: () => [G({ "0 14 70 100": {}, "30": { s: 1.1 }, "44": { s: 0.98 } }, range(0, 6)),
        G({ "0 22": { o: 0, x: -14 }, "28": { o: 0.85 }, "56": { o: 0.85, x: 16 }, "62 100": { o: 0, x: 18 } }, [f(P([6, 2], [10, 2], [2, 30], [-2, 30]), "rgba(255,255,255,.85)", 0)]), glint(16, 3, 60, 4.6, "#fff")],
    swords: () => {
        const blade = (ids: number[], x: number, dir: number) => G({ "0 12": {}, "30": { r: -dir * 30, x: -dir * 3 }, "42": { r: dir * 5 }, "46": { r: -dir * 7 }, "52": {}, "64": { r: -dir * 24, x: -dir * 2 }, "74": { r: dir * 5 }, "80 100": {} }, ids, { o: [x, 27.5] });
        return [blade(range(0, 6), 4.4, -1), blade(range(7, 13), 27.6, 1),
            ...[41, 73].map(at => G({ [`0 ${at - 2} ${at + 12} 100`]: { o: 0, s: 0.3 }, [at]: { o: 1, s: 1.2 }, [at + 6]: { o: 1, s: 0.9, r: 30 } }, [f(star(16, 12, 7, 2.4, 8), "#fff6c0", 0.9)], { o: [16, 12] })),
            ...throwOut(16, 12, 6, 42, 11, dot("#ffd23f", 0.9), 3)];
    },
    target: () => [G({ "0 36": {}, "40": { x: 1.6, r: 7 }, "45": { x: -1, r: -5 }, "50": { x: 0.6, r: 3 }, "56 100": {} }, [0, 1, 2, 3], { o: [16, 28] }),
        G({ "0 18": { o: 0, x: -22, y: 22 }, "19": { o: 1, x: -22, y: 22 }, "37": { o: 1 }, "40": { r: 9 }, "45": { r: -7 }, "50": { r: 4 }, "56 84": { o: 1 }, "94 100": { o: 0 } }, [ln(L([6, 26], [15.5, 16.5]), INK, 3), ln(L([6, 26], [15.5, 16.5]), "#d9a35c", 1.4), f(P([3, 25], [8, 24], [7, 29], [2, 30]), "#5fd8ff", 1), f(C(16, 16, 1.4), INK, 0)], { o: [16, 16], ease: "linear" }),
        ...throwOut(16, 16, 6, 38, 12, dot("#ffd23f", 0.9))],
    note: () => [G({ "0 100": {}, "12": { sx: 1.12, sy: 0.86 }, "25": { y: -4, r: -10 }, "38": { sx: 1.12, sy: 0.86 }, "50": {}, "62": { sx: 1.12, sy: 0.86 }, "75": { y: -4, r: 10 }, "88": { sx: 1.12, sy: 0.86 } }, [0, 1, 2, 3], { o: [12, 28] }),
        ...[[28, 18, 4, 8], [4, 14, -4, 40], [28, 24, 3, 62]].map(([x, y, dx, at]) => fly([ln(L([x, y], [x, y - 6]), INK, 1.6), f(E(x - 1.8, y, 2.2, 1.7), "#7fe0ff", 1)], at, 32, { x: dx, y: -10, r: dx * 5 }, { s: 0.5 }, { o: [x, y] }))],

    // ---- creatures ----
    owl: () => [G({ "0 56 90 100": {}, "64 80": { r: 14 } }, [0, 6, 7,
        G({ "0 14": {}, "20 32": { x: -2.4 }, "40 50": { x: 2.4 }, "56 100": {} }, [blink(76, [16, 15], [1, 2, 3, 4]), 5])], { o: [16, 27] })],
    ghost: () => [G({ "0 100": {}, "20": { y: -3, r: -6 }, "38": { y: -4, o: 0.12, x: 4 }, "46": { y: -2, o: 0.12, x: -5 }, "56": { y: 0, o: 1, x: -2, s: 1.18 }, "66": { s: 1.14 }, "80": { y: -3, r: 5 } }, [0, 1, 2, G({ "0 50 76 100": {}, "58": { sx: 2, sy: 1.7 }, "68": { sx: 1.8, sy: 1.5 } }, [3], { o: [16, 20] })], { o: [16, 18] })],
    skull: () => [G({ "0 14 86 100": {}, "26": { r: -12 }, "44": { r: 10 }, "62": { r: -7 } }, [
        G({ "0 14 78 100": {}, "20": { y: 4 }, "26": {}, "32": { y: 4 }, "38": {}, "44": { y: 4.4 }, "50": {}, "56": { y: 4 }, "62": {} }, [f("M9.500 23H22.500V28Q16 31 9.500 28Z", "#f4f0e8", 1.6), ln("M13 27V24.500M16 28V24.500M19 27V24.500", INK, 1.3)]),
        0, 1, 2, G({ "0 16 74 100": { o: 0, s: 0.4 }, "26 64": { o: 1, s: 1 }, "45": { o: 1, s: 1.35 } }, [f(C(11.5, 15.5, 1.8), "#ff3a2a", 0), f(C(20.5, 15.5, 1.8), "#ff3a2a", 0)]), 3], { o: [16, 24] })],
    camel: () => [G({ "0 100": {}, "30": { r: 22 }, "70": { r: -18 } }, [0], { o: [5.5, 18], d: 0.35 }),
        ...[[1, 8.9, 0], [2, 12.9, 1], [3, 18.9, 1], [4, 22.9, 0]].map(([i, x, late]) => G({ "0 100": {}, "25": { r: 24, y: -1 }, "50": {}, "75": { r: -22 } }, [i], { o: [x, 20], d: 0.4, delay: late ? -0.2 : 0 })),
        G({ "0 100": {}, "25 75": { y: -1.2 }, "50": {} }, [5, 6, 7, 8, 9, 10], { d: 0.4 }),
        ...[0, 1].map(i => G({ "0": { x: 10, o: 0 }, "20 70": { o: 1 }, "100": { x: -14, o: 0 } }, [ln("M20 30.500h4", "#a8743a", 1.4)], { ease: "linear", d: 0.4, delay: -i * 0.2 }))],
    dove: () => [G({ "0 100": {}, "25": { y: 1.8 }, "50": { y: -1.6 }, "75": { y: 1 } }, [0, 1, 4, 5, 6, 7, 8, G({ "0 100": {}, "25": { sy: -0.55, r: 8 }, "50": { sy: 1.12 }, "75": { sy: -0.4, r: 6 } }, [2, 3], { o: [15.5, 15.5] })], { d: 0.55 })],
    glitchling: () => [G({ "0": {}, "25": { x: 2 }, "50": {}, "75": { x: -2 }, "100": {} }, [0, 1, 2, G({ "0 40 60 100": {}, "50": { sy: 0.1 } }, [3, 4], { o: [16, 13] }),
            G({ "0": {}, "50": { x: 1 }, "100": {} }, [5], { ease: "step" })], { ease: "step" }),
            ...[26, 70].map(at => fly([ln("M16 23l-1.500 2.500l3 2.500l-1.500 2.500", "#2bf0ff", 1.8)], at, 22, { y: 8 }, { y: -1 }))],
    bug: () => [G({ "0 100": {}, "25": { r: 7, y: 0.6 }, "75": { r: -7, y: -0.6 } }, [2], { o: [16, 19], d: 0.18, ease: "step" }),
        G({ "0 100": {}, "50": { y: -1.2, sy: 1.05 } }, [0, 3], { d: 0.2 }),
        G({ "0 100": {}, "30": { r: -12 }, "70": { r: 12 } }, [1, ln("M14 5L12 2M18 5L20 2", INK, 1.6)], { o: [16, 10], d: 0.45 })],

    // ---- machines and travel ----
    // (drawn afresh: the drawn icon's arm is one line, and this one bends at the shoulder, elbow, wrist and claw)
    robotArm: () => {
        const tube = (a: Point, b: Point) => [ln(L(a, b), INK, 6.6), ln(L(a, b), "#ffc43d", 3.4)];
        const joint = (x: number, y: number, r: number) => [f(C(x, y, r), "#9aa4b4", 1.6), f(C(x, y, r / 3.1), INK, 0)];
        const crate = () => [f("M21.800 20.500H26.200Q27.200 20.500 27.200 21.500V25.900Q27.200 26.900 26.200 26.900H21.800Q20.800 26.900 20.800 25.900V21.500Q20.800 20.500 21.800 20.500Z", "#4fd0ff", 1.5), f(E(22.8, 22, 1.2, 0.9), "rgba(255,255,255,.7)", 0)];
        const claw = (d: string, x: number, deg: number) => G({ "0 8": {}, "62 66": {}, "72 84": { r: deg }, "92 100": {} }, [ln(d, INK, 2.4)], { o: [x, 17] });
        // 8-26% lifts the crate, 26-44% carries it back, 44-62% sets it down; 62-92% lets go, reaches up and returns
        const move = (up: number, back: number): Frames => ({ "0 8": {}, "26": { r: up }, "38 46": { r: back }, "56": { r: up }, "62 72": {}, "80 84": { r: up }, "92 100": {} });
        return [
            G({ "0 64": { o: 0 }, "66 88": { o: 1 }, "90 100": { o: 0 } }, crate(), { ease: "step" }),
            G(move(-4, -26), [...tube([9.5, 22], [8, 10]),
                G(move(-24, -12), [...tube([8, 10], [22, 7.5]),
                    G(move(24, 38), [ln(L([22, 7.5], [23.5, 14]), INK, 6.6), ln(L([22, 7.5], [23.5, 14]), "#ffc43d", 3.4),
                        f("M21.200 13.500H26.300Q27.500 13.500 27.500 14.700V15.900Q27.500 17.100 26.300 17.100H21.200Q20 17.100 20 15.900V14.700Q20 13.500 21.200 13.500Z", "#5a6578", 1.5),
                        G({ "0 63": { o: 1 }, "65 89": { o: 0 }, "91 100": { o: 1 } }, crate(), { ease: "step" }),
                        claw("M20.800 17C18.500 18.500 19 21 20.600 23", 20.8, 34), claw("M26.800 17C30 18.500 29.500 21 27.600 23", 26.8, -34),
                        ...joint(22, 7.5, 2.8)], { o: [22, 7.5] }),
                    ...joint(8, 10, 3.2)], { o: [8, 10] })], { o: [9.5, 22] }),
            f("M4.100 24.500H15.900Q17.500 24.500 17.500 26.100V27.900Q17.500 29.500 15.900 29.500H4.100Q2.500 29.500 2.500 27.900V26.100Q2.500 24.500 4.100 24.500Z", "#5a6578", 2),
            f("M7.100 20.500H12.400Q14 20.500 14 22.100V23.400Q14 25 12.400 25H7.100Q5.500 25 5.500 23.400V22.100Q5.500 20.500 7.100 20.500Z", "#9aa4b4", 1.6),
            G({ "0 100": { o: 1 }, "30": { o: 0.2 }, "50": { o: 1 }, "70": { o: 0.2 } }, [f(C(5.5, 27, 1.1), "#7be36b", 0)])];
    },
    plane: () => [G({ "0 100": {}, "30": { x: 2, y: -2.5, r: -11 }, "55": { x: 3, y: 1, r: 8 }, "80": { x: -1, y: 1.5, r: 3 } }, [0, 1, 2]),
        ...[[2, 21, 10], [4, 27, 34], [1, 25, 62]].map(([x, y, at]) => fly([ln(L([x + 6, y - 2], [x + 10, y - 3.6]), "#fff", 1.6)], at, 26, { x: -7, y: 3 }))],
    kite: () => [G({ "0 100": {}, "28": { r: -17, x: -2, y: -1 }, "55": { r: 8, x: 1, y: 1 }, "78": { r: 15, x: 2 } }, [0, 1, G({ "0 100": {}, "25": { r: 22 }, "50": { r: -16 }, "75": { r: 18 } }, [2, f(P([14.5, 24.5], [17.5, 26], [14.5, 27.5]), "#ffd23f", 0.9), f(P([19, 27.8], [16, 29], [19, 30.4]), "#4f86d9", 0.9)], { o: [16, 22], d: 0.45 })], { o: [16, 18] })],
    rocket: () => [G({ "0 100": {}, "10": { x: -0.6 }, "20": { x: 0.6, y: -1 }, "30": { x: -0.5, y: -2 }, "40": { x: 0.5, y: -3 }, "55": { y: -3.6 }, "75": { y: -1.5 } }, [
        G({ "0 100": {}, "20": { sy: 1.8, sx: 0.85 }, "40": { sy: 1.1, sx: 1.1 }, "60": { sy: 2.1, sx: 0.9 }, "80": { sy: 1.3 } }, [4], { o: [16, 22], d: 0.25 }), 0, 1, 2, 3]),
        ...[[11, 28, -6], [21, 28, 6], [14, 30, -3], [19, 30, 3]].map(([x, y, dx], i) => fly([f(C(x, y, 2.4), "#e8ecf8", 0.8)], 12 + i * 18, 30, { x: dx, y: 2, s: 1.8 }, { s: 0.5 }, { o: [x, y] }))],
    snowman: () => [0, G({ "0 14 80 100": {}, "28": { y: -5, r: -18 }, "40": { y: -6, r: 16 }, "52": { y: -3, r: -10 }, "64": { y: 0.6, sy: 0.92 }, "70": {} }, [1, 2, 3, 4], { o: [16, 15] }),
        ...[[1, 9, 22, -1], [0, 23, 22, 1]].map(([, x, y, d]) => G({ "0 14 80 100": {}, "30": { r: -d * 28 }, "42": { r: d * 14 }, "54": { r: -d * 24 }, "66": {} }, [ln(L([x, y], [x + d * 7, y - 5]), "#8a5a2a", 1.8), ln(L([x + d * 4.6, y - 3.3], [x + d * 5, y - 7]), "#8a5a2a", 1.3)], { o: [x, y] })),
        ...[[4, 4], [27, 7], [22, 2]].map(([x, y], i) => G({ "0": { y: -3, o: 0 }, "20 70": { o: 1 }, "100": { y: 22, x: 3, o: 0 } }, [f(C(x, y, 1.2), "#fff", 0.6)], { ease: "linear", delay: -i * 0.33 }))],
    heart: () => [G({ "0 14": {}, "22": { s: 1.22 }, "29": { s: 0.96 }, "37": { s: 1.16 }, "48": { s: 0.98 }, "56 100": {} }, [0, 1], { o: [16, 18] }),
        ...[22, 37].map(at => G({ [`0 ${at - 1}`]: { o: 0, s: 0.9 }, [at]: { o: 0.85, s: 1.05 }, [`${at + 26} 100`]: { o: 0, s: 1.55 } }, [ln("M16 28C2 18 3 6 11 6C14 6 16 9 16 9C16 9 18 6 21 6C29 6 30 18 16 28Z", "#ffd0e0", 1.4)], { o: [16, 18] }))],
    bubble: () => [G({ "0 100": {}, "30": { sx: 1.1, sy: 0.92, y: -2 }, "60": { sx: 0.93, sy: 1.08, y: -3 } }, [0, 1, 2])]
};

// ---- drawing ----
const shape = ([d, fill, w, s]: Shape) => `<path d="${d}" fill="${fill}"${w ? ` stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ""}/>`;
const BASE: Full = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1 };
// { "0 14": {...} } -> [[0, full], [14, full], ..., [100, full]]
function stops(frames: Frames) {
    const out: Stop[] = [];
    for (const [at, v] of Object.entries(frames)) for (const p of String(at).trim().split(/\s+/)) {
        const q = { ...BASE, ...v };
        if (v.s != null) { q.sx = v.sx ?? v.s; q.sy = v.sy ?? v.s; }
        delete q.s;
        out.push([+p, q]);
    }
    out.sort((a, b) => a[0] - b[0]);
    if (out[out.length - 1][0] < 100) out.push([100, { ...out[0][1] }]);
    return out;
}
const moved = (q: Full) => q.x || q.y || q.r || q.sx !== 1 || q.sy !== 1;
function at(list: Stop[], t: number, ease?: string): Full {
    const p = t * 100;
    let i = 0;
    while (i < list.length - 2 && list[i + 1][0] <= p) i++;
    const [a, u] = list[i], [b, v] = list[i + 1];
    let k = b === a ? 1 : Math.min(1, Math.max(0, (p - a) / (b - a)));
    k = ease === "step" ? (k >= 1 ? 1 : 0) : ease === "linear" ? k : k * k * (3 - 2 * k);
    return Object.fromEntries((Object.keys(BASE) as (keyof Full)[]).map(key => [key, u[key] + (v[key] - u[key]) * k])) as Full;
}
// every act worked out once: its markup (each moving group with its own class) and the style that moves them
const parts = (part: Part) => (Array.isArray(part[0]) ? part as Shape[] : [part as Shape]).map(shape).join("");
/** once: the act plays one time (over --press) and ends as it began, in place of round and round. */
export function compile(key: string, items: Item[], art: Part[], t: number | null = null, once = false) {
    const run = once ? "var(--press,1.4s)" : "var(--run,3.4s)", mark = once ? "ip" : "ia";
    let count = 0, css = "";
    const draw = (item: Item): string => {
        if (typeof item === "number") { if (!art[item]) throw new Error(`${key} has no shape ${item}`); return parts(art[item]); }
        if (Array.isArray(item)) return shape(item);
        const name = `${mark}-${key}-${count++}`, list = stops(item.frames), [ox, oy] = item.o || [16, 16], first = list[0][1];
        if (t == null) {
            const d = item.d || 1, delay = item.delay || 0, timing = item.ease === "step" ? "steps(1, end)" : item.ease === "linear" ? "linear" : "ease-in-out";
            css += `.${name}{transform-box:view-box;transform-origin:${ox}px ${oy}px;animation:${name} calc(${run}*${d}) ${timing} calc(${run}*${n(delay)}) ${once ? "both" : "infinite"}}`
                + `@keyframes ${name}{${list.map(([p, q]) => `${p}%{transform:translate(${n(q.x)}px,${n(q.y)}px) rotate(${n(q.r)}deg) scale(${n(q.sx)},${n(q.sy)});opacity:${n(q.o)}}`).join("")}}`;
            return `<g class="${name}"${first.o !== 1 ? ` opacity="${first.o}"` : ""}>${item.kids.map(draw).join("")}</g>`;
        }
        const phase = (((t - (item.delay || 0)) / (item.d || 1)) % 1 + 1) % 1, q = at(list, t >= 1 && !item.d && !item.delay ? 1 : phase, item.ease);
        return `<g transform="translate(${n(q.x)} ${n(q.y)}) translate(${ox} ${oy}) rotate(${n(q.r)}) scale(${n(q.sx) || 0.001} ${n(q.sy) || 0.001}) translate(${-ox} ${-oy})" opacity="${n(q.o)}">${item.kids.map(draw).join("")}</g>`;
    };
    const body = items.map(draw).join("");
    return { svg: `<svg class="glyph ia ia-${key}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${body}</svg>`, css };
}

function build(key: string, art: Shape[], t: number | null = null) { return compile(key, ACTS[key](), art, t); }
/** A picture's own act, for one that's drawn another way (models.ts). */
export const actOf = (key: string): Item[] | null => (Object.hasOwn(ACTS, key) ? ACTS[key]() : null);

const made = new Map<string, string>();
function svg(key: string): string | null {
    if (!Object.hasOwn(ACTS, key)) return null;
    if (!made.has(key)) {
        const one = build(key, Glyph.shapes(key));
        made.set(key, one.svg);
        const sheet = document.createElement("style");                      // one per picture: nothing else is re-read
        sheet.textContent = one.css;
        document.head.appendChild(sheet);
    }
    return made.get(key)!;
}
const frame = (key: string, t: number) => build(key, Glyph.shapes(key), t).svg;

const keys = () => Object.keys(ACTS);
const css = (key: string) => build(key, Glyph.shapes(key)).css;
const stopsOf = (key: string) => {
    const found: Stop[][] = [];
    const walk = (i: Item) => {
        if (typeof i === "number" || Array.isArray(i)) return;
        found.push(stops(i.frames));
        i.kids.forEach(walk);
    };
    ACTS[key]().forEach(walk);
    return found;
};

export const iconActs = { svg, frame, keys, stops: stopsOf, moved, css };

export { INK, C, E, P, L, star, f, ln, spark, G, range, fly, glint, throwOut, dot, sway, loop, n };
