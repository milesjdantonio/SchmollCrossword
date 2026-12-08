import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { SLOTS, rewritePage, slotName } from "./scripts/page.mjs";

const web = resolve(__dirname, "..", "web");

// While developing: "/" is the game's page rewritten for the new app, and everything else in web/ is served as it is.
function gamePage(): Plugin {
  return {
    name: "schmoll-game-page",
    apply: "serve",
    configureServer(server) {
      server.watcher.add(web);
      server.watcher.on("change", file => {
        if (file.startsWith(web)) server.ws.send({ type: "full-reload" });
      });
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? "").split("?")[0];
        const slot = Object.keys(SLOTS).find(src => path === "/" + slotName(src));
        if (slot) {
          res.setHeader("Content-Type", "text/javascript");
          res.end(SLOTS[slot as keyof typeof SLOTS]);
          return;
        }
        if (path !== "/" && path !== "/index.html") return next();
        try {
          const page = rewritePage(readFileSync(resolve(web, "index.html"), "utf8"), { entry: "/src/main.tsx" });
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(await server.transformIndexHtml(req.url ?? "/", page));
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

// `vite build --mode particles`: the GPU renderer on its own, so nobody downloads PixiJS unless it's switched on
const particles = {
  outDir: ".islands",
  emptyOutDir: false,
  modulePreload: false,
  rollupOptions: {
    input: resolve(__dirname, "src/rendering/particles/renderer.ts"),
    preserveEntrySignatures: "strict" as const,
    output: {
      entryFileNames: "particles-pixi.js",
      inlineDynamicImports: true,
      banner: "/*! Includes PixiJS (c) Mathew Groves, Chad Engler. MIT License. */",
    },
  },
};

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), gamePage()],
  // translated files with their own, looser type check (tsconfig.translated.json) are imported by this name
  resolve: { alias: { "@translated/campaign": resolve(__dirname, "src/campaign/campaign.ts"), "@translated/art": resolve(__dirname, "src/art/index.ts") } },
  // the game's own files; the production build copies and shrinks them itself (scripts/assemble.mjs)
  publicDir: command === "serve" ? web : false,
  build: mode === "particles" ? particles : {
    outDir: ".islands",
    modulePreload: false,
    rollupOptions: {
      input: resolve(__dirname, "src/main.tsx"),
      output: { entryFileNames: "islands.js", assetFileNames: "islands[extname]", inlineDynamicImports: true },
    },
  },
  server: { proxy: { "/api": "http://localhost:8090", "/r": "http://localhost:8090" } },
  test: { environment: "jsdom", setupFiles: "./src/test/setup.ts" },
}));
