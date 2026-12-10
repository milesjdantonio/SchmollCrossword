import sys
d = sys.argv[1]
s = open(d + "/corrshots.mjs", encoding="utf8").read()
a = s.index("      const r = JSON.parse(await b.ev(probe));")
b = s.index("      await b.sleep(1000);\n    }\n  }")
new = '''      const hit = JSON.parse(await b.ev(`JSON.stringify([...document.querySelectorAll(".rw-piece")].filter(e => !e.classList.contains("co-popups") && e.getBoundingClientRect().width > 0).map(e => { const q = e.getBoundingClientRect(), x = Math.round(q.left + q.width / 2), y = Math.round(q.top + q.height / 2); const t = document.elementFromPoint(x, y); const on = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight; return [String(e.className).slice(0, 30), x, y, on, !!t && (e === t || e.contains(t)), (e.tagName + "." + String(t && t.className).slice(0, 20)), !!e.closest(".rw-tray")]; }))`));
      const fresh = hit.filter(p => !seen.has(p[0]));
      if (fresh.length) { fresh.forEach(p => seen.add(p[0])); await b.shot(`t-${world}-${++n}`);
        for (const p of fresh) { if (p[3] && p[4]) { await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p[1], y: p[2] }] }); await b.sleep(60); await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
          await b.sleep(300); const gone = await b.ev(`![...document.querySelectorAll(".rw-piece")].some(e => String(e.className).slice(0,30) === ${JSON.stringify(p[0])} && e.getBoundingClientRect().width > 0)`);
          console.log(world, "target", JSON.stringify(p), "tappable:", p[3] && p[4], "gone after tap:", gone); } }
'''
s = s[:a] + new + s[b:]
open(d + "/touchtray.mjs", "w", encoding="utf8").write(s)
