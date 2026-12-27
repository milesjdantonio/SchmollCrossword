// Boss phases go wild: "in every phase 2 there's lots of designs in the background,
// everything starts going crazy" - meteors falling and planets colliding in Deep Space, lava bombs on Volcano Island,
// lightning in Rainy City... Each world has its own set pieces, drawn on a canvas in the boss arena (behind the
// board), and every phase after that is wilder: more of them, bigger, faster.
//   Chaos.start(canvas, world, level)   level 0.4 = a fight's opening, 1 = phase 2, 2 = phase 3, ... 4 = the Void's
//                                       phase 5 (a boss that's nearly done adds a surge on top)
//   Chaos.start(canvas, world, level, { showcase: true })   the credits: every set piece goes off in the first few
//                                       seconds (staggered), so each boss shows all of its effects
//   Chaos.stop()
export function startChaos() {
    const TAU = Math.PI * 2;
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const pick = list => list[Math.floor(Math.random() * list.length)];
    let cv: HTMLCanvasElement = null, ctx = null, stopFrame = null, last = 0, actors = [], world = "", level = 0, clocks = [], W = 0, H = 0, flash = 0, flashColor = "#fff", shake = 0;

    // ---- drawing helpers ----
    function glow(color: string, blur: number) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
    function noGlow() { ctx.shadowBlur = 0; }
    function circle(x: number, y: number, r: number, fill: string) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
    function radial(x: number, y: number, r: number, stops) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
        stops.forEach(([o, c]) => g.addColorStop(o, c));
        return g;
    }
    function poly(points, fill: string, stroke: string, lw = 2) {
        ctx.beginPath();
        points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    }
    // a trail behind something moving: fading circles, a ribbon of light thinning toward the tail, and glows along it
    function halo(x: number, y: number, r: number, color: string, a = 1) { if (r < 1) return; const ga = ctx.globalAlpha, op = ctx.globalCompositeOperation; ctx.shadowBlur = 0; ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = ga * a; ctx.drawImage(FX.art.halo(color), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = ga; ctx.globalCompositeOperation = op; }
    function trail(list, color: string, size: number) {
        const n = list.length;
        if (n > 2) {
            ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = color;
            for (const [from, w, a] of [[0, 0.5, 0.25], [Math.floor(n / 2), 1.1, 0.4]]) {
                ctx.globalAlpha = a; ctx.lineWidth = size * w;
                ctx.beginPath(); list.slice(from).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
            }
        }
        list.forEach(([x, y], i: number) => { ctx.globalAlpha = (i / n) * 0.7; circle(x, y, size * (i / n), color); });
        ctx.globalAlpha = 1;
        for (let i = n - 1; i >= 0; i -= 4) halo(list[i][0], list[i][1], size * 2.2 * (i / n), color, (i / n) * 0.5);
    }
    // a branching lightning bolt from (x, y) down to the ground, as a list of segments
    function bolt(x: number, y: number, x2: number, y2: number, spread: number, depth = 0) {
        const segs = [], n = 12;
        let px = x, py = y;
        for (let i = 1; i <= n; i++) {
            const k = i / n, nx = x + (x2 - x) * k + (i < n ? rand(-spread, spread) : 0), ny = y + (y2 - y) * k;
            segs.push([px, py, nx, ny, depth]);
            if (depth < 2 && Math.random() < 0.22) segs.push(...bolt(nx, ny, nx + rand(-160, 160), ny + rand(80, 220), spread * 0.6, depth + 1));
            px = nx; py = ny;
        }
        return segs;
    }
    function drawBolt(segs, color: string, alpha: number) {
        ctx.lineCap = "round";
        for (const pass of [[14, 0.25], [6, 0.55], [2.2, 1]]) {
            ctx.strokeStyle = pass[1] === 1 ? "#fff" : color;
            ctx.globalAlpha = alpha * pass[1];
            for (const [x1, y1, x2, y2, d] of segs) { ctx.lineWidth = pass[0] / (1 + d); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
        }
        ctx.globalAlpha = 1;
    }
    // little bits flying out of an explosion
    function debris(x: number, y: number, n: number, colors, speed = [120, 420], size = [2, 6], gravity = 260, life = [0.6, 1.4]) {
        for (let i = 0; i < n; i++) {
            const a = rand(0, TAU), v = (rand as any)(...speed), c = pick(colors), s = (rand as any)(...size), lf = (rand as any)(...life);
            add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: lf, t: 0,
                step(dt: number) { this.vy += gravity * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= Math.pow(0.99, dt * 60); },
                draw() {
                    const a = Math.max(0, 1 - this.t / this.life);
                    ctx.globalAlpha = a * 0.5; ctx.strokeStyle = c; ctx.lineWidth = s; ctx.lineCap = "round";
                    ctx.beginPath(); ctx.moveTo(this.x - this.vx * 0.03, this.y - this.vy * 0.03); ctx.lineTo(this.x, this.y); ctx.stroke();
                    ctx.globalAlpha = a; circle(this.x, this.y, s, c); ctx.globalAlpha = 1;
                    if (a > 0.5 && s > 2.5) halo(this.x, this.y, s * 3, c, (a - 0.5));
                } });
        }
    }
    function ring(x: number, y: number, color: string, maxR: number, life = 0.8, width = 6) {
        add({ t: 0, life, draw() {
            const k = this.t / this.life, r = maxR * Math.pow(k, 0.6), w = width * (1 - k) + 1;
            ctx.strokeStyle = color;
            ctx.globalAlpha = (1 - k) * 0.3; ctx.lineWidth = w * 2.6; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
            ctx.globalAlpha = 1 - k; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
            ctx.globalAlpha = (1 - k) * 0.7; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = Math.max(1, w * 0.3); ctx.beginPath(); ctx.arc(x, y, Math.max(1, r - w), 0, TAU); ctx.stroke();
            ctx.globalAlpha = 1;
        } });
    }
    function boom(x: number, y: number, colors, size = 1) {
        add({ t: 0, life: 0.5, draw() { const k = this.t / this.life; circle(x, y, 70 * size * (0.4 + k), radial(x, y, 70 * size * (0.4 + k), [[0, `rgba(255,255,255,${1 - k})`], [0.4, colors[0] + Math.round((1 - k) * 200).toString(16).padStart(2, "0")], [1, "rgba(0,0,0,0)"]])); } });
        ring(x, y, colors[1] || colors[0], 160 * size);
        ring(x, y, "#ffffff", 90 * size, 0.4, 3);
        debris(x, y, Math.round(26 * size), colors);
        for (let i = 0; i < Math.round(5 * size); i++) {
            const sx = x + rand(-20, 20) * size, sr = rand(10, 22) * size, vx = rand(-20, 20), vy = rand(-50, -25);
            add({ x: sx, y, t: -0.12 - i * 0.04, life: rand(1, 1.6), step(dt: number) { this.x += vx * dt; this.y += vy * dt; },
                draw() { if (this.t < 0) return; const k = this.t / this.life; ctx.globalAlpha = 0.4 * (1 - k); circle(this.x, this.y, sr * (0.5 + k), "#4a3e3e"); ctx.globalAlpha = 1; } });
        }
        flash = Math.max(flash, U.flash(0.18 * size)); flashColor = colors[0];
        shake = Math.max(shake, 6 * size);
    }
    function add(a) { if (actors.length < 260) actors.push(a); return a; }
    const art = ChaosArt, put = (sprite, x: number, y: number, k: number, ky?: number) => art.put(ctx, sprite, x, y, k, ky);
    // a tapered, filled shape along a spine: points and how thick it is at each
    function ribbon(pts, girth, fill: string, ink: string, lw = 2.5) {
        const left = [], right = [];
        pts.forEach(([x, y], i: number) => {
            const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1, w = girth(i / (pts.length - 1)) / 2;
            left.push([x - (by - ay) / d * w, y + (bx - ax) / d * w]);
            right.push([x + (by - ay) / d * w, y - (bx - ax) / d * w]);
        });
        poly(left.concat(right.reverse()), fill, ink, lw);
    }
    const across = (x0: number, x1: number, stops: (string | number)[][]) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
    const down = (y0: number, y1: number, stops: (string | number)[][]) => { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };

    // ---- falling things with a fiery trail (meteors, lava bombs) ----
    function meteor({ colors, size = [10, 24], speed = [380, 620], angle = [0.25, 0.6], burst = true, shape = "rock" }) {
        const fromLeft = Math.random() < 0.5, a = (rand as any)(...angle) * (fromLeft ? 1 : -1), s = (rand as any)(...size) * (1 + level * 0.12), v = (rand as any)(...speed) * (1 + level * 0.1);
        const groundY = H * rand(0.62, 0.95);
        return add({ x: rand(0.05, 0.95) * W - Math.sin(a) * H * 0.4, y: -60, vx: Math.sin(a) * v, vy: Math.cos(a) * v, rot: 0, path: [], t: 0, life: 9,
            step(dt: number) { this.x += this.vx * dt; this.y += this.vy * dt; this.rot += dt * 3; this.path.push([this.x, this.y]); if (this.path.length > 22) this.path.shift();
                if (this.y >= groundY) { this.dead = true; if (burst) boom(this.x, this.y, colors, s / 18); } },
            draw() {
                ctx.globalCompositeOperation = "lighter";
                trail(this.path, colors[1], s * 0.9);
                ctx.globalCompositeOperation = "source-over";
                glow(colors[0], 24);
                if (shape === "paper" || shape === "marble") {
                    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); put(shape === "paper" ? art.paperBall() : art.marble(), 0, 0, s / 17); ctx.restore();
                } else if (shape === "ice") {
                    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(Math.atan2(this.vy, this.vx) - Math.PI / 2); put(art.iceShard(), 0, 0, s / 13); ctx.restore();
                    halo(this.x, this.y, s * 3, "#bfeaff", 0.5);
                } else if (shape === "rock") {
                    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
                    (poly as any)(Array.from({ length: 7 }, (_, i) => [Math.cos(i / 7 * TAU) * s * (0.8 + (i % 3) * 0.12), Math.sin(i / 7 * TAU) * s * (0.8 + (i % 2) * 0.15)]), colors[2] || "#5a4a46");
                    ctx.restore();
                    circle(this.x - this.vx * 0.012, this.y - this.vy * 0.012, s * 0.7, radial(this.x, this.y, s * 1.4, [[0, "#fff"], [0.4, colors[0]], [1, "rgba(0,0,0,0)"]]));
                } else circle(this.x, this.y, s, radial(this.x, this.y, s, [[0, "#fff"], [0.35, colors[0]], [1, colors[1]]]));
                noGlow();
            } });
    }

    // ---- each world's set pieces: [spawn function, seconds between them at level 1] ----
    const WORLDS = {
        // Deep Space: a meteor shower, planets colliding and exploding, shooting stars, a supernova
        space: [
            [() => meteor({ colors: ["#ffb347", "#ff6a00", "#5b4b55"] }), 0.9],
            [() => { for (let i = 0; i < 3; i++) setTimeout(() => cv && add(shootingStar()), i * 120); }, 2.2],
            [planetCrash, 7],
            [() => { const x = rand(0.1, 0.9) * W, y = rand(0.08, 0.4) * H; ring(x, y, "#9fd8ff", 420, 1.6, 10); ring(x, y, "#ff7ad9", 300, 1.2, 6); flash = U.flash(0.22); flashColor = "#b48cff"; }, 11]
        ],
        // Volcano Island: lava bombs, geysers out of the ground, ash and a fire tornado
        volcano: [
            [() => meteor({ colors: ["#ffcf3f", "#ff3d00", "#3a2622"], speed: [300, 520], angle: [0.05, 0.35] }), 0.8],
            [() => geyser(["#ffe066", "#ff7a1f", "#d62f12"]), 3],
            [() => { for (let i = 0; i < 10; i++) add(floater(({ c: pick(["#6b5a55", "#8a7a74", "#3d302c"]), s: rand(2, 5), vy: rand(-30, 30), vx: rand(60, 160), life: 6 } as any))); }, 1.2],
            [() => tornado(["#ffcf3f", "#ff6a00", "#ff2d2d"]), 9]
        ],
        // Rainy City: real branching lightning, sheets of rain, thunder flashes
        rain: [
            [lightning, 1.6],
            [() => add(cloudBank("storm", false, true)), 2.6],
            [() => { for (let i = 0; i < 30; i++) add(streak("rgba(170,205,255,.75)", rand(900, 1300), -0.25)); }, 0.25],
            [() => { const x = rand(0.1, 0.9) * W, y = H * rand(0.8, 0.98); for (let i = 0; i < 3; i++) setTimeout(() => cv && ring(x, y, "rgba(170,205,255,.8)", 60 + i * 30, 1, 2), i * 150); }, 0.6]
        ],
        // Notebook: giant pencil scribbles, paper planes, crumpled paper balls, ink splats
        paper: [
            [() => scribble(pick(["#3b6fe0", "#e2483c", "#2b2233", "#3fbf6b"])), 1.4],
            [() => add(plane("#fff", "#9aa3b5")), 1.8],
            [() => { const b = meteor({ colors: ["#ffffff", "#d9dbe3", "#c6c9d6"], size: [14, 26], speed: [260, 420], burst: false, shape: "paper" }); b.onBounce = true; }, 1.6],
            [() => splat(rand(0.05, 0.95) * W, rand(0.1, 0.9) * H, pick(["#1d2240", "#3b2a6e", "#c42536"]), rand(30, 70)), 2.4]
        ],
        // Garden: vines lashing in from the edges, petal tornadoes, bee swarms, seed bursts
        garden: [
            [() => vine(pick(["#3f8f3a", "#2f7a2c", "#5aa84a"])), 1.8],
            [() => tornado(["#ffb3d9", "#e3b8ff", "#fff"], "petal"), 6],
            [() => { const y = rand(0.15, 0.7) * H, dir = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < 9; i++) add(bee(y + rand(-40, 40), dir, i * 0.08)); }, 3],
            [() => { const x = rand(0.1, 0.9) * W, y = rand(0.1, 0.6) * H; debris(x, y, 30, ["#fff", "#f6f0d0", "#e6dcae"], [60, 220], [1.5, 3.5], 20, [1.5, 3]); }, 1.4]
        ],
        // Acorn Woods: acorns raining and bouncing, leaf whirlwinds, a swooping owl, falling branches
        squirrel: [
            [() => { for (let i = 0; i < 3; i++) add(bouncer(({ c: "#8a5a2b", cap: "#5b3a1a", s: rand(8, 13) } as any))); }, 0.9],
            [() => tornado(["#e8792b", "#d9542a", "#f2a93b"], "leaf"), 5],
            [() => add(owl()), 6],
            [() => add(branch()), 3.5]
        ],
        // Candy Hills: gumballs raining and bouncing, spinning lollipops, flying candy canes, sprinkle bursts
        candy: [
            [() => { for (let i = 0; i < 3; i++) add(bouncer(({ c: pick(["#ff5fa2", "#7ad7ff", "#ffd23f", "#7dff6b", "#c08bff"]), s: rand(10, 18), gum: true } as any))); }, 0.8],
            [() => add(lolly()), 2.6],
            [() => add(cane()), 1.6],
            [() => { const x = rand(0.1, 0.9) * W, y = rand(0.1, 0.6) * H; debris(x, y, 40, ["#ff6fb4", "#7ad7ff", "#ffd23f", "#7dff6b", "#fff"], [140, 460], [2, 4]); ring(x, y, "#ff9ccf", 120); }, 1.5]
        ],
        // Coral Reef: tentacles rising from below, huge waves, bubble torrents, a whirlpool
        ocean: [
            [() => add(tentacle()), 2.2],
            [() => add(wave()), 4],
            [() => { const x = rand(0.05, 0.95) * W; for (let i = 0; i < 18; i++) add(bubble(x + rand(-30, 30), H + rand(0, 200))); }, 0.9],
            [() => add(whirl("#7ae0ff")), 8]
        ],
        // Snow Day: a blizzard, giant snowballs rolling across, ice shards falling, an avalanche cloud
        snow: [
            [() => { for (let i = 0; i < 26; i++) add(streak("rgba(255,255,255,.85)", rand(500, 800), -1.2)); }, 0.3],
            [() => add(snowball()), 3],
            [() => meteor({ colors: ["#e8f8ff", "#9fd8ff", "#c6ecff"], size: [8, 16], speed: [500, 700], angle: [0, 0.1], shape: "ice" }), 0.9],
            [() => add(cloudBank("snow")), 6]
        ],
        // Sky Kingdom: a tornado, flocks of birds, rushing clouds, wind streams
        sky: [
            [() => tornado(["#ffffff", "#d7e8ff", "#a9c6ea"]), 5],
            [() => { const y = rand(0.1, 0.6) * H, dir = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < 12; i++) add(bird(y + (i % 4) * 14 - Math.floor(i / 4) * 10, dir, i * 0.07)); }, 2.4],
            [() => add(cloudBank("day", true)), 2],
            [() => { for (let i = 0; i < 8; i++) add(windLine()); }, 0.6]
        ],
        // Desert Caravan: walls of sand, sand twisters, scarab swarms, glowing hieroglyphs
        desert: [
            [() => { for (let i = 0; i < 40; i++) add(floater({ c: pick(["#ffd79c", "#e0b060", "#fff1c8"]), s: rand(1.5, 3.5), vx: rand(400, 700), vy: rand(-20, 60), life: 4, fromLeft: true })); }, 0.35],
            [() => tornado(["#e0b060", "#c9953f", "#ffe0a8"], "sand"), 5],
            [() => { const y = rand(0.7, 0.95) * H, dir = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < 10; i++) add(scarab(y + rand(-30, 30), dir, i * 0.1)); }, 3.5],
            [() => add(glyph()), 1.6],
            [() => add(cloudBank("sand")), 2.8]
        ],
        // Big Top Carnival: fireworks, sweeping spotlights, confetti cannons
        carnival: [
            [firework, 0.9],
            [() => add(spotlight()), 3],
            [() => { const left = Math.random() < 0.5, x = left ? 0 : W, y = H * 0.9; for (let i = 0; i < 40; i++) { const a = (left ? -0.9 : -2.24) + rand(-0.3, 0.3), v = rand(400, 800); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: rand(0, 6), c: pick(["#e2483c", "#ffd23f", "#4fa3e8", "#fff", "#7dff6b"]), t: 0, life: 3, step(dt: number) { this.vy += 420 * dt; this.vx *= 0.985; this.x += this.vx * dt; this.y += this.vy * dt; this.rot += dt * 8; }, draw() { ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); ctx.fillStyle = this.c; ctx.fillRect(-5, -3, 10, 6); ctx.restore(); } }); } }, 2.5]
        ],
        // Neon Arcade: invaders marching, glitch blocks, neon laser sweeps, screen tears
        arcade: [
            [() => { const y = rand(0.08, 0.5) * H; for (let i = 0; i < 6; i++) add(invader(i * 60, y, pick(["#2bf0ff", "#ff2bd6", "#7dff6b", "#ffe066"]))); }, 3],
            [() => { for (let i = 0; i < 6; i++) add(glitchBlock()); }, 0.5],
            [() => add(laser(pick(["#2bf0ff", "#ff2bd6"]))), 1.8],
            [() => add(tear()), 2.2]
        ],
        // Supercharged Glitch: shards of the cracking glass raining down, overloads blowing out, arcs jumping, its cannon
        // beams sweeping, sparks fountaining and the picture tearing
        overdrive: [
            [() => add(shard()), 0.8],
            [overload, 3.4],
            [() => arc(pick(["#f6ff3a", "#ff2a4d"])), 1],
            [() => add(laser("#ff2a4d")), 3],
            [() => { const x = rand(0.05, 0.95) * W; for (let i = 0; i < 22; i++) add(spark(x, H * rand(0.88, 1))); }, 1.4],
            [() => add(tear()), 2],
            [() => { for (let i = 0; i < 5; i++) add(glitchBlock(["#ff2a4d", "#f6ff3a", "#23f0ff", "#ffffff"])); }, 0.7]
        ],
        // Haunted Library: books flapping around, ghost wisps, floating candles, a storm of pages
        library: [
            [() => add(book()), 1.1],
            [() => add(ghost()), 2.2],
            [() => add(candle()), 1.6],
            [() => { for (let i = 0; i < 12; i++) add(page()); }, 1.4]
        ],
        // Robot Factory: spark fountains, flying gears, a sweeping laser grid, electric arcs
        robot: [
            [() => { const x = rand(0.05, 0.95) * W; for (let i = 0; i < 30; i++) add(spark(x, H * rand(0.85, 1))); }, 0.7],
            [() => add(gear()), 1.3],
            [() => add(laser("#ff3b3b", true)), 2.6],
            [arc, 1.5]
        ],
        // Celestial Rift (the Cursed Angel): pillars of judgment light, storms of black and white feathers, cracks
        // spreading across the sky, broken halos tumbling down, corruption orbs rising and bursting
        rift: [
            [() => add(judgment()), 1.6],
            [() => { const dir = Math.random() < 0.5 ? 1 : -1, y = rand(0.1, 0.8) * H; for (let i = 0; i < 16; i++) add(featherFly(y + rand(-90, 90), dir, i * 0.05)); }, 1.1],
            [() => add(skyCrack()), 4.5],
            [() => add(haloFall()), 2.2],
            [() => { const x = rand(0.1, 0.9) * W; for (let i = 0; i < 5; i++) add(corruptOrb(x + rand(-60, 60), H + rand(10, 120))); }, 2.6]
        ],
        // The Great Hollow (the Giant Squirrel): giant acorns raining and bouncing, glowing spores rising, roots lashing
        // in from the edges, and the squirrel's tail sweeping across the whole arena
        hollow: [
            [() => { for (let i = 0; i < 2; i++) add(bouncer(({ c: "#b9773e", cap: "#5b3a1a", s: rand(14, 22) } as any))); }, 0.9],
            [() => { const x = rand(0.05, 0.95) * W; for (let i = 0; i < 14; i++) add(spore(x + rand(-80, 80), H + rand(0, 160), pick(["#7dffd4", "#ffd36b", "#9ff0ff"]))); }, 1.3],
            [() => vine(pick(["#5a3418", "#6e4428", "#4a2c14"])), 2.2],
            [() => add(tailSweep()), 7]
        ],
        // Atlantis (Poseidon): trident lightning from the surface, water spouts, broken marble falling, bubble torrents
        atlantis: [
            [tridentBolt, 1.8],
            [() => geyser(["#e6fbff", "#5fd0e8", "#1f6f99"]), 2.6],
            [() => meteor({ colors: ["#eef4f8", "#c8d8e2", "#9bb8c8"], size: [12, 22], speed: [260, 420], angle: [0.02, 0.2], burst: true, shape: "marble" }), 1.2],
            [() => { const x = rand(0.05, 0.95) * W; for (let i = 0; i < 22; i++) add(bubble(x + rand(-40, 40), H + rand(0, 240))); }, 1]
        ],
        // The Sunken Dunes (the Sandworm): sand blasting across, the worm arcing out of the ground and back in,
        // sand geysers, and a sandstorm
        dunes: [
            [() => { for (let i = 0; i < 36; i++) add(floater({ c: pick(["#f6d48f", "#e0a95f", "#c98a3c"]), s: rand(1.5, 3.5), vx: rand(450, 800), vy: rand(-30, 50), life: 4, fromLeft: true })); }, 0.4],
            [() => add(wormArc()), 4.5],
            [() => geyser(["#fff1c8", "#e0a95f", "#8a5424"]), 2.4],
            [() => tornado(["#f6d48f", "#d9a35c", "#b8803a"], "sand"), 7],
            [() => add(cloudBank("sand")), 3.4]
        ],
        // The Lava Cave (the Lava Beast): stalactites falling from the roof, lava pouring down in columns, lava geysers,
        // and storms of embers
        cave: [
            [() => add(stalactite()), 1],
            [() => add(lavaPour()), 3.2],
            [() => geyser(["#fff1a0", "#ff8a2a", "#c8301a"]), 2.6],
            [() => { for (let i = 0; i < 18; i++) add(floater(({ c: pick(["#ffd03e", "#ff8a2a", "#ff5a1f"]), s: rand(1.5, 3), vx: rand(-40, 40), vy: rand(-160, -60), life: 4 } as any))); }, 0.5]
        ]
    };

    // ---- the four other secret worlds' pieces ----
    function spore(x: number, y: number, c) {
        const s = rand(2, 5);
        return { x, y, t: 0, life: 7, step(dt: number) { this.y -= rand(50, 90) * dt; this.x += Math.sin(this.t * 2 + s) * 0.8; if (this.y < -20) this.dead = true; },
            draw() { halo(this.x, this.y, s * 6, c, 0.5); circle(this.x, this.y, s, c); } };
    }
    function tailSweep() {
        const dir = Math.random() < 0.5 ? 1 : -1, y = H * rand(0.62, 0.78), k = H * 0.78 * (1 + level * 0.08) / 600, spr = art.tail(), half = spr.w * k / 2;
        return { x: dir > 0 ? -half - 40 : W + half + 40, t: 0, life: 5,
            step(dt: number) { this.x += dir * (W + spr.w * k) / 3.4 * dt; if (this.t > 0.5 && (this.x < -half - 60 || this.x > W + half + 60)) this.dead = true;
                if (U.chance(0.5)) debris(this.x - dir * half * 0.4, H - 10, 1, ["#e8792b", "#d9542a", "#f2a93b", "#8a5a2b"], [80, 300], [3, 6], 300, [0.5, 1.1]); },
            draw() {
                ctx.translate(this.x, y + Math.sin(this.t * 5) * 14);
                ctx.scale(dir, 1); ctx.rotate(Math.sin(this.t * 6.5) * 0.11);
                ctx.globalAlpha = 0.25; put(spr, -46, 8, k); ctx.globalAlpha = 1;       // the blur of the sweep
                put(spr, 0, 0, k);
            } };
    }
    function tridentBolt() {
        const x = rand(0.1, 0.9) * W, y2 = H * rand(0.6, 0.95), segs = bolt(x, -10, x + rand(-120, 120), y2, 50);
        flash = U.flash(0.3); flashColor = "#9fe8ff"; shake = Math.max(shake, 5);
        add({ t: 0, life: 0.6, draw() {
            const k = this.t / this.life;
            drawBolt(segs, "#7ae0ff", k < 0.2 ? 1 : 1 - k);
            const trunk = segs.filter(sg => !sg[4]), [ex, ey] = trunk.length ? trunk[trunk.length - 1].slice(2, 4) : [x, y2];   // (where the main bolt lands)
            ctx.globalAlpha = 1 - k; ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 5; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex, ey - 70); ctx.moveTo(ex - 18, ey - 64); ctx.lineTo(ex - 18, ey - 90); ctx.moveTo(ex + 18, ey - 64); ctx.lineTo(ex + 18, ey - 90); ctx.moveTo(ex - 18, ey - 64); ctx.lineTo(ex + 18, ey - 64); ctx.stroke();
            ctx.globalAlpha = 1;
        } });
        ring(x, y2, "#7ae0ff", 160, 0.8, 5);
    }
    function wormArc() {
        const dir = Math.random() < 0.5 ? 1 : -1, span = W * rand(0.3, 0.46), x0 = dir > 0 ? rand(0.06, 0.5) * W : rand(0.5, 0.94) * W, hgt = H * rand(0.4, 0.6), n = 36, k0 = 1.15 * (1 + level * 0.1);
        const at = (q: number) => [x0 + dir * q * span, H + 60 - Math.sin(q * Math.PI) * (hgt + 60)];
        const mound = (x: number) => { for (let i = -3; i <= 3; i++) circle(x + i * 28 * k0, H + 12, (36 - Math.abs(i) * 7) * k0, i % 2 ? "#a8662a" : "#c98a44"); };
        debris(x0, H, 24, ["#f6d48f", "#e0a95f", "#8a5424"], [140, 420], [3, 7], 520, [0.6, 1.2]);
        return { t: 0, life: 3.8, draw() {
            const k = this.t / this.life, head = k * 1.9;
            for (let i = n - 1; i >= 0; i--) {                                  // tail first, so each plate laps the next
                const q = head - i * 0.022;
                if (q <= 0 || q >= 1.04) continue;
                const [x, y] = at(q), [nx, ny] = at(q + 0.012), s = k0 * (1.18 - Math.pow(i / n, 2.2) * 0.74);
                ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(ny - y, nx - x));
                if (i === 0) { halo(24 * s, 0, 70 * s, "#ff7a2a", 0.45); put(art.wormHead(), 4, 0, s * 1.05 * (1 + Math.sin(this.t * 12) * 0.03)); }
                else put(art.wormSeg(i % 2), 0, 0, s);
                ctx.restore();
                if (i % 4 === 1) for (let j = 0; j < 3; j++) { const f = (this.t * 1.4 + i * 0.17 + j / 3) % 1; ctx.globalAlpha = (1 - f) * 0.85; circle(x + Math.sin(i * 7 + j) * 20, y + 24 * s + f * f * 150, 3.4 * (1 - f) + 1, "#f2d39a"); ctx.globalAlpha = 1; }
            }
            if (head > 0.9 && !this.spl) { this.spl = true; debris(at(1)[0], H, 28, ["#f6d48f", "#e0a95f", "#8a5424"], [140, 440], [3, 7], 520, [0.6, 1.2]); ring(at(1)[0], H, "#f6d48f", 200, 0.7, 8); shake = Math.max(shake, 8); }
            ctx.globalAlpha = Math.min(1, (1 - k) * 4); mound(x0); if (head > 0.9) mound(at(1)[0]); ctx.globalAlpha = 1;
        } };
    }
    function stalactite() {
        const x = rand(0.05, 0.95) * W, k = rand(0.5, 0.95) * (1 + level * 0.08), spr = art.stalactite(Math.floor(rand(0, 4))), hang = rand(0.45, 0.7);
        return { x, y: 74 * k, vy: 0, t: 0, life: 5,
            step(dt: number) {
                if (this.t < hang) { if (U.chance(0.25)) debris(x + rand(-14, 14) * k, 6, 1, ["#5a4448", "#8a6a60"], [20, 70], [1.5, 3], 500, [0.5, 0.9]); return; }
                this.vy += 1300 * dt; this.y += this.vy * dt;
                if (this.y + 82 * k > H) { this.dead = true; debris(this.x, H - 6, 18, ["#3a2a2e", "#6a5250", "#ff8a2a"], [90, 320], [3, 7], 640, [0.5, 1]); ring(this.x, H - 6, "#ff7a1f", 110 * k, 0.5, 5); shake = Math.max(shake, 4); }
            },
            draw() {
                const shiver = this.t < hang ? Math.sin(this.t * 70) * 2.5 : 0;
                if (this.vy > 200) { ctx.globalAlpha = 0.22; put(spr, this.x, this.y - this.vy * 0.05, k); ctx.globalAlpha = 1; }
                ctx.globalAlpha = Math.min(1, this.t * 4);
                halo(this.x, this.y + 60 * k, 34 * k, "#ff7a1f", 0.55);
                put(spr, this.x + shiver, this.y, k);
            } };
    }
    function lavaPour() {
        const x = rand(0.1, 0.9) * W, w = rand(26, 44) * (1 + level * 0.1), seed = rand(0, 9);
        return { t: 0, life: 2.8, draw() {
            const k = this.t / this.life, len = Math.min(1, k * k * 5) * (H + 20), a = k < 0.78 ? 1 : 1 - (k - 0.78) / 0.22, wide = w * (k < 0.78 ? 1 : a);
            ctx.globalAlpha = a;
            ctx.globalCompositeOperation = "lighter"; halo(x, len * 0.55, Math.max(wide * 3, len * 0.32), "#ff5a12", 0.45 * a); ctx.globalCompositeOperation = "source-over";
            const spine = Array.from({ length: 15 }, (_, i) => [x + Math.sin(this.t * 5 - i * 0.75 + seed) * 4 * (i / 14), -16 + (len + 16) * i / 14]);
            ribbon(spine, (u: number) => wide * (1.15 - 0.28 * Math.sin(u * Math.PI) + Math.sin(this.t * 11 - u * 17) * 0.09), across(x - wide / 2, x + wide / 2, [[0, "#a81e06"], [0.24, "#ff5a12"], [0.46, "#ffd23e"], [0.58, "#fff7c4"], [0.78, "#ff7a16"], [1, "#a81e06"]]), "rgba(90,10,2,.8)", 2);
            for (let i = 0; i < 10; i++) {                                     // clots and bright threads running down it
                const q = (this.t * (0.75 + (i % 3) * 0.2) + i * 0.13 + seed) % 1, yy = q * len, off = Math.sin(i * 12.9 + seed) * wide * 0.3;
                ctx.fillStyle = i % 3 ? "rgba(255,250,200,.8)" : "rgba(120,16,2,.7)"; ctx.beginPath(); ctx.ellipse(x + off, yy, wide * (i % 3 ? 0.05 : 0.11), wide * (0.28 + q * 0.4), 0, 0, TAU); ctx.fill();
            }
            if (len >= H) {
                ctx.globalCompositeOperation = "lighter"; halo(x, H - 4, wide * 3.6, "#ffb02e", a); ctx.globalCompositeOperation = "source-over";
                for (let i = -3; i <= 3; i++) circle(x + i * wide * 0.55, H + 5, wide * (0.62 - Math.abs(i) * 0.1) * (1 + Math.sin(this.t * 13 + i * 2) * 0.22), Math.abs(i) > 1 ? "#ff7a16" : "#ffd23e");
                for (let i = 0; i < 10; i++) { const q = (this.t * 1.8 + i / 10) % 1, d = (i - 4.5) / 4.5; circle(x + d * wide * (0.8 + q * 3), H - Math.sin(q * Math.PI) * wide * (1.4 + (i % 3) * 0.7), 4.5 * (1 - q) + 1, i % 2 ? "#ffd23e" : "#ff7a16"); }
            }
            ctx.globalAlpha = 1;
            if (len >= H && !this.hit) { this.hit = true; debris(x, H, 22, ["#fff1a0", "#ff8a2a", "#ff4a10"], [100, 360], [3, 6], 500, [0.6, 1.2]); shake = Math.max(shake, 4); }
        } };
    }

    // ---- the Celestial Rift's pieces ----
    function judgment() {
        // a column of holy light drops from the sky onto the ground: a thin warning line first, then the beam slams down
        const x = rand(0.06, 0.94) * W, w = rand(26, 54) * (1 + level * 0.1), ground = H * rand(0.78, 0.96);
        let hit = false;
        return { t: 0, life: 1.6, step() { if (!hit && this.t > 0.45) { hit = true; ring(x, ground, "#ffe7a3", 140 + level * 30, 0.7, 7); debris(x, ground, 18, ["#fff6d8", "#ffd06b", "#c49bff"], [120, 380], [2, 4], 300); flash = Math.max(flash, U.flash(0.12)); flashColor = "#fff3c4"; shake = Math.max(shake, 5); } },
            draw() {
                const k = this.t;
                if (k < 0.45) { ctx.globalAlpha = 0.25 + k; ctx.fillStyle = "#ffe7a3"; ctx.fillRect(x - 1, 0, 2, ground); ctx.globalAlpha = 1; return; }
                const e = Math.min(1, (k - 0.45) / 0.12), fade = 1 - Math.max(0, (k - 0.75) / 0.85), bw = w * (0.6 + 0.4 * e) * fade;
                ctx.globalCompositeOperation = "lighter";
                const g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
                g.addColorStop(0, "rgba(255,214,120,0)"); g.addColorStop(0.35, `rgba(255,214,120,${0.55 * fade})`); g.addColorStop(0.5, `rgba(255,252,236,${0.95 * fade})`); g.addColorStop(0.65, `rgba(255,214,120,${0.55 * fade})`); g.addColorStop(1, "rgba(255,214,120,0)");
                ctx.fillStyle = g; ctx.fillRect(x - bw, 0, bw * 2, ground * e);
                halo(x, ground, bw * 2.4, "#ffd06b", fade);
                for (let i = 0; i < 4; i++) { const yy = (this.t * 900 + i * ground / 4) % ground; halo(x + Math.sin(i * 7 + this.t * 9) * bw * 0.3, yy, 8, "#ffffff", 0.7 * fade); }
                ctx.globalCompositeOperation = "source-over";
            } };
    }
    function featherFly(y: number, dir: number, delay: number) {
        const dark = Math.random() < 0.5, s = rand(0.8, 1.6), v = rand(380, 620) * (1 + level * 0.1);
        return { x: dir > 0 ? -60 : W + 60, y, vx: dir * v, ph: rand(0, TAU), rot: rand(0, TAU), t: -delay, life: 5,
            step(dt: number) { if (this.t < 0) return; this.x += this.vx * dt; this.y += Math.sin(this.t * 6 + this.ph) * 80 * dt; this.rot += dt * 4 * dir; if (this.x < -80 || this.x > W + 80) this.dead = true; },
            draw() {
                if (this.t < 0) return;
                ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); ctx.scale(s, s * Math.abs(Math.cos(this.t * 5 + this.ph)) * 0.6 + s * 0.4);
                ctx.fillStyle = dark ? "#1c1230" : "#ffffff";
                ctx.beginPath(); ctx.moveTo(0, -16); ctx.quadraticCurveTo(8, -6, 4, 12); ctx.lineTo(0, 16); ctx.lineTo(-4, 12); ctx.quadraticCurveTo(-8, -6, 0, -16); ctx.fill();
                ctx.strokeStyle = dark ? "#9b6bff" : "#d9c4a0"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 18); ctx.stroke();
                ctx.restore();
                if (dark) halo(this.x, this.y, 14, "#7a3cff", 0.35);
            } };
    }
    function skyCrack() {
        // a crack races across the sky in jagged steps, glowing gold with violet light leaking out, then seals
        const pts = [[rand(0, 0.2) * W, rand(0.05, 0.5) * H]], branches = [];
        while (pts[pts.length - 1][0] < W * rand(0.7, 1.05)) { const [x, y] = pts[pts.length - 1]; pts.push([x + rand(40, 110), y + rand(-50, 50)]); if (Math.random() < 0.3) branches.push([[x, y], [x + rand(-40, 60), y + rand(30, 90)], [x + rand(-60, 80), y + rand(80, 160)]]); }
        return { t: 0, life: 2.6, draw() {
            const k = Math.min(1, this.t / 0.6), fade = 1 - Math.max(0, (this.t - 1.6) / 1), n = Math.max(2, Math.ceil(pts.length * k));
            ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round"; ctx.lineCap = "round";
            for (const [w, c, a] of [[16, "#7a3cff", 0.35], [7, "#ffd06b", 0.6], [2.5, "#ffffff", 1]]) {
                ctx.strokeStyle = c; ctx.lineWidth = w; ctx.globalAlpha = (a as any) * fade;
                ctx.beginPath(); pts.slice(0, n).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
                for (const b of branches) if (pts.indexOf(b[0]) < n) { ctx.lineWidth = (w as any) * 0.5; ctx.beginPath(); b.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
            }
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
            const tip = pts[n - 1]; if (k < 1) halo(tip[0], tip[1], 30, "#fff3c4", 1);
        } };
    }
    function haloFall() {
        // a broken halo tumbles down out of the sky, spinning, and shatters into gold
        const r = rand(26, 46) * (1 + level * 0.1), ground = H * rand(0.75, 0.95);
        return { x: rand(0.1, 0.9) * W, y: -60, vy: rand(160, 260), vx: rand(-60, 60), rot: rand(0, TAU), vr: rand(-3, 3), t: 0, life: 7, gap: rand(0.6, 1.3),
            step(dt: number) { this.vy += 260 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.rot += this.vr * dt; if (this.y > ground) { this.dead = true; debris(this.x, this.y, 22, ["#ffd06b", "#fff6d8", "#c9902f"], [140, 420], [2, 4.5], 380); ring(this.x, this.y, "#ffd06b", 110, 0.6, 5); } },
            draw() {
                ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); ctx.scale(1, 0.35);
                glow("#ffd06b", 20); ctx.strokeStyle = "#f2c25a"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, r, this.gap, TAU - 0.3); ctx.stroke();
                ctx.strokeStyle = "#fff6d8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, this.gap + 0.2, TAU - 0.5); ctx.stroke(); noGlow();
                ctx.restore();
            } };
    }
    function corruptOrb(x: number, y: number) {
        const r = rand(8, 18), top = H * rand(0.1, 0.5);
        return { x, y, vy: -rand(120, 220), t: 0, life: 8, ph: rand(0, TAU),
            step(dt: number) { this.y += this.vy * dt; this.x += Math.sin(this.t * 3 + this.ph) * 40 * dt; if (this.y < top) { this.dead = true; debris(this.x, this.y, 14, ["#9b6bff", "#c49bff", "#2a0f5a"], [80, 260], [2, 4], 60, [0.5, 1]); ring(this.x, this.y, "#9b6bff", 70, 0.5, 4); } },
            draw() { halo(this.x, this.y, r * 3.2, "#7a3cff", 0.8); circle(this.x, this.y, r, radial(this.x - r * 0.3, this.y - r * 0.3, r * 1.4, [[0, "#e3c8ff"], [0.5, "#7a3cff"], [1, "#1a0640"]])); } };
    }

    // ---- the pieces ----
    function shootingStar() {
        const x = rand(0, W), y = rand(-40, H * 0.3), a = rand(0.35, 0.6), v = rand(900, 1300);
        return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, path: [], t: 0, life: 2,
            step(dt: number) { this.x += this.vx * dt; this.y += this.vy * dt; this.path.push([this.x, this.y]); if (this.path.length > 14) this.path.shift(); },
            draw() { ctx.globalCompositeOperation = "lighter"; trail(this.path, "#cfe9ff", 3); ctx.globalCompositeOperation = "source-over"; circle(this.x, this.y, 2.5, "#fff"); } };
    }
    function planetCrash() {
        const y = rand(0.15, 0.5) * H, mid = rand(0.3, 0.7) * W, r1 = rand(26, 46) * (1 + level * 0.15), r2 = rand(20, 40) * (1 + level * 0.15);
        const colors = [["#ff9f6b", "#c4532c"], ["#7ad7ff", "#2f6fbf"], ["#b48cff", "#5b3a9e"], ["#9be36b", "#3f8f3a"], ["#ffd23f", "#c48a12"]];
        const [c1, c2] = [pick(colors), pick(colors)];
        const planet = (x: number, dir: number, r: number, c) => add({ x, y, dir, r, t: 0, life: 9, step(dt: number) { this.x += this.dir * 110 * (1 + level * 0.2) * dt; if (Math.abs(this.x - mid) < this.r * 0.6) this.dead = true; },
            draw() { glow(c[0], 30); circle(this.x, this.y, this.r, radial(this.x - this.r * 0.35, this.y - this.r * 0.35, this.r * 1.5, [[0, "#fff"], [0.25, c[0]], [1, c[1]]])); noGlow();
                ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(this.x, this.y, this.r * 1.6, this.r * 0.35, -0.3, 0, TAU); ctx.stroke(); } });
        const a = planet(mid - W * 0.32, 1, r1, c1), b = planet(mid + W * 0.32, -1, r2, c2);
        const watch = add({ t: 0, life: 12, step() { if (a.dead && b.dead) { this.dead = true; boom(mid, y, ["#ffffff", c1[0], c2[0], c1[1], c2[1]], 2.4); ring(mid, y, "#fff", 520, 1.4, 12); } }, draw() {} });
        return watch;
    }
    function geyser(colors: string[]) {
        const x = rand(0.05, 0.95) * W, h = H * rand(0.35, 0.65) * (1 + level * 0.12), w = rand(20, 30) * (1 + level * 0.1), seed = rand(0, 9);
        add({ t: 0, life: 1.8, draw() {
            const k = this.t / this.life, up = Math.sin(Math.min(1, k * 2.2) * Math.PI / 2) * h * (k < 0.68 ? 1 : 1 - (k - 0.68) / 0.32);
            ctx.globalCompositeOperation = "lighter";
            halo(x, H - up * 0.45, up * 0.5, colors[1], 0.5 * Math.min(1, up / h)); halo(x, H, w * 4.5, colors[1], 0.8 * Math.min(1, up / h * 2));
            ctx.globalCompositeOperation = "source-over";
            if (up < 4) return;
            for (const [ww, tall, ci, wob] of [[1.7, 1, 2, 13], [1.1, 0.96, 1, 11], [0.48, 0.9, 0, 9]]) {
                const side = (d: number, i: number) => { const u = i / 8; return [x + d * w * ww * (1.35 - u * 0.95) * (1 + Math.sin(this.t * wob + i * 2.3 + d) * 0.18), H + 8 - (up * tall + 8) * u]; };
                const pts = []; for (let i = 0; i <= 8; i++) pts.push(side(-1, i));
                pts.push([x + Math.sin(this.t * wob) * 5, H - up * tall - w * ww * 0.8]);
                for (let i = 8; i >= 0; i--) pts.push(side(1, i));
                (poly as any)(pts, colors[ci]);
            }
            ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round";
            for (let i = 0; i < 6; i++) { const q = (this.t * 2.1 + i / 6 + seed) % 1, lx = x + Math.sin(i * 12.9 + seed) * w * 0.6; ctx.globalAlpha = (1 - q) * 0.75; ctx.lineWidth = 3.5 - q * 2; ctx.beginPath(); ctx.moveTo(lx, H - q * up * 0.9); ctx.lineTo(lx, H - q * up * 0.9 - 22); ctx.stroke(); }
            for (let i = 0; i < 18; i++) {                                     // drops thrown off the crown, falling back
                const q = (this.t * 1.5 + i / 18 + seed) % 1, d = (i % 2 ? 1 : -1) * (0.4 + (i % 5) * 0.22), sx = x + d * w * (0.5 + q * 4.2), sy = H - up * (0.92 + Math.sin(q * Math.PI) * 0.24) + q * q * up * 0.65;
                ctx.globalAlpha = Math.min(1, (1 - q) * 1.6); circle(sx, sy, (3 + (i % 3) * 2.2) * (1 - q * 0.4), colors[i % 3 ? 1 : 0]);
            }
            ctx.globalAlpha = 1;
            for (let i = -3; i <= 3; i++) circle(x + i * w * 0.78, H + 6, w * (0.95 - Math.abs(i) * 0.17) * (1 + Math.sin(this.t * 14 + i * 2) * 0.18), colors[Math.abs(i) > 1 ? 2 : 1]);
            circle(x, H + 3, w * 0.55, colors[0]);
        } });
        debris(x, H - h * 0.8, 20, colors, [100, 380], [3, 7], 500, [0.8, 1.6]);
    }
    function tornado(colors: string[], kind = "wind") {
        const x0 = Math.random() < 0.5 ? -100 : W + 100, dir = x0 < 0 ? 1 : -1, hgt = H * rand(0.6, 0.9), parts = Array.from({ length: 70 }, () => ({ k: Math.random(), a: rand(0, TAU), c: pick(colors) }));
        return add({ x: x0, t: 0, life: 9, step(dt: number) { this.x += dir * W / 7 * dt * (1 + level * 0.15); if (this.x < -200 || this.x > W + 200) this.dead = this.t > 1; },
            draw() {
                for (const p of parts) {
                    p.a += (0.12 + (1 - p.k) * 0.12) * U.beat();
                    const y = H - p.k * hgt, rad = 20 + p.k * p.k * 160 * (1 + level * 0.1), px = this.x + Math.cos(p.a) * rad + Math.sin(this.t * 3 + p.k * 6) * 20, depth = Math.sin(p.a);
                    ctx.globalAlpha = 0.35 + depth * 0.3;
                    if (kind === "petal" || kind === "leaf") { ctx.save(); ctx.translate(px, y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, 8, 4, 0, 0, TAU); ctx.fill(); ctx.restore(); }
                    else circle(px, y, kind === "sand" ? 3 : 5 + p.k * 6, p.c);
                }
                ctx.globalAlpha = 1;
            } });
    }
    function lightning() {
        const x = rand(0.05, 0.95) * W, segs = bolt(x, -10, x + rand(-200, 200), H * rand(0.7, 1), 60);
        flash = U.flash(0.35); flashColor = "#cfe0ff"; shake = Math.max(shake, 5);
        add({ t: 0, life: 0.45, draw() { const k = this.t / this.life; drawBolt(segs, "#9fc4ff", k < 0.15 ? 1 : k < 0.3 ? 0.4 : k < 0.45 ? 1 : 1 - k); } });
        if (level >= 2 && Math.random() < 0.5) setTimeout(() => cv && lightning(), 180);
    }
    function streak(color: string, speed: number, slant: number) {
        return { x: rand(-100, W + 100), y: rand(-H * 0.2, 0), vx: speed * slant * 0.3, vy: speed, len: rand(14, 28), t: 0, life: 3,
            step(dt: number) { this.x += this.vx * dt; this.y += this.vy * dt; if (this.y > H + 30) this.dead = true; },
            draw() { ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x - this.vx * 0.03, this.y - this.len); ctx.stroke(); } };
    }
    function floater({ c, s, vx, vy, life, fromLeft }) {
        return { x: fromLeft ? rand(-W * 0.3, 0) : rand(0, W), y: rand(0, H), vx, vy, t: 0, life,
            step(dt: number) { this.x += this.vx * dt; this.y += this.vy * dt + Math.sin(this.t * 4) * 0.5; },
            draw() { ctx.globalAlpha = Math.min(1, (this.life - this.t)); circle(this.x, this.y, s, c); ctx.globalAlpha = 1; } };
    }
    function scribble(color: string) {
        const pts = [], x0 = rand(0.05, 0.8) * W, y0 = rand(0.05, 0.8) * H, n = 26;
        let x = x0, y = y0, a = rand(0, TAU);
        for (let i = 0; i < n; i++) { a += rand(-1.6, 1.6); x += Math.cos(a) * 40; y += Math.sin(a) * 26; pts.push([x, y]); }
        add({ t: 0, life: 2.6, draw() {
            const k = Math.min(1, this.t / 0.9), m = Math.max(2, Math.floor(pts.length * k));
            ctx.globalAlpha = this.t > 1.8 ? 1 - (this.t - 1.8) / 0.8 : 1;
            ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.beginPath(); pts.slice(0, m).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
            // the giant pencil drawing it
            const [px, py] = pts[m - 1];
            ctx.save(); ctx.translate(px, py); ctx.rotate(-0.7);
            (poly as any)([[0, 0], [10, -22], [-10, -22]], "#f2d2a2"); (poly as any)([[0, 0], [4, -9], [-4, -9]], color);
            ctx.fillStyle = "#ffd23f"; ctx.fillRect(-10, -120, 20, 98); ctx.fillStyle = "#ff8fa3"; ctx.fillRect(-10, -136, 20, 16);
            ctx.restore(); ctx.globalAlpha = 1;
        } });
    }
    function plane(fill: string, line: string) {
        const dir = Math.random() < 0.5 ? 1 : -1, y0 = rand(0.1, 0.6) * H;
        return { x: dir > 0 ? -60 : W + 60, y: y0, t: 0, life: 8, path: [],
            step(dt: number) { this.x += dir * 300 * (1 + level * 0.15) * dt; this.y = y0 + Math.sin(this.t * 2.5) * 60; this.path.push([this.x, this.y]); if (this.path.length > 30) this.path.shift(); if (this.x < -100 || this.x > W + 100) this.dead = true; },
            draw() {
                ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.setLineDash([6, 8]); ctx.lineWidth = 2; ctx.beginPath(); this.path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([]);
                ctx.save(); ctx.translate(this.x, this.y); ctx.scale(dir, 1); ctx.rotate(Math.cos(this.t * 2.5) * 0.4);
                poly([[26, 0], [-18, -14], [-8, 0]], fill, line); poly([[26, 0], [-18, 12], [-8, 0]], "#e6e8ef", line);
                ctx.restore();
            } };
    }
    function splat(x: number, y: number, color: string, r: number) {
        const blobs = Array.from({ length: 9 }, () => [rand(0, TAU), rand(0.5, 1.4) * r, rand(0.15, 0.35) * r]);
        add({ t: 0, life: 3, draw() {
            const k = Math.min(1, this.t / 0.15);
            ctx.globalAlpha = this.t > 2.2 ? 1 - (this.t - 2.2) / 0.8 : 0.9;
            circle(x, y, r * k, color);
            for (const [a, d, s] of blobs) circle(x + Math.cos(a) * d * k, y + Math.sin(a) * d * k, s * k, color);
            ctx.globalAlpha = 1;
        } });
    }
    function vine(color: string) {
        const side = pick(["left", "right", "bottom"]), pts = [];
        let x = side === "left" ? -10 : side === "right" ? W + 10 : rand(0, W), y = side === "bottom" ? H + 10 : rand(0.2, 0.9) * H, a = side === "left" ? 0 : side === "right" ? Math.PI : -Math.PI / 2;
        pts.push([x, y]);
        let turn = rand(-0.1, 0.1);
        for (let i = 0; i < 36; i++) { turn = U.clamp(turn + rand(-0.14, 0.14), -0.24, 0.24); a += turn; x += Math.cos(a) * 17; y += Math.sin(a) * 17; pts.push([x, y]); }
        const thick = rand(15, 22) * (1 + level * 0.08), leaf = color[1] === "3" || color[1] === "2" ? "#7fce5a" : "#a8784a", flower = pick(["#ff7ab8", "#e3b8ff", "#fff2f8"]);
        add({ t: 0, life: 4.2, draw() {
            const k = Math.min(1, this.t / 1.2), m = Math.max(3, Math.floor(pts.length * k)), grown = pts.slice(0, m);
            ctx.globalAlpha = this.t > 3.2 ? 4.2 - this.t : 1;
            ribbon(grown, (u: number) => thick * (1 - u * 0.82), color, "rgba(14,34,10,.85)", 2.5);
            (ribbon as any)(grown, (u: number) => thick * (1 - u * 0.82) * 0.22, "rgba(230,255,200,.32)");
            for (let i = 3; i < m - 1; i += 3) {
                const [px, py] = grown[i], [bx, by] = grown[i + 1], d = Math.atan2(by - py, bx - px), s = i % 6 ? 1 : -1, grow = Math.min(1, (m - i) / 5), len = (24 - i * 0.35) * grow;
                ctx.save(); ctx.translate(px, py); ctx.rotate(d + s * 1.15 + Math.sin(this.t * 5 + i) * 0.14);
                ctx.fillStyle = leaf; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.55, len * 1.25, 0); ctx.quadraticCurveTo(len * 0.5, len * 0.55, 0, 0); ctx.fill();
                ctx.strokeStyle = "rgba(14,34,10,.7)"; ctx.lineWidth = 1.3; ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
                ctx.restore();
                if (i % 9 === 0) { const r = 9 * grow; for (let j = 0; j < 5; j++) { const fa = j / 5 * TAU + this.t * 0.8; circle(px + Math.cos(fa) * r * 0.8, py + Math.sin(fa) * r * 0.8, r * 0.62, flower); } circle(px, py, r * 0.5, "#ffd23f"); }
                else { ctx.fillStyle = "#e8f2c8"; ctx.beginPath(); ctx.moveTo(px - 3, py); ctx.lineTo(px + Math.cos(d - s * 1.6) * thick * 0.75, py + Math.sin(d - s * 1.6) * thick * 0.75); ctx.lineTo(px + 3, py + 2); ctx.fill(); }
            }
            ctx.globalAlpha = 1;
        } });
    }
    function bee(y0: number, dir: number, delay: number) {
        return { x: dir > 0 ? -40 - delay * 300 : W + 40 + delay * 300, y: y0, t: 0, life: 9,
            step(dt: number) { this.x += dir * 260 * dt; this.y = y0 + Math.sin(this.t * 9 + delay * 20) * 18; if (this.t > 2 && (this.x < -80 || this.x > W + 80)) this.dead = true; },
            draw() { ctx.translate(this.x, this.y); ctx.scale(dir * 1.15, 1.15); ctx.rotate(Math.cos(this.t * 9 + delay * 20) * 0.2);
                const beat = Math.abs(Math.sin(this.t * 38 + delay * 50));
                for (const [wx, a] of [[-9, -0.55], [-1, 0.1]]) { ctx.fillStyle = "rgba(235,248,255,.78)"; ctx.beginPath(); ctx.ellipse(wx, -9 - beat * 5, 6, 5 + beat * 8, a, 0, TAU); ctx.fill(); ctx.strokeStyle = "rgba(60,80,110,.6)"; ctx.lineWidth = 0.9; ctx.stroke(); }
                put(art.bee(), 0, 0, 1); } };
    }
    function bouncer({ c, cap, s, gum }) {
        const spr = gum ? art.gumball(c) : art.acorn(c, cap), k = s / (gum ? 22 : 23) * 1.12;
        return { x: rand(0, W), y: -30, vx: rand(-80, 80), vy: rand(100, 260), s, t: 0, life: 7, bounces: 0, rot: rand(-0.6, 0.6),
            step(dt: number) { this.vy += 900 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.rot += this.vx * dt * 0.05;
                if (this.y > H - this.s && this.vy > 0) { this.y = H - this.s; this.vy *= -0.55; this.bounces++; if (this.bounces < 3) debris(this.x, H - 3, 4, gum ? [c, "#ffffff"] : ["#c8955a", "#6b4a2a"], [40, 160], [1.5, 3], 400, [0.3, 0.6]); if (this.bounces > 3) this.dead = true; } },
            draw() { const near = U.clamp(1 - (H - this.y) / (H * 0.4), 0, 1);
                ctx.fillStyle = `rgba(0,0,0,${(near * 0.25).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(this.x, H - 3, this.s * (0.5 + near * 0.6), this.s * 0.18, 0, 0, TAU); ctx.fill();
                ctx.translate(this.x, this.y); ctx.rotate(this.rot); put(spr, 0, 0, k); } };
    }
    function owl() {
        const dir = Math.random() < 0.5 ? 1 : -1, k = rand(1.15, 1.5) * (1 + level * 0.08);
        return { x: dir > 0 ? -220 : W + 220, t: 0, life: 7,
            step(dt: number) { this.x += dir * W / 3.4 * dt; if (this.t > 1 && (this.x < -260 || this.x > W + 260)) this.dead = true; if (U.chance(0.12)) add(plume(this.x - dir * 40, H * 0.25 + Math.sin(this.x / W * Math.PI) * H * 0.35)); },
            draw() {
                const y = H * 0.25 + Math.sin(this.x / W * Math.PI) * H * 0.35, flap = Math.sin(this.t * 8.5), tilt = Math.cos(this.x / W * Math.PI) * 0.22 * dir;
                ctx.translate(this.x, y + flap * 9); ctx.rotate(tilt); ctx.scale(k, k);
                const wing = art.owlWing();
                for (const s of [-1, 1]) { ctx.save(); ctx.scale(s, 1); ctx.translate(18, -2); ctx.rotate(flap * 0.55 - 0.1); ctx.drawImage(wing, -6, -65, wing.w, wing.h); ctx.restore(); }
                put(art.owlBody(), 0, 0, 1);
                ctx.globalCompositeOperation = "lighter"; for (const s of [-1, 1]) halo(s * 13, -22, 20, "#ffbf1f", 0.55 + 0.3 * Math.sin(this.t * 6));
            } };
    }
    // a feather shaken loose, drifting down
    function plume(x: number, y: number) {
        const ph = rand(0, TAU);
        return { x, y, t: 0, life: 2.4, step(dt: number) { this.y += 70 * dt; this.x += Math.sin(this.t * 4 + ph) * 60 * dt; },
            draw() { ctx.globalAlpha = Math.min(1, (this.life - this.t) * 2); ctx.translate(this.x, this.y); ctx.rotate(Math.sin(this.t * 4 + ph) * 0.8 + 1.4); ctx.fillStyle = "#b9844e"; ctx.beginPath(); ctx.ellipse(0, 0, 13, 4, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "#f2d8ac"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(12, 0); ctx.stroke(); } };
    }
    function branch() {
        const x = rand(0.05, 0.95) * W, len = rand(80, 160);
        return { x, y: -40, vy: 0, rot: rand(-1, 1), vr: rand(-2, 2), t: 0, life: 4,
            step(dt: number) { this.vy += 600 * dt; this.y += this.vy * dt; this.rot += this.vr * dt; if (this.y > H + 80) this.dead = true; },
            draw() { ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); ctx.strokeStyle = "#5b3a1a"; ctx.lineWidth = 8; ctx.lineCap = "round";
                ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(len / 2, 0); ctx.moveTo(0, 0); ctx.lineTo(len * 0.25, -len * 0.25); ctx.stroke();
                [[-len / 3, -6], [len / 4, 8], [len * 0.25, -len * 0.25]].forEach(([lx, ly]) => { ctx.fillStyle = "#e8792b"; ctx.beginPath(); ctx.ellipse(lx, ly, 12, 6, 0.5, 0, TAU); ctx.fill(); });
                ctx.restore(); } };
    }
    function lolly() {
        const x = rand(0.05, 0.95) * W, y = rand(0.15, 0.78) * H, k0 = rand(0.55, 0.9) * (1 + level * 0.08), spr = art.lolly(pick(["#ff5fa2", "#5ac8f5", "#9be36b", "#c08bff"])), spin = Math.random() < 0.5 ? 1 : -1;
        return { t: 0, life: 3.2,
            draw() { const k = this.t / this.life, s = Math.sin(Math.min(1, k * 3.2) * Math.PI / 2) * (k > 0.8 ? (1 - k) / 0.2 : 1) * (1 + Math.sin(Math.min(1, k * 2.4) * Math.PI) * 0.14) * k0;
                if (s < 0.02) return;
                ctx.translate(x, y); ctx.rotate(this.t * 5 * spin);
                halo(0, 0, 105 * s, "#ffd0ea", 0.45);
                ctx.drawImage(spr, -75 * s, -72 * s, spr.w * s, spr.h * s);
                for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - this.t * 9 * spin, d = (88 + Math.sin(this.t * 7 + i) * 9) * s; circle(Math.cos(a) * d, Math.sin(a) * d, 3.6 * s, ["#ffd23f", "#7ad7ff", "#ffffff"][i % 3]); } } };
    }
    function cane() {
        const dir = Math.random() < 0.5 ? 1 : -1, k = rand(0.85, 1.25) * (1 + level * 0.06);
        return { x: dir > 0 ? -60 : W + 60, y: rand(0.1, 0.8) * H, rot: 0, t: 0, life: 6, path: [],
            step(dt: number) { this.x += dir * 520 * dt; this.y += Math.sin(this.t * 4) * 70 * dt; this.rot += dir * 7 * dt; this.path.push([this.x, this.y]); if (this.path.length > 14) this.path.shift(); if (this.t > 0.5 && (this.x < -100 || this.x > W + 100)) this.dead = true; },
            draw() { ctx.globalCompositeOperation = "lighter"; trail(this.path, "#ff9ccf", 9); ctx.globalCompositeOperation = "source-over";
                ctx.globalAlpha = 0.3; ctx.save(); ctx.translate(this.x - dir * 22, this.y); ctx.rotate(this.rot - dir * 0.5); put(art.cane(), 0, 0, k); ctx.restore(); ctx.globalAlpha = 1;
                ctx.translate(this.x, this.y); ctx.rotate(this.rot); put(art.cane(), 0, 0, k); } };
    }
    function tentacle() {
        const x = rand(0.05, 0.95) * W, len = H * rand(0.4, 0.62) * (1 + level * 0.1), side = Math.random() < 0.5 ? 1 : -1, girth = rand(46, 62) * (1 + level * 0.08), ph = rand(0, 6);
        return { t: 0, life: 4,
            draw() { const k = this.t / this.life, up = Math.sin(Math.min(1, k * 2.2) * Math.PI / 2) * (k > 0.74 ? (1 - k) / 0.26 : 1), n = 30;
                if (up < 0.04) return;
                const pts = [[x, H + 30]];
                let px = x, py = H + 30;
                for (let i = 1; i <= n; i++) { const q = i / n, a = -Math.PI / 2 + Math.sin(q * 3.4 - this.t * 3 + ph) * 0.55 + side * Math.pow(Math.max(0, q - 0.52), 2) * 17; px += Math.cos(a) * (len * up + 30) / n; py += Math.sin(a) * (len * up + 30) / n; pts.push([px, py]); }
                const g = (u: number) => girth * Math.pow(1 - u, 0.85) + 3;
                ribbon(pts, g, across(x - girth * 1.6, x + girth * 1.6, [[0, "#4a1660"], [0.4, "#a547c2"], [0.6, "#8a34a8"], [1, "#38104e"]]), "rgba(26,6,40,.9)", 3);
                (ribbon as any)(pts.slice(0, -3), (u: number) => g(u * (n - 3) / n) * 0.16, "rgba(240,190,255,.35)");
                for (let i = 2; i < n - 1; i++) {                               // suckers down the inner side
                    const [ax, ay] = pts[i - 1], [bx, by] = pts[i + 1], d = Math.hypot(bx - ax, by - ay) || 1, w = g(i / n), sx = pts[i][0] - side * (by - ay) / d * w * 0.27, sy = pts[i][1] + side * (bx - ax) / d * w * 0.27, r = w * 0.17;
                    circle(sx, sy, r, "#f2c6ff"); circle(sx, sy, r * 0.52, "#8a3a9e"); circle(sx - r * 0.2, sy - r * 0.2, r * 0.16, "#fff");
                }
                for (let i = -4; i <= 4; i++) { ctx.globalAlpha = 0.9; circle(x + i * girth * 0.28, H - 4 + Math.sin(this.t * 9 + i * 2) * 5, girth * (0.3 - Math.abs(i) * 0.04), i % 2 ? "#dff6ff" : "#8fd6f2"); }
                ctx.globalAlpha = 1;
                if (!this.splashed) { this.splashed = true; debris(x, H, 18, ["#dff6ff", "#8fd6f2", "#ffffff"], [100, 340], [2, 5], 520, [0.5, 1]); } } };
    }
    function wave() {
        const dir = Math.random() < 0.5 ? 1 : -1, hgt = H * rand(0.28, 0.42) * (1 + level * 0.1);
        // (drawn rolling to the right, then mirrored for one going left)
        return { x: -W * 0.55, t: 0, life: 7,
            step(dt: number) { this.x += W * 0.45 * dt; if (this.x - W * 0.6 > W) this.dead = true; },
            draw() {
                if (dir < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
                const c = this.x, top = H - hgt;
                const body = () => { ctx.beginPath(); ctx.moveTo(c - W * 0.62, H + 20); ctx.bezierCurveTo(c - W * 0.3, H - hgt * 0.15, c - 110, top - hgt * 0.14, c + 70, top + hgt * 0.1);
                    ctx.bezierCurveTo(c + 170, top + hgt * 0.22, c + 150, top + hgt * 0.5, c + 92, top + hgt * 0.42); ctx.bezierCurveTo(c + 110, top + hgt * 0.28, c + 40, top + hgt * 0.3, c + 36, top + hgt * 0.52);
                    ctx.bezierCurveTo(c + 80, H - hgt * 0.2, c + 220, H - hgt * 0.08, c + W * 0.3, H + 20); ctx.closePath(); };
                body(); ctx.fillStyle = down(top, H, [[0, "rgba(170,240,255,.95)"], [0.25, "rgba(48,168,216,.93)"], [0.7, "rgba(16,92,164,.93)"], [1, "rgba(6,40,92,.95)"]]); ctx.fill();
                ctx.save(); ctx.clip();
                for (let i = 0; i < 9; i++) {                                   // the water's folds
                    ctx.strokeStyle = i % 2 ? "rgba(255,255,255,.3)" : "rgba(4,36,84,.45)"; ctx.lineWidth = 3 + (i % 3) * 2;
                    ctx.beginPath(); ctx.moveTo(c - W * 0.55, H - i * 6); ctx.bezierCurveTo(c - W * 0.26, H - hgt * 0.14 - i * 3, c - 140 + i * 18, top + hgt * (0.02 + i * 0.1), c + 60 + Math.sin(this.t * 4 + i) * 8, top + hgt * (0.14 + i * 0.1)); ctx.stroke();
                }
                ctx.restore();
                body(); ctx.strokeStyle = "rgba(4,30,70,.7)"; ctx.lineWidth = 2.5; ctx.stroke();
                const crest = (u: number) => { const a = 1 - u; return [c - 230 * a * a - 20 * 2 * a * u + 150 * u * u, top + hgt * 0.14 * a * a - hgt * 0.12 * 2 * a * u + hgt * 0.34 * u * u]; };
                for (let i = 0; i <= 22; i++) { const u = i / 22, [fx, fy] = crest(u), r = (5 + u * 15) * (1 + Math.sin(this.t * 10 + i * 1.7) * 0.2); circle(fx, fy + 2, r, "#bfeeff"); circle(fx - r * 0.2, fy - r * 0.25, r * 0.72, "#ffffff"); }
                for (let i = 0; i < 7; i++) { const [fx, fy] = crest(0.72 + i * 0.045); circle(fx + 8 - i * 3, fy + 20 + i * 8 + Math.sin(this.t * 12 + i) * 5, 8 - i * 0.7, "#e9faff"); }
                for (let i = 0; i < 34; i++) { const q = (this.t * 1.3 + i * 0.137) % 1, [fx, fy] = crest((i * 0.31) % 1); ctx.globalAlpha = 1 - q; circle(fx + q * (60 + (i % 5) * 22), fy - Math.sin(q * Math.PI) * (28 + (i % 4) * 18) + q * q * 60, 3.4 - q * 2, "#ffffff"); }
                ctx.globalAlpha = 1;
            } };
    }
    function bubble(x: number, y: number) {
        const s = rand(3, 12);
        return { x, y, t: 0, life: 6, step(dt: number) { this.y -= (120 + 40 / s * 10) * dt; this.x += Math.sin(this.t * 4 + s) * 1.2; if (this.y < -20) this.dead = true; },
            draw() { ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(this.x, this.y, s, 0, TAU); ctx.stroke(); circle(this.x - s * 0.35, this.y - s * 0.35, s * 0.25, "rgba(255,255,255,.9)"); } };
    }
    function whirl(color: string) {
        const x = rand(0.25, 0.75) * W, y = rand(0.25, 0.6) * H;
        return { t: 0, life: 4, draw() { const k = this.t / this.life, a = Math.sin(k * Math.PI);
            ctx.strokeStyle = color; ctx.globalAlpha = a * 0.7;
            for (let j = 0; j < 4; j++) { ctx.lineWidth = 4 - j * 0.7; ctx.beginPath(); for (let i = 0; i < 80; i++) { const q = i / 80, ang = q * 12 + this.t * 5 + j * 1.5, r = q * 200 * (1 + level * 0.12); const px = x + Math.cos(ang) * r, py = y + Math.sin(ang) * r * 0.45; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
            ctx.globalAlpha = 1; } };
    }
    function snowball() {
        const dir = Math.random() < 0.5 ? 1 : -1, r = rand(44, 82) * (1 + level * 0.12), k = r / 70;
        return { x: dir > 0 ? -r : W + r, rot: 0, t: 0, life: 8, from: dir > 0 ? -r : W + r,
            step(dt: number) { this.x += dir * 360 * dt; this.rot += dir * 360 * dt / r; if (U.chance(0.7)) debris(this.x - dir * r * 0.65, H - 8, 1, ["#ffffff", "#e8f8ff", "#bfdcf2"], [50, 200], [2, 5], 340, [0.4, 0.9]); if (this.t > 1 && (this.x < -2 * r || this.x > W + 2 * r)) this.dead = true; },
            draw() {
                const y = H - r + 4 - Math.abs(Math.sin(this.x / r * 0.9)) * r * 0.14;
                ctx.fillStyle = across(this.x - dir * r * 5, this.x, dir > 0 ? [[0, "rgba(150,190,225,0)"], [1, "rgba(150,190,225,.6)"]] : [[0, "rgba(150,190,225,0)"], [1, "rgba(150,190,225,.6)"]]);
                ctx.beginPath(); ctx.moveTo(this.x - dir * r * 5, H - 3); ctx.quadraticCurveTo(this.x - dir * r * 2, H - r * 0.28, this.x, H - r * 0.22); ctx.lineTo(this.x, H + 4); ctx.fill();
                ctx.fillStyle = "rgba(40,80,120,.28)"; ctx.beginPath(); ctx.ellipse(this.x, H - 3, r * 0.95, r * 0.14, 0, 0, TAU); ctx.fill();
                ctx.save(); ctx.translate(this.x, y); ctx.rotate(this.rot); put(art.snowball(), 0, 0, k); ctx.restore();
                ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(this.x - r * 0.3, y - r * 0.34, r * 0.3, 0, TAU); ctx.fill();
            } };
    }
    function cloudBank(kind: string, fast?: boolean, high?: boolean) {
        const dir = Math.random() < 0.5 ? 1 : -1, k = (high ? rand(1.7, 2.4) : fast ? rand(0.6, 0.95) : rand(1.2, 1.8)) * (1 + level * 0.06), v = Math.floor(rand(0, 3)), spr = art.cloud(kind, v);
        const y = high ? rand(-0.03, 0.05) * H : fast ? rand(0.05, 0.6) * H : H * rand(0.84, 0.95), half = spr.w * k / 2;
        return { x: dir > 0 ? -half : W + half, t: 0, life: 12,
            step(dt: number) { this.x += dir * (fast ? 460 : high ? 150 : 230) * dt; if (this.t > 1 && (this.x < -half - 20 || this.x > W + half + 20)) this.dead = true; },
            draw() { ctx.globalAlpha = Math.min(1, this.t * 2) * (kind === "storm" ? 0.92 : 0.88); put(spr, this.x, y + Math.sin(this.t * 1.4 + v) * 6, k, high ? k * 0.75 : k); } };
    }
    function bird(y0: number, dir: number, delay: number) {
        return { x: dir > 0 ? -40 - delay * 400 : W + 40 + delay * 400, t: 0, life: 9,
            step(dt: number) { this.x += dir * 380 * dt; if (this.t > 2 && (this.x < -80 || this.x > W + 80)) this.dead = true; },
            draw() { const y = y0 + Math.sin(this.t * 3 + delay * 9) * 10, f = Math.sin(this.t * 16 + delay * 30) * 8;
                ctx.strokeStyle = "rgba(43,34,51,.8)"; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(this.x - 12, y - f); ctx.quadraticCurveTo(this.x - 5, y - 4, this.x, y); ctx.quadraticCurveTo(this.x + 5, y - 4, this.x + 12, y - f); ctx.stroke(); } };
    }
    function windLine() {
        const y = rand(0, H), len = rand(120, 280);
        return { x: -len, t: 0, life: 3, step(dt: number) { this.x += 1400 * dt; if (this.x > W + len) this.dead = true; },
            draw() { const g = ctx.createLinearGradient(this.x - len, 0, this.x, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,.8)");
                ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.x - len, y); ctx.quadraticCurveTo(this.x - len / 2, y - 14, this.x, y); ctx.stroke(); } };
    }
    function scarab(y: number, dir: number, delay: number) {
        return { x: dir > 0 ? -30 - delay * 300 : W + 30 + delay * 300, t: 0, life: 10,
            step(dt: number) { this.x += dir * 200 * dt; if (this.t > 2 && (this.x < -60 || this.x > W + 60)) this.dead = true; if (U.chance(0.05)) debris(this.x - dir * 26, y + 16, 1, ["#f6d48f", "#c98a3c"], [20, 80], [1.5, 3], 200, [0.3, 0.7]); },
            draw() { const yy = y + Math.sin(this.t * 12 + delay * 40) * 2.5; ctx.translate(this.x, yy); ctx.scale(dir * 1.15, 1.15);
                ctx.fillStyle = "rgba(60,30,6,.3)"; ctx.beginPath(); ctx.ellipse(0, 20, 28, 5, 0, 0, TAU); ctx.fill();
                ctx.strokeStyle = "#08222a"; ctx.lineWidth = 3; ctx.lineCap = "round";
                for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) { const swing = Math.sin(this.t * 24 + i * 2 + s) * 5; ctx.beginPath(); ctx.moveTo(i * 10 - 3, s * 9); ctx.lineTo(i * 13 - 3 + swing * 0.5, s * 20); ctx.lineTo(i * 15 + swing, s * 26); ctx.stroke(); }
                put(art.scarab(), 0, 0, 1); } };
    }
    function glyph() {
        const x = rand(0.08, 0.92) * W, y = rand(0.12, 0.6) * H, ch = pick(["𓂀", "𓆣", "𓋹", "𓃭", "𓅓", "𓁹", "𓊽"]), s = rand(46, 78) * (1 + level * 0.08), turn = Math.random() < 0.5 ? 1 : -1;
        return { t: 0, life: 2.6, draw() {
            const k = this.t / this.life, a = Math.sin(k * Math.PI);
            ctx.translate(x, y - k * 34); ctx.globalAlpha = a;
            ctx.globalCompositeOperation = "lighter"; halo(0, 0, s * 1.7, "#ffcf6b", 0.8 * a); ctx.globalCompositeOperation = "source-over";
            ctx.strokeStyle = "#fff1b8"; ctx.save(); ctx.rotate(this.t * 0.9 * turn);
            ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, s * 0.86, 0, TAU); ctx.stroke(); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, s * 1.02, 0, TAU); ctx.stroke();
            for (let i = 0; i < 16; i++) { const t = i / 16 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(t) * s * 1.02, Math.sin(t) * s * 1.02); ctx.lineTo(Math.cos(t) * s * (i % 2 ? 1.14 : 1.3), Math.sin(t) * s * (i % 2 ? 1.14 : 1.3)); ctx.stroke(); }
            ctx.rotate(-this.t * 2 * turn); poly(Array.from({ length: 3 }, (_, i) => [Math.cos(i / 3 * TAU) * s * 0.86, Math.sin(i / 3 * TAU) * s * 0.86]), null, "rgba(255,220,130,.6)", 1.5); ctx.restore();
            circle(0, 0, s * 0.66, "rgba(74,40,10,.78)");
            ctx.font = `${s * 0.86}px "Segoe UI Historic", serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; glow("#ffcf6b", 18); ctx.fillStyle = "#fff4cc"; ctx.fillText(ch, 0, s * 0.04); noGlow();
        } };
    }
    function firework() {
        const x = rand(0.1, 0.9) * W, top = rand(0.1, 0.45) * H, c = pick(["#ff5c6c", "#ffd23f", "#4fa3e8", "#7dff6b", "#ff9ccf", "#c08bff"]), c2 = pick(["#ffffff", "#ffd23f", "#7ad7ff", "#ff9ccf"]);
        add({ x, y: H, t: 0, life: 4, path: [],
            step(dt: number) { this.y -= 900 * dt; this.x += Math.sin(this.t * 22) * 40 * dt; this.path.push([this.x, this.y]); if (this.path.length > 14) this.path.shift();
                if (this.y <= top) { this.dead = true; shell(this.x, this.y, c, c2); } },
            draw() { ctx.globalCompositeOperation = "lighter"; trail(this.path, c, 4); halo(this.x, this.y, 18, "#fff0c0", 1); circle(this.x, this.y, 3, "#ffffff"); } });
    }
    // the burst: two shells of comets that droop as they fade, glitter at their tips and a bright heart
    function shell(x: number, y: number, c, c2) {
        const big = (1 + level * 0.12) * rand(0.85, 1.25), n = 34;
        const stars = Array.from({ length: n * 2 }, (_, i) => { const outer = i < n, a = (i % n) / n * TAU + (outer ? 0 : TAU / n / 2) + rand(-0.05, 0.05), v = (outer ? rand(300, 360) : rand(150, 190)) * big; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: outer ? c : c2, ph: rand(0, 9) }; });
        add({ t: 0, life: 1.9, draw() {
            const t = this.t, fade = Math.max(0, 1 - t / this.life), at = (s, u: number) => { const d = (1 - Math.exp(-u * 2.4)) / 2.4; return [x + s.vx * d, y + s.vy * d + 90 * u * u]; };
            ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
            halo(x, y, 170 * big, c, Math.max(0, 0.9 - t * 1.4));
            for (const s of stars) {
                const [ax, ay] = at(s, t), [bx, by] = at(s, Math.max(0, t - 0.22));
                ctx.globalAlpha = fade * 0.55; ctx.strokeStyle = s.c; ctx.lineWidth = 4 * fade + 0.6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ax, ay); ctx.stroke();
                const twinkle = t > 0.9 ? Math.max(0, Math.sin(t * 38 + s.ph)) : 1;
                ctx.globalAlpha = fade * twinkle; circle(ax, ay, 2.6, "#ffffff"); halo(ax, ay, 11, s.c, fade * twinkle);
            }
            ctx.globalAlpha = 1;
        } });
        ring(x, y, c, 200 * big, 0.9, 3);
        flash = Math.max(flash, 0.09); flashColor = c;
    }
    function spotlight() {
        const x = Math.random() < 0.5 ? 40 : W - 40, c = pick([["255,240,180", "#ffe9a0"], ["255,150,200", "#ff9ccf"], ["150,220,255", "#9fdcff"]]), ph = rand(0, 6);
        return { t: 0, life: 4.5, draw() {
            const a = (x < W / 2 ? -0.9 : -2.24) + Math.sin(this.t * 1.5 + ph) * 0.55, len = Math.min(Math.hypot(W, H), H * 1.05), on = Math.sin(Math.min(1, this.t / this.life) * Math.PI), y = H - 18;
            const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
            ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = on;
            for (const [spread, strength] of [[0.13, 0.2], [0.06, 0.32]]) {
                const g = ctx.createLinearGradient(x, y, ex, ey); g.addColorStop(0, `rgba(${c[0]},${strength * 2})`); g.addColorStop(1, `rgba(${c[0]},${strength * 0.35})`);
                ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a - spread) * len, y + Math.sin(a - spread) * len); ctx.lineTo(x + Math.cos(a + spread) * len, y + Math.sin(a + spread) * len); ctx.fill();
            }
            ctx.save(); ctx.translate(ex, ey); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = `rgba(${c[0]},.3)`; ctx.beginPath(); ctx.ellipse(0, 0, len * 0.14, len * 0.045, 0, 0, TAU); ctx.fill(); ctx.restore();
            for (let i = 0; i < 14; i++) { const q = (this.t * 0.18 + i * 0.173) % 1, off = Math.sin(i * 9.7) * len * q * 0.09; halo(x + Math.cos(a) * len * q - Math.sin(a) * off, y + Math.sin(a) * len * q + Math.cos(a) * off, 6, c[1], on * 0.8); }
            ctx.globalCompositeOperation = "source-over";
            ctx.translate(x, y); poly([[-20, 20], [-8, 0], [8, 0], [20, 20]], "#2a1830", "#120a18", 2);
            ctx.rotate(a); poly([[-22, -15], [16, -22], [16, 22], [-22, 15]], "#4a3454", "#120a18", 2.5); ctx.fillStyle = c[1]; ctx.beginPath(); ctx.ellipse(17, 0, 7, 21, 0, 0, TAU); ctx.fill(); halo(20, 0, 42, c[1], on);
            ctx.globalAlpha = 1; } };
    }
    function invader(dx: number, y: number, c) {
        const map = ["0010000100", "0001001000", "0011111100", "0110110110", "1111111111", "1011111101", "1010000101", "0001101100"];
        return { x: -200 + dx, t: 0, life: 12, step(dt: number) { this.x += 160 * dt; if (this.x > W + 60) this.dead = true; },
            draw() { const s = 4, frame = Math.floor(this.t * 3) % 2, yy = y + Math.floor(this.t * 1.5) * 6;
                glow(c, 12); ctx.fillStyle = c;
                map.forEach((row, r) => [...row].forEach((v, q) => { if (v === "1") ctx.fillRect(this.x + q * s, yy + r * s + (r > 5 && frame ? s : 0), s, s); })); noGlow(); } };
    }
    function glitchBlock(colors = ["#2bf0ff", "#ff2bd6", "#ffe066", "#7dff6b", "#fff"]) {
        const x = rand(0, W), y = rand(0, H), w = rand(20, 160), h = rand(4, 22), c = pick(colors);
        return { t: 0, life: rand(0.1, 0.35), draw() { ctx.globalAlpha = 0.7; ctx.fillStyle = c; ctx.fillRect(x + rand(-8, 8), y, w, h); ctx.globalAlpha = 1; } };
    }
    function laser(c, grid?: boolean) {
        const horizontal = Math.random() < 0.5;
        return { t: 0, life: 2, draw() { const k = this.t / this.life, len = horizontal ? W : H, p = 20 + ((horizontal ? H : W) - 40) * k, on = Math.min(1, this.t * 5, (this.life - this.t) * 5);
            if (!horizontal) { ctx.translate(W, 0); ctx.rotate(Math.PI / 2); }       // draw it lying down either way
            const lines = grid ? [p - 80, p, p + 80] : [p];
            ctx.lineCap = "butt";
            for (const q of lines) {
                ctx.globalCompositeOperation = "lighter";
                for (const [w, a, col] of [[22, 0.14, c], [9, 0.4, c], [2.6, 1, "#ffffff"]]) { ctx.globalAlpha = a * on; ctx.strokeStyle = col; ctx.lineWidth = w * (1 + Math.sin(this.t * 40 + q) * 0.14); ctx.beginPath(); ctx.moveTo(16, q); ctx.lineTo(len - 16, q); ctx.stroke(); }
                for (let i = 0; i < 5; i++) halo((this.t * 900 + i * len / 5) % len, q, 13, c, on);
                ctx.globalAlpha = on; ctx.globalCompositeOperation = "source-over";
                for (const [ex, f] of [[0, 1], [len, -1]]) {                    // the emitters at each end
                    poly([[ex, q - 16], [ex + f * 14, q - 13], [ex + f * 24, q - 6], [ex + f * 24, q + 6], [ex + f * 14, q + 13], [ex, q + 16]], "#3a4252", "#0e121a", 2);
                    circle(ex + f * 23, q, 5.5, "#ffffff"); halo(ex + f * 24, q, 28, c, on);
                    for (let i = 0; i < 4; i++) { const t = rand(-1.2, 1.2), d = rand(8, 26); ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(ex + f * 24, q); ctx.lineTo(ex + f * (24 + Math.cos(t) * d), q + Math.sin(t) * d); ctx.stroke(); }
                }
            }
            ctx.globalAlpha = 1; } };
    }
    function tear() {
        const y = rand(0, H), h = rand(20, 70);
        return { t: 0, life: 0.3, draw() { if (!cv) return; const off = rand(-40, 40); ctx.drawImage(cv, 0, y * dpr(), cv.width, h * dpr(), off, y, W, h); ctx.fillStyle = "rgba(255,43,214,.15)"; ctx.fillRect(0, y, W, h); } };
    }
    function book() {
        const dir = Math.random() < 0.5 ? 1 : -1, y0 = rand(0.1, 0.7) * H, c = pick(["#8a2e40", "#2e4e8a", "#3f7a42", "#7a522e", "#563092"]), k = rand(1.15, 1.6) * (1 + level * 0.06);
        return { x: dir > 0 ? -60 : W + 60, t: 0, life: 9,
            step(dt: number) { this.x += dir * 240 * (1 + level * 0.15) * dt; if (this.t > 1 && (this.x < -100 || this.x > W + 100)) this.dead = true; if (U.chance(0.025)) add(leafOut(this.x, y0 + Math.sin(this.t * 3) * 40)); },
            draw() { const y = y0 + Math.sin(this.t * 3) * 40, f = Math.abs(Math.sin(this.t * 9)) * 0.85 + 0.15;
                ctx.translate(this.x, y); ctx.scale(dir * k, k); ctx.rotate(Math.cos(this.t * 3) * 0.18);
                halo(0, 4, 46, "#ffe2a0", 0.3);
                for (const s of [-1, 1]) {
                    const w = 32 * f, lift = (1 - f) * 15;
                    poly([[0, 0], [s * w, -14 - lift], [s * w, 13 - lift], [0, 25]], c, "#1c1026", 2);
                    (poly as any)([[0, 2], [s * (w - 4), -10 - lift], [s * (w - 4), 10 - lift], [0, 21]], s < 0 ? "#fbf3da" : "#efe0bc");
                    ctx.strokeStyle = "rgba(70,44,60,.5)"; ctx.lineWidth = 0.9;
                    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(s * 4, 6 + i * 4 - lift * 0.15); ctx.lineTo(s * (w - 8), -5 + i * 4.4 - lift); ctx.stroke(); }
                    ctx.fillStyle = "#e8c45a"; ctx.beginPath(); ctx.arc(s * (w - 1.6), -12.4 - lift, 2.4, 0, TAU); ctx.arc(s * (w - 1.6), 11.4 - lift, 2.4, 0, TAU); ctx.fill();
                }
                ctx.strokeStyle = "#e2283c"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(1, 22); ctx.quadraticCurveTo(-6, 34, -14 + Math.sin(this.t * 8) * 5, 38); ctx.stroke(); } };
    }
    // a page that slips out of a passing book
    function leafOut(x: number, y: number) { const p = page(); p.x = x; p.y = y; p.vx = rand(-60, 60); p.vy = rand(40, 120); p.life = 2.4; return p; }
    function ghost() {
        const x0 = rand(0.07, 0.93) * W, k0 = rand(0.75, 1.15) * (1 + level * 0.08), ph = rand(0, 6);
        return { t: 0, life: 4.4, draw() { const k = this.t / this.life, x = x0 + Math.sin(this.t * 2 + ph) * 60, y = H * (1 - k * 0.95) - 20;
            const a = Math.sin(k * Math.PI), lean = Math.cos(this.t * 2 + ph) * 0.22;
            ctx.globalCompositeOperation = "lighter"; for (let i = 3; i >= 1; i--) halo(x - Math.sin(this.t * 2 + ph - i * 0.35) * 14 + 14 * Math.sin(this.t * 2 + ph), y + i * 38 * k0, (30 - i * 6) * k0, "#7dffd4", a * 0.45);
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = a * 0.92; ctx.translate(x, y); ctx.rotate(lean); put(art.ghost(), 0, 0, k0 * (1 + Math.sin(this.t * 5) * 0.03), k0 * (1 - Math.sin(this.t * 5) * 0.04)); } };
    }
    function candle() {
        const x = rand(0.05, 0.95) * W, y0 = rand(0.3, 0.9) * H, k0 = rand(0.75, 1.1), ph = rand(0, 6);
        return { t: 0, life: 5, draw() { const k = this.t / this.life, y = y0 - k * 130, a = Math.sin(k * Math.PI), flick = Math.sin(this.t * 17 + ph) * 2 + Math.sin(this.t * 29) * 1.2;
            ctx.translate(x + Math.sin(this.t * 1.3 + ph) * 14, y); ctx.rotate(Math.sin(this.t * 1.7 + ph) * 0.09); ctx.scale(k0, k0);
            ctx.globalAlpha = a; ctx.globalCompositeOperation = "lighter"; halo(0, -38, 74 + flick * 4, "#ffb43f", a * 0.65); ctx.globalCompositeOperation = "source-over";
            put(art.candle(), 0, 0, 1);
            for (const [w, h, col] of [[9, 28, "#ff7a1f"], [5.6, 20, "#ffcf3f"], [2.6, 10, "#fff8d8"]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -79 + 55); ctx.bezierCurveTo(-w, -26, -w * 0.7, -26 - (h as any) * 0.55, flick, -25 - (h as any)); ctx.bezierCurveTo((w as any) * 0.7, -26 - (h as any) * 0.55, w, -26, 0, -24); ctx.fill(); } } };
    }
    function page() {
        return { x: rand(-W * 0.2, 0), y: rand(0, H), vx: rand(300, 600), vy: rand(-60, 60), rot: rand(0, 6), vr: rand(-6, 6), t: 0, life: 5,
            step(dt: number) { this.x += this.vx * dt; this.y += this.vy * dt + Math.sin(this.t * 5) * 2; this.rot += this.vr * dt; if (this.x > W + 60) this.dead = true; },
            draw() { ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); ctx.scale(1, Math.cos(this.t * 6)); ctx.fillStyle = "#f6ecd2"; ctx.fillRect(-14, -18, 28, 36);
                ctx.fillStyle = "rgba(43,34,51,.35)"; for (let i = 0; i < 5; i++) ctx.fillRect(-10, -12 + i * 6, 20, 1.5); ctx.restore(); } };
    }
    function spark(x: number, y: number) {
        const a = -Math.PI / 2 + rand(-0.6, 0.6), v = rand(250, 600);
        return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rand(0.6, 1.2),
            step(dt: number) { this.vy += 900 * dt; this.x += this.vx * dt; this.y += this.vy * dt; },
            draw() { ctx.strokeStyle = pick(["#ffe066", "#ffb21e", "#fff"]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x - this.vx * 0.02, this.y - this.vy * 0.02); ctx.stroke(); } };
    }
    function gear() {
        const v = Math.floor(rand(0, 4)), r = rand(24, 56) * (1 + level * 0.06);
        return { x: rand(0, W), y: -70, vx: rand(-120, 120), vy: rand(80, 200), rot: rand(0, 6), vr: rand(-5, 5), t: 0, life: 7, hits: 0,
            step(dt: number) { this.vy += 340 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.rot += this.vr * dt;
                if (this.y > H - r && this.vy > 0 && this.hits < 2) { this.hits++; this.y = H - r; this.vy *= -0.5; this.vr = this.vx / r; debris(this.x, H - 4, 16, ["#fff6c0", "#ffb21e", "#ffffff"], [150, 420], [1.5, 3], 800, [0.3, 0.7]); shake = Math.max(shake, 2.5); }
                if (this.y > H + 90) this.dead = true; },
            draw() { ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.arc(this.x + 9, this.y + 12, r * 0.94, 0, TAU); ctx.fill();
                ctx.translate(this.x, this.y); ctx.rotate(this.rot); put(art.gear(v), 0, 0, r / 56); } };
    }
    function arc(color = "#7ae0ff") {
        const x1 = rand(0, W), y1 = rand(0, H), x2 = x1 + rand(-300, 300), y2 = y1 + rand(-200, 200), segs = bolt(x1, y1, x2, y2, 30, 1);
        add({ t: 0, life: 0.35, draw() { drawBolt(segs, color, 1 - this.t / this.life); } });
        circle(x1, y1, 8, "#ffffff"); circle(x2, y2, 8, "#ffffff");
    }

    // ---- Supercharged Glitch's pieces ----
    function shard() {
        // a piece of the cracking glass drops, turning, catching the light, and smashes on the floor
        const k = rand(0.8, 1.7) * (1 + level * 0.08), ground = H * rand(0.8, 0.97), pts = [[-14, -24], [13, -13], [17, 15], [-3, 26], [-10, 4]].map(([x, y]) => [x * k, y * k]);
        return { x: rand(0.05, 0.95) * W, y: -50, vy: rand(180, 300), vx: rand(-50, 50), rot: rand(0, TAU), vr: rand(-5, 5), t: 0, life: 6,
            step(dt: number) { this.vy += 520 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.rot += this.vr * dt;
                if (this.y > ground) { this.dead = true; debris(this.x, this.y, 16, ["#ffffff", "#ffd8e8", "#ff6a8a"], [120, 420], [1.5, 4], 560, [0.4, 0.9]); ring(this.x, this.y, "#ffd8e8", 70 * k, 0.4, 3); } },
            draw() {
                ctx.translate(this.x, this.y); ctx.rotate(this.rot);
                const flash = Math.max(0, Math.sin(this.t * 9 + k * 7));
                poly(pts, `rgba(255,${Math.round(90 + flash * 150)},${Math.round(120 + flash * 120)},.55)`, "rgba(255,255,255,.9)", 2);
                ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.moveTo(-8 * k, -16 * k); ctx.lineTo(9 * k, 12 * k); ctx.stroke();
                if (flash > 0.8) halo(0, 0, 36 * k, "#ffd8e8", flash - 0.4);
            } };
    }
    function overload() {
        // power slams into one point from both sides and blows out in rings
        const x = rand(0.15, 0.85) * W, y = rand(0.15, 0.6) * H;
        const segs = [...bolt(-10, rand(0, H), x, y, 46, 1), ...bolt(W + 10, rand(0, H), x, y, 46, 1)];
        add({ t: 0, life: 0.5, draw() { const k = this.t / this.life; drawBolt(segs, "#f6ff3a", k < 0.2 ? 1 : k < 0.32 ? 0.35 : 1 - k); } });
        add({ t: 0, life: 1.1, draw() { const k = this.t / this.life; ctx.globalAlpha = 1 - k; ctx.font = `900 ${Math.round(30 + 22 * Math.min(1, k * 4))}px monospace`; ctx.textAlign = "center";
            ctx.fillStyle = "#23f0ff"; ctx.fillText("999%", x - 4 + rand(-2, 2), y - k * 70); ctx.fillStyle = "#f6ff3a"; ctx.fillText("999%", x + 3, y - k * 70); ctx.globalAlpha = 1; } });
        ring(x, y, "#f6ff3a", 230 * (1 + level * 0.1), 0.8, 8); ring(x, y, "#ff2a4d", 150, 0.6, 6);
        debris(x, y, 28, ["#f6ff3a", "#ff2a4d", "#ffffff", "#23f0ff"], [160, 520], [2, 4], 240);
        flash = Math.max(flash, U.flash(0.16)); flashColor = "#ff8a9a"; shake = Math.max(shake, 7);
    }

    let hiddenNow = false;
    const dpr = () => U.dpr(U.touch() ? 1 : 1.25);        // (a full-screen canvas: more pixels than this cost frames)
    // at low background detail a fight's arena has no debris (the credits, which are about the scenes, keep theirs)
    const quiet = () => U.detail.background === 0 && !cv.closest(".boss-arena.cr-show");
    function frame(now: number) {
        // (a boss fight, or a boss arena shown behind the credits: credits.js)
        if (!cv || !cv.isConnected || !(document.documentElement.classList.contains("in-boss") || cv.closest(".boss-arena.cr-show"))) { stop(); return false; }
        if (document.hidden || U.motion() === "still") { stopFrame = null; return false; }
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));      // a frame can be stamped just before "last": never step back
        last = now;
        if (U.rushing() || cv.closest(".asleep")) return true;                // typing fast, or at any pace on a phone (campaign.js puts the arena to sleep): what's in the air holds still, like the rest of the arena
        const d = dpr(), w = innerWidth, h = innerHeight;
        if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
        W = w; H = h;
        // spawn each set piece on its own clock: wilder every phase (level 1 = phase 2)
        const lite = U.motion() === "lite", rate = (0.7 + 0.45 * level) * (lite ? 0.5 : 1);
        for (const c of clocks) {
            c.acc += dt * rate;
            if (c.acc >= c.every) { c.acc -= c.every * rand(0.7, 1.3); try { c.fn(); } catch (err) { console.error("chaos", err); } }
        }
        ctx.setTransform(d, 0, 0, d, 0, 0);
        ctx.clearRect(0, 0, w, h);
        if (shake > 0.2) { ctx.translate(rand(-shake, shake), rand(-shake, shake)); shake *= Math.pow(0.9, dt * 60); }
        for (const a of actors) { a.t += dt; if (a.step) a.step(dt); if (a.t >= a.life) a.dead = true; }
        actors = actors.filter(a => !a.dead);
        for (const a of actors) { ctx.save(); try { a.draw(); } catch (err) { a.dead = true; } ctx.restore(); }
        // (a full-screen canvas with nothing on it is hidden, so it isn't composited every frame)
        const live = actors.length > 0 || flash > 0.01;
        if (live === hiddenNow) { hiddenNow = !live; cv.style.visibility = live ? "" : "hidden"; }
        if (flash > 0.01) { ctx.setTransform(d, 0, 0, d, 0, 0); ctx.globalAlpha = flash; ctx.fillStyle = flashColor; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; flash *= Math.pow(0.86, dt * 60); }
        return true;
    }
    function start(canvas, w, lvl, { showcase = false } = {}) {
        stop();
        if (!canvas || !WORLDS[w]) return;
        cv = canvas; ctx = cv.getContext("2d"); world = w; level = Math.max(0.4, lvl);
        const rate = 0.7 + 0.45 * level;
        // showcase: set piece i first goes off at about 0.3 + 0.7i seconds (then on its own clock as usual)
        clocks = WORLDS[w].map(([fn, every], i: number) => ({ fn, every, acc: showcase ? Math.max(0, every - (0.3 + i * 0.7) * rate) : every * Math.random() }));
        actors = []; flash = 0; shake = 0;
        last = performance.now();
        resume();
    }
    function stop() {
        if (stopFrame) stopFrame();
        stopFrame = null;
        actors = [];
        if (ctx && cv) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }
        if (cv) cv.style.visibility = "";
        hiddenNow = false;
        cv = null;
    }
    function resume() {
        if (cv && cv.isConnected && !document.hidden && U.motion() !== "still" && !quiet() && (document.documentElement.classList.contains("in-boss") || cv.closest(".boss-arena.cr-show")) && !stopFrame) {
            last = performance.now(); stopFrame = U.frames.add(frame, U.TOP, 0, "chaos");
        }
    }
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
        if (document.hidden) { if (stopFrame) stopFrame(); stopFrame = null; }
        else resume();
    });
    if (typeof Settings !== "undefined" && Settings.on) Settings.on((key: string) => {
        if (key !== "effects") return;
        if (stopFrame) stopFrame();
        stopFrame = null;
        if (cv && quiet()) { actors = []; flash = 0; hiddenNow = true; cv.style.visibility = "hidden"; }
        if (U.motion() !== "still") resume();
    });
    return { start, stop, get level() { return level; }, worlds: Object.keys(WORLDS) };
}
