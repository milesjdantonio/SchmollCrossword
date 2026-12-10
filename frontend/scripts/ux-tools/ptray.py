import re
def edit(fn, pairs):
    raw=open(fn,"rb").read().decode(); crlf="\r\n" in raw; t=raw.replace("\r\n","\n")
    for a,b,n in pairs:
        assert t.count(a)==n,(fn,a[:70],t.count(a)); t=t.replace(a,b)
    open(fn,"wb").write((t.replace("\n","\r\n") if crlf else t).encode())
core_old='    const layer = () => document.querySelector(".board-wrap");\n'
core_new=core_old+'''    // The tricks whose panel isn't part of the board (a card of fish to count, a window of errors) go on the tray: laid over
    // the clue lists, beside the board (below it on a phone), so the board stays in plain view while you answer.
    let trayEl = null;
    function placeTray() {
        const puzzle = document.getElementById("puzzle"), clues = puzzle && puzzle.querySelector(".clues");
        if (!trayEl || !puzzle || !clues) return;
        const p = puzzle.getBoundingClientRect(), c = clues.getBoundingClientRect(), z = U.zoom();
        Object.assign(trayEl.style, { left: (c.left - p.left) / z + "px", top: (c.top - p.top) / z + "px", width: c.width / z + "px", height: Math.max(c.height, 260) / z + "px" });
    }
    function tray() {
        const puzzle = document.getElementById("puzzle");
        if (!trayEl) trayEl = U.el("div", { class: "rw-tray" });
        if (trayEl.parentNode !== puzzle) puzzle.appendChild(trayEl);
        placeTray();
        return trayEl;
    }
    addEventListener("resize", () => { if (trayEl && trayEl.childElementCount) placeTray(); });
'''
for fn in ["web/js/corruption.js","frontend/src/effects/corruption.ts"]:
    edit(fn,[(core_old,core_new,1),("cellAt, layer, looseCells","cellAt, layer, tray, looseCells",1)])
for fn in ["web/js/corruption-overdrive.js","frontend/src/effects/corruption-overdrive.ts"]:
    edit(fn,[("kit.layer().appendChild(el);","kit.tray().appendChild(el);",2)])
for fn in ["web/js/corruption-atlantis.js","frontend/src/effects/corruption-atlantis.ts"]:
    raw=open(fn,"rb").read().decode(); crlf="\r\n" in raw; t=raw.replace("\r\n","\n")
    for cls in ["ca-count","ca-reef","ca-floor"]:
        i=t.index('class: "rw-piece '+cls); j=t.index("kit.layer().appendChild(el);",i)
        t=t[:j]+"kit.tray().appendChild(el);"+t[j+len("kit.layer().appendChild(el);"):]
    open(fn,"wb").write((t.replace("\n","\r\n") if crlf else t).encode())
# css
fn="web/css/corruption.css"
raw=open(fn,"rb").read().decode(); crlf="\r\n" in raw; t=raw.replace("\r\n","\n")
t=t.rstrip("\n")+'''

/* the tray: a trick's panel laid over the clue lists beside the board (corruption.js tray) */
#puzzle:has(> .rw-tray) { position: relative; }
.rw-tray { position: absolute; z-index: 44; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 6px; pointer-events: none; }
.rw-tray:empty { display: none; }
.rw-tray > .rw-piece { pointer-events: auto; }
html[data-cw] .rw-tray > .rw-piece:not(.co-popups) { position: relative; left: auto; right: auto; top: auto; bottom: auto; translate: none; width: min(100%, 340px); max-width: 100%; }
.rw-tray > .co-popups { position: absolute; inset: 0; width: auto; pointer-events: none; }
'''
open(fn,"wb").write((t.replace("\n","\r\n") if crlf else t).encode())
