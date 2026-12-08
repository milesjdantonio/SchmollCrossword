import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: { output: { manualChunks: { pixi: ["pixi.js"], gsap: ["gsap"], vendor: ["react", "react-dom", "react-router-dom", "@tanstack/react-query", "zustand", "zod", "howler"] } } },
  },
  server: { proxy: { "/api": "http://localhost:8090" } },
  test: { environment: "jsdom", setupFiles: "./src/test/setup.ts" },
});
