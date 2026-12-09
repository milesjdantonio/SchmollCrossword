// The checks in src/test/js were written for web/js. This runs them, unchanged, on the new frontend's code instead
// (scripts/old-tests.mjs hands them each port where they ask for the old script).
// build.test.mjs checks a whole site, not a script: after a build, run it with SITE_DIR=<this folder>/dist.
// @vitest-environment node
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

describe("the old checks, on the new frontend", () => {
  it("all pass", () => {
    const folder = here("../../../src/test/js/");
    const files = readdirSync(folder).filter(f => f.endsWith(".test.mjs") && f !== "build.test.mjs");
    expect(files.length).toBeGreaterThan(15);
    const run = spawnSync(process.execPath, ["--test", "--test-reporter=tap", ...files.map(f => folder + f)], {
      encoding: "utf8",
      maxBuffer: 20 * 1024 * 1024,
      // (through NODE_OPTIONS, so each test file's own process gets it too)
      env: { ...process.env, NODE_OPTIONS: `--import=${pathToFileURL(here("../../scripts/old-tests.mjs")).href}` },
    });
    const failed = run.stdout.split("\n").filter(line => /^\s*not ok|old tests:|Error/.test(line));
    expect(run.status, failed.join("\n")).toBe(0);
  }, 120000);
});
