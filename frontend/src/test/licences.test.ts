// The built site must carry the notices of the libraries inside it (scripts/licences.mjs).
// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { notices, packageFolder } from "../../scripts/licences.mjs";

const installed = (name: string) => fileURLToPath(new URL("../../node_modules/" + name, import.meta.url));

describe("licence notices", () => {
  it("finds the library a bundled module came from", () => {
    expect(packageFolder("C:\\site\\node_modules\\react\\cjs\\react.production.js")).toBe("C:/site/node_modules/react");
    expect(packageFolder("\0/site/node_modules/@scope/thing/index.js?commonjs-module")).toBe("/site/node_modules/@scope/thing");
    expect(packageFolder("/site/node_modules/a/node_modules/b/index.js")).toBe("/site/node_modules/a/node_modules/b");
    expect(packageFolder("/site/src/main.tsx")).toBeNull();
  });

  it("gives each library's licence once", () => {
    const text = notices(["react", "react-dom", "scheduler", "zustand", "pixi.js", "react"].map(installed));
    for (const name of ["react", "react-dom", "scheduler", "zustand", "pixi.js"]) expect(text).toMatch(new RegExp(`^${name.replace(".", "\\.")} \\d`, "m"));
    expect(text.match(/^react \d/gm)).toHaveLength(1);
    expect(text).toContain("Copyright (c) Meta Platforms");
    expect(text).toContain("Permission is hereby granted");
  });

  it("stops at a library with no licence file", () => {
    const folder = mkdtempSync(join(tmpdir(), "licences-"));
    try {
      mkdirSync(join(folder, "bare"));
      writeFileSync(join(folder, "bare", "package.json"), JSON.stringify({ name: "bare", version: "1.0.0", license: "Custom" }));
      expect(() => notices([join(folder, "bare")])).toThrow("bare 1.0.0");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
