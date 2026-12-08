// Every source file is read by one of the type checks. (One once read nothing: it inherited the main config's exclude,
// so "the types check" was said of folders nobody had looked at.)
// @vitest-environment node
import { readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "..", "..");
const slash = (path: string) => resolve(path).split("\\").join("/").toLowerCase();

/** What a config reads: its own files and everything they pull in. */
function checked(config: string): string[] {
  const read = ts.readConfigFile(join(root, config), ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, root);
  return ts.createProgram(parsed.fileNames, parsed.options).getSourceFiles().map(f => slash(f.fileName));
}

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sources(path) : /\.tsx?$/.test(name) ? [slash(path)] : [];
  });

describe("type checks", () => {
  it("between them read every source file", { timeout: 120_000 }, () => {
    const configs = readdirSync(root).filter(n => /^tsconfig(\.\w+)?\.json$/.test(n));
    const read = new Set(configs.flatMap(checked));
    expect(sources(join(root, "src")).filter(f => !read.has(f))).toEqual([]);
  });
});
