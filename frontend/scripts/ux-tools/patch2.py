import re
sky = open("C:/Users/miles/AppData/Local/Temp/claude/s/556118205712/scratchpad/sky_defs.js",encoding="utf8").read().replace("\r\n","\n")
def run(p):
    t = open(p,encoding="utf8",newline="").read(); eol = "\r\n" if "\r\n" in t else "\n"; s = t.replace("\r\n","\n")
    # 1. sky defs before the volcano section
    m = "        // ---- Volcano Island ----\n"; assert s.count(m)==1
    s = s.replace(m, sky + m)
    # 2. replace the old sky block
    L = s.split("\n")
    a = next(i for i,l in enumerate(L) if l.strip().startswith("// the Sky Kingdom: a bank"))
    b = next(i for i in range(a+1,len(L)) if L[i].strip().startswith("// the Desert:"))
    L[a+1:b] = ["        skyCountry();"]
    s = "\n".join(L)
    # 3. robot sheds keep off the mountains and the library
    old = 'near("robot", 330, 7, 200, (sx, sy) => hall(sx, sy, 62, 34, 2));'; assert s.count(old)==1
    s = s.replace(old, 'near("robot", 330, 7, 200, (sx, sy) => hall(sx, sy, 62, 34, 2), (px, py) => onMain(px, py) && ranges.every(q => Math.hypot(q[0] - px, q[1] - py) > 120) && Math.hypot(px - SPOT.library[0] - 215, py - SPOT.library[1] - 120) > 260);')
    # 4. volcano: a wider crater
    for a_,b_ in [("rimL = x - 62, rimR = x + 62","rimL = x - 84, rimR = x + 84"),("g.ellipse(x, ty0 + 2, 58, 15, 0, 0, TAU)","g.ellipse(x, ty0 + 2, 80, 19, 0, 0, TAU)"),("createRadialGradient(x, ty0 + 2, 2, x, ty0 + 2, 62)","createRadialGradient(x, ty0 + 2, 2, x, ty0 + 2, 84)")]:
        assert s.count(a_)==1, a_; s = s.replace(a_, b_)
    # 5. rock tone varies from massif to massif
    a_ = 'poly([[l, yb], [mid(l, tx, 0.5) - 4, ty + h * 0.38], [tx, ty], [tx + hw * 0.05, yb]], "#aab8cf");'
    assert s.count(a_)==1
    s = s.replace(a_, 'const warm = R() * 0.5; poly([[l, yb], [mid(l, tx, 0.5) - 4, ty + h * 0.38], [tx, ty], [tx + hw * 0.05, yb]], rgba(mixC([170, 184, 207], [196, 178, 170], warm)));')
    a_ = 'poly([[tx, ty], [mid(tx, r, 0.42) + 3, ty + h * 0.3], [r, yb], [tx + hw * 0.05, yb]], "#6f7e9b");'
    assert s.count(a_)==1
    s = s.replace(a_, 'poly([[tx, ty], [mid(tx, r, 0.42) + 3, ty + h * 0.3], [r, yb], [tx + hw * 0.05, yb]], rgba(mixC([111, 126, 155], [128, 112, 118], warm)));')
    open(p,"w",encoding="utf8",newline="").write(s.replace("\n", eol))
run("web/js/atlas-paint.js"); run("frontend/src/plain/atlas-paint.ts")
