def edit(fn, pairs):
    raw=open(fn,"rb").read().decode(); crlf="\r\n" in raw; t=raw.replace("\r\n","\n")
    for a,b in pairs:
        assert t.count(a)==1,(fn,a[:70],t.count(a)); t=t.replace(a,b)
    open(fn,"wb").write((t.replace("\n","\r\n") if crlf else t).encode())
pairs=[
("""        if (baseCanvas) { baseCanvas.className = "at-base"; host.append(baseCanvas); }""",
"""        // The page's Zoom setting scales everything under #app, but the map works in screen pixels (the size of its host,
        // where a pointer is, the plates): the host undoes the page's zoom for itself, so every size it measures is true.
        const unzoom = () => { const want = U.zoom() === 1 ? "" : String(1 / U.zoom()); if (host.style.zoom !== want) host.style.zoom = want; };
        unzoom();
        if (baseCanvas) { baseCanvas.className = "at-base"; host.append(baseCanvas); }"""),
("""        function resize() {
            const r = host.getBoundingClientRect();""","""        function resize() {
            unzoom();
            const r = host.getBoundingClientRect();"""),
("""        const ro = new ResizeObserver(resize);
        ro.observe(host);""","""        const ro = new ResizeObserver(resize);
        ro.observe(host);
        addEventListener("resize", resize);                  // (the page's Zoom setting changes, and says so this way)"""),
("ro.disconnect(); onReady = null;","ro.disconnect(); removeEventListener(\"resize\", resize); onReady = null;"),
]
import sys
for fn in ["web/js/atlas.js","frontend/src/art/atlas.ts"]: edit(fn,pairs)
