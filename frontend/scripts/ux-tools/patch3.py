S="C:/Users/miles/AppData/Local/Temp/claude/s/556118205712/scratchpad/"
defs = open(S+"country2_defs.js",encoding="utf8").read().replace("\r\n","\n")
def run(p):
    t = open(p,encoding="utf8",newline="").read(); eol = "\r\n" if "\r\n" in t else "\n"; L = t.replace("\r\n","\n").split("\n")
    def idx(sub, start=0):
        for i in range(start,len(L)):
            if sub in L[i]: return i
        raise SystemExit("missing "+sub)
    # bottom-up so indexes stay valid
    a = idx("// Atlantis under the water"); assert "SPOT.atlantis" in L[a+1]; L[a+1:a+4] = ["        atlantisArt();"]
    a = idx("// the Carnival:"); b = idx("// the Arcade:"); L[a+1:b] = ["        carnivalCountry();"]
    a = idx("SPOT.desert; const ox"); assert "[[x - 220, y + 170" in L[a+2]; L[a:a+3] = ["        desertCountry();"]
    a = idx("// the central mountains"); L.insert(a, "        coralCountry();")
    a = idx("// Coral Reef:"); L.insert(a, "        candyCountry();")
    a = idx("// Candy Hills:"); L.insert(a, "        acornCountry();")
    a = idx("near(\"garden\", 380, 140"); L.insert(a+1, "        gardenCountry();")
    a = idx("const mx = x + 230, my = y - 110"); assert "// Acorn" not in L[a+2] and "near(\"garden\"" in L[a+3]; del L[a:a+3]
    a = idx("// the Notebook:"); b = idx("// the Garden:"); assert "g.restore();" in L[a+4]; L[a+5:b] = ["        }", "        notebookCountry();"]
    a = idx("// ---- Volcano Island ----"); L[a:a] = defs.rstrip("\n").split("\n") + [""]
    open(p,"w",encoding="utf8",newline="").write(eol.join(L))
run("web/js/atlas-paint.js"); run("frontend/src/plain/atlas-paint.ts")
