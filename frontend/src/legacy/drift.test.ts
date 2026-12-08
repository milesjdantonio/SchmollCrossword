// Some ports are straight translations with no test comparing them to the original. Each records the fingerprint of
// the file it was made from: when web/js changes, this fails until the change is made in the port too and the
// fingerprint here is brought up to date.
// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const web = (file: string) => readFileSync(new URL("../../../web/" + file, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const TRANSLATED: Record<string, { port: string; made: string }> = {
  "js/game.js": { port: "src/game/game.ts", made: "5a407b103de2d1a1" },
  "js/app.js": { port: "src/app/app.ts", made: "db5d34cf7c3babf6" },
  "js/hero.js": { port: "src/features/hero/hero.ts", made: "47e49e0b9eacb77c" },
  "js/howto.js": { port: "src/features/howto/howto.ts", made: "6babb11ba973b563" },
  "js/story.js": { port: "src/features/story/story.ts", made: "a167f84594f191d0" },
};

describe("translated scripts", () => {
  for (const [source, { port, made }] of Object.entries(TRANSLATED)) {
    it(`${port} is up to date with web/${source}`, () => {
      expect(createHash("sha256").update(web(source)).digest("hex").slice(0, 16)).toBe(made);
    });
  }
});
