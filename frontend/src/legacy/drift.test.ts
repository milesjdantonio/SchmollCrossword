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
  "js/bosses.js": { port: "src/art/bosses.ts", made: "8e556182cae9bfc3" },
  "js/glyphs.js": { port: "src/art/glyphs.ts", made: "8e4ab09edfb28b85" },
  "js/mate-looks.js": { port: "src/art/mate-looks.ts", made: "3d2747db6664c342" },
  "js/cosmetics.js": { port: "src/art/cosmetics.ts", made: "6737775979f9c8b8" },
  "js/boss-looks.js": { port: "src/art/boss-looks.ts", made: "afa5e380f6da857f" },
  "js/lairs.js": { port: "src/art/lairs/lairs.ts", made: "e02d6d7c0af03359" },
  "js/lairs-a.js": { port: "src/art/lairs/lairs-a.ts", made: "01b7e7a54e9df855" },
  "js/lairs-b.js": { port: "src/art/lairs/lairs-b.ts", made: "839f25e0c624e5c7" },
  "js/lairs-c.js": { port: "src/art/lairs/lairs-c.ts", made: "cf4a235a1aa4c167" },
  "js/lairs-d.js": { port: "src/art/lairs/lairs-d.ts", made: "b3a4c7057af4ab20" },
  "js/atlas.js": { port: "src/art/atlas.ts", made: "1731050c982a5ed7" },
  "js/journey.js": { port: "src/art/journey.ts", made: "f97b3fab6b5c3a12" },
  "js/campaign.js": { port: "src/campaign/campaign.ts", made: "9b0995dacd37e832" },
  "js/game.js": { port: "src/game/game.ts", made: "076ccb0b0c406a34" },
  "js/app.js": { port: "src/app/app.ts", made: "19db122447483714" },
  "js/fx.js": { port: "src/effects/fx.ts", made: "700d0f53b673c402" },
  "js/anim.js": { port: "src/effects/anim.ts", made: "f81f037379f518b0" },
  "js/boxes.js": { port: "src/effects/boxes.ts", made: "dd4ec6e944376264" },
  "js/spells.js": { port: "src/effects/spells.ts", made: "6d477c739a36ce7a" },
  "js/spells-abilities.js": { port: "src/effects/spells-abilities.ts", made: "6b2ab4df3dd7edd5" },
  "js/spells-moves.js": { port: "src/effects/spells-moves.ts", made: "41a258641edfda2e" },
  "js/spells-machines.js": { port: "src/effects/spells-machines.ts", made: "b20de8710aaaf3b3" },
  "js/spells-secret.js": { port: "src/effects/spells-secret.ts", made: "90a2aa0c4f6a8e91" },
  "js/powers.js": { port: "src/effects/powers.ts", made: "80a727954d5f5e75" },
  "js/chaos.js": { port: "src/effects/chaos.ts", made: "5e85ac68ded2a0f1" },
  "js/chaos-art.js": { port: "src/effects/chaos-art.ts", made: "ca2478db5deeee51" },
  "js/trail-acts.js": { port: "src/effects/trail-acts.ts", made: "fc69fa39a409defb" },
  "js/board-shows.js": { port: "src/effects/board-shows.ts", made: "d6347ec80cec2c86" },
  "js/corruption.js": { port: "src/effects/corruption.ts", made: "3ea89c87210c3d41" },
  "js/corruption-rift.js": { port: "src/effects/corruption-rift.ts", made: "b9b1b1ddbdd77601" },
  "js/corruption-dunes.js": { port: "src/effects/corruption-dunes.ts", made: "b402a08d78595280" },
  "js/corruption-hollow.js": { port: "src/effects/corruption-hollow.ts", made: "d342db5e97ed7906" },
  "js/corruption-atlantis.js": { port: "src/effects/corruption-atlantis.ts", made: "05f39b8f309b76a7" },
  "js/corruption-cave.js": { port: "src/effects/corruption-cave.ts", made: "3eee026ab90741b7" },
  "js/corruption-overdrive.js": { port: "src/effects/corruption-overdrive.ts", made: "9510b626c547bc92" },
  "js/worlds.js": { port: "src/effects/worlds.ts", made: "50828295762c64dd" },
  "js/worlds/arcade.js": { port: "src/effects/worlds/arcade.ts", made: "c4852681ad648b0a" },
  "js/worlds/candy.js": { port: "src/effects/worlds/candy.ts", made: "6a09655fc2792204" },
  "js/worlds/carnival.js": { port: "src/effects/worlds/carnival.ts", made: "db1eb40ba6321138" },
  "js/worlds/classic.js": { port: "src/effects/worlds/classic.ts", made: "991f12f7f77c58cc" },
  "js/worlds/desert.js": { port: "src/effects/worlds/desert.ts", made: "f0b418e1e61e3e82" },
  "js/worlds/garden.js": { port: "src/effects/worlds/garden.ts", made: "43688978ade2d472" },
  "js/worlds/library.js": { port: "src/effects/worlds/library.ts", made: "c5a82b3b6f9d4123" },
  "js/worlds/ocean.js": { port: "src/effects/worlds/ocean.ts", made: "eb134822f4bff7ec" },
  "js/worlds/overdrive.js": { port: "src/effects/worlds/overdrive.ts", made: "08b990808dc6c0ed" },
  "js/worlds/paper.js": { port: "src/effects/worlds/paper.ts", made: "449974b5baa62d89" },
  "js/worlds/rain.js": { port: "src/effects/worlds/rain.ts", made: "63b80f2d8f35ebd7" },
  "js/worlds/rift.js": { port: "src/effects/worlds/rift.ts", made: "e8fc54555656ff7f" },
  "js/worlds/robot.js": { port: "src/effects/worlds/robot.ts", made: "66cdaadc91081b78" },
  "js/worlds/secret-companions.js": { port: "src/effects/worlds/secret-companions.ts", made: "fb3bf78050a731a3" },
  "js/worlds/secret-wins.js": { port: "src/effects/worlds/secret-wins.ts", made: "1602494a925f9d88" },
  "js/worlds/secret-worlds.js": { port: "src/effects/worlds/secret-worlds.ts", made: "54a8d89f4f3d4fd9" },
  "js/worlds/sky.js": { port: "src/effects/worlds/sky.ts", made: "fae31ebef1a48e3a" },
  "js/worlds/snow.js": { port: "src/effects/worlds/snow.ts", made: "bdc69e0343b1b3b5" },
  "js/worlds/space.js": { port: "src/effects/worlds/space.ts", made: "73a26cc35076615b" },
  "js/worlds/squirrel.js": { port: "src/effects/worlds/squirrel.ts", made: "2a2fec5e25d0d8d9" },
  "js/worlds/volcano.js": { port: "src/effects/worlds/volcano.ts", made: "101448d5b304477e" },
  "js/util.js": { port: "src/core/util.ts", made: "6382039553e43209" },
  "js/sound.js": { port: "src/core/sound.ts", made: "2e1b73a098e0f837" },
  "js/mascot.js": { port: "src/core/mascot.ts", made: "2b81852f0bdb2dae" },
  "js/achievements.js": { port: "src/core/achievements.ts", made: "18dc88d26d81085a" },
  "js/boss-pace.js": { port: "src/core/boss-pace.ts", made: "348ffbfc1c99d4bc" },
  "js/collection.js": { port: "src/core/collection.ts", made: "0da63a0861a84d01" },
  "js/challenge.js": { port: "src/core/challenge.ts", made: "565cd94bab6a399f" },
  "js/afk.js": { port: "src/core/afk.ts", made: "555e927d49a2c8cd" },
  "js/boot.js": { port: "src/plain/boot.ts", made: "b054cf0caddb2f8b" },
  "js/perf.js": { port: "src/plain/perf.ts", made: "54d719b1a1b97709" },
  "js/admin.js": { port: "src/plain/admin.ts", made: "2095adf076763925" },
  "js/atlas-paint.js": { port: "src/plain/atlas-paint.ts", made: "634db55b3426fb5c" },
  "js/isle-paint.js": { port: "src/plain/isle-paint.ts", made: "608a61ebc3438f2b" },
  "js/hero.js": { port: "src/features/hero/hero.ts", made: "5bb7aa7696e4b78f" },
  "js/howto.js": { port: "src/features/howto/howto.ts", made: "d90f96ad4fdbde84" },
  "js/story.js": { port: "src/features/story/story.ts", made: "f13f1ce3d742421e" },
};

describe("translated scripts", () => {
  for (const [source, { port, made }] of Object.entries(TRANSLATED)) {
    it(`${port} is up to date with web/${source}`, () => {
      expect(createHash("sha256").update(web(source)).digest("hex").slice(0, 16)).toBe(made);
    });
  }
});
