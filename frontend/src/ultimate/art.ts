// The scripts drawn by PixiJS, in one file so the library is fetched once: the ultimates' drawing layer, asked for when a
// page is nearly ready, and the player the cutscenes run on (art/travel.ts).
import { createStage, warm } from "../scene-gl/stage";
import { createLayer } from "./layer";

Object.assign(window, { UltimateArt: { createLayer }, StageArt: { createStage, warm } });
