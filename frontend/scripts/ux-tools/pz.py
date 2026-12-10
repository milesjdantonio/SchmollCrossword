def edit(fn, pairs):
    raw=open(fn,"rb").read().decode(); crlf="\r\n" in raw; t=raw.replace("\r\n","\n")
    for a,b in pairs:
        assert t.count(a)==1,(fn,a[:70],t.count(a)); t=t.replace(a,b)
    open(fn,"wb").write((t.replace("\n","\r\n") if crlf else t).encode())
pairs=[
("const maxZ = () => (locked ? fitZ() : flat ? Math.max(0.9, fitZ() * 1.6) : ZMAX);",
 "const maxZ = () => (flat ? Math.max(0.9, fitZ() * 1.6) : ZMAX);"),
("""        function zoomBy(k, sx = F.cx, sy = F.cy) {
            const u = unproject(sx, sy), z0 = cam.tz;
            cam.tz = z0 * k;
            clampCam();
            if (u) { cam.tx += u.dx / z0 - u.dx / cam.tz; cam.ty += u.dy / z0 - u.dy / cam.tz; }
            clampCam();
            wake();
        }""","""        // (a painted map that has been zoomed keeps its zoom when the window changes; one at its widest view refits)
        let zoomed = false;
        function zoomBy(k, sx = F.cx, sy = F.cy) {
            const u = unproject(sx, sy), z0 = cam.tz;
            cam.tz = z0 * k;
            clampCam();
            if (u) { cam.tx += u.dx / z0 - u.dx / cam.tz; cam.ty += u.dy / z0 - u.dy / cam.tz; }
            clampCam();
            zoomed = cam.tz > fitZ() * 1.01;
            wake();
        }"""),
("""            const k = still() ? 1 : drag ? 1 : 0.14;
""","""            // (the easing is by time, so a slow frame doesn't make the camera crawl or a fast screen make it snap)
            const k = still() || drag || pinch ? 1 : 1 - Math.pow(0.86, Math.min(3, Math.max(0.5, (t - stepAt) / 16.7)));
            stepAt = t;
"""),
("        let drawnAt = 0, slow = 0, quality = 2;","        let drawnAt = 0, slow = 0, quality = 2, stepAt = 0;"),
("            if (locked) cam.z = cam.tz = fitZ();","            if (locked && !zoomed) cam.z = cam.tz = fitZ();"),
("""            if (pointers.size === 2 && !locked) {
                const [a, b] = [...pointers.values()];
                pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.tz };
                drag = null;
                return;
            }""","""            if (pointers.size === 2) {
                // two fingers: the point of the map between them stays between them as they spread, pinch or slide
                const [a, b] = [...pointers.values()], m = unproject((a.x + b.x) / 2, (a.y + b.y) / 2);
                pinch = { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), z: cam.tz, sea: m ? [cam.tx + m.dx / cam.tz, cam.ty + m.dy / cam.tz] : null };
                drag = null; host.classList.remove("dragging");
                return;
            }"""),
("""                const want = pinch.z * dd / pinch.d;
                zoomBy(want / cam.tz, (a.x + b.x) / 2, (a.y + b.y) / 2);
                return;""","""                cam.tz = pinch.z * dd / pinch.d;
                clampCam();
                const m = unproject((a.x + b.x) / 2, (a.y + b.y) / 2);
                if (m && pinch.sea) { cam.tx = pinch.sea[0] - m.dx / cam.tz; cam.ty = pinch.sea[1] - m.dy / cam.tz; clampCam(); }
                cam.x = cam.tx; cam.y = cam.ty; cam.z = cam.tz;
                zoomed = cam.tz > fitZ() * 1.01;
                wake();
                return;"""),
("""            if (locked) {                              // the wheel scrolls the map (sideways too, where that's the way it runs)""",
 """            if (locked && e.ctrlKey) {                 // a trackpad pinch (or Ctrl and the wheel) zooms around the pointer
                zoomBy(Math.exp(-Math.max(-25, Math.min(25, dy)) * 0.008), x, y);
                return;
            }
            if (locked) {                              // the wheel scrolls the map (sideways too, where that's the way it runs)"""),
]
for fn in ["web/js/atlas.js","frontend/src/art/atlas.ts"]: edit(fn,pairs)
