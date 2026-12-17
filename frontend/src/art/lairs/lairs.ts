// Boss lairs: every boss is fought in its own painted place. A lair is one still SVG painting on a 1600 x 900 stage
// (`back`) and a few `parts`: the things in it that move as such a thing would (sails and gears turn, hung things
// swing, flames flicker, floating things bob). The painting is dimmed in the arena so the fight's own chaos stands out.
// Each is painted once onto its own canvas and then only moved (transforms and opacity).
// The puzzle covers the middle of the screen, so the interest sits along the edges, the top, the floor, and behind the
// boss's side on the right. The boss itself is never painted: it stands above its panel.
// A part: { move, at: [x, y] (what it turns about), box: [x0, y0, x1, y1] round that, t: seconds, a: how far (degrees
// for swing and tumble, stage units for the rest), delay, soft (half the pixels), paint(k) drawn about (0, 0) }.
// The moves are in lairs.css. A spin with a negative t turns the other way.
//   Lairs.register(world, lair)   Lairs.has(world)   Lairs.svg(world, "back" | "still" | part number, box)
//   Lairs.mount(arena, world)     Lairs.hang(host, world)
export const Lairs = (() => {
    const W = 1600, H = 900;
    const lairs: Record<string, any> = {};

    // ---------------------------------------------------------------------------------------------
    // The brushes. A painting is one function that is handed a kit k, calls its brushes, and the SVG builds up.
    // ---------------------------------------------------------------------------------------------
    function kit(seed: number, prefix = "") {
        let s = seed % 2147483647 || 7, ids = 0;
        const defs = [], out = [];
        const k: any = {};
        const r = k.r = (a = 0, b = 1) => { s = (s * 48271) % 2147483647; return a + (s / 2147483647) * (b - a); };
        k.pick = list => list[Math.floor(r(0, list.length * 0.9999))];
        const n = k.n = (v: number) => Math.round(v * 10) / 10;
        const attrs = o => Object.entries(o).filter(([, v]) => v !== undefined && v !== null).map(([a, v]) => ` ${a}="${typeof v === "number" ? n(v) : v}"`).join("");
        const add = k.add = (text: string) => { out.push(text); return k; };

        const stops = list => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
        k.lin = (list, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => { const id = prefix + "g" + ++ids; defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`); return `url(#${id})`; };
        k.rad = (list, cx = 0.5, cy = 0.5, rr = 0.5) => { const id = prefix + "g" + ++ids; defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${rr}">${stops(list)}</radialGradient>`); return `url(#${id})`; };

        k.path = (d, fill, o = {}) => add(`<path d="${d}" fill="${fill || "none"}"${attrs(o)}/>`);
        k.line = (d, color, width, o = {}) => k.path(d, "none", { stroke: color, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round", ...o });
        k.rect = (x: number, y: number, w, h, fill, o = {}) => add(`<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" fill="${fill}"${attrs(o)}/>`);
        k.circle = (x: number, y: number, rr, fill, o = {}) => add(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(Math.max(0, rr))}" fill="${fill}"${attrs(o)}/>`);
        k.oval = (x: number, y: number, rx, ry, fill, o = {}) => add(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(Math.max(0, rx))}" ry="${n(Math.max(0, ry))}" fill="${fill}"${attrs(o)}/>`);
        k.poly = (pts: number[][], fill, o = {}) => k.path("M" + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join("L") + "Z", fill, o);
        k.group = (transform, paint, o = {}) => { add(`<g transform="${transform}"${attrs(o)}>`); paint(); return add("</g>"); };
        k.at = (x: number, y: number, paint, { s: scale = 1, r: turn = 0, ...o } = {}) => k.group(`translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${Math.round(scale * 1000) / 1000})`, paint, o);
        // (the whole stage, with a margin for the layers that move)
        k.fill = (paint, o = {}) => k.rect(-120, -120, W + 240, H + 240, paint, o);
        k.sky = list => k.fill(k.lin(list));
        // a soft light: a circle fading out from its middle
        k.glow = (x, y, rr, color, a = 1, ry = rr) => k.oval(x, y, rr, ry, k.rad([[0, color, a], [0.45, color, a * 0.45], [1, color, 0]]));
        // a shaft of light from (x, y), `turn` degrees off straight down
        k.shaft = (x, y, turn, len, top: number, bottom: number, color, a) => k.at(x, y, () => k.poly([[-top / 2, 0], [top / 2, 0], [bottom / 2, len], [-bottom / 2, len]], k.lin([[0, color, a], [1, color, 0]])), { r: turn });
        // a ragged or rolling silhouette from side to side, filled down to the floor (or up to the ceiling)
        k.ridge = (y: number, amp, steps, fill, { smooth = false, up = false, o = {} } = {}) => {
            const edge = up ? -120 : H + 120, pts = [];
            for (let i = 0; i <= steps; i++) pts.push([-100 + (i * (W + 200)) / steps, y + r(-amp, amp)]);
            let d = `M-100 ${edge}L${n(pts[0][0])} ${n(pts[0][1])}`;
            for (let i = 1; i < pts.length; i++) {
                const [x, py] = pts[i], [lx, ly] = pts[i - 1];
                d += smooth ? `C${n((lx + x) / 2)} ${n(ly)} ${n((lx + x) / 2)} ${n(py)} ${n(x)} ${n(py)}` : `L${n(x)} ${n(py)}`;
            }
            return k.path(d + `L${W + 100} ${edge}Z`, fill, o);
        };
        // teeth hanging from y0 (or standing on it): icicles, stalactites, crystals
        k.spikes = (x0: number, x1: number, y0: number, count: number, len: number, width: number, fill, { up = false, o = {} } = {}) => {
            for (let i = 0; i < count; i++) {
                const x = x0 + ((i + r(0.1, 0.9)) * (x1 - x0)) / count, l = r(len * 0.35, len), w = r(width * 0.5, width), t = up ? -1 : 1;
                k.path(`M${n(x - w / 2)} ${n(y0)}Q${n(x - w * 0.12)} ${n(y0 + t * l * 0.55)} ${n(x + r(-4, 4))} ${n(y0 + t * l)}Q${n(x + w * 0.18)} ${n(y0 + t * l * 0.45)} ${n(x + w / 2)} ${n(y0)}Z`, fill, o);
            }
            return k;
        };
        // a tapering limb along a curve through p0 -> p3 (a cubic): branches, vines, roots, tentacles
        const bez = (p, t: number) => { const u = 1 - t; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
        k.along = (p, t: number) => { const a = bez(p, Math.max(0, t - 0.01)), b = bez(p, Math.min(1, t + 0.01)), at = bez(p, t), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: at[0], y: at[1], nx: -(b[1] - a[1]) / len, ny: (b[0] - a[0]) / len, a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI }; };
        k.limb = (p, w0, w1, fill, o = {}) => {
            const left = [], right = [];
            for (let i = 0; i <= 22; i++) {
                const t = i / 22, q = k.along(p, t), w = (w0 + (w1 - w0) * t) / 2;
                left.push([q.x + q.nx * w, q.y + q.ny * w]); right.unshift([q.x - q.nx * w, q.y - q.ny * w]);
            }
            const end = k.along(p, 1);
            k.poly([...left, ...right], fill, o);
            return k.circle(end.x, end.y, w1 / 2, fill, o);
        };
        k.each = (count: number, paint) => { for (let i = 0; i < count; i++) paint(i); return k; };
        k.stars = (count, y1, color = "#fff", big = 1.8) => k.each(count, () => k.circle(r(-60, W + 60), r(-60, y1), r(0.5, big), color, { opacity: r(0.25, 0.95) }));
        // a four-pointed sparkle
        k.glint = (x: number, y: number, len: number, color, a = 1) => k.path(`M${n(x - len)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - len)}Q${n(x)} ${n(y)} ${n(x + len)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + len)}Q${n(x)} ${n(y)} ${n(x - len)} ${n(y)}Z`, color, { opacity: a });
        // a lumpy round shape
        k.blob = (x: number, y: number, rr: number, wob, fill, o = {}, ry = rr) => {
            const pts = [];
            for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, f = 1 + r(-wob, wob); pts.push([x + Math.cos(a) * rr * f, y + Math.sin(a) * ry * f]); }
            const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            let d = `M${mid(pts[11], pts[0]).map(n).join(" ")}`;
            for (let i = 0; i < 12; i++) d += `Q${pts[i].map(n).join(" ")} ${mid(pts[i], pts[(i + 1) % 12]).map(n).join(" ")}`;
            return k.path(d + "Z", fill, o);
        };
        k.chain = (x1: number, y1: number, x2: number, y2: number, color, size = 14, o = {}) => {
            const len = Math.hypot(x2 - x1, y2 - y1), links = Math.max(2, Math.round(len / (size * 1.25))), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
            for (let i = 0; i <= links; i++) {
                const x = x1 + ((x2 - x1) * i) / links, y = y1 + ((y2 - y1) * i) / links;
                k.at(x, y, () => k.oval(0, 0, size * 0.85, i % 2 ? size * 0.18 : size * 0.52, "none", { stroke: color, "stroke-width": size * 0.3 }), { r: a, ...o });
            }
            return k;
        };
        k.text = (x: number, y: number, text, size: number, color, o = {}) => add(`<text x="${n(x)}" y="${n(y)}" font-family="Georgia, serif" font-weight="700" text-anchor="middle" font-size="${n(size)}" fill="${color}"${attrs(o)}>${text}</text>`);
        // loose letters, tumbling
        k.letters = (count, x0, y0, x1, y1, size: number, color, o = {}) => k.each(count, () => {
            const x = r(x0, x1), y = r(y0, y1);
            k.text(x, y, k.pick("ABCDEFGHIKLMNOPRSTUVWY".split("")), r(size * 0.6, size * 1.3), color, { transform: `rotate(${n(r(-45, 45))} ${n(x)} ${n(y)})`, opacity: n(r(0.35, 0.9)), ...o });
        });
        // a jagged crack running from (x, y)
        k.crack = (x: number, y: number, angle, len: number, color, width: number, branches = 2) => {
            let px = x, py = y, a = angle, d = `M${n(x)} ${n(y)}`;
            const joints = [];
            for (let i = 0; i < 6; i++) { a += r(-0.6, 0.6); px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6; d += `L${n(px)} ${n(py)}`; joints.push([px, py, a]); }
            k.line(d, color, width);
            if (branches > 0) for (let i = 0; i < branches; i++) { const [bx, by, ba] = joints[1 + Math.floor(r(0, 3.9))]; k.crack(bx, by, ba + (r() > 0.5 ? 1 : -1) * r(0.6, 1.1), len * 0.45, color, width * 0.6, branches - 1); }
            return k;
        };
        k.body = () => (defs.length ? `<defs>${defs.join("")}</defs>` : "") + out.join("");
        return k;
    }

    function register(world: string, lair) { lairs[world] = { parts: [], ...lair }; }
    const has = (world) => !!lairs[world];
    // one painting of a lair: "back", or the part with that number, each always the same picture
    function painted(world: string, layer, prefix = "") {
        const lair = lairs[world];
        let seed = 11 + (layer === "back" ? 0 : (layer + 1) * 977);
        for (const c of world) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647;
        const k = kit(seed, prefix);
        if (layer === "back") lair.back(k);
        else { const p = lair.parts[layer]; k.at(p.at[0], p.at[1], () => p.paint(k)); }
        return k.body();
    }
    const partBox = p => ({ x: p.at[0] + p.box[0], y: p.at[1] + p.box[1], w: p.box[2] - p.box[0], h: p.box[3] - p.box[1] });
    // A painting as a whole SVG picture. layer: "back", a part's number, or "still" (the place with every part where it
    // rests: the boss's intro and the gallery). box: the part of the stage shown, and the picture's size in pixels.
    function svg(world: string, layer = "back", box) {
        const lair = lairs[world];
        if (!lair || (typeof layer === "number" && !lair.parts[layer])) return null;
        if (!box) { const b = typeof layer === "number" ? partBox(lair.parts[layer]) : { x: 0, y: 0, w: W, h: H }; box = { ...b, pw: b.w, ph: b.h }; }
        const body = layer === "still"
            ? painted(world, "back") + lair.parts.map((p, i) => (p.move === "flash" || p.move === "glitch" ? "" : painted(world, i, "p" + i))).join("")
            : painted(world, layer);
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" width="${box.pw}" height="${box.ph}">${body}</svg>`;
    }

    // ---------------------------------------------------------------------------------------------
    // Hanging a lair in the arena
    // ---------------------------------------------------------------------------------------------
    const FOCUS = 0.6;                                              // a narrow screen keeps more of the right side
    // which part of the stage a screen of w x h shows, with `pad` extra pixels all round
    function view(w: number, h: number, pad: number, ratio: number) {
        const s = Math.max(w / W, h / H), ox = (w - W * s) * FOCUS, oy = (h - H * s) / 2, r4 = (v: number) => Math.round(v * 1e4) / 1e4;
        return { x: r4(-(ox + pad) / s), y: r4(-(oy + pad) / s), w: r4((w + pad * 2) / s), h: r4((h + pad * 2) / s), pw: Math.round((w + pad * 2) * ratio), ph: Math.round((h + pad * 2) * ratio) };
    }
    const TURNS = ["swing", "tumble"], TRAVELS = ["cross", "march"], DROPS = ["fall", "drip", "rise"];
    // where a part's canvas goes on a screen of w x h (null: none of it, wherever it moves to, is ever on this screen)
    function place(part, w: number, h: number) {
        const s = Math.max(w / W, h / H), ox = (w - W * s) * FOCUS, oy = (h - H * s) / 2, b = partBox(part);
        const left = ox + b.x * s, top = oy + b.y * s, width = b.w * s, height = b.h * s, a = Math.abs(part.a || 0) * s;
        const spread = TURNS.includes(part.move) ? Math.max(width, height) * 0.3 : 0;
        const across = TRAVELS.includes(part.move) ? a : spread, down = DROPS.includes(part.move) ? a : spread;
        if (left > w + across || left + width < -across || top > h + down || top + height < -down) return null;
        return { s, left, top, width, height };
    }
    function style(canvas: HTMLCanvasElement, part, at) {
        const set = (name: string, value: string) => canvas.style.setProperty(name, value);
        Object.assign(canvas.style, { left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, height: `${at.height}px`,
            transformOrigin: `${-part.box[0] * at.s}px ${-part.box[1] * at.s}px` });
        set("--t", `${Math.abs(part.t)}s`);
        set("--dl", `${part.delay || 0}s`);
        set("--a", TURNS.includes(part.move) ? `${part.a}deg` : `${(part.a || 0) * at.s}px`);
    }
    // a painting as a picture the browser can draw (kept: the intro and a repaint ask again)
    const urls = new Map();
    function url(world: string, layer = "back", box) {
        const key = world + "|" + layer + "|" + (box ? Object.values(box).join(",") : "");
        let u = urls.get(key);
        if (u) return u;
        const text = svg(world, layer, box);
        if (!text) return null;
        u = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
        urls.set(key, u);
        while (urls.size > 60) { const [old, gone] = urls.entries().next().value; urls.delete(old); URL.revokeObjectURL(gone); }
        return u;
    }
    function paint(canvas: HTMLCanvasElement, world: string, layer, box) {
        const img = new Image();
        img.src = url(world, layer, box);
        return img.decode().then(() => {
            if (!canvas.isConnected) return;
            canvas.width = box.pw;
            canvas.height = box.ph;
            canvas.getContext("2d").drawImage(img, 0, 0, box.pw, box.ph);
        });
    }
    // a lair's canvases, in a new element
    function build(world: string) {
        const lair = lairs[world];
        const host = document.createElement("div");
        host.className = "ba-lair";
        host.dataset.world = world;
        const back = document.createElement("canvas");
        back.className = "ba-back";
        host.appendChild(back);
        lair.parts.forEach((part, i) => {
            const c = document.createElement("canvas");
            c.dataset.part = i;
            c.className = `ba-part m-${part.move}` + (part.t < 0 ? " m-back" : "") + (part.across ? " m-across" : "");
            host.appendChild(c);
        });
        return host;
    }
    // paints a built lair for a space of w x h
    function lay(host: HTMLDivElement, world: string, w: number, h: number) {
        const lair = lairs[world], lite = typeof U !== "undefined" && U.motion() === "lite";
        const ratio = Math.min(lite ? 1 : 1.25, devicePixelRatio || 1);
        const back = host.querySelector(".ba-back");
        Object.assign(back.style, { left: "0px", top: "0px", width: `${w}px`, height: `${h}px` });         // (a canvas isn't sized by inset)
        const jobs = [paint(back, world, "back", view(w, h, 0, ratio))];
        for (const c of host.querySelectorAll("canvas[data-part]")) {
            const i = Number(c.dataset.part), part = lair.parts[i], at = place(part, w, h);
            c.hidden = !at;                                         // (off this screen: no canvas, no animation)
            if (!at) continue;
            style(c, part, at);
            const sharp = Math.min(ratio, 1) * (part.soft ? 0.5 : 1);
            jobs.push(paint(c, world, i, { ...partBox(part), pw: Math.max(1, Math.round(at.width * sharp)), ph: Math.max(1, Math.round(at.height * sharp)) }));
        }
        return Promise.all(jobs);
    }
    // a lair in an element of its own, sized to it (the gallery)
    function hang(host, world: string) {
        if (!lairs[world]) return Promise.resolve(null);
        const el = build(world);
        host.append(el);
        return lay(el, world, host.clientWidth, host.clientHeight).then(() => { el.classList.add("ready"); return el; });
    }
    let up = null;                                                  // { host, world, size }
    function draw() {
        if (!up || !up.host.isConnected || up.host.classList.contains("gone")) return;
        const w = innerWidth, h = innerHeight, size = `${w}x${h}@${devicePixelRatio || 1}${U.motion()}`;
        if (up.size === size) return;
        up.size = size;
        const mine = up;
        lay(up.host, up.world, w, h).then(() => {
            if (up !== mine) return;
            mine.host.classList.add("ready");
            document.documentElement.classList.add("lair-up");      // (the world's own scene behind can rest now)
        }).catch(err => { mine.size = ""; console.error("lair", err); });
    }
    // puts a world's lair into the arena, under its weather and chaos
    function mount(arena, world: string) {
        const old = arena.querySelector(".ba-lair");
        if (old && old.dataset.world === world) { draw(); return old; }
        if (old) old.remove();
        document.documentElement.classList.remove("lair-up");
        up = null;
        if (!lairs[world]) return null;
        const host = build(world);
        arena.insertBefore(host, arena.firstChild);
        up = { host, world, size: "" };
        draw();
        return host;
    }
    // the boss is beaten: its lair falls away and the world's own scene is there again; a new fight puts it back
    function free() {
        if (!up) return;
        up.host.classList.add("gone");
        document.documentElement.classList.remove("lair-up");
    }
    function restore() {
        if (!up || !up.host.classList.contains("gone")) return;
        up.host.classList.remove("gone");
        if (up.host.classList.contains("ready")) document.documentElement.classList.add("lair-up");
        else draw();
    }
    if (typeof addEventListener === "function") {
        let wait: any = 0;
        addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { if (up && up.host.offsetParent !== null) draw(); }, 250); });
    }

    const parts = (world) => (lairs[world] ? lairs[world].parts : []);
    return { W, H, register, has, parts, svg, url, mount, hang, draw, free, restore, view, place, get worlds() { return Object.keys(lairs); } };
})();

// ---------------------------------------------------------------------------------------------
// Parts many lairs share
// ---------------------------------------------------------------------------------------------
// a light that breathes
export const lairFlicker = (x: number, y: number, rr: number, color: string, a: number, t: number, delay = 0) => ({ move: "flicker", at: [x, y], box: [-rr, -rr, rr, rr], t, delay, soft: true, paint: k => k.glow(0, 0, rr, color, a) });
// sparkles catching the light, about their middle
export const lairTwinkle = (points: number[][], t: number, delay: number) => {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
    return { move: "twinkle", at: [x, y], box: [Math.min(...xs) - x - 22, Math.min(...ys) - y - 22, Math.max(...xs) - x + 22, Math.max(...ys) - y + 22], t, delay,
        paint: k => points.forEach(([px, py]) => k.glint(px - x, py - y, k.r(10, 19), "#fff")) };
};
