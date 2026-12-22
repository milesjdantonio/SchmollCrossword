// Draws the pictures on Settings' world cards (web/img/previews/<world>-<light|dark>.webp), so the page shows a
// picture instead of drawing twenty scenes as it opens. Run it after changing how a world's scene looks:
//   npm run build && node scripts/world-previews.mjs <any scratch folder>
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serveNew } from "./serve-dist.mjs";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const { launch } = await import("file:///" + (repo + "tools/browser-test/cdp.mjs").replaceAll(" ", "%20"));
const out = repo + "web/img/previews";
mkdirSync(out, { recursive: true });

const site = await serveNew();
const b = await launch(process.argv[2] || process.env.TEMP, { maxMinutes: 5 });
try {
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 860, deviceScaleFactor: 2, mobile: false });
    await b.send("Page.navigate", { url: site.url + "/?w=classic" });
    for (let i = 0; i < 80 && !(await b.ev(`typeof Worlds !== "undefined" && document.readyState === "complete"`)); i++) await b.sleep(250);
    await b.ev(`document.fonts.ready.then(() => 1)`);
    let total = 0;
    for (const { id, modes } of await b.ev(`Worlds.list.filter(w => !w.plain).map(w => ({ id: w.id, modes: w.modes }))`)) {
        for (const mode of modes) {
            const data = await b.ev(`(async () => {
                const cv = document.body.appendChild(document.createElement("canvas"));
                cv.style.cssText = "position:fixed;left:0;top:0;width:198px;height:111px;z-index:9999";
                const anim = Worlds.preview(cv, ${JSON.stringify(id)}, ${JSON.stringify(mode)});
                for (let i = 0; i < 24; i++) { anim.step(0.05); await new Promise(requestAnimationFrame); }
                const url = cv.toDataURL("image/webp", 0.82);
                cv.remove();
                return url;
            })()`);
            const bytes = Buffer.from(data.split(",")[1], "base64");
            writeFileSync(`${out}/${id}-${mode}.webp`, bytes);
            total += bytes.length;
        }
    }
    console.log(`wrote the world pictures to web/img/previews (${Math.round(total / 1024)} KB in all)`);
    for (const e of b.errors.slice(0, 5)) console.log(e.slice(0, 200));
} finally {
    b.close();
    site.close();
}
