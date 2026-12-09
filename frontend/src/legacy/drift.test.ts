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
  "js/bosses.js": { port: "src/art/bosses.ts", made: "99f63330b9c7c9b8" },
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
  "js/campaign.js": { port: "src/campaign/campaign.ts", made: "303b8ec2bf003287" },
  "js/game.js": { port: "src/game/game.ts", made: "a67ded85b8dc790f" },
  "js/app.js": { port: "src/app/app.ts", made: "c1d80be691b4514d" },
  "js/fx.js": { port: "src/effects/fx.ts", made: "c4f73db23d513de0" },
  "js/anim.js": { port: "src/effects/anim.ts", made: "55637c8443167f93" },
  "js/boxes.js": { port: "src/effects/boxes.ts", made: "d14222dafeef2427" },
  "js/spells.js": { port: "src/effects/spells.ts", made: "62f393c1f1882898" },
  "js/spells-abilities.js": { port: "src/effects/spells-abilities.ts", made: "1b06392111af06c8" },
  "js/spells-moves.js": { port: "src/effects/spells-moves.ts", made: "4604b0c2641e963e" },
  "js/spells-machines.js": { port: "src/effects/spells-machines.ts", made: "4c2a2e923da6dcef" },
  "js/spells-secret.js": { port: "src/effects/spells-secret.ts", made: "1a7a2accc7fe1dc3" },
  "js/powers.js": { port: "src/effects/powers.ts", made: "3ec5e85fbd895bc5" },
  "js/chaos.js": { port: "src/effects/chaos.ts", made: "2a91acb3d46c2cdf" },
  "js/chaos-art.js": { port: "src/effects/chaos-art.ts", made: "ca2478db5deeee51" },
  "js/trail-acts.js": { port: "src/effects/trail-acts.ts", made: "fc69fa39a409defb" },
  "js/board-shows.js": { port: "src/effects/board-shows.ts", made: "d6347ec80cec2c86" },
  "js/corruption.js": { port: "src/effects/corruption.ts", made: "440afc5d9968f20a" },
  "js/corruption-rift.js": { port: "src/effects/corruption-rift.ts", made: "694fd85109161033" },
  "js/corruption-dunes.js": { port: "src/effects/corruption-dunes.ts", made: "7306ce4aa2b18a84" },
  "js/corruption-hollow.js": { port: "src/effects/corruption-hollow.ts", made: "1f94a0048d8f6043" },
  "js/corruption-atlantis.js": { port: "src/effects/corruption-atlantis.ts", made: "2c722ba6a2842527" },
  "js/corruption-cave.js": { port: "src/effects/corruption-cave.ts", made: "8fd4bd47bcbcc6cb" },
  "js/corruption-overdrive.js": { port: "src/effects/corruption-overdrive.ts", made: "b79b2a8cdb79a6d5" },
  "js/worlds.js": { port: "src/effects/worlds.ts", made: "8d8b6d5d1bf9df8a" },
  "js/worlds/arcade.js": { port: "src/effects/worlds/arcade.ts", made: "71e9a1ae7d2cb3b9" },
  "js/worlds/candy.js": { port: "src/effects/worlds/candy.ts", made: "6a09655fc2792204" },
  "js/worlds/carnival.js": { port: "src/effects/worlds/carnival.ts", made: "e115b14398e2340f" },
  "js/worlds/classic.js": { port: "src/effects/worlds/classic.ts", made: "991f12f7f77c58cc" },
  "js/worlds/desert.js": { port: "src/effects/worlds/desert.ts", made: "f0b418e1e61e3e82" },
  "js/worlds/garden.js": { port: "src/effects/worlds/garden.ts", made: "326992af9bfea525" },
  "js/worlds/library.js": { port: "src/effects/worlds/library.ts", made: "c5a82b3b6f9d4123" },
  "js/worlds/ocean.js": { port: "src/effects/worlds/ocean.ts", made: "eb134822f4bff7ec" },
  "js/worlds/overdrive.js": { port: "src/effects/worlds/overdrive.ts", made: "08b990808dc6c0ed" },
  "js/worlds/paper.js": { port: "src/effects/worlds/paper.ts", made: "449974b5baa62d89" },
  "js/worlds/rain.js": { port: "src/effects/worlds/rain.ts", made: "63b80f2d8f35ebd7" },
  "js/worlds/rift.js": { port: "src/effects/worlds/rift.ts", made: "e308f1dde09a4889" },
  "js/worlds/robot.js": { port: "src/effects/worlds/robot.ts", made: "e38168542a7e14a9" },
  "js/worlds/secret-companions.js": { port: "src/effects/worlds/secret-companions.ts", made: "fb3bf78050a731a3" },
  "js/worlds/secret-wins.js": { port: "src/effects/worlds/secret-wins.ts", made: "1602494a925f9d88" },
  "js/worlds/secret-worlds.js": { port: "src/effects/worlds/secret-worlds.ts", made: "22aba4dfafaf6d20" },
  "js/worlds/sky.js": { port: "src/effects/worlds/sky.ts", made: "fae31ebef1a48e3a" },
  "js/worlds/snow.js": { port: "src/effects/worlds/snow.ts", made: "4f3a243a50d8a495" },
  "js/worlds/space.js": { port: "src/effects/worlds/space.ts", made: "8575f4f78b87054d" },
  "js/worlds/squirrel.js": { port: "src/effects/worlds/squirrel.ts", made: "2a2fec5e25d0d8d9" },
  "js/worlds/volcano.js": { port: "src/effects/worlds/volcano.ts", made: "4cc65658cedee353" },
  "js/util.js": { port: "src/core/util.ts", made: "af0be8d881d8642a" },
  "js/sound.js": { port: "src/core/sound.ts", made: "5cfe02a2cac37625" },
  "js/mascot.js": { port: "src/core/mascot.ts", made: "b249c9e2f6b42787" },
  "js/achievements.js": { port: "src/core/achievements.ts", made: "b88f4c47d48427a0" },
  "js/boss-pace.js": { port: "src/core/boss-pace.ts", made: "348ffbfc1c99d4bc" },
  "js/collection.js": { port: "src/core/collection.ts", made: "404d657e350f80c6" },
  "js/challenge.js": { port: "src/core/challenge.ts", made: "565cd94bab6a399f" },
  "js/afk.js": { port: "src/core/afk.ts", made: "555e927d49a2c8cd" },
  "js/boot.js": { port: "src/plain/boot.ts", made: "b054cf0caddb2f8b" },
  "js/perf.js": { port: "src/plain/perf.ts", made: "54d719b1a1b97709" },
  "js/admin.js": { port: "src/plain/admin.ts", made: "c495c1158152306c" },
  "js/atlas-paint.js": { port: "src/plain/atlas-paint.ts", made: "8832169165a90010" },
  "js/isle-paint.js": { port: "src/plain/isle-paint.ts", made: "e47162ca8a7c2bb4" },
  "js/hero.js": { port: "src/features/hero/hero.ts", made: "47e49e0b9eacb77c" },
  "js/howto.js": { port: "src/features/howto/howto.ts", made: "44d8d752e95b8ad4" },
  "js/story.js": { port: "src/features/story/story.ts", made: "7c8dddb5c788a08e" },
};

describe("translated scripts", () => {
  for (const [source, { port, made }] of Object.entries(TRANSLATED)) {
    it(`${port} is up to date with web/${source}`, () => {
      expect(createHash("sha256").update(web(source)).digest("hex").slice(0, 16)).toBe(made);
    });
  }
});
