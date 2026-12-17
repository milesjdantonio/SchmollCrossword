import sys
EOLS = {}
def rd(p):
    t = open(p,encoding="utf8",newline="").read()
    EOLS[p] = "\r\n" if "\r\n" in t else "\n"
    return t.replace("\r\n","\n")
def wr(p,s): open(p,"w",encoding="utf8",newline="").write(s.replace("\n", EOLS[p]))
def sub(s,a,b,p):
    assert s.count(a)==1,(p,a[:60],s.count(a))
    return s.replace(a,b)
BASE_FNS = '''        // ---- the still parts of a flat Atlas ----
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
'''
def apply(p, ts):
    s = rd(p)
    if ts:
        s = sub(s,'const canvas = document.createElement("canvas"), g = canvas.getContext("2d");','const canvas = document.createElement("canvas"), dyn = canvas.getContext("2d") as any;\n        let g = dyn, baseDraw = false;                      // (g: the canvas being drawn on; the base\'s while the base is painted)\n        const baseCanvas = flat ? document.createElement("canvas") : null, baseG = baseCanvas ? baseCanvas.getContext("2d") as any : null;',p)
    else:
        s = sub(s,'const canvas = document.createElement("canvas"), g = canvas.getContext("2d");','const canvas = document.createElement("canvas"), dyn = canvas.getContext("2d");\n        let g = dyn, baseDraw = false;                      // (g: the canvas being drawn on; the base\'s while the base is painted)\n        const baseCanvas = flat ? document.createElement("canvas") : null, baseG = baseCanvas ? baseCanvas.getContext("2d") : null;',p)
    s = sub(s,'host.append(canvas, tags);','if (baseCanvas) { baseCanvas.className = "at-base"; host.append(baseCanvas); }\n        host.append(canvas, tags);',p)
    # drawPlace split
    s = sub(s,'''            const s = c.s, ground = d.groundRGB;
            radial({ x: c.x, y: c.y, rx: r * 1.9 * s, ry: r * 1.9 * s }, [[0, css(ground, shut ? 0.15 : 0.55)], [1, css(ground, 0)]]);''','''            const s = c.s, ground = d.groundRGB;
            if (baseDraw) {                                // (the still part: its glow and marker, on the base canvas)
                radial({ x: c.x, y: c.y, rx: r * 1.9 * s, ry: r * 1.9 * s }, [[0, css(ground, shut ? 0.15 : 0.55)], [1, css(ground, 0)]]);
                if (!d.gold) placeMarker(c, r, shut, ground);
                return;
            }''',p)
    s = sub(s,'''            g.lineWidth = Math.max(1, 4 * s); g.strokeStyle = "#4a3826"; g.fillStyle = css(mix(ground, WHITE, 0.35), shut ? 0.5 : 0.85);
            g.beginPath(); g.ellipse(c.x, c.y, r * s, r * 0.55 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke();
            g.setLineDash([6 * s, 6 * s]); g.beginPath(); g.ellipse(c.x, c.y, r * 0.78 * s, r * 0.42 * s, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
''','''            if (d.gold) placeMarker(c, r, shut, ground);        // (over the gold; the others are on the base)
''',p)
    marker = '''        function placeMarker(c, r, shut, ground) {
            const s = c.s;
            g.lineWidth = Math.max(1, 4 * s); g.strokeStyle = "#4a3826"; g.fillStyle = css(mix(ground, WHITE, 0.35), shut ? 0.5 : 0.85);
            g.beginPath(); g.ellipse(c.x, c.y, r * s, r * 0.55 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke();
            g.setLineDash([6 * s, 6 * s]); g.beginPath(); g.ellipse(c.x, c.y, r * 0.78 * s, r * 0.42 * s, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
        }
'''
    if ts: marker = marker.replace("function placeMarker(c, r, shut, ground)","function placeMarker(c: any, r: number, shut: boolean, ground: number[])")
    s = sub(s,'        // a place on the map: a marker under it, a ring where you are, fog over somewhere not reached yet\n', marker+'        // a place on the map: a marker under it, a ring where you are, fog over somewhere not reached yet\n',p)
    # still() moved above syncBase: remove original definition
    s = sub(s,'        const still = () => U.motion() === "still";\n        function draw(t) {', BASE_FNS.rstrip("\n").replace('        const still = () => U.motion() === "still";','') + '\n        function draw(t' + (': number' if ts else '') + ') {',p) if False else s
    # insert base functions before 'const still' line (keep the original still definition)
    s = sub(s,'        const still = () => U.motion() === "still";\n', BASE_FNS.replace('        const still = () => U.motion() === "still";\n','')+'        const still = () => U.motion() === "still";\n',p)
    s = sub(s,'''            drawSea(still() ? 0 : t);
            drawRoad(t);
            for (const d of drawOrder) drawIsland(d, t);''','''            if (flat) { syncBase(); g.clearRect(0, 0, vw, vh); for (const d of drawOrder) drawIsland(d, t); }
            else { drawSea(still() ? 0 : t); drawRoad(t); for (const d of drawOrder) drawIsland(d, t); }''',p)
    s = sub(s,'            tagsCamX = NaN;\n            dpr =','            tagsCamX = NaN;\n            baseAt = null;\n            dpr =',p)
    s = sub(s,'canvas.remove(); tags.remove(); }','canvas.remove(); if (baseCanvas) baseCanvas.remove(); tags.remove(); }',p)
    s = sub(s,'t.el.style.zIndex = String(Math.round(p.y));','t.el.style.zIndex = String(Math.round(flat ? d.y : p.y));',p)
    wr(p,s)
apply("web/js/atlas.js",False); apply("frontend/src/art/atlas.ts",True)
