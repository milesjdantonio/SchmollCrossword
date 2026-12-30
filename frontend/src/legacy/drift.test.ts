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
  "js/bosses.js": { port: "src/art/bosses.ts", made: "d45de05e44236575" },
  "js/glyphs.js": { port: "src/art/glyphs.ts", made: "58d85a50f853f599" },
  "js/mate-looks.js": { port: "src/art/mate-looks.ts", made: "d787ad170f02de41" },
  "js/cosmetics.js": { port: "src/art/cosmetics.ts", made: "7afb71f521b76668" },
  "js/boss-looks.js": { port: "src/art/boss-looks.ts", made: "08e8088c385e6af7" },
  "js/lairs.js": { port: "src/art/lairs/lairs.ts", made: "e02d6d7c0af03359" },
  "js/lairs-a.js": { port: "src/art/lairs/lairs-a.ts", made: "01b7e7a54e9df855" },
  "js/lairs-b.js": { port: "src/art/lairs/lairs-b.ts", made: "839f25e0c624e5c7" },
  "js/lairs-c.js": { port: "src/art/lairs/lairs-c.ts", made: "03ff6ebf6d455ecd" },
  "js/lairs-d.js": { port: "src/art/lairs/lairs-d.ts", made: "b3a4c7057af4ab20" },
  "js/atlas.js": { port: "src/art/atlas.ts", made: "1731050c982a5ed7" },
  "js/journey.js": { port: "src/art/journey.ts", made: "f97b3fab6b5c3a12" },
  "js/campaign.js": { port: "src/campaign/campaign.ts", made: "263472816825f48a" },
  "js/game.js": { port: "src/game/game.ts", made: "7430caa9a5875df0" },
  "js/app.js": { port: "src/app/app.ts", made: "4bb4673286a39910" },
  "js/fx.js": { port: "src/effects/fx.ts", made: "daaad279682e0564" },
  "js/anim.js": { port: "src/effects/anim.ts", made: "f81f037379f518b0" },
  "js/boxes.js": { port: "src/effects/boxes.ts", made: "9b58963d618e8bff" },
  "js/spells.js": { port: "src/effects/spells.ts", made: "6d477c739a36ce7a" },
  "js/spells-abilities.js": { port: "src/effects/spells-abilities.ts", made: "c82788fce3fd08a2" },
  "js/spells-moves.js": { port: "src/effects/spells-moves.ts", made: "41a258641edfda2e" },
  "js/spells-machines.js": { port: "src/effects/spells-machines.ts", made: "b20de8710aaaf3b3" },
  "js/spells-secret.js": { port: "src/effects/spells-secret.ts", made: "90a2aa0c4f6a8e91" },
  "js/powers.js": { port: "src/effects/powers.ts", made: "3c38ac1bf59fbe23" },
  "js/chaos.js": { port: "src/effects/chaos.ts", made: "4a71c84e3cd0fdd9" },
  "js/chaos-art.js": { port: "src/effects/chaos-art.ts", made: "ca2478db5deeee51" },
  "js/trail-acts.js": { port: "src/effects/trail-acts.ts", made: "fc69fa39a409defb" },
  "js/board-shows.js": { port: "src/effects/board-shows.ts", made: "bdb9604c7a129250" },
  "js/corruption.js": { port: "src/effects/corruption.ts", made: "bc61f73b3a4a2639" },
  "js/corruption-rift.js": { port: "src/effects/corruption-rift.ts", made: "b9b1b1ddbdd77601" },
  "js/corruption-dunes.js": { port: "src/effects/corruption-dunes.ts", made: "b402a08d78595280" },
  "js/corruption-hollow.js": { port: "src/effects/corruption-hollow.ts", made: "d342db5e97ed7906" },
  "js/corruption-atlantis.js": { port: "src/effects/corruption-atlantis.ts", made: "05f39b8f309b76a7" },
  "js/corruption-cave.js": { port: "src/effects/corruption-cave.ts", made: "3eee026ab90741b7" },
  "js/corruption-overdrive.js": { port: "src/effects/corruption-overdrive.ts", made: "9510b626c547bc92" },
  "js/worlds.js": { port: "src/effects/worlds.ts", made: "61837b59f3d85aa7" },
  "js/worlds/arcade.js": { port: "src/effects/worlds/arcade.ts", made: "6e294fbced408331" },
  "js/worlds/candy.js": { port: "src/effects/worlds/candy.ts", made: "6a09655fc2792204" },
  "js/worlds/carnival.js": { port: "src/effects/worlds/carnival.ts", made: "db1eb40ba6321138" },
  "js/worlds/classic.js": { port: "src/effects/worlds/classic.ts", made: "991f12f7f77c58cc" },
  "js/worlds/desert.js": { port: "src/effects/worlds/desert.ts", made: "f0b418e1e61e3e82" },
  "js/worlds/garden.js": { port: "src/effects/worlds/garden.ts", made: "81133a36a795345c" },
  "js/worlds/library.js": { port: "src/effects/worlds/library.ts", made: "c5a82b3b6f9d4123" },
  "js/worlds/ocean.js": { port: "src/effects/worlds/ocean.ts", made: "eb134822f4bff7ec" },
  "js/worlds/overdrive.js": { port: "src/effects/worlds/overdrive.ts", made: "08b990808dc6c0ed" },
  "js/worlds/paper.js": { port: "src/effects/worlds/paper.ts", made: "449974b5baa62d89" },
  "js/worlds/rain.js": { port: "src/effects/worlds/rain.ts", made: "63b80f2d8f35ebd7" },
  "js/worlds/rift.js": { port: "src/effects/worlds/rift.ts", made: "200e3ed4e2f194c3" },
  "js/worlds/robot.js": { port: "src/effects/worlds/robot.ts", made: "66cdaadc91081b78" },
  "js/worlds/secret-companions.js": { port: "src/effects/worlds/secret-companions.ts", made: "00c7945579ce4c9b" },
  "js/worlds/secret-wins.js": { port: "src/effects/worlds/secret-wins.ts", made: "1318b3387d976f42" },
  "js/worlds/secret-worlds.js": { port: "src/effects/worlds/secret-worlds.ts", made: "54a8d89f4f3d4fd9" },
  "js/worlds/sky.js": { port: "src/effects/worlds/sky.ts", made: "fae31ebef1a48e3a" },
  "js/worlds/snow.js": { port: "src/effects/worlds/snow.ts", made: "8b21530ec56294b9" },
  "js/worlds/space.js": { port: "src/effects/worlds/space.ts", made: "470c0f3bcbbc44aa" },
  "js/worlds/squirrel.js": { port: "src/effects/worlds/squirrel.ts", made: "9a17ae7ac40a1046" },
  "js/worlds/volcano.js": { port: "src/effects/worlds/volcano.ts", made: "d107dc53ff305c0d" },
  "js/util.js": { port: "src/core/util.ts", made: "31be62cef0c21374" },
  "js/sound.js": { port: "src/core/sound.ts", made: "66cf21fe0ad4fdd8" },
  "js/mascot.js": { port: "src/core/mascot.ts", made: "aef2d27974602205" },
  "js/achievements.js": { port: "src/core/achievements.ts", made: "18dc88d26d81085a" },
  "js/boss-pace.js": { port: "src/core/boss-pace.ts", made: "348ffbfc1c99d4bc" },
  "js/collection.js": { port: "src/core/collection.ts", made: "26282cc161aca342" },
  "js/challenge.js": { port: "src/core/challenge.ts", made: "565cd94bab6a399f" },
  "js/afk.js": { port: "src/core/afk.ts", made: "19ecf72bcc53f380" },
  "js/boot.js": { port: "src/plain/boot.ts", made: "b7dc2032600415e8" },
  "js/perf.js": { port: "src/plain/perf.ts", made: "54d719b1a1b97709" },
  "js/admin.js": { port: "src/plain/admin.ts", made: "396a699a0d2e7f20" },
  "js/atlas-paint.js": { port: "src/plain/atlas-paint.ts", made: "634db55b3426fb5c" },
  "js/isle-paint.js": { port: "src/plain/isle-paint.ts", made: "608a61ebc3438f2b" },
  "js/hero.js": { port: "src/features/hero/hero.ts", made: "1718f1da6ad13d5c" },
  "js/howto.js": { port: "src/features/howto/howto.ts", made: "15034bd97c02b208" },
  "js/story.js": { port: "src/features/story/story.ts", made: "47ab410130ad4cba" },
};

describe("translated scripts", () => {
  for (const [source, { port, made }] of Object.entries(TRANSLATED)) {
    it(`${port} is up to date with web/${source}`, () => {
      expect(createHash("sha256").update(web(source)).digest("hex").slice(0, 16)).toBe(made);
    });
  }
});
