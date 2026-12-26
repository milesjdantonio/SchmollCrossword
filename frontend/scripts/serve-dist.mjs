// The built dist/, served as it would be deployed (its headers, with /api, /r and /audio passed to the game server),
// for the scripts that compare it with the old site in a test browser.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer, request } from "node:http";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const dist = join(repo, "frontend", "dist");
export const OLD = process.env.OLD_SITE || "http://localhost:8090";
/** Files the build was asked for and did not have. */
const csp = readFileSync(join(repo, "render.yaml"), "utf8").match(/Content-Security-Policy\s*\r?\n\s*value:\s*"([^"]+)"/)[1];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
    ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ttf": "font/ttf", ".mp3": "audio/mpeg",
    ".webmanifest": "application/manifest+json", ".riv": "application/octet-stream", ".wasm": "application/wasm" };
export const missing = new Set();

/** Starts serving the build; returns its address and a way to stop. */
// For measuring: another folder (the old site, built the same way), compressed and cached as the host would.
export async function serveNew({ root = dist, deployed = false, port = 0, host = "127.0.0.1", api = OLD } = {}) {
    const zipped = new Map();
    const server = createServer((req, res) => {
        const path = decodeURIComponent(req.url.split("?")[0]);
        if (/^\/(api|r|audio)\//.test(path)) {
            const target = new URL(req.url, api);
            const pass = request(target, { method: req.method, headers: { ...req.headers, host: target.host } }, answer => {
                res.writeHead(answer.statusCode, answer.headers);
                answer.pipe(res);
            });
            pass.on("error", () => { res.writeHead(502); res.end(); });
            req.pipe(pass);
            return;
        }
        let file = join(root, normalize(path));
        if (path === "/") file = join(root, "index.html");
        if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
            missing.add(path);
            res.writeHead(404);
            res.end();
            return;
        }
        if (deployed) {
            const type = TYPES[extname(file)] || "application/octet-stream";
            const headers = { "Content-Type": type, "Content-Security-Policy": csp, "X-Content-Type-Options": "nosniff",
                "Cache-Control": path.startsWith("/v/") ? "public, max-age=31536000, immutable" : "no-cache" };
            if (/^(text|application\/(json|javascript|manifest))|svg/.test(type) || extname(file) === ".ttf") {
                if (!zipped.has(file)) zipped.set(file, gzipSync(readFileSync(file)));
                res.writeHead(200, { ...headers, "Content-Encoding": "gzip" });
                res.end(zipped.get(file));
            } else {
                res.writeHead(200, headers);
                createReadStream(file).pipe(res);
            }
            return;
        }
        res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream",
            "Content-Security-Policy": csp, "X-Content-Type-Options": "nosniff" });
        createReadStream(file).pipe(res);
    });
    await new Promise(ok => server.listen(port, host, ok));
    return { url: `http://localhost:${server.address().port}`, close: () => server.close() };
}
