import { createServer } from "node:http"; import { readFileSync, existsSync, writeFileSync, mkdirSync } from "node:fs"; import { join, extname } from "node:path";
const REPO = "C:/Users/miles/dev/SchmollCrossword-ux/";
const { launch } = await import("file:///" + REPO + "tools/browser-test/cdp.mjs");
const out = process.argv[2]; const names = process.argv.slice(3); mkdirSync(out, { recursive: true });
const SRC = process.env.PAINT || (REPO + "web/js/atlas-paint.js");
const page = `<!doctype html><meta charset=utf8><body><script src="/atlas-paint.js"></script><script src="/js/atlas-map.js"></script><script>
window.run = async (variant, crops) => {
  const SPOT = AtlasMap.SPOT, W = AtlasMap.W, H = AtlasMap.H;
  const worlds = Object.keys(SPOT).filter(w => variant === "over" ? w !== "arcade" : w !== "overdrive");
  const regions = worlds.map(w => ({ world: w, ground: "#cfc29a", hill: "#888" }));
  const t0 = performance.now();
  const c = AtlasPaint.paint({ W, H, SPOT, regions, scale: 1 });
  const ms = performance.now() - t0;
  const res = {};
  for (const [n, x, y, w, h, s] of crops) { const k = document.createElement("canvas"); k.width = Math.round(w * s); k.height = Math.round(h * s); const g = k.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, x, y, w, h, 0, 0, k.width, k.height); res[n] = k.toDataURL("image/png"); }
  return { ms, res };
};
</script>`;
const server = createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") { res.writeHead(200, { "content-type": "text/html" }); return res.end(page); }
  if (p === "/atlas-paint.js") { res.writeHead(200, { "content-type": "text/javascript" }); return res.end(readFileSync(SRC)); }
  const f = join(REPO, "web", p); if (existsSync(f)) { res.writeHead(200, { "content-type": extname(f) === ".js" ? "text/javascript" : "application/octet-stream" }); return res.end(readFileSync(f)); }
  res.writeHead(404); res.end();
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/`;
async function launchRetry(...a) { for (let i = 0; i < 60; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const CROPS = {
  snow: [2140 - 520, 1330 - 400, 1040, 800, 1], library: [1260 - 520, 580 - 400, 1040, 800, 1], volcano: [2270 - 520, 520 - 300, 1040, 800, 1],
  robot: [1790 - 520, 780 - 400, 1040, 800, 1], sky: [1160 - 520, 1190 - 400, 1040, 800, 1], candy: [2150 - 520, 2290 - 400, 1040, 800, 1], ocean: [2370 - 520, 1880 - 400, 1040, 800, 1],
  desert: [580 - 520, 1740 - 400, 1040, 800, 1], carnival: [430 - 400, 1170 - 400, 1040, 800, 1], rain: [1640 - 520, 1620 - 400, 1040, 800, 1], paper: [430 - 300, 2470 - 400, 1040, 800, 1], garden: [990 - 520, 2520 - 400, 1040, 800, 1],
  squirrel: [1560 - 520, 2420 - 400, 1040, 800, 1], arcade: [770 - 520, 770 - 400, 1040, 800, 1], dunes: [60, 1900, 700, 500, 1], atlantis: [2520 - 520, 2150 - 400, 1040, 800, 1], space: [1460 - 520, 150, 1040, 500, 1], hollow: [1900 - 520, 2610 - 500, 1040, 800, 1], whole: [0, 0, 2700, 2800, 0.3]
};
const b = await launchRetry(out, { maxMinutes: 5, timeoutMs: 120000, url: "about:blank" });
try {
  await b.send("Page.navigate", { url });
  await b.sleep(1500);
  const want = names.length ? names : Object.keys(CROPS);
  const variant = process.env.VARIANT || "";
  const r = JSON.parse(await b.ev(`run(${JSON.stringify(variant)}, ${JSON.stringify(want.map(n => [n, ...CROPS[n]]))}).then(JSON.stringify)`));
  console.log("paint ms", r.ms | 0, "errors", b.errors.slice(0, 5));
  for (const [n, d] of Object.entries(r.res)) writeFileSync(join(out, `${variant || "map"}-${n}.png`), Buffer.from(d.split(",")[1], "base64"));
} finally { b.close(); server.close(); }
