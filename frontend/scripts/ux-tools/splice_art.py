import re,sys
defs = open("C:/Users/miles/AppData/Local/Temp/claude/s/556118205712/scratchpad/landmarks_defs.js",encoding="utf8").read().replace("\r\n","\n")
def run(p):
    t = open(p,encoding="utf8",newline="").read()
    eol = "\r\n" if "\r\n" in t else "\n"
    L = t.replace("\r\n","\n").split("\n")
    def idx(prefix, start=0):
        for i in range(start,len(L)):
            if L[i].strip().startswith(prefix): return i
        raise SystemExit(f"{p}: missing {prefix}")
    # order matters: do the later blocks first so indices stay valid
    def block(startc, endc, call):
        a = idx(startc); b = idx(endc, a+1)
        L[a+1:b] = ["        " + call]
    block("// Volcano Island:", "// Atlantis under the water", "volcanoCountry();")
    block("// the Robot Factory:", "// Volcano Island:", "robotCountry();")
    block("// the Haunted Library:", "// the Robot Factory:", "libraryCountry();")
    block("// Snow Day: snowy pines", "// Rainy City:", "snowCountry();")
    # snow peaks and foothills
    s = "\n".join(L)
    a = 'ranges.sort((a, b) => a[1] - b[1]).forEach(([x, y, s, k]) => peak(g, x, y, s * 1.2, s,'
    assert s.count(a)==1, "peaks"
    s = s.replace(a, 'ranges.sort((a, b) => a[1] - b[1]).forEach(([x, y, s, k]) => k === "snow" ? snowMassif(x, y, s) : peak(g, x, y, s * 1.2, s,')
    b = 'foot.sort((a, b) => a[1] - b[1]).forEach(([x, y, s, k]) => hill(g, x, y, s, k === "snow" ? [210, 222, 240] : k === "grey" ? [150, 150, 160] : [176, 160, 120]));'
    assert s.count(b)==1, "foot"
    s = s.replace(b, 'foot.sort((a, b) => a[1] - b[1]).forEach(([x, y, s, k]) => k === "snow" ? drift(x, y, s * 1.3) : hill(g, x, y, s, k === "grey" ? [150, 150, 160] : [176, 160, 120]));')
    # the defs, after the CLEAR line
    c = re.search(r"^( *)const CLEAR = 150;[^\n]*\n", s, re.M); assert c, "clear"
    s = s[:c.end()] + defs.rstrip("\n") + "\n" + s[c.end():]
    open(p,"w",encoding="utf8",newline="").write(s.replace("\n", eol))
run("web/js/atlas-paint.js"); run("frontend/src/plain/atlas-paint.ts")
