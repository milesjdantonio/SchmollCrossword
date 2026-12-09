import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { build as bundle, transform } from "esbuild";
import { PLAIN_PORTED, SLOTS, rewritePage, slotName } from "./scripts/page.mjs";
import { packageFolder } from "./scripts/licences.mjs";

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

// The scripts the page only fetches when wanted (U.need): each is a plain script of its own, built with
// `vite build --mode <name>`.
const LAZY: Record<string, string> = {
  story: "src/features/story/entry.ts",
  travel: "src/art/lazy/travel.ts",
  heist: "src/art/lazy/heist.ts",
};
const lazyBuild = (name: string) => ({
  outDir: ".islands",
  emptyOutDir: false,
  rollupOptions: {
    input: resolve(__dirname, LAZY[name]!),
    output: { format: "iife" as const, entryFileNames: name + ".js" },
  },
});

// While developing, the same scripts are bundled when they're asked for (in place of the ones in web/js)
function lazyScripts(): Plugin {
  return {
    name: "schmoll-lazy-scripts",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? "").split("?")[0] ?? "";
        const plain = (PLAIN_PORTED as Record<string, string>)[path.slice(1)];
        if (plain) {
          try {
            const made = await transform(readFileSync(resolve(__dirname, plain), "utf8"), { loader: "ts", tsconfigRaw: "{}" });
            res.setHeader("Content-Type", "text/javascript; charset=utf-8");
            res.end(made.code);
          } catch (err) {
            next(err);
          }
          return;
        }
        const name = /^[/]js[/](\w+)[.]js$/.exec(path)?.[1];
        if (!name || !Object.hasOwn(LAZY, name)) return next();
        try {
          const built = await bundle({ entryPoints: [resolve(__dirname, LAZY[name]!)], bundle: true, format: "iife", write: false });
          res.setHeader("Content-Type", "text/javascript; charset=utf-8");
          res.end(built.outputFiles[0]!.text);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

// Each build notes which libraries it put in its files, for the notices the site carries (scripts/assemble.mjs).
function bundledLibraries(mode: string): Plugin {
  return {
    name: "schmoll-bundled-libraries",
    apply: "build",
    generateBundle(_, bundle) {
      const folders = new Set<string>();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== "chunk") continue;
        for (const [id, module] of Object.entries(chunk.modules)) {
          const folder = module.renderedLength > 0 ? packageFolder(id) : null;
          if (folder) folders.add(folder);
        }
      }
      this.emitFile({ type: "asset", fileName: `libraries-${mode}.json`, source: JSON.stringify([...folders]) });
    },
  };
}

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), gamePage(), lazyScripts(), bundledLibraries(mode)],
  // translated files with their own, looser type checks (tsconfig.translated.json, tsconfig.effects.json) are imported by these names
  resolve: { alias: {
    "@translated/campaign": resolve(__dirname, "src/campaign/campaign.ts"),
    "@translated/art": resolve(__dirname, "src/art/index.ts"),
    "@translated/lazy": resolve(__dirname, "src/art/lazy/index.ts"),
    "@translated/effects": resolve(__dirname, "src/effects/index.ts"),
    "@translated/core": resolve(__dirname, "src/core/index.ts"),
  } },
  // the game's own files; the production build copies and shrinks them itself (scripts/assemble.mjs)
  publicDir: command === "serve" ? web : false,
  build: mode === "particles" ? particles : Object.hasOwn(LAZY, mode) ? lazyBuild(mode) : {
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
