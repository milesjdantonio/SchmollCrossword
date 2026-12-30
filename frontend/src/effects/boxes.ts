// Reward boxes: every finished quest gives a box (quests.js), and opening one is a little show.
//   1. The box drops in and shakes harder and harder, then bursts open in a flash of light.
//   2. A reel of rewards spins past a marker, ticking as each one goes by, slows down and lands.
//   3. The reward is revealed in its rarity's colour. A speech bubble over it offers to use it; underneath are
//      Continue Opening and Open Later.
// What a box gives is decided before the spin, by its odds, from the things you don't own yet: never a repeat.
//   General Box (most of them): coins, streak freezes (freezes.ts), or anything at all from the Collection, now and then something grand
//   A box for one kind of reward (Icon, Banner, Colour, Font, Highlight, Effect): always that kind, never coins, better odds.
//     Once you own everything of its kind, it opens like a General Box.
// Unopened boxes are saved (Collection's store, "boxes"), so a reload never loses or repeats one.
export function startBoxes() {
    const SPECIAL_ODDS = { common: 22, uncommon: 30, rare: 28, epic: 15, legendary: 5 };
    // colors: the box, its shade, its ribbon; holds: what's inside, said on the opening screen
    const KINDS = {
        general: { name: "General Box", holds: "Coins, Streak Freezes or Any Reward", colors: ["#5fbf6a", "#256a3a", "#ffd95a"], emblem: "star",
            odds: { common: 44, uncommon: 30, rare: 17, epic: 7, legendary: 2 } },
        icon: { name: "Icon Box", holds: "A Player Icon", only: ["icon"], colors: ["#2ab8b0", "#0e5a62", "#ffe9a8"], emblem: "icon", odds: SPECIAL_ODDS },
        banner: { name: "Banner Box", holds: "A Banner", only: ["banner"], colors: ["#e8506a", "#8a1c3e", "#ffd45a"], emblem: "banner", odds: SPECIAL_ODDS },
        board: { name: "Color Box", holds: "A Board Color", only: ["colour"], colors: ["#ff7a59", "#a8341f", "#fff0c2"], emblem: "board", odds: SPECIAL_ODDS },
        font: { name: "Font Box", holds: "A Font", only: ["letters"], colors: ["#4a8cf0", "#1f4a9a", "#ffffff"], emblem: "font", odds: SPECIAL_ODDS },
        highlight: { name: "Highlight Box", holds: "A Highlight", only: ["highlight"], colors: ["#ffc93c", "#b8740a", "#ff5fa2"], emblem: "highlight", odds: SPECIAL_ODDS },
        effect: { name: "Effect Box", holds: "A Win Effect or Typing Trail", only: ["effect", "trail"], colors: ["#9a5ae0", "#4d2390", "#5af0e0"], emblem: "effect", odds: SPECIAL_ODDS }
    };
    const SPECIAL = Object.keys(KINDS).filter(k => KINDS[k].only);
    const kindOf = (kind: string) => KINDS[kind] || KINDS.general;
    const COIN_CHANCE = 0.2;                                                // (a General Box: one in five is coins)
    // about one in four is streak freezes (rarer ones cover more days), and nearly half while you have none
    const freezeChance = () => ((U.store.get("freezes", null) || {}).n > 0 ? 0.25 : 0.45);
    const FREEZES = { common: 1, uncommon: 2, rare: 3, epic: 5, legendary: 7 };
    const COINS = [[20, "common"], [35, "common"], [50, "uncommon"], [80, "uncommon"], [120, "rare"], [250, "epic"]];
    const COIN_WEIGHTS = [28, 26, 20, 14, 9, 3];
    // A box of its own kind now and then (chance), otherwise a General Box. The same text always gives the same box,
    // so a quest can show its box before it's done.
    function kindFor(text, chance) {
        const R = U.rng(U.hash(text));
        R();
        return R() < chance ? SPECIAL[Math.floor(R() * SPECIAL.length)] : "general";
    }

    // ---- the saved boxes ----
    const list = () => Collection.store().boxes;
    function add(kind, from) {
        const r = Collection.store();
        r.boxes.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind, from });
        Collection.save(r);
    }
    const count = () => list().length;

    // ---- what a box gives ----
    function coinItem(amount, rarity) { return { id: "coins-" + amount, kind: "coins", name: `${amount} Coins`, amount, rarity }; }
    function freezeItem(rarity: string) { const n = FREEZES[rarity]; return { id: "freeze-" + n, kind: "freeze", name: n === 1 ? "Streak Freeze" : `${n} Streak Freezes`, amount: n, rarity }; }
    function weighted(weights: number[]) {
        let x = Math.random() * weights.reduce((a, b) => a + b, 0);
        for (let i = 0; i < weights.length; i++) if ((x -= weights[i]) < 0) return i;
        return 0;
    }
    function roll(kind: string) {
        const k = kindOf(kind);
        let pool = Collection.unowned();
        const own = k.only ? pool.filter(p => k.only.includes(p.kind)) : [];
        if (own.length) pool = own;
        const luck = own.length ? 1 : Math.random();
        if (luck >= COIN_CHANCE && luck < COIN_CHANCE + freezeChance()) return freezeItem(Collection.RARITIES[weighted(Collection.RARITIES.map((r: string) => k.odds[r] || 0))]);
        if (!pool.length || luck < COIN_CHANCE) return (coinItem as any)(...COINS[weighted(COIN_WEIGHTS)]);
        // a rarity by the odds; if there's nothing left of it, the nearest rarity that still has something
        const order = Collection.RARITIES, at = weighted(order.map((r: number) => k.odds[r] || 0));
        for (let d = 0; d < order.length; d++) for (const i of [at - d, at + d]) {
            const left = order[i] ? pool.filter(p => p.rarity === order[i]) : [];
            if (left.length) return left[Math.floor(Math.random() * left.length)];
        }
        return (coinItem as any)(...COINS[0]);
    }
    function give(item) {
        if (item.kind === "coins") { if (typeof Campaign !== "undefined" && Campaign.addCoins) Campaign.addCoins(item.amount); }
        else if (item.kind === "freeze") { const f = U.store.get("freezes", null) || {}; U.store.set("freezes", { ...f, n: (f.n || 0) + item.amount, days: f.days || [] }); }
        else Collection.give(item.id);
    }

    // ---- pictures ----
    let uid = 0;                                                            // (each drawing needs its own gradient names)
    const INK = "#2b2233";
    const starPath = (x: number, y: number, r: number, inner = 0.45, n = 5) => "M" + Array.from({ length: n * 2 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r * inner : r;
        return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`;
    }).join("L") + "Z";
    // the sign on a box's front, in a round badge centred at (0,0)
    const EMBLEM = {
        star: c => `<path d="${starPath(0, 0.5, 10.5)}" fill="${c}"/>`,
        icon: c => `<circle cy="-3.5" r="5.2" fill="${c}"/><path d="M-10 10.5C-9 1.5 9 1.5 10 10.5Z" fill="${c}"/>`,
        banner: c => `<path d="M-8 -10H8V10L0 4.5L-8 10Z" fill="${c}"/><path d="${starPath(0, -3.5, 4.6)}" fill="#fff"/>`,
        board: c => [[-8, -8, c], [1, -8, INK], [-8, 1, INK], [1, 1, c]].map(([x, y, fill]) => `<rect x="${x}" y="${y}" width="7" height="7" rx="1.4" fill="${fill}"/>`).join(""),
        font: c => `<text y="5" text-anchor="middle" font-family="'Nunito', sans-serif" font-weight="800" font-size="14.5" fill="${c}">Aa</text>`,
        highlight: c => `<path d="M-9 7 L-3 9 L9 -5 L3 -10 Z" fill="${c}"/><path d="M-9 7 L-7 2 L-3 9 Z" fill="${INK}"/><path d="M-10 11 H8" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`,
        effect: c => Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M${(Math.cos(a) * 4).toFixed(1)} ${(Math.sin(a) * 4).toFixed(1)}L${(Math.cos(a) * 10.5).toFixed(1)} ${(Math.sin(a) * 10.5).toFixed(1)}" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`; }).join("") + `<circle r="2.8" fill="${INK}"/>`
    };
    function boxSvg(kind: string, size = 120) {
        const k = kindOf(kind), [body, dark, ribbon] = k.colors, id = "bx" + (++uid), small = size < 48;
        const sparkle = (x: number, y: number, r: number, d: number) => `<path class="bx-spark" style="animation-delay:${d}s" d="${starPath(x, y, r, 0.28, 4)}" fill="#fff"/>`;
        return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">
            <defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${dark}" stop-opacity=".85"/></linearGradient>
            <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${ribbon}"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="${ribbon}"/></linearGradient></defs>
            <ellipse cx="60" cy="110" rx="42" ry="7" fill="rgba(0,0,0,.28)"/>
            <g class="bx-body">
                <rect x="17" y="52" width="86" height="56" rx="8" fill="${body}"/><rect x="17" y="52" width="86" height="56" rx="8" fill="url(#${id}b)"/>
                <rect x="17" y="52" width="86" height="9" fill="#000" opacity=".22"/>
                <rect x="30" y="52" width="9" height="56" fill="url(#${id}r)"/><rect x="81" y="52" width="9" height="56" fill="url(#${id}r)"/>
                <g class="bx-seam"><rect x="14" y="52" width="92" height="7" rx="3.5" fill="${ribbon}" opacity=".6"/><rect x="18" y="53.6" width="84" height="3.4" rx="1.7" fill="#fff"/></g>
                <path d="M30 52V108M39 52V108M81 52V108M90 52V108" stroke="${INK}" stroke-width="2"/>
                <rect x="17" y="52" width="86" height="56" rx="8" fill="none" stroke="${INK}" stroke-width="3.5"/>
                <g transform="translate(60 81)"><circle r="17" fill="${INK}"/><circle r="14.6" fill="#fffaf0"/><circle r="14.6" fill="none" stroke="${ribbon}" stroke-width="2"/>${EMBLEM[k.emblem](dark)}</g>
                ${small ? "" : [[22, 101], [98, 101]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#fff" opacity=".7"/>`).join("")}
            </g>
            <g class="bx-lid">
                <rect x="11" y="35" width="98" height="20" rx="7" fill="${body}"/><rect x="11" y="35" width="98" height="20" rx="7" fill="url(#${id}b)"/>
                <path d="M17 39.5H103" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
                <rect x="50" y="35" width="20" height="20" fill="url(#${id}r)" stroke="${INK}" stroke-width="2"/>
                <rect x="11" y="35" width="98" height="20" rx="7" fill="none" stroke="${INK}" stroke-width="3.5"/>
                <path d="M58 34C50 14 28 12 30 24C31 33 47 36 58 34ZM62 34C70 14 92 12 90 24C89 33 73 36 62 34Z" fill="url(#${id}r)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
                <path d="M52 30C46 21 37 20 37 25M68 30C74 21 83 20 83 25" fill="none" stroke="${dark}" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>
                <rect x="52" y="27" width="16" height="12" rx="5" fill="${ribbon}" stroke="${INK}" stroke-width="3"/>
            </g>
            ${k.only && !small ? sparkle(14, 24, 7, 0) + sparkle(106, 66, 5.5, .5) + sparkle(100, 16, 8, 1) : ""}</svg>`;
    }
    // Coins, drawn: a few loose ones, two stacks, a full sack, an open chest, by how many there are
    function coinArt(amount) {
        const id = "cn" + (++uid);
        const face = (x: number, y: number, r: number, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})"><circle r="${r}" fill="url(#${id}g)" stroke="#8a5200" stroke-width="2.4"/><circle r="${r * 0.7}" fill="none" stroke="#c98200" stroke-width="2"/><path d="${starPath(0, 0.5, r * 0.46)}" fill="#fff2b0" stroke="#b87400" stroke-width="1.2"/><path d="M${-r * 0.72} ${-r * 0.2}A${r * 0.75} ${r * 0.75} 0 0 1 ${-r * 0.1} ${-r * 0.74}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`;
        const stack = (x: number, y: number, n: number, r = 17) => Array.from({ length: n }, (_, i) => {
            const cy = y - i * 7, dx = [0, 1.6, -1.2, 0.8, -1.8, 1.2][i % 6];
            return `<path d="M${x + dx - r} ${cy}v6a${r} ${r * 0.36} 0 0 0 ${r * 2} 0v-6" fill="url(#${id}s)" stroke="#8a5200" stroke-width="1.8"/><ellipse cx="${x + dx}" cy="${cy}" rx="${r}" ry="${r * 0.36}" fill="#ffd84a" stroke="#8a5200" stroke-width="1.8"/>` +
                (i === n - 1 ? `<ellipse cx="${x + dx}" cy="${cy}" rx="${r * 0.62}" ry="${r * 0.21}" fill="none" stroke="#c98200" stroke-width="1.6"/>` : "");
        }).join("");
        const glint = (x: number, y: number, r: number, d: number) => `<path class="bx-spark" style="animation-delay:${d}s" d="${starPath(x, y, r, 0.22, 4)}" fill="#fff" stroke="#f0a800" stroke-width=".6"/>`;
        let art: string;
        if (amount < 40) art = face(44, 68, 25, -14) + face(77, 76, 21, 12) + glint(30, 34, 8, 0) + glint(94, 46, 6, .6);
        else if (amount < 100) art = stack(38, 94, 5) + stack(77, 98, 3) + face(78, 55, 21, 10) + face(54, 96, 13, -20) + glint(22, 36, 8, 0) + glint(102, 32, 7, .5) + glint(66, 24, 5, 1);
        else if (amount < 200) art = `<path d="M44 42C20 56 14 78 20 94C28 110 92 110 100 94C106 78 100 56 76 42Z" fill="url(#${id}c)" stroke="#4a2a0a" stroke-width="3"/>` +
            `<path d="M44 42L36 24Q48 30 52 22Q60 32 70 21Q74 30 85 25L76 42Z" fill="#b9783a" stroke="#4a2a0a" stroke-width="3" stroke-linejoin="round"/><rect x="40" y="38" width="40" height="9" rx="4.5" fill="#e2343e" stroke="#4a2a0a" stroke-width="2.4"/>` +
            face(60, 75, 17) + stack(20, 102, 3, 13) + face(98, 98, 13, 18) + face(81, 105, 10, -12) + glint(24, 46, 8, 0) + glint(100, 44, 7, .5) + glint(62, 14, 6, 1);
        else art = `<path d="M18 52Q60 4 102 52Z" fill="#7a4420" stroke="#3a1e08" stroke-width="3"/><path d="M26 50Q60 16 94 50Z" fill="#3a1e08"/>` +
            stack(36, 66, 3, 12) + stack(60, 62, 4, 13) + stack(84, 67, 3, 12) + face(48, 46, 12, -18) + face(75, 45, 11, 20) +
            `<rect x="16" y="62" width="88" height="42" rx="6" fill="url(#${id}c)" stroke="#3a1e08" stroke-width="3"/><path d="M30 62V104M90 62V104" stroke="#ffcf3a" stroke-width="7"/><path d="M16 66H104" stroke="#ffcf3a" stroke-width="6"/>` +
            `<rect x="49" y="64" width="22" height="20" rx="4" fill="#ffd84a" stroke="#3a1e08" stroke-width="2.6"/><circle cx="60" cy="72" r="3.4" fill="#3a1e08"/><path d="M60 73V79" stroke="#3a1e08" stroke-width="2.6"/>` +
            face(18, 106, 10, -10) + face(103, 105, 11, 16) + face(88, 110, 8) + glint(20, 28, 10, 0) + glint(101, 24, 8, .4) + glint(60, 12, 9, .8) + glint(108, 70, 6, 1.1);
        return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="${id}g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#ffcb2e"/><stop offset="1" stop-color="#e08a00"/></radialGradient>` +
            `<linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#e89a08"/><stop offset=".35" stop-color="#ffe066"/><stop offset="1" stop-color="#c87c00"/></linearGradient>` +
            `<linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d89a58"/><stop offset="1" stop-color="#7a4420"/></linearGradient></defs>` +
            `<ellipse cx="60" cy="108" rx="48" ry="8" fill="rgba(60,30,0,.2)"/>${art}</svg>`;
    }
    // a streak freeze: a snowflake on ice, one flake for each day it covers (up to three)
    function freezeArt(amount: number) {
        const id = "fz" + (++uid);
        const flake = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})" stroke="#fff" stroke-width="${(r * .17).toFixed(1)}" stroke-linecap="round" fill="none">` +
            [0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a})" d="M0 0V${-r}M0 ${-r * .58}L${-r * .28} ${-r * .84}M0 ${-r * .58}L${r * .28} ${-r * .84}"/>`).join("") + "</g>";
        const flakes = amount === 1 ? flake(60, 60, 27) : amount === 2 ? flake(45, 52, 20) + flake(76, 72, 17) : flake(60, 42, 18) + flake(40, 73, 15) + flake(80, 73, 15);
        return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfeaff"/><stop offset=".5" stop-color="#4fb0ea"/><stop offset="1" stop-color="#1f5fb8"/></linearGradient></defs>` +
            `<ellipse cx="60" cy="110" rx="40" ry="6" fill="rgba(0,20,60,.25)"/><path d="M60 8L102 32V84L60 108L18 84V32Z" fill="url(#${id})" stroke="#12356e" stroke-width="3.5" stroke-linejoin="round"/>` +
            `<path d="M60 8L18 32L60 24ZM18 32V84L28 58Z" fill="#fff" opacity=".35"/><path d="M102 84L60 108L64 96Z" fill="#0d2f66" opacity=".35"/>${flakes}</svg>`;
    }
    function picture(item) {
        if (Collection.KIND[item.kind]) { const p = Collection.preview(item); p.classList.add("bx-pic"); return p; }
        if (item.kind === "hero") {                                           // the part itself, on a hero
            const look = Hero.fix({ name: "Hero", top: 0, outfit: 0, item: 0, [item.key]: item.index });
            return U.el("span", { class: "bx-pic bx-hero", html: Hero.svg(look, "", { still: true }) });
        }
        return U.el("span", { class: "bx-pic bx-coins", html: item.kind === "freeze" ? freezeArt(item.amount) : coinArt(item.amount) });
    }
    const label = item => (item.kind === "hero" ? `${item.name} (for your hero)` : Collection.nameOf(item));

    // ---- the show ----
    let layer = null;
    const motion = () => U.motion() !== "still";
    const wait = (ms: number) => new Promise(r => setTimeout(r, motion() ? ms : 0));
    function openAll() {
        if ((layer && layer.isConnected) || !count()) return;
        const from = document.activeElement;
        layer = U.el("div", { class: "results in bx-layer", role: "dialog", "aria-modal": "true", "aria-label": "Opening a box" });
        const stage = U.el("div", { class: "bx-stage" });
        layer.appendChild(stage);
        document.getElementById("overlay").appendChild(layer);
        const mine = layer;
        // while the box screen is up the keyboard belongs to it: Escape never reaches the screen behind (mid-show it
        // does nothing), and Tab goes round its own buttons
        const onKey = e => {
            if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (mine.classList.contains("can-close")) close(); return; }
            if (e.key !== "Tab") return;
            e.preventDefault(); e.stopPropagation();
            const all = [...mine.querySelectorAll("button:not(:disabled)")];
            if (all.length) all[(all.indexOf(document.activeElement) + (e.shiftKey ? all.length - 1 : 1)) % all.length].focus({ preventScroll: true });
        };
        document.addEventListener("keydown", onKey, true);
        addEventListener("hashchange", close);                  // (leaving the page closes it)
        U.dialog.open(mine);
        function close() {
            document.removeEventListener("keydown", onKey, true);
            removeEventListener("hashchange", close);
            U.dialog.close(mine);
            mine.remove();
            if (layer === mine) layer = null;
            Bus.emit("collection");                             // (the buttons that open boxes are drawn again)
            const back = from && from.isConnected && from !== document.body ? from : document.querySelector(".results.in .rq-open, .results.in .res-actions button");
            if (back) (back as any).focus({ preventScroll: true });
        }
        if (from && (from as any).blur) (from as any).blur();
        Mascot.hush();
        openNext(stage, close);
    }
    async function openNext(stage, close) {
        const boxes = list();
        if (!boxes.length) { close(); return; }
        const box = boxes[0], k = kindOf(box.kind);
        const mine = layer, gone = () => !mine.isConnected;        // (closed part way: the show stops there)
        mine.classList.add("can-close");                           // until it's opened, Escape means Later
        // 1. the box: drops in, then you open it (or it opens by itself after a moment)
        const boxEl = U.el("button", { type: "button", class: "bx-box drop", "aria-label": `Open your ${k.name}`, html: boxSvg(box.kind, 180) });
        const caption = U.el("p", { class: "bx-caption" }, U.el("b", { text: k.name }), U.el("em", { text: k.holds }), U.el("span", { text: box.from || "" }));
        const hint = U.el("p", { class: "bx-hint", text: "Tap to Open" });
        const charge = U.el("i", { class: "bx-charge", "aria-hidden": "true", style: { "--c": k.colors[2] } });
        stage.replaceChildren(U.el("div", { class: "bx-glow", style: { "--c": k.colors[0] } }), U.el("div", { class: "bx-spot" }, charge, boxEl), caption, hint);
        Sound.play("thud");
        boxEl.focus({ preventScroll: true });
        await new Promise<void>(res => { let done = false; const go = () => { if (done) return; done = true; res(); }; boxEl.addEventListener("click", go, { once: true }); setTimeout(go, motion() ? 2600 : 0); });
        if (gone()) return;
        mine.classList.remove("can-close");
        hint.remove();
        // 2. it shakes harder and harder, then bursts open
        // light gathers behind it and leaks from under the lid, and sparks are drawn in
        for (let i = 0; i < 3; i++) {
            boxEl.classList.remove("shake"); void boxEl.offsetWidth; boxEl.style.setProperty("--k", 1 + i * 0.6); boxEl.classList.add("shake", "charging");
            charge.style.setProperty("--p", (i + 1) / 3);
            if (typeof FX !== "undefined") {
                const r = boxEl.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.55;
                for (let j = 0; j < 4 + i * 3; j++) { const a = j / (4 + i * 3) * Math.PI * 2 + i; FX.burst({ x: x + Math.cos(a) * 190, y: y + Math.sin(a) * 190, n: 1, colors: [k.colors[2], "#ffffff"], shape: "spark", angle: a + Math.PI, spread: 0.05, even: true, speed: [380, 420], gravity: 0, drag: 0.6, life: [0.34, 0.42], size: [2, 4], glow: true }); }
            }
            Sound.play("pop"); await wait(420 - i * 50);
            if (gone()) return;
        }
        // the prize is decided now, and saved straight away (taken off the box list in the same write)
        const item = roll(box.kind);
        const r = Collection.store();
        r.boxes = r.boxes.filter(b => b.id !== box.id);
        Collection.save(r);
        give(item);
        boxEl.classList.add("burst");
        charge.classList.add("blow");
        stage.appendChild(U.el("i", { class: "bx-pillar", "aria-hidden": "true", style: { "--c": k.colors[2], top: (boxEl.getBoundingClientRect().top + 70 - stage.getBoundingClientRect().top) + "px" } }));
        Sound.play("reveal");
        const b = boxEl.getBoundingClientRect();
        if (typeof FX !== "undefined") { FX.flash(k.colors[2], 380, 0.6); FX.burst({ x: b.left + b.width / 2, y: b.top + b.height / 2, n: 40, colors: [k.colors[2], "#ffffff", k.colors[0]], shape: "star", speed: [160, 420], gravity: 260, life: [0.6, 1.1], size: [4, 9] }); }
        await wait(550);
        if (gone()) return;
        // 3. the reel: fillers from everything, the prize near the end, a marker in the middle
        await spin(stage, item, box.kind);
        if (gone()) return;
        // 4. the reveal
        const color = Collection.RARITY_COLOR[item.rarity];
        const canUse = !!Collection.KIND[item.kind];
        const left = list().length;
        // using it is asked in a speech bubble over the reward; the row underneath is only about the other boxes
        let bubble = null;
        if (canUse) {
            const ask = U.el("span", { text: "Use it now?" });
            const use = U.el("button", { type: "button", class: "btn primary", text: "Use It", onclick: () => {
                Collection.equip(item.kind, item.id); Sound.play("select");
                ask.textContent = "It's on."; use.textContent = "In Use"; use.disabled = true;
                const next = actions.querySelector("button");
                if (next) next.focus({ preventScroll: true });
            } });
            bubble = U.el("div", { class: "bx-bubble" }, ask, use);
        }
        const actions = U.el("div", { class: "res-actions" },
            left ? U.el("button", { type: "button", class: "btn primary", text: `Continue Opening (${left})`, onclick: () => { Sound.play("select"); openNext(stage, close); } }) : null,
            U.el("button", { type: "button", class: "btn ghost", text: left ? "Open Later" : "Done", onclick: () => close() }));
        const grand = item.rarity === "epic" || item.rarity === "legendary";
        const title = U.el("h2", { text: label(item) });
        const reveal = U.el("div", { class: "bx-reveal r-" + item.rarity, style: { "--rc": color } },
            U.el("small", { class: "bx-rarity", text: Collection.RARITY_NAME[item.rarity] || "" }),
            bubble,
            U.el("div", { class: "bx-show" }, U.el("i", { class: "bx-rays", "aria-hidden": "true" }), U.el("div", { class: "bx-prize" }, picture(item))),
            title,
            item.kind === "freeze" ? U.el("p", { class: "bx-note", text: item.amount === 1 ? "Saves your streak if you miss a day. It works by itself." : `Saves your streak if you miss up to ${item.amount} days. They work by themselves.` }) : null,
            actions);
        stage.appendChild(reveal);
        layer.classList.add("can-close");
        if (grand) Sound.play("win"); else Sound.play("achievement");
        if (item.kind === "coins") countUp(title, item.amount);
        const pr = reveal.querySelector(".bx-prize").getBoundingClientRect();
        // an icon or a banner shows off as it lands, and again when pressed
        if (item.kind === "icon" || item.kind === "banner") {
            const prize = reveal.querySelector(".bx-prize"), go = () => Cosmetics.burst(prize.querySelector(".pi, .bn"));
            prize.addEventListener("click", go);
            Cosmetics.follow(prize);
            Cosmetics.sharpen(prize);
            setTimeout(go, 450);
        }
        // a board show rehearses on its little board, and again when pressed
        if (item.show) {
            const prize = reveal.querySelector(".bx-prize"), go = () => BoardShows.run(prize.querySelector(".bs-mini"), item.show);
            prize.addEventListener("click", go);
            setTimeout(go, 500);
        }
        // a trail plays on the square in its picture, and again when pressed
        if (item.kind === "trail") {
            const prize = reveal.querySelector(".bx-prize"), go = () => Collection.showTrail(item, prize);
            prize.addEventListener("click", go);
            // (measured once it has stopped growing)
            let wide = 0;
            const ready = () => { const w = prize.getBoundingClientRect().width; if (Math.abs(w - wide) < 0.5) { if (w) go(); } else { wide = w; setTimeout(ready, 90); } };
            setTimeout(ready, 400);
        }
        // coins pour down for a coin prize, more of them the bigger it is
        if (item.kind === "coins" && typeof FX !== "undefined") for (let w = 0; w < 4; w++)
            FX.burst({ x: pr.left + pr.width / 2, y: -30, jitter: Math.min(430, innerWidth / 2), jitterY: 30, n: Math.round(5 + item.amount / 14), shape: "text", text: "🪙", colors: ["#ffffff"], angle: Math.PI / 2, spread: 0.12, speed: [120, 300], gravity: 520, drag: 0.5, spin: 4, life: [1.8, 2.6], size: [16, 30], delay: w * 0.22 });
        if (typeof FX !== "undefined") FX.burst({ x: pr.left + pr.width / 2, y: pr.top + pr.height / 2, n: item.rarity === "legendary" ? 80 : 36, colors: [color, "#ffffff", "#ffe27a"], shape: "rect", speed: [140, 440], gravity: 380, life: [0.8, 1.4], size: [5, 9] });
        if (grand && typeof FX !== "undefined") {
            const x = pr.left + pr.width / 2, y = pr.top + pr.height / 2;
            FX.flash(color, 520, item.rarity === "legendary" ? 0.7 : 0.45);
            FX.ring({ x, y, color, r1: Math.max(innerWidth, innerHeight) * 0.55, dur: 0.9, width: 14 });
            FX.burst({ x, y, n: 36, colors: [color, "#ffffff"], shape: "star", speed: [260, 620], gravity: 200, delay: 0.25, life: [0.8, 1.5], size: [4, 10] });
        }
        const first = reveal.querySelector("button");
        if (first) first.focus({ preventScroll: true });
    }

    // a coin prize counts up to its amount
    function countUp(el: HTMLElement, amount) {
        if (!motion()) return;
        const start = performance.now(), T = 900, pace = U.pacer();
        const step = (now: number) => {
            if (!pace(now)) { requestAnimationFrame(step); return; }
            const x = Math.min(1, (now - start) / T);
            el.textContent = `${Math.round(amount * (1 - Math.pow(1 - x, 3)))} Coins`;
            if (x < 1 && el.isConnected) requestAnimationFrame(step);
        };
        el.textContent = "0 Coins";
        requestAnimationFrame(step);
    }

    // The reel: about 50 cards slide past the marker, fast at first then slowing to a stop on the prize. A tick
    // plays as each card passes the marker (it can't be skipped mid-spin, but with reduced motion it's instant).
    async function spin(stage, prize, kind: string) {
        const CARD = 132, N = 52, AT = 46;
        const everything = Collection.everything();
        const k = kindOf(kind), pool = k.only ? everything.filter(x => k.only.includes(x.kind)) : everything;
        const odds = Collection.RARITIES.map(r => k.odds[r] + (r === "legendary" ? 4 : 0));
        const filler = () => {                                                  // fillers look like what the box can give
            if (!k.only && Math.random() < COIN_CHANCE * 0.6) return (coinItem as any)(...COINS[weighted(COIN_WEIGHTS)]);
            if (!k.only && Math.random() < 0.2) return freezeItem(Collection.RARITIES[weighted(Collection.RARITIES.map((r: string) => k.odds[r] || 0))]);
            const rarity = Collection.RARITIES[weighted(odds)], same = pool.filter(x => x.rarity === rarity), from = same.length ? same : pool;
            return from[Math.floor(Math.random() * from.length)];
        };
        const items = Array.from({ length: N }, (_, i) => (i === AT ? prize : filler()));
        const kindName = { icon: "Player Icon", banner: "Banner", colour: "Board Color", letters: "Font", effect: "Win Effect", trail: "Trail", highlight: "Highlight", hero: "Hero", coins: "Coins", freeze: "Streak Freeze" };
        const strip = U.el("div", { class: "bx-strip" }, ...items.map(it => U.el("div", { class: "bx-card r-" + it.rarity, style: { "--rc": Collection.RARITY_COLOR[it.rarity] } },
            picture(it), U.el("b", { text: it.name }), U.el("small", { text: kindName[it.kind] || "" }))));
        const reel = U.el("div", { class: "bx-reel" }, strip, U.el("i", { class: "bx-marker", "aria-hidden": "true" }));
        stage.replaceChildren(reel);
        const width = reel.clientWidth || 800;
        const end = AT * CARD + CARD / 2 - width / 2 + (Math.random() - 0.5) * CARD * 0.6;     // land somewhere on the prize's card
        if (!motion() || !stage.isConnected) { reel.remove(); return; }
        const T = 5200, start = performance.now(), ease = (x: number) => 1 - Math.pow(1 - x, 4), pace = U.pacer();
        let lastCard = -1;
        await new Promise<void>(res => {
            const step = (now: number) => {
                if (!pace(now)) { requestAnimationFrame(step); return; }
                const x = Math.min(1, (now - start) / T), pos = ease(x) * end;
                strip.style.transform = `translateX(${-pos}px)`;
                const card = Math.floor((pos + width / 2) / CARD);
                if (card !== lastCard) { lastCard = card; Sound.play("tile", card); }
                if (x < 1 && stage.isConnected) requestAnimationFrame(step); else res();
            };
            requestAnimationFrame(step);
        });
        reel.classList.add("landed");
        strip.children[AT].classList.add("won");
        if (!stage.isConnected) return;
        await wait(900);
        reel.classList.add("done");                       // the reel clears the stage for the prize
        await wait(260);
        reel.remove();
    }

    // boxes saved under older names: a Daily Box opens as a General Box, a Weekly Box as a box of one kind
    (function migrate() {
        const r = Collection.store();
        if (!r.boxes.some(b => !KINDS[b.kind])) return;
        r.boxes = r.boxes.map(b => (KINDS[b.kind] ? b : { ...b, kind: b.kind === "weekly" ? SPECIAL[Math.abs(U.hash(b.id)) % SPECIAL.length] : "general" }));
        Collection.save(r);
    })();

    return { add, count, openAll, boxSvg, coinArt, freezeArt, kindFor, SPECIAL, KINDS };
}
