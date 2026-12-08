// Some ports are straight translations with no test comparing them to the original. Each records the fingerprint of
// the file it was made from: when web/js changes, this fails until the change is made in the port too and the
// fingerprint here is brought up to date.
// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const web = (file: string) => readFileSync(new URL("../../../web/" + file, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const TRANSLATED: Record<string, { port: string; made: string }> = {
  // art with tests that compare only part of what it does (not the animations and listeners)
  "js/bosses.js": { port: "src/art/bosses.ts", made: "ebe435479e26affd" },
  "js/glyphs.js": { port: "src/art/glyphs.ts", made: "415de5fd74d9a578" },
  "js/mate-looks.js": { port: "src/art/mate-looks.ts", made: "1cac9c374a589774" },
  "js/cosmetics.js": { port: "src/art/cosmetics.ts", made: "6737775979f9c8b8" },
  "js/boss-looks.js": { port: "src/art/boss-looks.ts", made: "afa5e380f6da857f" },
  "js/lairs.js": { port: "src/art/lairs/lairs.ts", made: "e02d6d7c0af03359" },
  "js/lairs-a.js": { port: "src/art/lairs/lairs-a.ts", made: "01b7e7a54e9df855" },
  "js/lairs-b.js": { port: "src/art/lairs/lairs-b.ts", made: "839f25e0c624e5c7" },
  "js/lairs-c.js": { port: "src/art/lairs/lairs-c.ts", made: "cf4a235a1aa4c167" },
  "js/lairs-d.js": { port: "src/art/lairs/lairs-d.ts", made: "e39c4d7eaaa406b5" },
  "js/atlas.js": { port: "src/art/atlas.ts", made: "eadbd8ae59c6598b" },
  "js/journey.js": { port: "src/art/journey.ts", made: "0e869dbbcd0b7415" },
  "js/campaign.js": { port: "src/campaign/campaign.ts", made: "427498f0cb7b3907" },
  "js/game.js": { port: "src/game/game.ts", made: "5a407b103de2d1a1" },
  "js/app.js": { port: "src/app/app.ts", made: "db5d34cf7c3babf6" },
};

describe("translated scripts", () => {
  for (const [source, { port, made }] of Object.entries(TRANSLATED)) {
    it(`${port} is up to date with web/${source}`, () => {
      expect(createHash("sha256").update(web(source)).digest("hex").slice(0, 16)).toBe(made);
    });
  }
});
