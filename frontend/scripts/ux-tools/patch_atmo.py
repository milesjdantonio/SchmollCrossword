S = "C:/Users/miles/AppData/Local/Temp/claude/s/556118205712/scratchpad/"
defs = open(S + "atmo_defs.js", encoding="utf8").read().replace("\r\n", "\n")


def run(p):
    raw = open(p, encoding="utf8", newline="").read()
    eol = "\r\n" if "\r\n" in raw else "\n"
    box = [raw.replace("\r\n", "\n")]

    def rep(a, b):
        assert box[0].count(a) == 1, (p, a[:70], box[0].count(a))
        box[0] = box[0].replace(a, b)

    rep("    const KIN = {", defs + "    const KIN = {")
    rep('const D = Defs("tv-" + id), built = scene.build(D, seeded(seed));',
        'const D = Defs("tv-" + id), built = scene.build(D, seeded(seed)), atmo = atmosphere(D, id, seed);')
    cam_old = '<g data-k="cam">${built.back}${built.under || ""}${SHADOW}<g data-k="hero"><g data-k="heroIn">${' + ("(Hero as any).inner(look)" if "(Hero as any)" in box[0] else "Hero.inner(look)") + '}</g></g>${built.front || ""}</g>'
    rep(cam_old, cam_old.replace('data-k="cam">', 'data-k="cam">${atmo.far}').replace('${built.front || ""}</g>', '${built.front || ""}${atmo.near}</g>'))
    _skip = ('<g data-k="cam">${built.back}${built.under || ""}${SHADOW}<g data-k="hero"><g data-k="heroIn">${Hero.inner(look)}</g></g>${built.front || ""}</g>',
        '<g data-k="cam">${atmo.far}${built.back}${built.under || ""}${SHADOW}<g data-k="hero"><g data-k="heroIn">${Hero.inner(look)}</g></g>${built.front || ""}${atmo.near}</g>')
    old = '''        // the camera, applied to the SVG and (as a matrix) to the particle canvas
        const apply = () => {
            const sx = shake ? rnd(-shake, shake) : 0, sy = shake ? rnd(-shake, shake) : 0;
            k.cam.setAttribute("transform", `translate(800 450) rotate(${f(cam.r)}) scale(${cam.z.toFixed(4)}) translate(${f(-cam.x + sx)} ${f(-cam.y + sy)})`);
'''
    new = '''        // the atmosphere's layers: each moves with the camera at its own rate, and the motes drift on their own paths
        const layers = [...el.querySelectorAll("[data-par]")].map(n => ({ n, p: Number(n.dataset.par) }));
        const drift = [...el.querySelectorAll("[data-amb]")].map(n => { const [x, y, vx, vy, ph] = n.dataset.amb.split(" ").map(Number); return { n, x, y, vx, vy, ph }; });
        const ambient = t => {
            const wrap = (v, m) => ((v % m) + m) % m;
            for (const m of drift) m.n.setAttribute("transform", `translate(${f(wrap(m.x + 100 + m.vx * t, W + 200) - 100 + Math.sin(t * 1.2 + m.ph) * 10)} ${f(wrap(m.y + 100 + m.vy * t, H + 200) - 100)})`);
        };
        // the camera, applied to the SVG and (as a matrix) to the particle canvas
        const apply = () => {
            const sx = shake ? rnd(-shake, shake) : 0, sy = shake ? rnd(-shake, shake) : 0;
            k.cam.setAttribute("transform", `translate(800 450) rotate(${f(cam.r)}) scale(${cam.z.toFixed(4)}) translate(${f(-cam.x + sx)} ${f(-cam.y + sy)})`);
            for (const l of layers) {
                const lx = 800 + (cam.x - 800) * l.p, ly = 450 + (cam.y - 450) * l.p, lz = 1 + (cam.z - 1) * l.p;
                l.n.setAttribute("transform", `translate(${f(cam.x)} ${f(cam.y)}) scale(${(lz / cam.z).toFixed(4)}) translate(${f(-lx)} ${f(-ly)})`);
            }
'''
    rep(old, new)
    rep("            scene.frame(T - 1.6, s);\n            apply();", "            scene.frame(T - 1.6, s);\n            ambient(T - 1.6);\n            apply();")
    rep("                const M = apply();\n                if (backdrop)", "                ambient(t);\n                const M = apply();\n                if (backdrop)")
    open(p, "w", encoding="utf8", newline="").write(box[0].replace("\n", eol))


import sys
for p in sys.argv[1:]:
    run(p)
