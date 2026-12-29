// Schmoll Crossword: small helpers every other script uses.
//   U         DOM helpers, maths, random numbers, browser storage
//   Bus       a tiny event bus: the game announces things ("type", "word", "win"...) and the worlds,
//             the mascot, the sounds and the achievements react to them
//   Settings  the player's settings, saved in this browser

const { frameJudge, guess, isPerf, resolve, startAt, ROWS } = (() => {
    // How much the game draws. Settings > Performance picks a mode (Auto, Prioritize Visuals, Prioritize Performance), the
    // mode sets every detail row, and a row the player changes keeps their choice until they pick a mode again.
    //
    // Auto starts from what the browser says about the computer, then watches real frames: a computer that can't keep
    // MIN_FPS for a while goes down a level. What it settled on is remembered in the browser.
    const NAMES = ["low", "medium", "high"];
    /** the settings a mode decides, and that picking a mode hands back to it */
    const ROWS = ["detailBackground", "detailEffects", "detailSharp", "detailGlow", "detailDecor"];
    const isPerf = (key) => key === "performance" || ROWS.includes(key);
    /** The detail to draw at: `values` are the saved settings, `auto` the level Auto has settled on. */
    function resolve(values, auto) {
        const mode = values.performance, level = mode === "speed" ? 0 : mode === "auto" ? auto : 2;
        const row = (key) => { const i = NAMES.indexOf(values[key]); return i < 0 ? level : i; };
        const flag = (key, usual) => (typeof values[key] === "boolean" ? values[key] : usual);
        return {
            background: row("detailBackground"), effects: row("detailEffects"), sharp: row("detailSharp"),
            glow: flag("detailGlow", level === 2), decor: flag("detailDecor", level === 2),
            fps: level === 2 ? 120 : 60,
        };
    }
    /** A first guess. Browsers that don't tell how much memory there is start at full detail and are measured. */
    function guess(cores, memory) {
        if (!memory || !cores)
            return 2;
        if (cores <= 2 || memory <= 2)
            return 0;
        return cores <= 4 || memory <= 4 ? 1 : 2;
    }
    const DAY = 86400000;
    /** What a visit starts at. A computer that was once too slow is tried a level higher the next day, then after two, then four... */
    function startAt(saved, first, now) {
        if (!saved || ![0, 1, 2].includes(saved.level))
            return { level: first, at: now, drops: 0 };
        if (saved.level < first && now - saved.at > DAY * 2 ** Math.max(0, saved.drops - 1))
            return { level: saved.level + 1, at: now, drops: saved.drops };
        return saved;
    }
    const MIN_FPS = 50, WINDOW = 3000, SETTLE = 8000;
    /** Watches frames and says when they have been too slow for long enough: two of the last three 3-second windows under
     *  MIN_FPS (or spent drawing every second frame to keep up). Gaps of a load or a hidden tab don't count. */
    function frameJudge(startedAt) {
        let sum = 0, n = 0, halved = 0, from = startedAt + SETTLE, seen = [];
        return {
            /** one frame: `gap` ms after the one before it; `half`: things are drawn at 30 for now. True when it's too slow. */
            frame(gap, now, half) {
                if (now < from || gap > 400)
                    return false;
                sum += gap;
                n++;
                if (half)
                    halved++;
                if (sum < WINDOW)
                    return false;
                seen = [...seen, n * 1000 / sum < MIN_FPS || halved > n / 2].slice(-60);
                sum = n = halved = 0;
                return seen.slice(-3).filter(Boolean).length >= 2;
            },
            /** start over (the detail changed, or a new screen is loading) */
            slow: () => seen.length >= 3 && seen.filter(Boolean).length > seen.length / 2,
            rest(now, ms = 3000) { sum = n = halved = 0; seen = []; from = Math.max(from, now + ms); },
        };
    }
    return { frameJudge, guess, isPerf, resolve, startAt, ROWS };
})();

const U = (() => {
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

    // el("div", { class: "card", text: "hi" }, child, child...)
    // On a touch screen "click" reads "tap", in everything the game says (a puzzle's own clues are left as they are: raw)
    function el(tag, attrs = {}, ...kids) {
        const raw = !!attrs && !!attrs.raw;
        const node = document.createElement(tag);
        for (const [key, value] of Object.entries(attrs || {})) {
            if (value == null || value === false || key === "raw") continue;
            if (key === "class") node.className = value;
            else if (key === "text") node.textContent = raw ? value : tapWords(value);
            else if (key === "html") node.innerHTML = tapHtml(value);
            else if (key === "style" && typeof value === "object") {
                // "--name" CSS variables need setProperty (plain assignment silently ignores them)
                for (const [prop, v] of Object.entries(value)) {
                    if (prop.startsWith("--")) node.style.setProperty(prop, v);
                    else node.style[prop] = v;
                }
            }
            else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
            else node.setAttribute(key, value === true ? "" : key === "title" || key === "aria-label" ? tapWords(value) : value);
        }
        for (const kid of kids.flat()) if (kid != null && kid !== false) node.append(kid);
        return node;
    }

    // On a touch screen there's nothing to click: "Click" is written "Tap" in everything el() makes (raw: true opts out)
    function tapWords(text) {
        if (typeof text !== "string" || !/click/i.test(text) || typeof matchMedia !== "function" || !matchMedia("(pointer: coarse)").matches) return text;
        const taps = { click: "tap", clicks: "taps", clicked: "tapped", clicking: "tapping" };
        return text.replace(/\bclick(?:s|ed|ing)?\b/gi, word => {
            const to = taps[word.toLowerCase()];
            return word === word.toUpperCase() ? to.toUpperCase() : word[0] === "C" ? "T" + to.slice(1) : to;
        });
    }
    function tapHtml(html) {
        return typeof html === "string" ? html.replace(/(^|>)([^<]+)/g, (_, end, text) => end + tapWords(text)) : html;
    }

    const SVG_NS = "http://www.w3.org/2000/svg";
    function svg(tag, attrs = {}, parent = null) {
        const node = document.createElementNS(SVG_NS, tag);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
        if (parent) parent.appendChild(node);
        return node;
    }

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const ease = {
        outCubic: k => 1 - (1 - k) ** 3,
        inCubic: k => k * k * k,
        inOutCubic: k => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
        outBack: k => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2,
        outExpo: k => (k >= 1 ? 1 : 1 - 2 ** (-10 * k)),
        inOutSine: k => -(Math.cos(Math.PI * k) - 1) / 2
    };

    // A repeatable random number generator: the same seed always gives the same numbers
    function rng(seed) {
        let a = seed | 0;
        return () => {
            a = (a + 0x6d2b79f5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function hash(text) {
        let h = 7;
        for (const ch of String(text)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
        return h;
    }

    // Saving failed (storage blocked in a private window, or full): the player is told once a visit, so the game
    // never seems to have saved something it didn't. Returns false, for the caller to pass on.
    let saveWarned = false;
    function saveFailed(err) {
        if (saveWarned) return false;
        saveWarned = true;
        const full = err && (err.name === "QuotaExceededError" || err.code === 22 || err.code === 1014);
        setTimeout(() => typeof FX !== "undefined" && FX.toast({
            icon: "⚠️", kicker: "SAVING", ms: 9000,
            title: full ? "Browser Storage Is Full" : "Progress Isn't Being Saved",
            text: full ? "Free some space for this site in your browser's settings, or a reload may lose this puzzle."
                : "This browser is blocking storage, as private windows can. You can keep playing, but a reload starts over."
        }), 0);
        return false;
    }
    // Writes a value to browser storage; false (and the notice above) if it couldn't
    function saveRaw(fullKey, text) {
        try { localStorage.setItem(fullKey, text); return true; } catch (err) { return saveFailed(err); }
    }

    // Browser storage under "schmoll.<key>". Storage can be blocked (private mode): then nothing is saved.
    const store = {
        get(key, fallback) {
            try {
                const raw = localStorage.getItem("schmoll." + key);
                return raw == null ? fallback : JSON.parse(raw) ?? fallback;
            } catch (err) {
                return fallback;
            }
        },
        set(key, value) {
            return saveRaw("schmoll." + key, JSON.stringify(value));
        },
        remove(key) {
            try { localStorage.removeItem("schmoll." + key); } catch (err) { /* storage blocked */ }
        }
    };

    // How much motion the player wants: "full", "lite" (fewer particles, 30 fps scenes) or "still" (no animation)
    // (asked every frame by every animation, so the system setting is read once and then followed by its change event)
    const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = reduceMQ.matches;
    reduceMQ.addEventListener("change", e => { reduce = e.matches; });
    function motion() {
        if (reduce || Settings.get("effects") === "still") return "still";
        return detail.effects === 0 ? "lite" : "full";
    }

    // Full-screen flashes, everywhere in the game: at most three in any second, and none with Reduce Flashing on.
    // Gives back how strong this one may be (0 = leave it out). A very faint one doesn't count as a flash.
    const FLASH_GAP = 350, FAINT = 0.1;
    let flashedAt = -1e9;
    const calm = () => !!Settings.get("lessFlash");
    function flash(peak) {
        if (calm() || !(peak > 0)) return 0;
        if (peak < FAINT) return peak;
        const now = performance.now();
        if (now - flashedAt < FLASH_GAP) return 0;
        flashedAt = now;
        return peak;
    }

    // How much is drawn (Settings > Performance; the rules are in detail.ts). The styles read it from classes on the page.
    let detail= resolve({}, 2), settled= { level: 2, at: 0, drops: 0 };
    const judge = frameJudge(0);
    /** works the detail out again; true when it changed */
    function readDetail(values) {
        const next = resolve(values, settled.level), changed = JSON.stringify(next) !== JSON.stringify(detail);
        detail = next;
        const root = document.documentElement.classList;
        root.toggle("no-glow", !detail.glow);
        root.toggle("calm-decor", !detail.decor);
        // (a board colour someone chose for how it moves is only held still by their own choice, never by Auto)
        root.toggle("still-boards", !detail.decor && values.performance !== "auto" || values.detailDecor === false);
        root.toggle("less-flash", !!values.lessFlash);
        if (changed) judge.rest(performance.now());
        return changed;
    }
    function startDetail() {
        const nav = navigator;
        settled = startAt(store.get("autoDetail", null), guess(nav.hardwareConcurrency, nav.deviceMemory), Date.now());
        store.set("autoDetail", settled);
        readDetail(Settings.all());
        addEventListener("hashchange", () => { const slow = judge.slow(); judge.rest(performance.now()); if (slow) setTimeout(easeOff, 300); });
    }
    // Auto goes a level down. Never in the middle of a fight, a win or a scene: the backgrounds are built again
    function easeOff() {
        if (document.documentElement.matches(".in-boss, .screened") || document.querySelector("#board.solved")) return;
        if (!settled.level || Settings.get("performance") !== "auto") return;
        settled = { level: settled.level - 1, at: Date.now(), drops: settled.drops + 1 };
        store.set("autoDetail", settled);
        Settings.detailChanged();
    }
    // the pixels a moving picture is drawn with for each CSS pixel: at the most `most`, fewer when Sharpness is turned down
    // (`near`: a picture being looked at up close. Auto leaves that one sharp; only the player's own choice lowers it)
    const dpr = (most, near = false) => Math.min(devicePixelRatio || 1, most)
        * (near && Settings.get("performance") === "auto" && Settings.get("detailSharp") == null ? 1 : [0.75, 0.9, 1][detail.sharp]);

    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

    // Play a one-shot CSS animation (a class) again. The classes it adds stay on the element afterwards, so the ones
    // started before on the same element are taken off first: a square that was once "scorched" kept that class, and
    // its stronger rule silently replaced every later flip or shake on it.
    // A class that's already on (or was taken off a moment ago) is taken off and put back two frames later, once the
    // browser has drawn the element without it. (It used to be put back at once after reading offsetWidth, which made
    // the browser restyle the whole page on the spot: typing a letter did that dozens of times.)
    function restart(node, cls) {
        if (!node) return;
        // (a hidden element plays its animation from the start when it's shown; taking the class off would show it
        // whole for two frames first, and it would seem to load twice)
        if (node.hidden && node.classList.contains(cls) && !(node._shotAt > performance.now() - 50)) return;
        const shots = node._shots || (node._shots = new Set());
        const now = performance.now(), recent = now - (node._shotAt || -1e9) < 50;
        for (const c of shots) if (c !== cls && node.classList.contains(c)) { node.classList.remove(c); node._shotAt = now; }
        shots.clear();
        shots.add(cls);
        const token = node._shotToken = (node._shotToken || 0) + 1;
        if (!node.classList.contains(cls) && !recent) { node.classList.add(cls); return; }
        node.classList.remove(cls);
        node._shotAt = now;
        requestAnimationFrame(() => requestAnimationFrame(() => { if (node._shotToken === token) node.classList.add(cls); }));
    }

    // The window's size is remembered and read again when it changes. Asking the browser for innerWidth makes it lay the
    // page out first, and dozens of effects ask in every frame.
    (() => {
        if (typeof window === "undefined" || typeof addEventListener !== "function") return;
        const w = Object.getOwnPropertyDescriptor(window, "innerWidth"), h = Object.getOwnPropertyDescriptor(window, "innerHeight");
        if (!w || !w.get || !w.configurable || !h || !h.get || !h.configurable) return;
        let W = 0, H = 0;
        const read = () => { W = w.get.call(window); H = h.get.call(window); };
        read();
        addEventListener("resize", read, { capture: true });
        Object.defineProperty(window, "innerWidth", { configurable: true, enumerable: true, get: () => W || (read(), W) });
        Object.defineProperty(window, "innerHeight", { configurable: true, enumerable: true, get: () => H || (read(), H) });
    })();

    // How far the page is scrolled, kept up to date by the scroll event (sent before each frame's drawing). Asking the page
    // itself every frame makes it lay everything out on the spot.
    const scrolled = { x: 0, y: 0 };
    if (typeof addEventListener === "function" && typeof scrollX === "number") {
        const read = () => { scrolled.x = scrollX; scrolled.y = scrollY; };
        read();
        addEventListener("scroll", read, { passive: true });
    }

    // The page's own size (without the scrollbar), kept by an observer: asking for clientWidth lays the page out on the spot.
    const paper = { w: 0, h: 0 };
    let kept = null;                             // squares' places from the last key (see steady)
    if (typeof ResizeObserver === "function" && typeof document !== "undefined" && document.documentElement) {
        new ResizeObserver(() => { kept = null; paper.w = document.documentElement.clientWidth; paper.h = document.documentElement.clientHeight; }).observe(document.documentElement);
        if (typeof addEventListener === "function") addEventListener("resize", () => { paper.w = 0; }, { capture: true });
    }
    function pageSize() {
        if (!paper.w) { paper.w = document.documentElement.clientWidth || innerWidth; paper.h = document.documentElement.clientHeight || innerHeight; }
        return paper;
    }

    const fmtTime = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    let coarse;                  // (asked every frame by some: the question is put to the browser once)
    const touch = () => (coarse || (coarse = matchMedia("(pointer: coarse)"))).matches;

    // Typing fast (four quick keys in a row): the sparks, the finished word's wave and the clue's slide
    // are left out until the player slows down, so the letters keep up. keyed() is called with every letter typed.
    let quick = 0, keyAt = -1e9;
    const keyed = () => { const now = performance.now(); quick = now - keyAt < 400 ? quick + 1 : 0; keyAt = now; };
    // (a phone, or a computer that draws less: what's only for show steps aside for the keys)
    const light = () => touch() || !detail.decor;
    const rushing = () => quick >= 3 && performance.now() - keyAt < 600;

    // Work done ahead (warm-ups) goes in small steps with a breath between: it waits until the page is idle and the
    // player hasn't touched, scrolled or typed for a moment (for at most `max` ms).
    let busyAt = -1e9;
    if (typeof addEventListener === "function") for (const type of ["pointerdown", "touchmove", "wheel", "keydown", "scroll"]) addEventListener(type, () => { busyAt = performance.now(); }, { passive: true, capture: true });
    async function breathe(max = 4000) {
        const from = performance.now();
        do await new Promise(res => (typeof requestIdleCallback === "function" ? requestIdleCallback(res, { timeout: 500 }) : setTimeout(res, 50)));
        while (performance.now() - busyAt < 700 && performance.now() - from < max);
    }

    // The screen from the part of the URL after "#": "", "daily", "campaign" (the map), "level" (a campaign level), "stats", "settings"
    const VIEWS = ["daily", "campaign", "level", "stats", "settings", "archive", "past", "account", "weekly", "custom", "builder"];
    function view() {
        const v = location.hash.replace("#", "").replace(/^make$/, "builder");     // (#make: the Builder's old address)
        return VIEWS.includes(v) ? v : "home";
    }

    function debounce(fn, ms) {
        let id = 0;
        return (...args) => { clearTimeout(id); id = setTimeout(() => fn(...args), ms); };
    }

    // Where things are, measured once before a change: inside steady(), center() and rectOf() answer for these nodes from
    // that measurement. (Reading an element's place right after changing the page makes the browser restyle and lay it
    // out on the spot, and a keystroke used to do that several times over.)
    let places = null;
    function steady(nodes, fn) {
        // (typing fast the effects that aim at squares are left out: nothing to measure for)
        if (places || rushing()) return fn();
        const list = [...nodes].filter(Boolean);
        // (the places read after the last keystroke's own frame still hold, unless the page has moved since)
        const fresh = holds() && kept.list.length === list.length && list.every((n, i) => n === kept.list[i]);
        places = fresh ? kept.map : measure(list);
        try { return fn(); } finally { places = null; keep(list); }
    }
    const measure = list => new Map(list.map(n => [n, n.getBoundingClientRect()]));
    // Just after a frame is drawn nothing is waiting to be laid out, so reading places costs next to nothing
    let keeping = false;
    // (not while a boss is rocking the board, and dropped when the page's height changes: something above the board grew)
    const holds = () => !!kept && performance.now() - kept.at < 700 && kept.x === scrolled.x && kept.y === scrolled.y && !document.querySelector(".mv-rocking");
    function keep(list) {
        if (keeping || typeof requestAnimationFrame !== "function" || typeof MessageChannel !== "function") return;
        keeping = true;
        requestAnimationFrame(() => {
            const after = new MessageChannel();
            after.port1.onmessage = () => { keeping = false; after.port1.close(); if (list[0] && list[0].isConnected) kept = { list, map: measure(list), at: performance.now(), x: scrolled.x, y: scrolled.y }; };
            after.port2.postMessage(0);
        });
    }
    if (typeof addEventListener === "function") addEventListener("resize", () => { kept = null; });
    // (a finished word's squares each ask where they are, one after another: they get the places kept from the last key)
    const rectOf = node => (places && places.get(node)) || (holds() && kept.map.get(node)) || node.getBoundingClientRect();
    // The middle of an element, in screen pixels
    function center(node) {
        const r = rectOf(node);
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    }

    // Keep a position: fixed piece over the page content it was placed on (a letter flying off the board...) while the
    // page scrolls: it's moved by however far the page has scrolled since. Uses the CSS translate property, so the
    // piece's own transform animations still work. Call it after the piece is in the page.
    const pinned = new Set();
    function movePins() {
        for (const n of pinned) {
            if (!n.isConnected) { pinned.delete(n); continue; }
            n.style.translate = `${n._pinX - scrollX}px ${n._pinY - scrollY}px`;
        }
        if (!pinned.size) removeEventListener("scroll", movePins);
    }
    function pin(node) {
        node._pinX = scrollX;
        node._pinY = scrollY;
        if (!pinned.size) addEventListener("scroll", movePins, { passive: true });
        pinned.add(node);
        return node;
    }

    // An in-page yes/no question (instead of the browser's confirm() box). Resolves true for yes.
    // Escape, a click outside, or the "no" button answer no; "no" has focus, so a stray Enter is safe.
    function ask({ title, text = "", yes = "Yes", no = "Cancel", foot = "" }) {
        return new Promise(resolve => {
            const modal = el("div", { class: "results ask-modal", role: "alertdialog", "aria-modal": "true", "aria-labelledby": "ask-title" });
            const noBtn = el("button", { type: "button", class: "btn ghost", text: no });
            const yesBtn = el("button", { type: "button", class: "btn primary", text: yes });
            modal.appendChild(el("div", { class: "res-card ask-card" },
                el("h2", { id: "ask-title", class: "res-title ask-title", text: title }),
                text ? el("p", { class: "ask-text", text }) : null,
                el("div", { class: "res-actions" }, noBtn, yesBtn),
                foot ? el("small", { class: "ask-foot", text: foot }) : null));
            let answered = false;
            const done = answer => {
                if (answered) return;
                answered = true;
                removeEventListener("keydown", onKey, true);
                dialog.close(modal);
                modal.classList.remove("in");
                modal.classList.add("out");
                setTimeout(() => modal.remove(), 300);
                resolve(answer);
            };
            const onKey = e => { if (e.key === "Escape" && dialog.top(modal)) { e.preventDefault(); e.stopPropagation(); done(false); } };
            noBtn.addEventListener("click", () => done(false));
            yesBtn.addEventListener("click", () => done(true));
            modal.addEventListener("pointerdown", e => { if (e.target === modal) done(false); });
            addEventListener("keydown", onKey, true);
            dialog.open(modal);
            (document.getElementById("overlay") || document.body).appendChild(modal);
            requestAnimationFrame(() => { if (!modal.classList.contains("out")) modal.classList.add("in"); });
            setTimeout(() => noBtn.focus({ preventScroll: true }), 60);
        });
    }

    // The game's own small icons, drawn here so they look the same on every device (emoji differ between systems)
    const ICONS = {
        coin: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#d98e04"/><circle cx="12" cy="12" r="9.3" fill="#ffcf4a"/>`
            + `<circle cx="12" cy="12" r="7" fill="none" stroke="#e39b12" stroke-width="1.2"/>`
            + `<path d="M14.6 9.3c-.5-.8-1.5-1.3-2.6-1.3-1.6 0-2.6.8-2.6 1.9 0 2.7 5.4 1.4 5.4 4.2 0 1.2-1.1 2-2.8 2-1.2 0-2.3-.5-2.8-1.4M12 6.6v1.4M12 16.1v1.3" fill="none" stroke="#a8650a" stroke-width="1.6" stroke-linecap="round"/>`
            + `<path d="M5.7 9a7 7 0 0 1 3.6-3.6" fill="none" stroke="#fff4c9" stroke-width="1.5" stroke-linecap="round"/></svg>`
    };
    // line icons in the text's own colour (one stroke weight); the filled ones are solid shapes
    const LINE = {
        star: '<path d="M12 2.8l2.75 5.6 6.15.9-4.45 4.35 1.05 6.1L12 16.85 6.5 19.75l1.05-6.1L3.1 9.3l6.15-.9z"/>',
        lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>',
        play: '<path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z"/>',
        back: '<path d="M15 5l-7 7 7 7"/>',
        home: '<path d="M3.5 11.2L12 4l8.5 7.2"/><path d="M6 9.8V20h12V9.8"/><path d="M10 20v-5.5h4V20"/>',
        locate: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
        next: '<path d="M9 5l7 7-7 7"/>',
        close: '<path d="M6 6l12 12M18 6L6 18"/>',
        book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
        bolt: '<path d="M13 2.5L4.5 13.5H11l-1 8 8.5-11H12z"/>',
        hero: '<circle cx="12" cy="7.5" r="4"/><path d="M4 21.5c.6-4.4 3.9-7 8-7s7.4 2.6 8 7"/>',
        bag: '<path d="M5 8h14l-1.2 12.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 10.5V6.8a3 3 0 0 1 6 0v3.7"/>',
        help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.2 1c0 1.9-2.6 2.3-2.6 4.2"/><circle cx="12" cy="17.6" r=".6"/>',
        check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
        spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.6 2.6M15.4 15.4L18 18M18 6l-2.6 2.6M8.6 15.4L6 18"/>',
        list: '<path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12"/><circle cx="4.2" cy="6.5" r=".9"/><circle cx="4.2" cy="12" r=".9"/><circle cx="4.2" cy="17.5" r=".9"/>',
        ribbon: '<path d="M6 2.5h12v19l-6-4.2-6 4.2z"/>',
        clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.8V12l3.6 2.2"/>',
        replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
        map: '<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
        pencil: '<path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/><path d="M14.5 6l3.5 3.5"/>'
    };
    const FILLED = new Set(["star", "play", "bolt", "ribbon"]);
    for (const [name, paths] of Object.entries(LINE)) {
        ICONS[name] = `<svg viewBox="0 0 24 24" aria-hidden="true" ${FILLED.has(name) ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'}>${paths}</svg>`;
    }
    function icon(name, cls = "") {
        return el("span", { class: "ic ic-" + name + (cls ? " " + cls : ""), "aria-hidden": "true", html: ICONS[name] || "" });
    }

    // The page's zoom (Settings > Zoom; app.js puts it on #app). Measurements (getBoundingClientRect) are on-screen
    // sizes, so a position measured on screen and then set as CSS INSIDE #app is divided by this.
    const zoom = () => parseFloat(document.getElementById("app")?.style.zoom) || 1;

    // ---------------------------------------------------------------------------------------------
    // Things going wrong: fetchJson throws an error that knows what happened (offline, the server's status, how
    // long it asked us to wait), describe() turns it into words for the player, and failCard() shows them with
    // Try Again, Home and Report.
    // ---------------------------------------------------------------------------------------------
    const CONTACT = "schmollcrossword@gmail.com";
    async function fetchJson(url, opts) {
        const perf = typeof window !== "undefined" && window.Perf;
        const endpoint = perf ? String(url).split("?")[0] : "";
        const started = perf ? performance.now() : 0;
        let r;
        try {
            r = await fetch(url, opts);
        } catch (e) {
            if (perf) perf.measure("fetch " + endpoint, performance.now() - started);
            throw Object.assign(new Error(navigator.onLine === false ? "offline" : "network"), { offline: navigator.onLine === false, network: true });
        }
        if (perf) perf.measure("fetch " + endpoint, performance.now() - started);
        if (!r.ok) {
            const err = Object.assign(new Error("the server answered " + r.status), { status: r.status, retryAfter: parseInt(r.headers.get("Retry-After"), 10) || 0 });
            const bodyAt = perf ? performance.now() : 0;
            try { const j = await r.json(); err.reason = j.error || j.message || ""; } catch (e) { /* not JSON */ }
            if (perf) perf.measure("response " + endpoint, performance.now() - bodyAt);
            throw err;
        }
        const bodyAt = perf ? performance.now() : 0;
        try {
            const json = await r.json();
            if (perf) perf.measure("response " + endpoint, performance.now() - bodyAt);
            return json;
        } catch (e) {
            if (perf) perf.measure("response " + endpoint, performance.now() - bodyAt);
            throw Object.assign(new Error("a damaged answer"), { status: 0 });
        }
    }
    function describe(err) {
        const s = err && err.status;
        if (err && (err.offline || navigator.onLine === false)) return { title: "You're Offline", text: "Looks like the internet took a nap. Connect and this will try again by itself.", tips: ["Check your Wi-Fi or mobile data", "Your progress is saved on this device"] };
        if (err && err.network) return { title: "Couldn't Reach the Server", text: "Our server isn't answering right now. That's on us, not you.", tips: ["Check your connection, then try again", "Play something else while it wakes up"] };
        if (s === 503) return { code: "Error 503", title: "Couldn't Generate Clue", text: "The clue writer is taking a breather, so this puzzle isn't ready yet. Nothing you did.", tips: ["Wait a few seconds: it tries again by itself", "Play a different puzzle while you wait", "Still stuck? Tell us and we'll fix it"], retryIn: Math.min(120, Math.max(5, err.retryAfter || 30)) };
        if (s === 429) return { code: "Error 429", title: "Too Many Requests", text: "You're quick! Take a breath and try again in a minute.", tips: ["Try today's Daily or the Archive in the meantime", "Your other puzzles are still saved"], retryIn: Math.min(300, err.retryAfter || 0) || undefined };
        if (s === 404) return { code: "Error 404", title: "Puzzle Not Found", text: "We looked everywhere, but this puzzle isn't here.", tips: ["Pick another day in the Daily Archive", "Go Home and start fresh"] };
        if (s === 400) return { code: "Error 400", title: "This Puzzle Can't Be Opened", text: "Something about this puzzle's address didn't look right.", tips: ["Reload the page", "If your device's date is wrong, fix it first"] };
        if (s >= 500) return { code: "Error " + s, title: "Something Went Wrong on Our Side", text: "Our server hit a bump. It's not you, and you didn't break anything.", tips: ["Try again in a moment", "If it keeps happening, tell us"] };
        return { title: "Something Went Wrong", text: "A puzzle piece fell out. Nothing is lost.", tips: ["Try again", "If it keeps happening, tell us"] };
    }
    // A small puzzle-piece character for the error cards (a static string: no player text goes into it)
    const PIP = '<svg class="fail-pip" viewBox="0 0 160 160" aria-hidden="true"><ellipse cx="80" cy="150" rx="46" ry="7" fill="rgba(0,0,0,.2)"/><path d="M34 52h30c-6-22 32-22 26 0h30v30c22-6 22 32 0 26v34H34v-34c-22 6-22-32 0-26z" fill="#f0b94a" stroke="#14182b" stroke-width="5" stroke-linejoin="round"/><path d="M44 62h20M44 72h12" stroke="#fff3c9" stroke-width="5" stroke-linecap="round" opacity=".7"/><circle cx="66" cy="94" r="12" fill="#fff" stroke="#14182b" stroke-width="3"/><circle cx="102" cy="94" r="12" fill="#fff" stroke="#14182b" stroke-width="3"/><circle cx="66" cy="95" r="5.5" fill="#14182b"/><circle cx="102" cy="95" r="5.5" fill="#14182b"/><path d="M70 120q10 -8 20 0" fill="none" stroke="#14182b" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="108" r="6" fill="#ff8a7a" opacity=".55"/><circle cx="118" cy="108" r="6" fill="#ff8a7a" opacity=".55"/></svg>';
    // Fills `box` with the problem and its buttons. retry: what Try Again does (and what runs by itself when a
    // countdown ends or the connection comes back). Returns the card.
    function failCard(box, err, { retry, home = true } = {}) {
        const d = describe(err);
        const text = el("p", { class: "fail-text", text: d.text });
        const actions = el("div", { class: "fail-actions" });
        const pip = el("button", { type: "button", class: "fail-pip-btn", "aria-label": "Pip the puzzle piece. Tap to cheer it up" });
        pip.innerHTML = PIP;
        pip.onclick = () => restart(pip, "hop");
        const tips = d.tips && d.tips.length ? el("div", { class: "fail-tips" }, el("b", { text: "What you can do" }), el("ul", {}, ...d.tips.map(t => el("li", { text: t })))) : null;
        const card = el("div", { class: "fail-card", role: "alert" }, pip, d.code ? el("p", { class: "fail-code", text: d.code }) : null, el("h2", { class: "fail-title", text: d.title }), text, tips, actions);
        let timer = 0, onOnline = null;
        const stop = () => { clearInterval(timer); if (onOnline) removeEventListener("online", onOnline); };
        const again = () => { stop(); if (retry) retry(); };
        if (retry) actions.append(el("button", { type: "button", class: "btn primary", text: "Try Again", onclick: again }));
        actions.append(el("a", { class: "btn ghost", href: "#archive", text: "Play Something Else", onclick: stop }));
        if (home) actions.append(el("a", { class: "btn ghost", href: "#", text: "Home", onclick: stop }));
        const subject = encodeURIComponent("Schmoll Crossword: " + d.title);
        const body = encodeURIComponent(`What I was doing:\n\n\n(${location.hash || "#"} · ${err && err.status ? "status " + err.status : err && err.message || ""} · ${new Date().toISOString()})`);
        actions.append(el("a", { class: "btn ghost", href: `mailto:${CONTACT}?subject=${subject}&body=${body}`, text: "Report" }));
        box.replaceChildren(card);
        if (retry && d.retryIn) {
            let left = d.retryIn;
            const tick = () => {
                if (!card.isConnected) return stop();
                if (left <= 0) return again();
                text.textContent = `${d.text} Trying again in ${left} s.`;
                left--;
            };
            tick();
            timer = setInterval(tick, 1000);
        }
        if (retry && (err && (err.offline || err.network))) {
            onOnline = () => { if (card.isConnected) again(); else stop(); };
            addEventListener("online", onOnline);
        }
        return card;
    }

    // Dialogs can open on top of each other (a question over the Privacy Notice): each one listening for Escape on the
    // whole window only acts when it's the newest one still open. dialog.open(el) when it opens, dialog.close(el) when
    // it closes, dialog.top(el) in its key handler.
    const dialogs = [];
    const dialog = {
        open(d) { dialogs.push(d); },
        close(d) { const i = dialogs.lastIndexOf(d); if (i >= 0) dialogs.splice(i, 1); },
        top(d) { const live = dialogs.filter(x => x.isConnected); return !live.length || live[live.length - 1] === d; }
    };

    // Parts of the game only some moments need (the arrival scenes, the story) aren't run at start-up: index.html
    // lists them as <link rel="prefetch" data-lazy="name"> (the browser fetches them when it's idle, under their
    // versioned names) and need("name") runs one the first time it's wanted. Resolves once it has run.
    const lazy = new Map();
    function need(name) {
        if (!lazy.has(name)) {
            const link = document.querySelector(`link[data-lazy="${name}"]`);
            lazy.set(name, new Promise((resolve, reject) => {
                const s = document.createElement("script");
                s.src = link ? link.getAttribute("href") : `js/${name}.js`;
                s.onload = resolve;
                s.onerror = () => { lazy.delete(name); s.remove(); reject(new Error(`Couldn't load ${name}`)); };
                document.head.appendChild(s);
            }));
        }
        return lazy.get(name);
    }

    // ---- how often things are drawn ----
    // Everything that moves is drawn on every frame the screen shows, up to TOP a second (every second frame of a 240 Hz
    // one). A device that keeps missing frames is given an even 60 for a while, then an even 30: that looks smoother than
    // a ragged 90, and leaves it time for the keys being typed.
    const TOP = 120, SIXTY = 1000 / 60;
    let refresh = SIXTY;                       // ms between the screen's frames, as measured (60 a second at the least)
    let level = 0, lag = 0, slowUntil = 0, patience = 3000, seenAt = 0, span = 0;
    const gaps = [];
    const LEVELS = [0, SIXTY, 1000 / 30];
    // (at 60, a 90 or 100 Hz screen keeps its own rate: every second frame would be 45)
    const fullStep = () => refresh * Math.max(1, Math.ceil(detail.fps === TOP ? 1000 / TOP * 0.7 / refresh : SIXTY / refresh - 0.55));
    // ms between two drawings of something drawn at full rate, for now
    // (a full-screen scene has the page to itself, so it isn't held to 60: every frame it can draw is worth showing)
    let alone = false;
    const frameStep = () => Math.max(fullStep(), alone && level === 1 ? 0 : LEVELS[level]);
    // Told about each frame in an unbroken run of them (chained: the one before was asked for too)
    function sawFrame(now, chained = true) {
        const gap = now - seenAt;
        if (gap <= 0) return;                  // another loop in the same frame
        seenAt = now;
        if (level && now > slowUntil) { level--; lag = 0; }        // time to try again
        if (!chained || gap > 400) return;
        gaps.push(gap);
        if (gaps.length >= 24) { gaps.sort((a, b) => a - b); refresh = Math.max(1000 / 250, Math.min(SIXTY, gaps[4])); gaps.length = 0; }
        if (Settings.get("performance") === "auto" && settled.level && judge.frame(gap, now, level === 2)) easeOff();
        lag = lag * 0.98 + (gap > Math.max(fullStep(), LEVELS[level]) * 1.5 ? 0.02 : 0);
        // (only when more than half the frames are missed, for a while: until then full rate still shows more of them than
        // the next step down would, and a scene's first moments are always uneven)
        if (lag > 0.55 && level < 2) {
            // (a device that fails again soon after trying is left alone for longer each time)
            patience = now - slowUntil < 3000 ? Math.min(60000, patience * 2) : 3000;
            level = refresh > 14 ? 2 : level + 1;                  // (on a 60 Hz screen the step down from full is 30)
            slowUntil = now + patience;
            lag = 0;
        }
    }
    // Something that happens by chance on each frame, as often in a second at any frame rate: p is the chance at 60 a second.
    // (Only for once-a-frame chances: a coin tossed once is Math.random() < p.)
    const chance = p => { const k = Math.min(1, (span || Math.max(refresh, frameStep())) / SIXTY); return Math.random() < (k > 0.98 ? p : Math.min(1, p) * k); };

    // The frame's length in sixtieths of a second (1 at 60 a second, 0.5 at 120), for motion that was tuned per frame:
    // beat() to scale a step, ease60(k) for "move k of the way there", inFrames(n) for how many frames n sixtieths are.
    const beat = () => Math.min(3, (span || Math.max(refresh, frameStep())) / SIXTY);
    const ease60 = k => 1 - Math.pow(1 - k, beat());
    const inFrames = n => Math.round(n / Math.min(1, beat()));

    // For an animation loop of its own: true when it's time to paint again
    function pacer() {
        let last = -1e9;
        return now => {
            sawFrame(now);
            if (now - last < frameStep() - Math.min(frameStep() * 0.3, refresh * 0.6)) return false;
            last = now;
            return true;
        };
    }

    // One requestAnimationFrame clock for the app's canvas systems. Each task has its own frame rate (full unless it says
    // otherwise) and priority; decorative work is deferred when the shared frame budget is used up.
    const frames = (() => {
        const tasks = new Map(), ordered = [], due = [];
        let nextId = 0, raf = 0, nap = null, chained = false;
        // (an ultimate never goes below 60)
        const stepOf = task => (task.label === "ultimate" ? Math.max(task.step, Math.min(frameStep(), SIXTY)) : Math.max(task.step, frameStep()));
        // slower tasks share one beat for each rate, so two of them don't wake the page on alternate frames
        const beats = new Map();
        const nextFor = (task, now) => {
            const step = stepOf(task);
            if (step < 30) return now + step;
            const key = Math.round(step), beat = beats.get(key) || 0;
            if (beat > now + step / 2 && beat <= now + step * 1.5) return beat;
            beats.set(key, now + step);
            return now + step;
        };
        // A full-screen scene that can't be seen through (a story, an arrival) is told about with screen(el): from when it
        // has faded in (its class "in") until it fades out, everything that moves on the page behind it waits.
        let screens = [], cover = null;
        const screen = el => {
            screens.push({ el, at: performance.now() + 700 });
            if (screens.length === 1) { const watch = setInterval(() => { lookBehind(); if (!screens.length) clearInterval(watch); }, 100); }
            return el;
        };
        const lookBehind = () => {
            let on = null;
            if (screens.length) {
                screens = screens.filter(s => s.el.isConnected || performance.now() < s.at);
                for (const s of screens) if (performance.now() >= s.at && s.el.classList.contains("in") && !s.el.classList.contains("out")) on = s.el;
            }
            if (on === cover) return;
            // (the page isn't drawn at all meanwhile, .screened in app.css; it keeps its size, so nothing scrolls)
            const app = document.getElementById("app");
            if (on && !cover && app) app.style.containIntrinsicSize = `${app.offsetWidth}px ${app.offsetHeight}px`;
            cover = on;
            alone = !!on;
            document.documentElement.classList.toggle("screened", !!on);
        };
        const behind = task => !!cover && task.priority > 0 && task.label !== "puppets";
        const remove = task => {
            tasks.delete(task.id);
            const i = ordered.indexOf(task);
            if (i >= 0) ordered.splice(i, 1);
        };
        // Between frames it sleeps when nothing is due for a while: every requested frame makes the browser go over all the
        // page's running animations, even when nothing here paints.
        const wake = () => { nap = null; if (!raf && tasks.size) raf = requestAnimationFrame(tick); };
        const schedule = () => {
            if (raf || !tasks.size) return;
            let soonest = Infinity;
            for (const task of ordered) soonest = Math.min(soonest, task.next);
            const spare = soonest - performance.now();
            if (nap) { clearTimeout(nap); nap = null; }
            chained = spare <= 17;
            if (!chained) nap = setTimeout(wake, spare - 12);
            else raf = requestAnimationFrame(tick);
        };
        function tick(now) {
            raf = 0;
            sawFrame(now, chained);
            if (cover) lookBehind();
            due.length = 0;
            for (const task of ordered) if (tasks.has(task.id) && now + Math.min(6, stepOf(task) * 0.3, refresh * 0.6) >= task.next) due.push(task);
            const start = performance.now(), budget = Math.min(6, refresh * 0.5);
            for (const task of due) {
                if (!tasks.has(task.id)) continue;
                if (behind(task)) { task.next = now + 100; task.last = 0; continue; }
                if (performance.now() - start >= budget && stepOf(task) < 1000 / 30 - 0.1 && task.skips < 1) {
                    task.skips++;
                    task.next = nextFor(task, now);
                    continue;                 // don't let a busy gameplay frame starve decoration forever
                }
                task.skips = 0;
                const gap = task.last ? now - task.last : 0;
                task.last = now;
                task.next = nextFor(task, now);
                const taskStart = performance.now();
                let keep = false;
                span = gap;
                try { keep = task.fn(now, gap) !== false; }
                catch (err) { console.error("frame task", err); }
                finally {
                    span = 0;
                    const perf = typeof window !== "undefined" && window.Perf;
                    if (perf && typeof perf.measure === "function") perf.measure("frame " + task.label, performance.now() - taskStart);
                }
                if (!keep) remove(task);
            }
            due.length = 0;                         // release finished task closures if the clock becomes idle
            schedule();
        }
        function add(fn, fps = TOP, priority = 0, label = "task") {
            const id = ++nextId;
            const task = { id, fn, step: fps >= TOP ? 0 : 1000 / Math.max(1, fps), priority, label, next: 0, last: 0, skips: 0 };
            tasks.set(id, task);
            ordered.push(task);
            ordered.sort((a, b) => a.priority - b.priority);
            schedule();
            let active = true;
            return () => {
                if (!active) return;
                active = false;
                remove(task);
                if (!tasks.size && raf) { cancelAnimationFrame(raf); raf = 0; }
                if (!tasks.size && nap) { clearTimeout(nap); nap = null; }
            };
        }
        return { add, screen, get cover() { return cover; }, get size() { return tasks.size; }, get step() { return frameStep(); }, get refresh() { return refresh; }, get lag() { return level ? 1 : lag; } };
    })();

    return { pacer, frames, TOP, chance, beat, ease60, inFrames, $, $, el, tapWords, svg, clamp, lerp, rand, pick, ease, rng, hash, store, saveRaw, saveFailed, motion, flash, calm, dpr, light, startDetail, readDetail, get detail() { return detail; }, get autoLevel() { return settled.level; }, wait, restart, fmtTime, esc, touch, keyed, rushing, breathe, view, debounce, center, steady, rectOf, scrolled, pageSize, ask, pin, zoom, dialog,
        CONTACT, fetchJson, describe, failCard, icon, need };
})();

// The event bus. Bus.on("win", fn) listens; Bus.emit("win", info) tells every listener.
const Bus = {
    handlers: {},
    on(name, fn) { (this.handlers[name] || (this.handlers[name] = [])).push(fn); },
    emit(name, ...args) {
        for (const fn of this.handlers[name] || []) {
            try { fn(...args); } catch (err) { console.error("Bus", name, err); }
        }
    }
};

// The player's settings
const Settings = (() => {
    const KEY = "schmoll.settings";
    const DEFAULTS = {
        difficulty: "medium",   // what Daily starts on
        showTimer: true,
        theme: "light",         // light / dark (each world decides what that looks like)
        design: "classic",      // the world: the id of one of js/worlds/*.js (new players start on the plain Classic page)
        // Sound. Every
        // volume is a slider position from 0 to 1; Settings.gain(key) turns it into loudness (see VOLUME_DB).
        sound: true,            // all sound on or off: the mute button by Master Volume (sound effects are made in code, see sound.js)
        volume: 0.8,            // Master Volume: everything (80% is full loudness; above that is louder still, see masterGainOf)
        levelMusicVolume: 1,    // each campaign level's own chill song (audio/music/level-<world>-<n>.mp3), and the credits
        bossMusicVolume: 1,     // boss fights (also the slider in every boss fight); 0 = off
        storyMusicVolume: 1,    // the story's scenes, winning and losing
        bossFxVolume: 1,        // Boss Attacks: the bosses' moves and ultimates
        abilityVolume: 1,       // Your Abilities
        fxVolume: 1,            // Game Effects: every other sound
        typingVolume: 1,        // Typing: letters, erasing and moving on the board
        clickVolume: 1,         // Menu Clicks: buttons, menus and switches
        freezeAuto: true,       // streak freezes are used by themselves when a day is missed (game/freezes.ts)
        zoom: 1,                // Zoom: 0.6-1.4, smaller = more fits on screen, bigger = easier to read (applyZoom in app.js)
        intro: false,           // play the start-up intro on every visit (it always plays the very first time)
        lessFlash: false,       // Reduce Flashing: no full-screen flashes, lightning or flicker
        effects: "full",        // motion: "full" or "still" (no animation)
        performance: "auto",    // "auto", "visuals" (full detail, up to 120 fps) or "speed" (least detail, 60 fps): see detail.ts
        detailBackground: null, // "low", "medium" or "high"; null = whatever the mode above says
        detailEffects: null,
        detailSharp: null,
        detailGlow: null,       // true, false or null
        detailDecor: null,
        showFps: false,         // the frames drawn each second, in the corner
        textSize: "normal",     // clues and letters: "normal", "large" or "larger"
        mistakes: false,        // count wrong letters beside the timer
        smartTyping: true,      // Smart Typing: the game guesses which way you're about to type (game.js smartDirection)
        keys: { switch: " ", next: "Enter", prev: ",", pencil: "." }   // keyboard shortcuts (Settings > Keys)
    };
    // A volume slider is a loudness curve, not a straight line: 100% is full, every step down is the same number of decibels, and 1% is VOLUME_DB below
    // full (about the quietest sound you'd still notice). 0 is silent.
    const VOLUME_DB = 50;
    const gainOf = x => (x > 0 ? Math.pow(10, (Math.min(1, x) - 1) * VOLUME_DB / 20) : 0);
    // the slider position that's as loud as an old straight-line volume (older saves)
    const posOf = linear => (linear > 0 ? Math.max(0.01, Math.round((1 + 20 * Math.log10(Math.min(1, linear)) / VOLUME_DB) * 100) / 100) : 0);
    // Master Volume has headroom: 80% is full loudness (1% is VOLUME_DB below it) and 100% is MASTER_BOOST_DB above it
    // (sound.js's compressor keeps that from clipping)
    const MASTER_FULL = 0.8, MASTER_BOOST_DB = 6;
    const masterGainOf = x => {
        if (!(x > 0)) return 0;
        const db = x <= MASTER_FULL ? (x - MASTER_FULL) / (MASTER_FULL - 0.01) * VOLUME_DB : (Math.min(1, x) - MASTER_FULL) / (1 - MASTER_FULL) * MASTER_BOOST_DB;
        return Math.pow(10, db / 20);
    };
    // a Master Volume saved on the old curve (100% = full) becomes the position that's just as loud on this one
    const masterPosOf = old => (old > 0 ? Math.max(0.01, Math.round((MASTER_FULL + (Math.min(1, old) - 1) * (MASTER_FULL - 0.01)) * 100) / 100) : 0);
    let values = load();
    const listeners = [];

    function load() {
        try {
            const raw = JSON.parse(localStorage.getItem(KEY)) || {};
            // (Effects used to have a Lite choice: it's low detail now)
            if (raw.effects === "lite") Object.assign(raw, { effects: "full", detailBackground: "low", detailEffects: "low" });
            return migrate({ ...DEFAULTS, ...raw }, raw);
        } catch (err) {
            return { ...DEFAULTS };
        }
    }
    // Old sound settings (one Music Volume with Level Music and Boss Music switches, straight-line volumes) become the
    // new sliders at the same loudness; a switched-off music is a slider at 0.
    function migrate(v, raw) {
        if (raw.soundV === 4 || !["volume", "musicVolume", "fxVolume", "bossFxVolume", "bossMusic", "levelMusic", "typingSounds", "clickSounds"].some(k => k in raw)) { v.soundV = 4; return v; }
        if (raw.soundV === 3) return split(v, raw);
        if (raw.soundV === 2) {                      // the sliders are right; only Master Volume moves to its new curve
            v.volume = masterPosOf(typeof raw.volume === "number" ? raw.volume : 0.96);
            return split(v, raw);
        }
        const lin = (k, d) => (typeof raw[k] === "number" ? raw[k] : d);
        v.volume = masterPosOf(posOf(lin("volume", 0.8)));
        v.fxVolume = posOf(lin("fxVolume", 1));
        v.bossFxVolume = posOf(lin("bossFxVolume", 1));
        const music = posOf(lin("musicVolume", 1));
        v.levelMusicVolume = raw.levelMusic === false ? 0 : music;
        v.bossMusicVolume = raw.bossMusic === false ? 0 : music;
        delete v.musicVolume; delete v.bossMusic; delete v.levelMusic;
        return split(v, raw);
    }
    // Boss Fight Effects used to sit under All Effects and cover your abilities too, typing and clicks were switches, and the story
    // was on Boss Music. Each has a slider of its own now, as loud as it was.
    function split(v, raw) {
        const fx = v.fxVolume, boss = v.bossFxVolume;
        v.bossFxVolume = v.abilityVolume = fx > 0 && boss > 0 ? Math.max(0.01, Math.round((fx + boss - 1) * 100) / 100) : 0;
        v.typingVolume = raw.typingSounds === false ? 0 : fx;
        v.clickVolume = raw.clickSounds === false ? 0 : fx;
        v.storyMusicVolume = v.bossMusicVolume;
        delete v.typingSounds; delete v.clickSounds;
        v.soundV = 4;
        U.saveRaw(KEY, JSON.stringify(v));
        return v;
    }
    function save() {
        U.saveRaw(KEY, JSON.stringify(values));
    }
    const api = {
        get: key => values[key],
        gain: key => (key === "volume" ? masterGainOf(values.volume ?? MASTER_FULL) : gainOf(values[key] ?? 1)),   // a volume setting as loudness, along the curves above
        all: () => ({ ...values }),
        defaults: () => ({ ...DEFAULTS }),
        set(key, value) {
            if (key === "performance") for (const row of ROWS) values[row] = null;      // (a mode sets every row)
            else if (values[key] === value) return;
            values[key] = value;
            save();
            for (const fn of listeners) fn(key, value);
            if (key === "lessFlash") U.readDetail(values);
            if (isPerf(key)) api.detailChanged();
        },
        // (what draws less at low detail already listens for the Effects setting)
        detailChanged() { if (U.readDetail(values)) for (const fn of listeners) fn("effects", values.effects); },
        on: fn => listeners.push(fn),
        reset() { values = { ...DEFAULTS }; }
    };
    return api;
})();
U.startDetail();
