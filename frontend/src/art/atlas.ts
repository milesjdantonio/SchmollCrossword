// The Atlas's sea: the whole campaign as an archipelago on a tilted sea, drawn on ONE canvas.
//
// Each island is drawn from a few flat pictures (its boss, its scenery, your hero, a gate) that are turned into
// bitmaps once and cached at a handful of sizes, plus shapes drawn straight onto the canvas (the island's slab, the
// sea, the road, the page's light). Nothing here is a 3D DOM layer, so moving the camera costs one canvas redraw.
// campaign.js decides what is on the sea (AtlasView.create) and what happens when an island is picked.
//
//   const v = AtlasView.create(host, { width, height, islands, road, branches, insets, onPick, onTravel })
//   (locked: true opens a painted map fully zoomed out; the wheel and a drag scroll it, Ctrl and the wheel, a pinch or +/- zoom it, and a pin marks where you are)
//   v.look(x, y, z)       glide the camera to a point of the sea (z: zoom)
//   v.focus(i)            outline island i (its map index)
//   v.fit()               as far out as it goes: the whole journey (a painted map: as much as fills the view)
//   v.zoomBy(k)           zoom in (k > 1) or out around the middle of the view
//   v.reveal(i)           scroll just far enough that island i is comfortably in view
//   v.locate()            scroll to where you are and light it up, so there's no missing it
//   v.dive(x, y, z)       fly down toward a point (past any lock on the zoom): the way into an island
//   v.cam                 { x, y, z, tx, ty, tz }: where the camera is and where it's heading
//   v.destroy()           stop drawing and let go of everything
//   AtlasView.warm(list)  make pictures ahead of time ([{ key, svg, px, look }]), so the Atlas opens without waiting
//
// The sea is a plane of width x height units. The camera looks at the point (x, y) of it, zoomed by z; the plane is
// tilted away by TILT degrees and seen with a perspective of PERSP pixels, like CSS's rotateX + perspective.
export const AtlasView = (() => {
    const TILT = 54 * Math.PI / 180, COS = Math.cos(TILT), SIN = Math.sin(TILT), PERSP = 2600;
    const ZMAX = 2.3;
    const SIZES = [48, 96, 160, 256, 400, 640];          // the widths (in device pixels) a picture is cached at
    const FOG_PUFFS = [[-70, -50, 120], [60, -80, 110], [0, 10, 130], [-50, 60, 95], [70, 40, 100]];

    // ---- colours ----
    const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return h.length === 4 ? [((n >> 8) & 15) * 17, ((n >> 4) & 15) * 17, (n & 15) * 17] : [n >> 16, (n >> 8) & 255, n & 255]; };
    const css = (c: number[], a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
    const mix = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const dull = (c: number[]) => { const g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return mix(c, [g, g, g], 0.9).map(v => v * 0.55); };
    const WHITE = [255, 255, 255], NIGHT = hex("#170d24");

    // ---- the pictures: an SVG string turned into a bitmap, cached per (key, size, look) ----
    // look: "" as drawn, "shadow" (a dark silhouette with a faint rim, for a boss you haven't reached), "faded" (less
    // colour, for a boss you've beaten)
    const cache = new Map(), loading = new Map();
    let onReady = null;                                   // the open view's redraw, called when a picture arrives
    let calm = true;                                      // the camera is still: new sizes may be made
    function aspectOf(svg: string) {
        const m = /viewBox="([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)"/.exec(svg);
        return m ? +m[4] / +m[3] : 1;
    }
    function source(key, svg: string) {
        if (loading.has(key)) return loading.get(key);
        const img = new Image();
        const text = svg.includes("xmlns=") ? svg : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
        const p = new Promise(resolve => { img.onload = () => resolve(img); img.onerror = () => resolve(null); });
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(text);
        const entry = { p, img, aspect: aspectOf(svg), ok: false };
        p.then(i => { entry.ok = !!i; });
        loading.set(key, entry);
        return entry;
    }
    // (drawn on an OffscreenCanvas and kept as an ImageBitmap where the browser has them: a bitmap stays on the GPU,
    // while a canvas used as a picture is sent there again every frame)
    function render(src, w: number, look) {
        const h = Math.max(1, Math.round(w * src.aspect));
        const off = typeof OffscreenCanvas === "function";
        const c = off ? new OffscreenCanvas(w, h) : document.createElement("canvas");
        if (!off) { c.width = w; c.height = h; }
        const g = c.getContext("2d") as any;
        if (look === "faded" && "filter" in g) g.filter = "saturate(.5)";
        g.drawImage(src.img, 0, 0, w, h);
        if (look === "shadow") {
            g.filter = "none";
            g.globalCompositeOperation = "source-atop";
            g.fillStyle = "#120a1e";
            g.fillRect(0, 0, w, h);
        }
        return off && (c as any).transferToImageBitmap ? (c as any).transferToImageBitmap() : c;
    }
    // Turning a picture into a bitmap takes a few milliseconds (a boss at its biggest, tens), so it's never done while
    // a frame is being drawn: it goes in a queue, and the queue is worked through a few milliseconds a frame. Until
    // then the nearest size already made stands in.
    const jobs = [], queued = new Set();
    let pumping = 0;
    function enqueue(id: string, key: string, svg: string, size: number, look: string) {
        if (queued.has(id)) return;
        queued.add(id);
        jobs.push({ id, key, svg, size, look });
        if (!pumping) pumping = requestAnimationFrame(work);
    }
    function work() {
        pumping = 0;
        const t0 = performance.now();
        let made = 0;
        while (jobs.length && (made === 0 || performance.now() - t0 < 6)) {
            const j = jobs.shift(), src = source(j.key, j.svg);
            if (!src.ok) {
                queued.delete(j.id);
                src.p.then(ok => { if (ok) enqueue(j.id, j.key, j.svg, j.size, j.look); });
                continue;
            }
            cache.set(j.id, render(src, j.size, j.look));
            queued.delete(j.id);
            made++;
        }
        if (made && onReady) onReady();
        if (jobs.length) pumping = requestAnimationFrame(work);
    }
    // the cached bitmap for a picture at (at least) px device pixels wide, or the nearest one already made
    function picture(key: string, svg: string, px: number, look = "") {
        const size = SIZES.find(s => s >= px) || SIZES[SIZES.length - 1];
        const id = key + "|" + look + "|" + size;
        const hit = cache.get(id);
        if (hit) return hit;
        let best = null;
        for (const s of SIZES) { const c = cache.get(key + "|" + look + "|" + s); if (c && (!best || Math.abs(s - size) < Math.abs(best.width - size))) best = c; }
        // (while the camera moves, the nearest size stands in: making new ones mid-zoom is what made zooming stutter)
        if (!best || calm) enqueue(id, key, svg, size, look);
        return best;
    }
    // make pictures ahead of time, when the browser has nothing else to do: [{ key, svg, px, look }]
    // (a couple of pictures start loading per quiet moment: each one is a small SVG document the browser has to read)
    function warm(list) {
        const idle = window.requestIdleCallback || (fn => setTimeout(() => fn({ timeRemaining: () => 8 } as any), 120));
        let waiting = 0;
        const next = deadline => {
            let started = 0;
            for (let n = list.length; n > 0 && list.length && deadline.timeRemaining() > 4; n--) {
                const w = list.shift(), size = SIZES.find(s => s >= w.px) || SIZES[SIZES.length - 1], id = w.key + "|" + (w.look || "") + "|" + size;
                if (cache.has(id)) continue;
                const fresh = !loading.has(w.key), src = source(w.key, w.svg);
                if (src.ok) { cache.set(id, render(src, size, w.look || "")); continue; }
                list.push(w);
                if (fresh) {
                    waiting++;
                    src.p.then(() => { waiting--; });
                    if (++started >= 2) break;
                }
            }
            if (list.length) idle(next);
        };
        idle(next);
    }
    function create(host, opts) {
        const { width: W, height: H } = opts;
        // (a flat Atlas is a map seen from straight above: its painted land, opts.terrain, lies under the locations)
        const flat = !!opts.flat, locked = flat && !!opts.locked, tilt = (flat ? 0 : 54) * Math.PI / 180, COS = Math.cos(tilt), SIN = Math.sin(tilt);
        const canvas = document.createElement("canvas"), dyn = canvas.getContext("2d") as any;
        let g = dyn, baseDraw = false;                      // (g: the canvas being drawn on; the base's while the base is painted)
        const baseCanvas = flat ? document.createElement("canvas") : null, baseG = baseCanvas ? baseCanvas.getContext("2d") as any : null;
        canvas.className = "at-canvas";
        const tags = document.createElement("div");
        tags.className = "at-tags";
        // The page's Zoom setting scales everything under #app, but the map works in screen pixels (the size of its host,
        // where a pointer is, the plates): the host undoes the page's zoom for itself, so every size it measures is true.
        const unzoom = () => { const want = U.zoom() === 1 ? "" : String(1 / U.zoom()); if (host.style.zoom !== want) host.style.zoom = want; const right = U.zoom() === 1 ? "" : `calc(var(--book) * ${U.zoom()})`; if (host.style.right !== right) host.style.right = right; };
        unzoom();
        if (baseCanvas) { baseCanvas.className = "at-base"; host.append(baseCanvas); }
        host.append(canvas, tags);
        const cam = { x: W / 2, y: H / 2, z: 1, tx: W / 2, ty: H / 2, tz: 1 };
        let vw = 1, vh = 1, dpr = 1, stopFrame = null, alive = true, focusI = -1, hoverI = -1, born = performance.now();
        const islands = opts.islands.map((d, n) => {
            const hillRGB = hex(d.hill), groundRGB = hex(d.ground);
            const things = [];
            for (const p of d.props || []) things.push({ y: p.oy, type: "prop", value: p });
            if (d.boss) things.push({ y: -40, type: "boss" });
            if (d.gate) things.push({ y: -10, type: "gate" });
            if (d.hero) things.push({ y: 60, type: "hero" });
            things.sort((a, b) => a.y - b.y);
            return {
                ...d, n, hover: 0, outline: blob(d.seed ?? n, d.rock ? 0.06 : 0.1),
                hillRGB, groundRGB, hillDull: dull(hillRGB), groundDull: dull(groundRGB),
                pathRGB: d.path ? hex(d.path) : null, things
            };
        });
        // The islands never change their sea-coordinate order; don't allocate and sort on every paint or pointer event.
        const drawOrder = islands.slice().sort((a, b) => a.y - b.y);
        const hitOrder = islands.slice().sort((a, b) => b.y - a.y);

        // ---- the camera ----
        // the middle of the view (where the camera's point is drawn) and the point the sea vanishes toward
        function frame() {
            const ins = opts.insets ? opts.insets() : { right: 0, bottom: 0 };
            const cx = (vw - ins.right) / 2, cy = flat ? (vh - ins.bottom) / 2 : ins.bottom ? (vh - ins.bottom) * 0.62 : vh * 0.6;
            return { cx, cy, ox: cx, oy: cy - vh * 0.42 };
        }
        let F = { cx: 0, cy: 0, ox: 0, oy: 0 };
        // a point of the sea (and a height above it, in sea units) on the screen, and how much it's scaled there
        function project(px: number, py: number, h = 0, c = cam) {
            const dx = (px - c.x) * c.z, dy = (py - c.y) * c.z;
            const den = PERSP - dy * SIN;
            if (den < 80) return null;                        // behind the viewer
            const f = PERSP / den, s = c.z * f;
            return { x: F.ox + (F.cx + dx - F.ox) * f, y: F.oy + (F.cy + dy * COS - F.oy) * f - h * s, s };
        }
        // the point of the sea under a point of the screen (relative to the camera's point, in sea units x zoom)
        function unproject(sx: number, sy: number) {
            const A = sy - F.oy, B = F.cy - F.oy;
            const den = COS * PERSP + A * SIN;
            if (den <= 1) return null;
            const dy = (A - B) * PERSP / den, f = PERSP / (PERSP - dy * SIN);
            return { dx: (sx - F.ox) / f - (F.cx - F.ox), dy };
        }
        // A painted map fills the view at every zoom: it can't be zoomed out past covering it, or dragged past its edges.
        // (It stays sharp up to about 1 pixel a unit; a very wide screen needs a little more room to zoom than that.)
        const maxZ = () => (flat ? Math.max(0.9, fitZ() * 1.6) : ZMAX);
        const within = (v: number, view: number, size: number, z: number) => (view / z >= size ? size / 2 : Math.min(size - view / 2 / z, Math.max(view / 2 / z, v)));
        const clampCam = () => {
            cam.tz = Math.min(maxZ(), Math.max(flat ? fitZ() : fitZ() * 0.9, cam.tz));
            if (flat) { cam.tx = within(cam.tx, vw, W, cam.tz); cam.ty = within(cam.ty, vh, H, cam.tz); return; }
            cam.tx = Math.min(W - 100, Math.max(100, cam.tx));
            cam.ty = Math.min(H - 100, Math.max(100, cam.ty));
        };
        // (the camera on its way somewhere is held to the same edges as where it's going)
        const hold = () => { if (!flat) return; cam.z = Math.max(fitZ(), cam.z); cam.x = within(cam.x, vw, W, cam.z); cam.y = within(cam.y, vh, H, cam.z); };
        function look(x: number, y: number, z = cam.tz) { cam.tx = x; cam.ty = y; cam.tz = z; clampCam(); wake(); }
        // (the dive into an island goes closer than a locked zoom allows)
        function dive(x: number, y: number, z) { calmDown(); cam.tx = x; cam.ty = y; cam.tz = z; wake(); }
        const find = (i: number) => islands.find(d => d.i === i && !d.rock);
        function reveal(i: number) {
            const d = find(i);
            if (!d) return;
            const p = project(d.x, d.y), ins = opts.insets ? opts.insets() : { right: 0, bottom: 0 }, w = vw - ins.right, h = vh - ins.bottom;
            if (p && p.x > w * 0.14 && p.x < w * 0.86 && p.y > h * 0.22 && p.y < h * 0.8) return;
            calmDown(); look(d.x, d.y - 60);
        }
        // the zoom (with the camera on the middle of the islands) that keeps every island in view
        let fitCache = null;
        function fitZ() {
            if (flat) return Math.max(vw / W, vh / H);
            if (fitCache && fitCache.w === vw && fitCache.h === vh) return fitCache.z;
            const ins = opts.insets ? opts.insets() : { right: 0, bottom: 0 }, mid = middle();
            let lo = 0.05, hi = 2;
            for (let k = 0; k < 22; k++) {
                const z = (lo + hi) / 2, c: any = { x: mid[0], y: mid[1], z };
                const fits = islands.every(d => {
                    const top = project(d.x, d.y, 260, c), bot = project(d.x, d.y + 200, 0, c);
                    return top && bot && top.y > 90 && bot.y < vh - ins.bottom - (ins.bottom ? 20 : 80) && project(d.x - 230, d.y, 0, c).x > 20 && project(d.x + 230, d.y, 0, c).x < vw - ins.right - 20;
                });
                if (fits) lo = z; else hi = z;
            }
            fitCache = { w: vw, h: vh, z: lo };
            return lo;
        }
        function middle() {
            const xs = islands.map(d => d.x), ys = islands.map(d => d.y);
            return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2 + 60];
        }
        function fit() { const [x, y] = middle(); look(x, y, fitZ()); }
        // zoom by k keeping the point of the sea under (sx, sy) where it is (the middle of the view if not given)
        // (a painted map that has been zoomed keeps its zoom when the window changes; one at its widest view refits)
        let zoomed = false;
        function zoomBy(k: number, sx = F.cx, sy = F.cy) {
            const u = unproject(sx, sy), z0 = cam.tz;
            cam.tz = z0 * k;
            clampCam();
            if (u) { cam.tx += u.dx / z0 - u.dx / cam.tz; cam.ty += u.dy / z0 - u.dy / cam.tz; }
            clampCam();
            zoomed = cam.tz > fitZ() * 1.01;
            wake();
        }

        // ---- drawing ----
        // an island's outline: a slightly lumpy oval (the same for an island every time)
        function blob(seed: number, wob: number) {
            let s = (seed * 9301 + 49297) % 233280;
            const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
            const a = r() * 6.28, b = r() * 6.28, out = [];
            for (let k = 0; k < 40; k++) { const t = k / 40 * Math.PI * 2; out.push([Math.cos(t), Math.sin(t), 1 + wob * (Math.sin(t * 2 + a) * 0.6 + Math.sin(t * 3 + b) * 0.4)]); }
            return out;
        }
        // trace an island's outline at (px, py) on the sea, rx by ry units, dropped by `down` units below the top
        function trace(d, rx: number, ry: number, down = 0) {
            g.beginPath();
            let any = false;
            for (const [cx, cy, k] of d.outline) {
                const p = project(d.x + cx * rx * k, d.y + cy * ry * k, -down);
                if (!p) continue;
                any ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
                any = true;
            }
            g.closePath();
            return any;
        }
        function ellipseAt(px, py: number, rx: number, ry: number, h = 0) {
            const c = project(px, py, h), a = project(px + rx, py, h), b = project(px, py - ry, h), e = project(px, py + ry, h);
            if (!c || !a || !b || !e) return null;
            return { x: c.x, y: (b.y + e.y) / 2, rx: Math.abs(a.x - c.x), ry: Math.abs(e.y - b.y) / 2, s: c.s };
        }
        function radial(e, stops, alpha = 1) {
            if (!e || e.rx < 1) return;
            g.save();
            g.globalAlpha = alpha;
            g.translate(e.x, e.y);
            g.scale(1, e.ry / e.rx);
            const gr = g.createRadialGradient(0, 0, 0, 0, 0, e.rx);
            stops.forEach(([o, c]) => gr.addColorStop(o, c));
            g.fillStyle = gr;
            g.beginPath(); g.arc(0, 0, e.rx, 0, Math.PI * 2); g.fill();
            g.restore();
        }
        // a picture standing on the sea at (px, py), w units wide, its feet on the spot
        function stand(key: string, svg: string, px: number, py: number, w: number, look = "", scale = 1, shadow = true) {
            const p = project(px, py);
            if (!p) return;
            const ww = w * p.s * scale;
            if (ww < 2 || p.x < -ww || p.x > vw + ww || p.y < -ww * 2 || p.y > vh + ww) return;
            if (shadow) {
                g.fillStyle = "rgba(10, 4, 24, .2)";
                g.beginPath(); g.ellipse(p.x, p.y, ww * 0.3, ww * 0.3 * COS * 0.45, 0, 0, Math.PI * 2); g.fill();
            }
            const pic = picture(key, svg, ww * dpr, look);
            if (!pic) return;
            const hh = ww * pic.height / pic.width;
            g.drawImage(pic, p.x - ww / 2, p.y - hh, ww, hh);
            return { x: p.x - ww / 2, y: p.y - hh, w: ww, h: hh };
        }

        function drawSea(t: number) {
            g.clearRect(0, 0, vw, vh);
            if (flat) {
                const a = project(0, 0), b = project(W, H), tex = opts.terrain && opts.terrain();
                if (a && b) { if (tex) g.drawImage(tex, a.x, a.y, b.x - a.x, b.y - a.y); else { g.fillStyle = "#3f7d9a"; g.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); } }
                return;
            }
            // a soft purple pool of light on the water, and rings on it
            // (the pool of light under it all is the .at-scene background: a full-screen gradient here cost too much
            // on high-density screens)
            const cx = W / 2, cy = H * 0.62, R = Math.max(W, H) * 0.78;
            g.strokeStyle = "rgba(255, 255, 255, .055)";
            g.lineWidth = Math.max(1, 3 * cam.z);
            for (let r = 120 + (t / 90) % 120; r < R; r += 120) {
                g.beginPath();
                let on = false;
                for (let k = 0; k <= 64; k++) {
                    const a = k / 64 * Math.PI * 2, p = project(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
                    if (!p) { on = false; continue; }
                    on ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
                    on = true;
                }
                g.stroke();
            }
        }
        function line(pts, width: number, color: string, dash?: number[]) {
            g.beginPath();
            let on = false;
            for (const [x, y] of pts) { const p = project(x, y); if (!p) { on = false; continue; } on ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); on = true; }
            g.lineWidth = width; g.strokeStyle = color; g.setLineDash(dash || []);
            g.stroke();
        }
        function drawRoad(t: number) {
            const road = opts.road;
            if (!road) return;
            const k = Math.max(0.35, Math.min(1.3, cam.z));
            g.lineCap = "round"; g.lineJoin = "round";
            if (flat) {                                   // a map's trail: ink dashes, the way you've come in red
                line(road.all, 14 * k, "rgba(255, 246, 220, .55)");
                line(road.all, 6 * k, "#5a3e22", [12 * k, 12 * k]);
                if (road.done.length > 1) { line(road.done, 16 * k, "rgba(255, 246, 220, .7)"); line(road.done, 9 * k, "#c8321f", [16 * k, 10 * k]); }
                for (const b of opts.branches || []) line(b, 6 * k, "#7a4ac8", [6 * k, 12 * k]);
                g.setLineDash([]);
                return;
            }
            line(road.all, 44 * k, "rgba(20, 10, 40, .45)");
            line(road.all, 8 * k, "rgba(255, 255, 255, .34)", [2 * k, 26 * k]);
            if (road.done.length > 1) {
                line(road.done, 30 * k, "rgba(242, 193, 74, .25)");
                line(road.done, 16 * k, "#f2c14a");
            }
            for (const b of opts.branches || []) { line(b, 14 * k, "rgba(201, 166, 255, .25)"); line(b, 8 * k, "#c9a6ff", [3 * k, 20 * k]); }
            g.setLineDash([]);
        }
        function drawIsland(d, t: number) {
            const age = (t - born - (d.n * 40 + 100)) / 700;
            if (age <= 0 && !still()) return;
            const rise = still() ? 1 : Math.min(1, age), e = 1 - Math.pow(1 - rise, 3);
            g.save();
            g.globalAlpha = e;
            g.translate(0, (1 - e) * 60 * cam.z);
            if (flat) { drawPlace(d, t); g.restore(); return; }
            const RX = d.rock ? 90 : d.small ? 125 : 190, RY = d.rock ? 76 : d.small ? 105 : 160;
            const hill = d.hillRGB, ground = d.groundRGB, shut = !d.open && !d.rock;
            const h2 = shut ? d.hillDull : hill, g2 = shut ? d.groundDull : ground;
            // its glow on the water
            if (!shut) radial(ellipseAt(d.x, d.y, RX * 1.8, RY * 1.8, -70), [[0, css(mix(ground, [0, 0, 0], 0), 0.35)], [1, css(ground, 0)]]);
            if (d.n === focusI) radial(ellipseAt(d.x, d.y, RX * 1.45, RY * 1.45), [[0.55, "rgba(255, 236, 170, .55)"], [1, "rgba(255, 236, 170, 0)"]]);
            // its side, layer by layer from the bottom up, then its top
            for (let n = d.rock ? 3 : 5; n >= 1; n--) {
                if (!trace(d, RX, RY, n * 11)) continue;
                g.fillStyle = css(mix(h2, NIGHT, n * 0.09));
                g.fill();
            }
            const top = ellipseAt(d.x, d.y, RX, RY);
            if (top && trace(d, RX, RY)) {
                // (the path is already placed; the gradient is set out in a squashed space so it's an oval)
                g.save();
                g.translate(top.x, top.y - top.ry * 0.2);
                g.scale(1, top.ry / top.rx);
                const gr = g.createRadialGradient(0, 0, 0, 0, 0, top.rx * 1.15);
                gr.addColorStop(0, css(mix(g2, WHITE, 0.24)));
                gr.addColorStop(0.55, css(g2));
                gr.addColorStop(1, css(mix(g2, h2, 0.45)));
                g.fillStyle = gr;
                g.fill();
                g.restore();
                g.lineWidth = Math.max(1, 6 * top.s);
                g.strokeStyle = d.n === focusI ? "#fff" : css(mix(h2, WHITE, 0.3));
                g.stroke();
                if (d.n === focusI) { g.lineWidth = Math.max(1.5, 10 * top.s); g.strokeStyle = "rgba(255, 255, 255, .5)"; trace(d, RX * 1.06, RY * 1.06); g.stroke(); }
            }
            // a bit of road across its top
            if (!d.rock) line([[d.x - 106, d.y + 22], [d.x - 10, d.y + 14], [d.x + 91, d.y - 6]], Math.max(1, 12 * (top ? top.s : 1)), css(d.pathRGB, shut ? 0.35 : 0.9));
            // where you are: a ring that keeps spreading
            if (d.here && top) {
                const k = still() ? 0.5 : ((t / 2000) % 1);
                g.lineWidth = Math.max(1.5, 8 * top.s * (1 - k * 0.6));
                g.strokeStyle = `rgba(255, 255, 255, ${(1 - k) * 0.85})`;
                g.beginPath(); g.ellipse(top.x, top.y, top.rx * (1.1 + k * 0.25), top.ry * (1.1 + k * 0.25), 0, 0, Math.PI * 2); g.stroke();
            }
            // mist over a world you haven't reached
            if (shut) {
                const drift = still() ? 0 : Math.sin(t / 7000 * Math.PI) * 40;
                radial(ellipseAt(d.x + drift, d.y - Math.abs(drift) * 0.35, 260, 200, 26), [[0, "rgba(220, 215, 240, .5)"], [1, "rgba(220, 215, 240, 0)"]], 0.9);
            }
            // what stands on it, back to front: scenery behind the boss, the boss (and its page), the rest, the hero
            for (const thing of d.things) {
                if (thing.type === "prop") {
                    const p = thing.value;
                    stand(p.key, p.svg, d.x + p.ox, d.y + p.oy, 74 * p.k);
                } else if (thing.type === "boss") drawBoss(d, t);
                else if (thing.type === "gate") d.box = stand(d.gateKey, d.gate, d.x, d.y - 10, 110, "", 1 + d.hover * 0.1, false);
                else if (thing.type === "hero") stand(d.heroKey, d.hero, d.x - 130, d.y + 60, 100);
            }
            g.restore();
        }
        function placeMarker(c: any, r: number, shut: boolean, ground: number[]) {
            const s = c.s;
            g.lineWidth = Math.max(1, 4 * s); g.strokeStyle = "#4a3826"; g.fillStyle = css(mix(ground, WHITE, 0.35), shut ? 0.5 : 0.85);
            g.beginPath(); g.ellipse(c.x, c.y, r * s, r * 0.55 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke();
            g.setLineDash([6 * s, 6 * s]); g.beginPath(); g.ellipse(c.x, c.y, r * 0.78 * s, r * 0.42 * s, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
        }
        // a place on the map: a marker under it, a ring where you are, fog over somewhere not reached yet
        function drawPlace(d, t: number) {
            const shut = !d.open && !d.rock, r = d.rock ? 46 : d.small ? 60 : 80, c = project(d.x, d.y);
            if (!c) return;
            const s = c.s, ground = d.groundRGB;
            if (baseDraw) {                                // (the still part: its glow and marker, on the base canvas)
                radial({ x: c.x, y: c.y, rx: r * 1.9 * s, ry: r * 1.9 * s }, [[0, css(ground, shut ? 0.15 : 0.55)], [1, css(ground, 0)]]);
                if (!d.gold) placeMarker(c, r, shut, ground);
                return;
            }
            // a world with a secret still to find: its country glows gold, a solid gold ring round its base with a bright
            // shine sweeping round it, sparkles circling, and a ring that keeps spreading out
            if (d.gold) {
                const pulse = still() ? 0.85 : 0.8 + Math.sin(t / 500 + d.n) * 0.2, spin = still() ? 0 : t / 900;
                radial({ x: c.x, y: c.y - 40 * s, rx: 320 * s, ry: 280 * s }, [[0, `rgba(255, 214, 90, ${0.65 * pulse})`], [0.5, `rgba(255, 190, 60, ${0.35 * pulse})`], [1, "rgba(255, 190, 60, 0)"]]);
                g.save(); g.translate(c.x, c.y); g.scale(1, 0.55);
                const R1 = r * 1.4 * s;
                const fill = g.createRadialGradient(0, 0, 0, 0, 0, R1);
                fill.addColorStop(0, "rgba(255, 236, 160, .75)"); fill.addColorStop(0.75, "rgba(255, 200, 70, .6)"); fill.addColorStop(1, "rgba(220, 150, 30, .85)");
                g.fillStyle = fill; g.beginPath(); g.arc(0, 0, R1, 0, Math.PI * 2); g.fill();
                g.lineWidth = Math.max(3, 14 * s); g.strokeStyle = "#e0a52a"; g.stroke();
                g.lineWidth = Math.max(2, 7 * s); g.strokeStyle = "#ffd65a"; g.stroke();
                g.lineWidth = Math.max(2, 9 * s); g.strokeStyle = "rgba(255, 252, 230, .95)"; g.lineCap = "round";
                g.beginPath(); g.arc(0, 0, R1, spin, spin + 1.1); g.stroke();
                g.beginPath(); g.arc(0, 0, R1, spin + Math.PI, spin + Math.PI + 0.6); g.stroke();
                const k = still() ? 0.5 : ((t / 1600 + d.n * 0.3) % 1);
                g.lineWidth = Math.max(1.5, 8 * s * (1 - k)); g.strokeStyle = `rgba(255, 214, 90, ${(1 - k) * 0.9})`;
                g.beginPath(); g.arc(0, 0, R1 * (1.05 + k * 0.7), 0, Math.PI * 2); g.stroke();
                g.restore();
                for (let q = 0; q < 4; q++) {                                     // sparkles circling the ring
                    const a = -spin * 1.3 + q * Math.PI / 2, sx = c.x + Math.cos(a) * R1 * 1.12, sy = c.y + Math.sin(a) * R1 * 1.12 * 0.55, sr = Math.max(3, 14 * s) * (0.7 + 0.3 * Math.sin(t / 200 + q));
                    radial({ x: sx, y: sy, rx: sr * 2, ry: sr * 2 }, [[0, "rgba(255, 246, 200, .9)"], [1, "rgba(255, 220, 110, 0)"]]);
                    g.fillStyle = "#fffbe8"; g.beginPath(); g.moveTo(sx, sy - sr); g.lineTo(sx + sr * 0.3, sy); g.lineTo(sx, sy + sr); g.lineTo(sx - sr * 0.3, sy); g.closePath(); g.fill();
                    g.beginPath(); g.moveTo(sx - sr, sy); g.lineTo(sx, sy - sr * 0.3); g.lineTo(sx + sr, sy); g.lineTo(sx, sy + sr * 0.3); g.closePath(); g.fill();
                }
            }
            if (d.gold) placeMarker(c, r, shut, ground);        // (over the gold; the others are on the base)
            if (d.n === focusI) { g.lineWidth = Math.max(2, 8 * s); g.strokeStyle = "rgba(255, 246, 200, .9)"; g.beginPath(); g.ellipse(c.x, c.y, r * 1.2 * s, r * 0.68 * s, 0, 0, Math.PI * 2); g.stroke(); }
            if (d.here) {
                const k = still() ? 0.5 : ((t / 2000) % 1);
                g.lineWidth = Math.max(1.5, 7 * s * (1 - k * 0.6)); g.strokeStyle = `rgba(200, 50, 31, ${(1 - k) * 0.9})`;
                g.beginPath(); g.ellipse(c.x, c.y, r * (1.1 + k * 0.5) * s, r * (0.6 + k * 0.28) * s, 0, 0, Math.PI * 2); g.stroke();
            }
            if (d.surge) drawSurge(d, t, c, s, r);
            if (d.boss) drawBoss(d, t);
            if (d.gate) d.box = stand(d.gateKey, d.gate, d.x, d.y - 10, 110, "", 1 + d.hover * 0.1, false);
            if (d.hero && !locked) stand(d.heroKey, d.hero, d.x - 120, d.y + 50, 90);
            // fog over a land you haven't reached: soft cloud you can just see through
            if (shut) {
                const drift = still() ? 0 : Math.sin(t / 7000 * Math.PI + d.n) * 20;
                for (const [dx, dy, rr] of FOG_PUFFS)
                    radial({ x: c.x + (dx + drift) * s, y: c.y + (dy - 40) * s, rx: rr * s, ry: rr * 0.7 * s }, [[0, "rgba(246, 240, 226, .5)"], [1, "rgba(246, 240, 226, 0)"]]);
            }
        }
        // an overloading island: a pulsing red burn under it, current arcing off its rim, pixels breaking away
        const wobble = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
        function drawSurge(d, t: number, c, s: number, r: number) {
            const clock = still() ? 0 : t, step = Math.floor(clock / 110), pulse = 0.75 + Math.sin(clock / 260) * 0.25;
            radial({ x: c.x, y: c.y - 30 * s, rx: r * 3.1 * s, ry: r * 2.3 * s }, [[0, `rgba(255, 42, 77, ${0.46 * pulse})`], [1, "rgba(255, 42, 77, 0)"]]);
            g.save();
            g.lineJoin = "round";
            for (let k = 0; k < 4; k++) {
                const n = step * 7 + k * 13, a = wobble(n) * Math.PI * 2, far = r * (1.7 + wobble(n + 1) * 1.1);
                const from = [c.x + Math.cos(a) * r * s, c.y + Math.sin(a) * r * 0.55 * s], to = [c.x + Math.cos(a) * far * s, c.y + (Math.sin(a) * far * 0.6 - 60 * wobble(n + 2)) * s];
                g.beginPath(); g.moveTo(from[0], from[1]);
                for (let i = 1; i < 5; i++) g.lineTo(from[0] + (to[0] - from[0]) * i / 5 + (wobble(n + 3 + i) - 0.5) * 46 * s, from[1] + (to[1] - from[1]) * i / 5 + (wobble(n + 9 + i) - 0.5) * 46 * s);
                g.lineTo(to[0], to[1]);
                g.strokeStyle = k % 2 ? "rgba(35, 240, 255, .5)" : "rgba(246, 255, 58, .55)"; g.lineWidth = Math.max(2, 9 * s); g.stroke();
                g.strokeStyle = "#fff"; g.lineWidth = Math.max(1, 3 * s); g.stroke();
            }
            for (let k = 0; k < 9; k++) {
                const rise = still() ? wobble(k) : (clock / (1900 + k * 140) + wobble(k)) % 1, q = Math.max(2, (9 + wobble(k + 40) * 9) * s * (1 - rise));
                g.globalAlpha = 1 - rise;
                g.fillStyle = ["#ff2a4d", "#f6ff3a", "#23f0ff"][k % 3];
                g.fillRect(c.x + (wobble(k + 20) - 0.5) * r * 3.2 * s, c.y - rise * 230 * s, q, q);
            }
            g.restore();
        }
        function drawBoss(d, t: number) {
            const look = d.open ? (d.won ? "faded" : "") : "shadow";
            const box = stand("boss-" + d.world, d.boss, d.x, d.y - (d.small ? 26 : 40), d.small ? 118 : 170, look, 1 + d.hover * 0.1);
            d.box = box;
            if (!box || d.won) return;
            // the page it holds, and the beam of light rising from it
            const bob = still() ? 0 : Math.sin(t / 540 + d.n) * 0.06;
            const pw = box.w * 0.21, ph = pw * 1.28, px = box.x + box.w / 2, py = box.y - pw * 0.6 + bob * box.w * 0.4;
            const pulse = still() ? 0.75 : 0.6 + Math.sin(t / 540 + d.n) * 0.25;
            const beam = g.createLinearGradient(0, py, 0, py - box.w * 2.7);
            beam.addColorStop(0, `rgba(255, 228, 150, ${0.55 * pulse})`);
            beam.addColorStop(1, "rgba(255, 228, 150, 0)");
            g.fillStyle = beam;
            g.fillRect(px - pw * 0.65 * (0.7 + pulse * 0.3), py - box.w * 2.7, pw * 1.3 * (0.7 + pulse * 0.3), box.w * 2.7);
            radial({ x: px, y: py, rx: pw * 1.8, ry: pw * 1.8 }, [[0, `rgba(255, 221, 130, ${0.7 * pulse})`], [1, "rgba(255, 221, 130, 0)"]]);
            g.save();
            g.translate(px, py);
            g.rotate((still() ? 0 : Math.sin(t / 540 + d.n)) * 0.1);
            g.fillStyle = "#fbf1d3";
            g.fillRect(-pw / 2, -ph / 2, pw, ph);
            g.fillStyle = "#d9ae4a";
            g.fillRect(-pw / 2, -ph / 2, Math.max(1, pw * 0.1), ph);
            g.fillStyle = "rgba(160, 120, 50, .45)";
            for (let k = 0; k < 3; k++) g.fillRect(-pw * 0.25, -ph * 0.2 + k * ph * 0.18, pw * 0.55, Math.max(0.7, ph * 0.05));
            g.restore();
        }
        // the name plates: real buttons over the canvas, moved with their islands
        const plates = islands.map(d => {
            if (!d.label) return null;
            const b = document.createElement("button");
            b.type = "button";
            b.className = "at-label" + (d.rock ? " secret" : "") + (d.gold ? " gold" : "");
            if (d.label.world) { b.dataset.world = d.label.world; b.dataset.theme = d.label.theme; }
            b.setAttribute("aria-label", d.label.aria);
            const name = document.createElement("b"); name.textContent = d.label.name;
            const sub = document.createElement("small"); sub.append(...(d.label.sub || []));
            b.append(name, sub);
            b.addEventListener("click", e => { if (e.detail === 0) opts.onPick(d); });   // the keyboard (a pointer is handled below)
            b.addEventListener("focus", () => { if (d.n !== focusI && b.matches(":focus-visible")) opts.onPick(d, true); });
            tags.append(b);
            return { el: b, last: "" };
        });
        // (a plate behind the page of the atlas is hidden: it couldn't be pressed there)
        let tagsCamX = NaN, tagsCamY = NaN, tagsCamZ = NaN, tagsW = 0, tagsH = 0, tagsRight = NaN, tagsBottom = NaN;
        function placeTags() {
            const ins = opts.insets ? opts.insets() : { right: 0, bottom: 0 };
            if (cam.x === tagsCamX && cam.y === tagsCamY && cam.z === tagsCamZ && vw === tagsW && vh === tagsH && ins.right === tagsRight && ins.bottom === tagsBottom) return false;
            tagsCamX = cam.x; tagsCamY = cam.y; tagsCamZ = cam.z; tagsW = vw; tagsH = vh; tagsRight = ins.right; tagsBottom = ins.bottom;
            islands.forEach((d, n: number) => {
                const t = plates[n];
                if (!t) return;
                const p = project(d.x, d.y + (flat ? (d.rock ? 60 : d.small ? 70 : 90) : d.rock ? 100 : d.small ? 128 : 190));
                const off = !p || p.x < -200 || p.x > vw - ins.right - 30 || p.y < -100 || p.y > vh - ins.bottom - 10;
                const v = off ? "off" : `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, 0) scale(${Math.max(vw < 700 ? 0.45 : 0.6, Math.min(1, p.s * 1.25)).toFixed(3)})`;
                if (v === t.last) return;
                t.last = v;
                if (off) { t.el.style.visibility = "hidden"; return; }
                t.el.style.visibility = "";
                t.el.style.transform = v;
                t.el.style.zIndex = String(Math.round(flat ? d.y : p.y));
                t.el.classList.toggle("far", p.s < 0.42);
            });
            return true;
        }

        // ---- where you are: a pin with your hero's face that stays the same size at any width, and the spotlight ----
        const home = locked ? islands.find(d => d.here) : null;
        let pin: HTMLDivElement = null, pinLast = "", pinAt = null, tween = null, spot = null;
        if (home) {
            pin = document.createElement("div");
            pin.className = "at-me";
            pin.setAttribute("aria-hidden", "true");
            const body = document.createElement("div"), face = document.createElement("span"), say = document.createElement("b");
            body.className = "at-me-body"; face.className = "at-me-face"; say.textContent = "You Are Here";
            if (home.hero) face.innerHTML = home.hero.replace(/viewBox="[^"]*"/, 'viewBox="22 14 196 196"');
            body.append(say, face, document.createElement("i"));
            pin.append(document.createElement("u"), document.createElement("u"), document.createElement("u"), body);
            if (home.hero) {                                    // your hero standing there, the pin over their head
                const model = document.createElement("span");
                model.className = "at-me-hero";
                // (its own gradient names: the face above has the same drawing, and is hidden on phones)
                model.innerHTML = home.hero.replace(/(id="|url\(#)([^")]+)/g, "$1$2-model");
                pin.classList.add("has-hero");
                pin.append(model);
            }
            tags.append(pin);
        }
        function placePin() {
            if (!pin) return;
            const ins = opts.insets ? opts.insets() : { right: 0, bottom: 0 }, w = vw - ins.right, h = vh - ins.bottom;
            const p = project(home.x - (home.hero ? 96 : 0), home.y + 24);
            if (!p) return;
            // (scrolled out of view, the pin waits at the edge nearest to where you are)
            const tall = w < 700 ? (home.hero ? 100 : 190) : (home.hero ? 217 : 184);       // (the pin's height, with your hero)
            const x = Math.min(w - 66, Math.max(66, p.x)), y = Math.min(h - 14, Math.max(tall, p.y));
            const away = Math.abs(x - p.x) > 2 || Math.abs(y - p.y) > 2;
            pinAt = { x, y, away };
            const v = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            if (v !== pinLast) { pinLast = v; pin.style.transform = v; }
            if (away !== pin.classList.contains("away")) pin.classList.toggle("away", away);
        }
        const SPOT_MS = 2600;
        function drawSpot(t: number) {
            if (!spot || !pinAt) return;
            const age = t - spot.t0;
            if (age < 0) return;
            const ins = opts.insets ? opts.insets() : { right: 0, bottom: 0 }, big = Math.hypot(vw - ins.right, vh);
            const cx = pinAt.x, cy = pinAt.y - 52, k = still() ? 1 : Math.min(1, age / 700), e = 1 - Math.pow(1 - k, 3);
            const r = big + (104 - big) * e, fade = still() ? 1 : Math.min(1, age / 220) * Math.min(1, Math.max(0, (SPOT_MS - age) / 520));
            g.save();
            g.fillStyle = `rgba(12, 6, 24, ${0.68 * fade})`;
            g.beginPath(); g.rect(0, 0, vw, vh); g.arc(cx, cy, r, 0, Math.PI * 2, true); g.fill();
            g.lineWidth = 5; g.strokeStyle = `rgba(255, 224, 120, ${fade})`;
            g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
            if (!still() && k === 1) for (let n = 0; n < 3; n++) {
                const q = ((age - 700) / 900 + n / 3) % 1;
                g.lineWidth = 6 * (1 - q) + 1; g.strokeStyle = `rgba(255, 240, 190, ${(1 - q) * 0.9 * fade})`;
                g.beginPath(); g.arc(cx, cy, 104 + q * 150, 0, Math.PI * 2); g.stroke();
            }
            g.restore();
        }
        function calmDown() {
            tween = null;
            if (!spot) return;
            spot = null;
            tags.classList.remove("locating");
            if (pin) pin.classList.remove("ping");
            wake();
        }
        function locate() {
            if (!home) return;
            calmDown();
            inertia = null;
            const x0 = cam.x, y0 = cam.y;
            look(home.x - 60, home.y - 20);
            const far = Math.hypot(cam.tx - x0, cam.ty - y0) * cam.z, ms = still() || far < 4 ? 0 : Math.min(1300, 700 + far);
            const now = performance.now();
            if (ms) tween = { x0, y0, x1: cam.tx, y1: cam.ty, t0: now, ms };
            else { cam.x = cam.tx; cam.y = cam.ty; }
            spot = { t0: now + ms * 0.45 };
            tags.classList.add("locating");
            pin.classList.remove("ping"); void pin.offsetWidth; pin.classList.add("ping");
            if (still()) { draw(now); setTimeout(() => { if (alive) { calmDown(); draw(performance.now()); } }, 1800); }
            wake();
        }

        // ---- the still parts of a flat Atlas ----
        // The painted land, the road and the markers don't change from frame to frame, so they're drawn onto a second
        // canvas (a margin wider than the view all round) that is only moved with a CSS transform as the camera pans or
        // zooms: no pixels are painted for a pan. It's painted again when the zoom settles, when the camera nears the edge
        // of what it holds, or when something it shows has changed.
        let baseTex, baseState = "", baseAt = null, baseM = 0, baseCss = "";
        const baseWorld = () => islands.map(d => (d.open ? 1 : 0) + (d.rock ? 2 : 0) + (d.small ? 4 : 0) + (d.gold ? 8 : 0)).join("") + "|"
            + (opts.road ? opts.road.all.length + "," + opts.road.done.length : "") + "|" + (opts.branches ? opts.branches.length : 0) + "|" + (F.cx | 0) + "," + (F.cy | 0);
        function paintBase() {
            const M = Math.round(Math.max(vw, vh) * 0.4), w = Math.round((vw + 2 * M) * dpr), h = Math.round((vh + 2 * M) * dpr);
            if (baseCanvas.width !== w || baseCanvas.height !== h) {
                baseCanvas.width = w; baseCanvas.height = h;
                baseCanvas.style.cssText = `left:-${M}px;top:-${M}px;width:${vw + 2 * M}px;height:${vh + 2 * M}px`;
            }
            baseM = M;
            const saved = g;
            g = baseG; baseDraw = true;
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, w, h);
            g.setTransform(dpr, 0, 0, dpr, M * dpr, M * dpr);
            baseAt = { x: cam.x, y: cam.y, z: cam.z };
            drawSea(0);
            drawRoad(0);
            for (const d of drawOrder) drawPlace(d, 0);
            g = saved; baseDraw = false;
            baseCanvas.style.transformOrigin = `${F.cx + M}px ${F.cy + M}px`;
            baseCss = "";
        }
        function syncBase() {
            const tex = opts.terrain ? opts.terrain() : null, state = baseWorld();
            let need = tex !== baseTex || state !== baseState || !baseAt;
            if (!need) {
                const r = cam.z / baseAt.z, tx = (baseAt.x - cam.x) * cam.z, ty = (baseAt.y - cam.y) * cam.z, M = baseM, lim = M * 0.3;
                const left = F.cx + (-M - F.cx) * r + tx, right = F.cx + (vw + M - F.cx) * r + tx, top = F.cy + (-M - F.cy) * r + ty, bottom = F.cy + (vh + M - F.cy) * r + ty;
                need = left > -lim || right < vw + lim || top > -lim || bottom < vh + lim || r < 0.6 || r > 1.6 || (calm && Math.abs(r - 1) > 0.002);
            }
            if (need) { baseTex = tex; baseState = state; paintBase(); }
            const r = cam.z / baseAt.z, snap = v => Math.round(v * dpr) / dpr;
            const move = `translate3d(${snap((baseAt.x - cam.x) * cam.z)}px, ${snap((baseAt.y - cam.y) * cam.z)}px, 0) scale(${r === 1 ? 1 : r.toFixed(4)})`;
            if (move !== baseCss) { baseCss = move; baseCanvas.style.transform = move; }
        }
        const still = () => U.motion() === "still";
        function draw(t: number) {
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            hold();
            F = frame();
            if (flat) { syncBase(); g.clearRect(0, 0, vw, vh); for (const d of drawOrder) drawIsland(d, t); }
            else { drawSea(still() ? 0 : t); drawRoad(t); for (const d of drawOrder) drawIsland(d, t); }
            if (placeTags()) placePin();
            drawSpot(t);
        }
        // one frame: ease the camera toward its target, draw, and keep going while something moves
        function step(t: number) {
            if (!alive || document.hidden) { stopFrame = null; return false; }
            if (hoverPending && !drag && !pinch) {
                hoverPending = false;
                const d = hit(hoverClientX - hostRect.left, hoverClientY - hostRect.top);
                const i = d ? d.n : -1;
                if (i !== hoverI) { hoverI = i; host.classList.toggle("over", i >= 0); }
            }
            // (the easing is by time, so a slow frame doesn't make the camera crawl or a fast screen make it snap)
            const k = still() || drag || pinch ? 1 : 1 - Math.pow(0.86, Math.min(3, Math.max(0.5, (t - stepAt) / 16.7)));
            stepAt = t;
            cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; cam.z += (cam.tz - cam.z) * k;
            let busy = Math.abs(cam.tx - cam.x) + Math.abs(cam.ty - cam.y) > 0.3 || Math.abs(cam.tz - cam.z) > 0.0015;
            if (!busy) { cam.x = cam.tx; cam.y = cam.ty; cam.z = cam.tz; }
            // the scroll to where you are: a set time, gathering speed and settling
            if (tween) {
                const p = Math.min(1, (t - tween.t0) / tween.ms), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
                cam.x = tween.x0 + (tween.x1 - tween.x0) * Math.max(0, e); cam.y = tween.y0 + (tween.y1 - tween.y0) * Math.max(0, e);
                busy = true;
                if (p >= 1) tween = null;
            }
            if (spot) { busy = true; if (t - spot.t0 > SPOT_MS) { calmDown(); } }
            hold();
            for (const d of islands) {
                const want = d.n === hoverI || d.n === focusI ? 1 : 0;
                if (Math.abs(d.hover - want) > 0.01) { d.hover += (want - d.hover) * (still() ? 1 : 0.2); busy = true; } else d.hover = want;
            }
            if (inertia && !drag) {
                cam.tx -= inertia.vx; cam.ty -= inertia.vy; clampCam();
                inertia.vx *= 0.9; inertia.vy *= 0.9;
                if (Math.abs(inertia.vx) + Math.abs(inertia.vy) < 0.2) inertia = null;
                busy = true;
            }
            const rising = t - born < islands.length * 40 + 900;
            calm = !busy && !drag && !pinch;
            // the scene's own life (the pages' light, the ring, the mist) runs on at 30 frames a second with full
            // effects; otherwise the canvas is only drawn while the camera or something else moves
            if (busy || rising || t - drawnAt > 31) {
                if (busy && drawnAt) settle(t - drawnAt);
                drawnAt = t;
                draw(t);
            }
            const keep = busy || rising || U.motion() === "full";
            // Behind the open book it waits; with nothing moving it asks for 30 frames a second, not 60
            if (calm && !rising && document.documentElement.classList.contains("cm-book-on")) { stopFrame = null; clearTimeout(later); later = setTimeout(wake, 300); return false; }
            if (!keep) stopFrame = null;
            else if (rate !== (busy || rising || drag || pinch ? 60 : 30)) run(90 - rate);
            return keep;
        }
        // The shared clock invokes the Atlas at 60 fps instead of asking the browser for a new RAF callback on every
        // display refresh. The canvas itself still paints its ambient scene at 30 fps when nothing is moving.
        // If moving frames come slower than about 45 a second, the canvas drops to fewer pixels (it starts at 1.25 per
        // CSS pixel at most: the plates are real text, so the canvas needn't be sharper than that)
        let drawnAt = 0, slow = 0, quality = 2, stepAt = 0;
        function settle(dt: number) {
            if (dt > 22 && dt < 200) slow++; else slow = Math.max(0, slow - 1);
            if (slow > 12) slow = 0;           // the Atlas stays at the screen's full resolution, never drops pixels
        }
        let rate = 60, later: ReturnType<typeof setTimeout> | undefined;
        function run(fps: number) {
            if (stopFrame) stopFrame();
            rate = fps;
            stopFrame = U.frames.add(step, fps, 1, "atlas");
        }
        function wake() {
            if (!stopFrame && alive && !document.hidden) run(60);
        }

        function resize() {
            unzoom();
            const r = host.getBoundingClientRect();
            // hidden (the Zoom slider is on another page): there's nothing to measure, and a 1 px view would wreck the camera;
            // the observer calls this again with the real size when the map is shown
            if (r.width < 2 || r.height < 2) return;
            hostRect = { left: r.left, top: r.top };
            const changed = vw > 1 && (Math.abs(r.width - vw) > 40 || Math.abs(r.height - vh) > 40);
            vw = Math.max(1, r.width); vh = Math.max(1, r.height);
            tagsCamX = NaN;
            baseAt = null;
            dpr = Math.min(quality, window.devicePixelRatio || 1);
            canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
            fitCache = null;
            F = frame();
            clampCam();
            if (locked && !zoomed) cam.z = cam.tz = fitZ();
            clampCam();
            // (a window that changes size, or a phone turned over, keeps the chosen place in view)
            if (changed && focusI >= 0) look(islands[focusI].x, islands[focusI].y - 60, cam.tz);
            draw(performance.now());
            wake();
        }
        const ro = new ResizeObserver(resize);
        ro.observe(host);
        addEventListener("resize", resize);                  // (the page's Zoom setting changes, and says so this way)

        // ---- the pointer: drag to look around (pinch or wheel to zoom), a press that doesn't move picks ----
        function hit(sx: number, sy: number) {
            for (const d of hitOrder) {
                if (d.box && sx >= d.box.x && sx <= d.box.x + d.box.w && sy >= d.box.y && sy <= d.box.y + d.box.h) return d;
                const e = ellipseAt(d.x, d.y, d.rock ? 90 : d.small ? 125 : 190, d.rock ? 76 : d.small ? 105 : 160);
                if (e && ((sx - e.x) / e.rx) ** 2 + ((sy - e.y) / e.ry) ** 2 <= 1.1) return d;
            }
            return null;
        }
        let hostRect = { left: 0, top: 0 };
        const local = e => [e.clientX - hostRect.left, e.clientY - hostRect.top];
        const pointers = new Map();
        let drag = null, pinch = null, inertia = null, hoverPending = false, hoverClientX = 0, hoverClientY = 0;
        host.addEventListener("pointerdown", e => {
            if (e.button) return;
            const [x, y] = local(e);
            pointers.set(e.pointerId, { x, y });
            inertia = null;
            calmDown();
            if (pointers.size === 2) {
                // two fingers: the point of the map between them stays between them as they spread, pinch or slide
                const [a, b] = [...pointers.values()], m = unproject((a.x + b.x) / 2, (a.y + b.y) / 2);
                pinch = { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), z: cam.tz, sea: m ? [cam.tx + m.dx / cam.tz, cam.ty + m.dy / cam.tz] : null };
                drag = null; host.classList.remove("dragging");
                return;
            }
            const u = unproject(x, y);
            drag = { x, y, moved: false, onTag: e.target.closest(".at-label"), sea: u ? [cam.tx + u.dx / cam.tz, cam.ty + u.dy / cam.tz] : null, last: [x, y, performance.now()], v: [0, 0] };
        });
        host.addEventListener("pointermove", e => {
            if (!drag && !pinch && !pointers.has(e.pointerId)) {
                if (e.pointerType === "mouse") {
                    hoverClientX = e.clientX; hoverClientY = e.clientY; hoverPending = true;
                    wake();
                }
                return;
            }
            const [x, y] = local(e);
            if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x, y });
            if (pinch && pointers.size === 2) {
                const [a, b] = [...pointers.values()], dd = Math.hypot(a.x - b.x, a.y - b.y);
                cam.tz = pinch.z * dd / pinch.d;
                clampCam();
                const m = unproject((a.x + b.x) / 2, (a.y + b.y) / 2);
                if (m && pinch.sea) { cam.tx = pinch.sea[0] - m.dx / cam.tz; cam.ty = pinch.sea[1] - m.dy / cam.tz; clampCam(); }
                cam.x = cam.tx; cam.y = cam.ty; cam.z = cam.tz;
                zoomed = cam.tz > fitZ() * 1.01;
                wake();
                return;
            }
            if (!drag) return;
            if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 8) return;
            if (!drag.moved) { drag.moved = true; host.classList.add("dragging"); try { host.setPointerCapture(e.pointerId); } catch (err) { /* the drag works without it */ } }
            const u = unproject(x, y);
            if (!u || !drag.sea) return;
            // the point of the sea that was under the pointer stays under it
            cam.tx = drag.sea[0] - u.dx / cam.tz; cam.ty = drag.sea[1] - u.dy / cam.tz;
            clampCam();
            const now = performance.now(), [lx, ly, lt] = drag.last, dt = Math.max(8, now - lt);
            const lu = unproject(lx, ly);
            if (lu) drag.v = [(u.dx - lu.dx) / cam.tz * 16 / dt, (u.dy - lu.dy) / cam.tz * 16 / dt];
            drag.last = [x, y, now];
            wake();
        });
        const drop = e => {
            pointers.delete(e.pointerId);
            if (pinch) { if (pointers.size < 2) pinch = null; drag = null; return; }
            if (!drag) return;
            const d0 = drag;
            drag = null;
            host.classList.remove("dragging");
            if (d0.moved) {
                if (performance.now() - d0.last[2] < 80 && !still()) inertia = { vx: d0.v[0], vy: d0.v[1] };
                wake();
                return;
            }
            if (e.type !== "pointerup") return;
            const [x, y] = local(e);
            const tag = d0.onTag && islands.find((d, n: number) => plates[n] && plates[n].el === d0.onTag);
            const d = tag || hit(x, y);
            if (d) opts.onPick(d);
        };
        host.addEventListener("pointerup", drop);
        host.addEventListener("pointercancel", drop);
        host.addEventListener("pointerleave", () => {
            hoverPending = false;
            if (hoverI >= 0 && !drag) { hoverI = -1; host.classList.remove("over"); wake(); }
        });
        // the wheel zooms around the pointer; turning it on toward you once fully zoomed in travels to the island
        let pushIn = 0;
        host.addEventListener("wheel", e => {
            e.preventDefault();
            const [x, y] = local(e), dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
            if (locked && e.ctrlKey) {                 // a trackpad pinch (or Ctrl and the wheel) zooms around the pointer
                zoomBy(Math.exp(-Math.max(-25, Math.min(25, dy)) * 0.008), x, y);
                return;
            }
            if (locked) {                              // the wheel scrolls the map (sideways too, where that's the way it runs)
                const dx = e.deltaMode === 1 ? e.deltaX * 30 : e.deltaX, tall = H * cam.z > vh + 2;
                calmDown(); inertia = null;
                cam.tx += (dx + (tall ? 0 : dy)) / cam.z; cam.ty += (tall ? dy : 0) / cam.z;
                clampCam(); wake();
                return;
            }
            if (dy < 0 && cam.tz >= maxZ() - 0.001 && opts.onTravel) {
                pushIn += -dy;
                if (pushIn > 400) { pushIn = 0; opts.onTravel(); }
                return;
            }
            pushIn = 0;
            zoomBy(Math.exp(-dy * 0.0015), x, y);
        }, { passive: false });

        onReady = () => wake();
        const onVisibility = () => {
            if (document.hidden) { if (stopFrame) stopFrame(); stopFrame = null; }
            else wake();
        };
        document.addEventListener("visibilitychange", onVisibility);
        resize();
        return {
            cam, look, fit, fitZ, zoomBy, wake, dive, reveal, locate,
            redraw() { if (alive) { draw(performance.now()); wake(); } },
            focus(i) {
                focusI = islands.findIndex(d => d.i === i && !d.rock);
                plates.forEach((t, n) => t && t.el.classList.toggle("focus", n === focusI));
                wake();
            },
            spot(i) { const d = islands.find(x => x.i === i && !x.rock); return d ? [d.x, d.y] : null; },
            plate(i) { const n = islands.findIndex(d => d.i === i && !d.rock); return n >= 0 && plates[n] ? plates[n].el : null; },
            destroy() { alive = false; if (stopFrame) stopFrame(); stopFrame = null; document.removeEventListener("visibilitychange", onVisibility); ro.disconnect(); removeEventListener("resize", resize); onReady = null; canvas.remove(); if (baseCanvas) baseCanvas.remove(); tags.remove(); }
        };
    }
    return { create, warm };
})();
