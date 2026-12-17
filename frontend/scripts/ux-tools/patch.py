s=open("survey.mjs").read()
s=s.replace("const METRICS =", r'''const WALK = `(() => { const d = e => (e?.id ? "#"+e.id : "") + (e?.tagName||"").toLowerCase() + "." + String(e?.className?.baseVal ?? e?.className ?? "").split(" ")[0] + " '" + ((e?.textContent||e?.getAttribute?.("aria-label")||"").trim().slice(0,18)) + "'";
  const e = document.activeElement; if (!e || e === document.body) return "BODY"; const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
  const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== "none");
  return d(e) + (r.width === 0 ? " HIDDEN" : "") + (!ring ? " NORING" : "") + (r.bottom < 0 || r.top > innerHeight ? " OFFSCREEN" : ""); })()`;
async function launchRetry(...a) { for (let i = 0; i < 60; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; console.log("lock busy, waiting"); await new Promise(r => setTimeout(r, 20000)); } } throw new Error("lock never freed"); }
const METRICS =''',1)
s=s.replace("const b = await launch(","const b = await launchRetry(")
s=s.replace("      const m = await b.ev(METRICS);", r'''      if (process.env.UX_WALK) { const seq = []; for (let i = 0; i < 28; i++) { await b.key("Tab"); seq.push(await b.ev(WALK)); } report[name+"-"+size+"-focus"] = seq; await b.shot(`${name}-${size}-focused`); continue; }
      const m = await b.ev(METRICS);''')
s=s.replace("for (const [k, v] of Object.entries(report)) console.log(k, ", r'''if (process.env.UX_WALK) { for (const [k,v] of Object.entries(report)) console.log(k + "\n  " + v.join("\n  ")); process.exit(0); }
for (const [k, v] of Object.entries(report)) console.log(k, ''')
open("survey.mjs","w").write(s)
