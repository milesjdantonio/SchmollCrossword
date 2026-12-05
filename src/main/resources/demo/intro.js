// Three new openings for a boss fight, to pick from. Each is intro(c, world, { until }) like Bosses.intro: c is a
// cinematic (skippable, its waits end at once on a skip), until() resolves where the boss's song starts.
const Intros = (() => {
    const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
    const overlay = () => document.getElementById("overlay");
    const lair = world => Lairs.url(world, "still");
    const jitter = (i, n = 1) => Math.sin(i * 127.1 + n * 311.7) * 43758.5453 % 1;
    const frame = (c, world, cls) => {
        const b = Bosses.info(world);
        const root = el("div", "in " + cls);
        root.style.setProperty("--boss", b.color);
        root.style.setProperty("--a1", b.arena[0]);
        root.style.setProperty("--a2", b.arena[1]);
        root.style.setProperty("--lair", `url("${lair(world)}")`);
        overlay().appendChild(root);
        c.cleanup(() => root.remove());
        return { b, root };
    };
    // the wait every intro shares: time to read, then the song's build-up runs out
    const hold = async (c, ms, until) => {
        await c.wait(ms);
        if (until) await Promise.race([until(), c.wait(12000)]);
    };
    const mid = (fx, fy) => ({ x: innerWidth * fx, y: innerHeight * fy });
    const big = () => Math.max(innerWidth, innerHeight);

    // ---- A: the stolen page of the Everbook rips open and the boss comes through it ----
    async function torn(c, world, { until } = {}) {
        const { b, root } = frame(c, world, "ta");
        // the ragged line of the rip, shared by the two halves so they fit until they part
        const rip = Array.from({ length: 23 }, (_, i) => [50 + (i % 2 ? 1 : -1) * (2.2 + Math.abs(jitter(i)) * 4.5) + (i - 11) * -0.45, (i / 22) * 100]);
        const left = `polygon(0 0, ${rip.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(",")}, 0 100%)`;
        const right = `polygon(100% 0, ${rip.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(",")}, 100% 100%)`;
        const sheet = `<div class="ta-sheet"><small>The Everbook</small><h3>${U.esc(b.name)}</h3><p class="ta-lines">${U.esc(b.story || b.stakes || "")}</p><div class="ta-art">${Bosses.svg(world)}</div></div>`;
        root.innerHTML = `<div class="ta-lair"></div><div class="ta-shade"></div>
            <div class="ta-boss">${Bosses.svg(world)}</div>
            <div class="ta-page"><div class="ta-half l" style="clip-path:${left}">${sheet}</div><div class="ta-half r" style="clip-path:${right}">${sheet}</div>
                <svg class="ta-seam" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${rip.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ")}"/></svg></div>
            <div class="ta-scrap"><small>Holds a Page of the Everbook</small><b>${U.esc(b.name)}</b><em>&ldquo;${U.esc(b.taunt)}&rdquo;</em>${b.stakes ? `<p>${U.esc(b.stakes)}</p>` : ""}</div>
            <div class="ta-seal"><span>FIGHT</span></div>`;
        requestAnimationFrame(() => root.classList.add("on"));
        await c.wait(850);
        root.classList.add("strain");                       // something pushes from behind
        FX.shake(5, 500);
        await c.wait(650);
        root.classList.add("rip");
        FX.shake(16, 520);
        FX.flash("#fff3d0", 260, 0.7);
        const p = mid(0.5, 0.5);
        FX.burst({ x: p.x, y: p.y, n: 70, colors: ["#f3e6c4", "#e4d0a0", "#fff8e6"], shape: "rect", speed: [200, 900], gravity: 420, drag: 1.1, life: [0.8, 1.8], size: [4, 10] });
        for (let i = 0; i < 26 && !c.skipped; i++) {
            const s = el("i", "ta-letter", "SCHMOLLWORDS"[i % 12]);
            const a = (i / 26) * Math.PI * 2, d = 35 + Math.abs(jitter(i, 3)) * 35;
            s.style.setProperty("--dx", (Math.cos(a) * d).toFixed(1) + "vmax");
            s.style.setProperty("--dy", (Math.sin(a) * d).toFixed(1) + "vmax");
            s.style.setProperty("--r", Math.round(jitter(i, 5) * 540) + "deg");
            s.style.animationDelay = (i % 5) * 30 + "ms";
            root.appendChild(s);
        }
        await c.wait(700);
        root.classList.add("name");
        await hold(c, b.stakes ? 2500 : 1500, until);
        if (c.skipped) return;
        root.classList.add("fight");
        await c.wait(170);
        FX.shake(18, 420);
        FX.ring({ x: innerWidth / 2, y: innerHeight / 2, color: "#c8202f", r1: big() * 0.6, width: 22, dur: 0.7 });
        FX.burst({ x: innerWidth / 2, y: innerHeight / 2, n: 60, colors: ["#c8202f", "#8a0f1c", "#ffd9a0"], shape: "dot", speed: [300, 900], gravity: 500, drag: 1.4, life: [0.5, 1.1], size: [4, 11] });
        await c.wait(780);
        root.classList.add("out");
        await c.wait(340);
    }

    // ---- B: a film opening: darkness, a shadow, the lights slam on ----
    async function lights(c, world, { until } = {}) {
        const { b, root } = frame(c, world, "lb");
        const letters = b.name.split(" ").map(w => `<span>${[...w].map(ch => `<i>${U.esc(ch)}</i>`).join("")}</span>`).join(" ");
        root.innerHTML = `<div class="lb-lair"></div><div class="lb-dark"></div><div class="lb-halo"></div><div class="lb-beam l"></div><div class="lb-beam r"></div><div class="lb-floor"></div>
            <div class="lb-boss">${Bosses.svg(world)}</div><div class="lb-dust">${Array.from({ length: 34 }, (_, i) => `<i style="--x:${(Math.abs(jitter(i)) * 100).toFixed(1)}%;--d:${(-Math.abs(jitter(i, 2)) * 6).toFixed(1)}s;--s:${(2 + Math.abs(jitter(i, 4)) * 5).toFixed(1)}px"></i>`).join("")}</div>
            <div class="lb-title"><b>${letters}</b><em>&ldquo;${U.esc(b.taunt)}&rdquo;</em></div>
            <div class="lb-bar top"><span>Boss Fight</span></div><div class="lb-bar bottom"><span>${U.esc(b.stakes || "")}</span></div>
            <div class="lb-fight">FIGHT</div>`;
        root.querySelectorAll(".lb-title i").forEach((i, n) => i.style.setProperty("--n", n));
        requestAnimationFrame(() => root.classList.add("on"));
        await c.wait(1500);                                 // the shadow rises
        for (const [cls, ms] of [["lit", 90], ["", 130], ["lit", 70], ["", 220]]) {
            root.classList.toggle("lit", cls === "lit");
            await c.wait(ms);
        }
        root.classList.add("lit", "full");
        FX.shake(14, 460);
        FX.flash(b.color, 300, 0.55);
        FX.ring({ x: innerWidth / 2, y: innerHeight * 0.55, color: b.color, r1: big() * 0.6, width: 18, dur: 0.9 });
        await c.wait(350);
        root.classList.add("name");
        await hold(c, b.stakes ? 2700 : 1600, until);
        if (c.skipped) return;
        root.classList.add("shut");
        await c.wait(250);
        FX.shake(20, 380);
        FX.burst({ x: innerWidth / 2, y: innerHeight / 2, n: 90, colors: ["#ffffff", b.color, "#ffd23f"], shape: "spark", glow: true, speed: [400, 1200], gravity: 120, drag: 1.6, life: [0.4, 0.9], size: [2, 4] });
        root.classList.add("fight");
        await c.wait(760);
        root.classList.add("out");
        await c.wait(340);
    }

    // ---- C: a giant crossword flips into the lair, your hero faces the boss, and the grid shatters ----
    async function grid(c, world, { until, hero } = {}) {
        const { b, root } = frame(c, world, "gc");
        const size = Math.max(64, Math.min(150, Math.round(Math.max(innerWidth, innerHeight) / 13)));
        const cols = Math.ceil(innerWidth / size), rows = Math.ceil(innerHeight / size);
        const w = cols * size, h = rows * size, ox = (innerWidth - w) / 2, oy = (innerHeight - h) / 2;
        // the lair covers the screen as it does in a fight (1600 x 900, keeping more of the right side when narrow)
        const s = Math.max(innerWidth / 1600, innerHeight / 900), bx = (innerWidth - 1600 * s) * 0.6, by = (innerHeight - 900 * s) / 2;
        const bg = `${1600 * s}px ${900 * s}px`;
        let cells = "", num = 0;
        for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
            const black = Math.abs(jitter(r * cols + k, 7)) < 0.2, numbered = !black && Math.abs(jitter(r * cols + k, 9)) < 0.28;
            const x = ox + k * size, y = oy + r * size;
            cells += `<i class="${black ? "k" : ""}" style="left:${x}px;top:${y}px;--w:${((r + k) * 62)}ms;--fx:${((x + size / 2 - innerWidth / 2) * 1.5).toFixed(0)}px;--fy:${((y + size / 2 - innerHeight / 2) * 1.5 + 220).toFixed(0)}px;--fr:${Math.round(jitter(r * cols + k, 11) * 260)}deg">` +
                `<u>${numbered ? ++num : ""}</u><s style="background-size:${bg};background-position:${bx - x}px ${by - y}px"></s></i>`;
        }
        let n = 0;
        const name = b.name.toUpperCase().split(" ").map(word => `<span>${[...word].map((ch, i) => `<i style="--n:${n++}">${i === 0 ? `<u>${n === 1 ? 1 : ""}</u>` : ""}<s>${U.esc(ch)}</s></i>`).join("")}</span>`).join("");
        const longest = Math.max(...b.name.split(" ").map(s => s.length));
        root.innerHTML = `<div class="gc-grid" style="--c:${size}px">${cells}</div><div class="gc-dim"></div>
            <div class="gc-hero">${Hero.svg(hero || Hero.fix({}))}</div><div class="gc-boss">${Bosses.svg(world)}</div>
            <div class="gc-name" style="--len:${longest}"><div class="gc-word">${name}</div><p><u>Across</u> &ldquo;${U.esc(b.taunt)}&rdquo;</p>${b.stakes ? `<p class="gc-stakes"><u>Down</u> ${U.esc(b.stakes)}</p>` : ""}</div>
            <div class="gc-fight">${[..."FIGHT"].map((ch, i) => `<i style="--n:${i}"><s>${ch}</s></i>`).join("")}</div>`;
        requestAnimationFrame(() => root.classList.add("on"));
        await c.wait(650);
        root.classList.add("flip");                          // the wave across the squares
        await c.wait((rows + cols) * 62 + 250);
        root.classList.add("face");
        FX.shake(8, 320);
        await c.wait(550);
        root.classList.add("name");
        await hold(c, b.stakes ? 2700 : 1600, until);
        if (c.skipped) return;
        root.classList.add("fight");
        await c.wait(260);                                   // the tiles land: on the beat
        FX.shake(14, 300);
        FX.ring({ x: innerWidth / 2, y: innerHeight * 0.34, color: "#ffffff", r1: big() * 0.5, width: 12, dur: 0.5 });
        await c.wait(340);
        root.classList.add("break");
        FX.shake(20, 480);
        FX.flash("#ffffff", 220, 0.6);
        FX.ring({ x: innerWidth / 2, y: innerHeight / 2, color: b.color, r1: big() * 0.7, width: 20, dur: 0.8 });
        await c.wait(620);
        root.classList.add("out");
        await c.wait(300);
    }

    // how long before the song proper until() should resolve, so each one's big hit lands on the downbeat (ms)
    const leads = { a: 170, b: 250, c: 260, now: 0 };
    return { a: torn, b: lights, c: grid, now: (c, world, o) => Bosses.intro(c, world, o), leads };
})();

// ---- the page ----
const WORLDS = ["overdrive", "paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "robot", "library", "volcano", "space", "rift", "hollow", "atlantis", "dunes", "cave"];
const pick = document.getElementById("boss");
for (const w of WORLDS) pick.append(new Option(Bosses.info(w).name, w));
let songs = {}, playing = false;
fetch("/audio/music/songs.json").then(r => r.json()).then(j => { songs = j; }).catch(() => {});
document.querySelectorAll("[data-play]").forEach(button => button.addEventListener("click", async e => {
    e.stopPropagation();
    if (playing) return;
    playing = true;
    button.blur();
    const world = pick.value, with_ = document.getElementById("music").checked;
    const song = with_ ? new Audio(`/audio/music/${world}.mp3`) : null;
    const hit = (songs[world] && songs[world].hit) || 6.5;
    let until = null;
    if (song) {
        song.volume = 0.5;
        await song.play().catch(() => {});
        until = () => new Promise(done => { const look = () => (song.paused || song.currentTime >= hit - Intros.leads[button.dataset.play] / 1000 ? done() : requestAnimationFrame(look)); look(); });
    }
    const at = performance.now();
    await FX.cinematic(c => Intros[button.dataset.play](c, world, { until }));
    document.body.dataset.took = Math.round(performance.now() - at);
    if (song) { const fade = setInterval(() => { song.volume = Math.max(0, song.volume - 0.03); if (!song.volume) { clearInterval(fade); song.pause(); } }, 150); }
    playing = false;
}));
