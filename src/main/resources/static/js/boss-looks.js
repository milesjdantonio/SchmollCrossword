// The bosses as player icons and banners: each one acts out an attack of its own on a four-second loop.
//   BossLooks.icon(world, rarity)    the boss in a square, attacking whoever is looking
//   BossLooks.banner(world, rarity)  the boss on the right of its lair, attacking three letter squares
//   BossLooks.burst(el)              the big version, once (a press on its picture)
// The boss picture is Bosses.inner; what's new is the attack: the body's move, its limbs, what it throws and what
// happens to the squares it hits (boss-looks.css, one block of keyframes per boss).
// Every loop starts at rest, so a paused look is a still portrait.
const BossLooks = (() => {
    const INK = "#2b2233";
    const st = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
    const times = (n, f) => Array.from({ length: n }, (_, i) => f(i, n)).join("");
    // a piece of an effect: placed by x/y, moved by its class (--i staggers copies, --dx/--dy aim them)
    const bit = (cls, x, y, art, i = 0, vars = "") => `<g transform="translate(${x} ${y})"><g class="${cls}" style="--i:${i};${vars}">${art}</g></g>`;
    // pieces flung out from a point, evenly round it
    const spray = (cls, x, y, n, reach, art, from = 0, arc = 360) => times(n, i => {
        const a = (from + (arc / n) * i) * Math.PI / 180, r = reach * (i % 2 ? 0.75 : 1);
        return bit(cls, x, y, art(i), i, `--dx:${(Math.cos(a) * r).toFixed(0)}px;--dy:${(Math.sin(a) * r).toFixed(0)}px`);
    });
    const tile = (letter, x, y, s = 40) => `<g transform="translate(${x} ${y})"><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="7" fill="#fffdf6" ${st(3.5)}/>` +
        `<text y="${s * 0.26}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${s * 0.72}" fill="${INK}">${letter}</text></g>`;
    const blob = (fill, r) => `<path d="M${-r} 0 C${-r} ${-r * 0.7} ${-r * 0.3} ${-r * 1.15} ${r * 0.2} ${-r * 0.85} C${r * 0.9} ${-r} ${r * 1.15} ${-r * 0.2} ${r * 0.9} ${r * 0.25} C${r * 1.1} ${r * 0.85} ${r * 0.35} ${r * 1.1} ${-r * 0.1} ${r * 0.85} C${-r * 0.75} ${r * 1.05} ${-r * 1.05} ${r * 0.55} ${-r} 0Z" fill="${fill}"/>`;

    // ---- the scenes ----
    // word: the three squares it attacks on its banner. hit: what happens to them. throw: how the attack crosses the
    // banner (shot, arc, beam, drop, ground, charge). y: the height it leaves the boss, in banner percent.
    // back / front: the icon's effects, drawn in the boss picture's own coordinates (26 18 to 214 206).
    const S = {};

    // The Big Eraser charges a letter and rubs it out of the world
    S.paper = {
        attack: "Rub Out", word: "PEN", hit: "erase", throw: "charge", y: 60,
        back: () => times(5, i => bit("fx-speed", 196, 60 + i * 30, `<path d="M0 0h34" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`, i)),
        front: () => bit("fx-tile", 62, 170, tile("A", 0, 0, 46)) +
            bit("fx-rub", 62, 170, `<path d="M-30 6 L30 -10 M-26 16 L28 2" stroke="#ffc9d5" stroke-width="9" stroke-linecap="round"/>`) +
            spray("fx-fly", 62, 170, 11, 74, i => `<path d="M-6 0 q6 -7 12 0 q-6 7 -12 0" fill="${["#ff9fb4", "#ffc9d5", "#fffdf6"][i % 3]}" ${st(2)}/>`, 150, 250),
        ammo: `<svg viewBox="-60 -14 90 28"><rect x="-34" y="-8" width="56" height="16" fill="#ffd23f" ${st()}/><path d="M-34 -8 L-56 0 -34 8Z" fill="#f2d2a2" ${st()}/><path d="M-49 -3 L-56 0 -49 3Z" fill="${INK}"/><rect x="22" y="-8" width="8" height="16" rx="3" fill="#ff8fa8" ${st()}/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 9, 22, () => `<path d="M-5 0 q5 -6 10 0 q-5 6 -10 0" fill="#ffc9d5" ${st(1.5)}/>`)}</svg>`
    };

    // The Kraken slams a tentacle down and fires a cannon of ink that floods the glass
    S.ocean = {
        attack: "Ink Cannon", word: "SEA", hit: "ink", throw: "arc", y: 62,
        back: () => times(9, i => bit("fx-bubble", 38 + (i * 47) % 170, 205, `<circle r="${3 + (i % 3) * 2}" fill="none" stroke="#d6f6ff" stroke-width="2.4"/>`, i)),
        front: () => bit("fx-glob", 120, 140, blob("#170a2e", 14) + `<circle cx="-4" cy="-5" r="3.5" fill="#8a6fd1"/>`) +
            bit("fx-splat", 120, 112, blob("#170a2e", 74) + times(9, i => { const a = i / 9 * Math.PI * 2 + 0.3, r = 82 + (i % 3) * 12; return `<circle cx="${(Math.cos(a) * r).toFixed(0)}" cy="${(Math.sin(a) * r).toFixed(0)}" r="${6 + (i % 4) * 2.5}" fill="#170a2e"/>`; }) +
                `<path d="M-38 -40 q18 -18 40 -12" stroke="#8a6fd1" stroke-width="7" fill="none" stroke-linecap="round"/>`) +
            times(4, i => bit("fx-drip", 74 + i * 31, 150 + (i % 2) * 12, `<path d="M-5 0 Q-4 24 0 30 Q4 24 5 0Z" fill="#170a2e"/>`, i)) +
            // the splat clears from the middle so its eyes glare through
            bit("fx-glare", 120, 118, times(2, i => `<g transform="translate(${i ? 26 : -26} 0)"><circle r="13" fill="#ffd23f" opacity=".35"/><ellipse rx="9" ry="6" fill="#ffe97a"/><ellipse rx="2.4" ry="5.5" fill="${INK}"/></g>`)),
        ammo: `<svg viewBox="-24 -20 56 40">${blob("#170a2e", 16)}<circle cx="-5" cy="-6" r="4" fill="#8a6fd1"/><circle cx="21" cy="4" r="5" fill="#170a2e"/><circle cx="29" cy="-3" r="2.5" fill="#170a2e"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${blob("#170a2e", 19)}<circle cx="23" cy="-16" r="4" fill="#170a2e"/><circle cx="-22" cy="18" r="5" fill="#170a2e"/><circle cx="24" cy="15" r="3" fill="#170a2e"/></svg>`
    };

    // The Giant Squirrel hauls up an enormous acorn and pitches it straight into the glass, which cracks
    const acorn = (s = 1) => `<g transform="scale(${s})"><path d="M-17 -4 C-18 18 -6 28 0 30 C6 28 18 18 17 -4Z" fill="#c8843f" ${st()}/><path d="M-21 -2 C-20 -22 20 -22 21 -2 C8 3 -8 3 -21 -2Z" fill="#6e4429" ${st()}/><path d="M0 -18 q1 -8 7 -9" fill="none" ${st()}/><path d="M-12 -9 l6 6 M-2 -13 l6 6 M9 -12 l5 5 M-8 6 q0 10 5 15" stroke="#a87249" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
    S.hollow = {
        attack: "Acorn Pitch", word: "NUT", hit: "crush", throw: "arc", y: 52,
        back: () => times(6, i => bit("fx-hoard", 40 + (i * 53) % 165, 12, acorn(0.36 + (i % 3) * 0.08), i)),
        front: () => bit("fx-acorn", 120, 150, acorn(1.25)) +
            bit("fx-crack", 112, 126, `<path d="M0 0 L-46 -34 -58 -62 M0 0 L38 -48 62 -56 M0 0 L58 14 86 6 M0 0 L24 52 20 78 M0 0 L-52 30 -82 34 M-26 -19 L-34 4 -52 30 M20 -25 L40 4 M12 26 L-16 40" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/><circle r="9" fill="none" stroke="#fff" stroke-width="3"/>`) +
            spray("fx-fly", 112, 126, 10, 80, i => i % 3 ? `<path d="M-6 3 L0 -7 6 4Z" fill="#a87249" ${st(2)}/>` : acorn(0.3)),
        ammo: `<svg viewBox="-26 -32 52 66">${acorn(1)}</svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 8, 22, i => `<path d="M-6 3 L0 -7 6 4Z" fill="${i % 2 ? "#a87249" : "#c8843f"}" ${st(1.5)}/>`)}</svg>`
    };

    // ---- putting a scene together ----
    const CROP = 'viewBox="26 18 188 188"', WIDE = 'viewBox="10 14 220 200"';
    const SECRET = ["rift", "hollow", "atlantis", "dunes", "cave"];
    // a secret boss stays a shadow until you've found its world, even on someone else's row
    const hidden = world => SECRET.includes(world) && !(typeof Campaign !== "undefined" && Campaign.secretOpen && Campaign.secretOpen(world));

    // the boss picture, with its limbs numbered so each scene can move them
    function actor(world, box) {
        const el = U.el("span", { class: "bl-actor", html: Bosses.svg(world).replace('viewBox="0 0 240 240"', box) });
        el.querySelectorAll(".bz-sway").forEach((limb, i) => limb.classList.add("bl-l" + (i + 1)));
        return el;
    }
    const layer = (cls, art) => U.el("span", { class: cls, html: `<svg ${CROP} aria-hidden="true">${art}</svg>` });
    const look = (world, kind, rarity) => {
        const b = Bosses.info(world), secret = hidden(world), s = S[world];
        return U.el("span", { class: `${kind} r-${rarity} bl bl-${world}` + (secret ? " bl-secret" : s ? "" : " bl-plain"), "aria-hidden": "true",
            style: { "--a": b.arena[0], "--b": b.arena[1], "--c": b.color } });
    };

    function icon(world, rarity) {
        const el = look(world, "pi pi-boss", rarity), s = S[world], secret = hidden(world);
        const stage = U.el("span", { class: "bl-stage" });
        if (s && !secret) stage.append(layer("bl-fx bl-back", s.back()), actor(world, CROP), layer("bl-fx bl-front", s.front()));
        else stage.append(actor(world, CROP));
        el.append(U.el("i", { class: "bl-aura" }), stage, U.el("i", { class: "bl-flash" }));
        if (secret) el.append(U.el("b", { class: "bl-q", text: "?" }));
        return el;
    }

    const squares = word => [...word].map((ch, i) => U.el("i", { class: "bl-sq", style: { "--n": i }, html: `<svg viewBox="-24 -24 48 48">${tile(ch, 0, 0, 40)}</svg><em></em>` }));
    function banner(world, rarity) {
        const el = look(world, "bn bn-lair", rarity), s = S[world], secret = hidden(world);
        el.append(U.el("i", { class: "bn-1" }), U.el("i", { class: "bn-2" }));
        const stage = U.el("span", { class: "bl-stage" });
        const boss = actor(world, WIDE);
        boss.classList.add("bn-boss");
        if (s && !secret) {
            el.style.setProperty("--y", s.y + "%");
            el.classList.add("th-" + s.throw, "hit-" + s.hit);
            stage.append(U.el("span", { class: "bl-word" }, ...squares(s.word)),
                U.el("span", { class: "bl-flight" }, U.el("span", { class: "bl-ammo", html: s.ammo })),
                U.el("span", { class: "bl-puff", html: s.puff }), boss);
        } else stage.append(boss);
        el.append(stage, U.el("i", { class: "bl-flash" }));
        if (secret) el.append(U.el("b", { class: "bl-q", text: "?" }));
        return el;
    }

    // a press: everything it has, at once
    function burst(el) {
        const world = (el.className.match(/\bbl-(?!actor|stage|secret|plain)([a-z]+)\b/) || [])[1], s = S[world];
        if (!s || el.classList.contains("bl-secret") || el.classList.contains("ult")) return;
        const ring = U.el("span", { class: "bl-ult" });
        for (let i = 0; i < 12; i++) ring.append(U.el("i", { style: { "--a": i * 30 + "deg", "--i": i }, html: s.ammo }));
        el.append(ring);
        el.classList.add("ult");
        if (typeof Sound !== "undefined") Sound.play("slam");
        setTimeout(() => { ring.remove(); el.classList.remove("ult"); }, 1100);
    }
    // the boss leans after the pointer while it's over the picture
    function follow(host) {
        host.addEventListener("pointermove", e => {
            const el = host.querySelector(".bl");
            if (!el) return;
            const r = host.getBoundingClientRect();
            el.style.setProperty("--lx", ((e.clientX - r.left) / r.width - 0.5).toFixed(2));
            el.style.setProperty("--ly", ((e.clientY - r.top) / r.height - 0.5).toFixed(2));
        });
        host.addEventListener("pointerleave", () => { const el = host.querySelector(".bl"); if (el) { el.style.removeProperty("--lx"); el.style.removeProperty("--ly"); } });
    }

    return { SCENES: S, icon, banner, burst, follow, hidden };
})();
