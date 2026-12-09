// What the strictly checked code sees of the translated files (their own check: tsconfig.translated.json).
declare module "@translated/art" {
  export const Lairs: object;
  export const BossLooks: object;
  export function startBosses(): object;
  export const Companions: object;
  export const Cosmetics: object;
  export function startGlyphs(): object;
  export function startMateLooks(): object;
  export const CoverArt: object;
  export const AtlasMap: object;
  export const AtlasView: object;
  export function startJourney(): object;
  export const scenes: Record<string, unknown>;
}
declare module "@translated/lazy" {
  export const Travel: object;
  export const Heist: object;
}
declare module "@translated/campaign" {
  export function startCampaign(): object;
}
// What the strictly checked code sees of the translated folders (imported by alias, so the strict check doesn't follow).
declare module "@translated/core" {
  export function startUtil(): unknown;
  export function startSound(): unknown;
  export function startMascot(): unknown;
  export function startAchievements(): unknown;
  export function startBossPace(): unknown;
  export function startCollection(): unknown;
  export function startChallenge(): unknown;
  export function startAfk(): unknown;
}
declare module "@translated/effects" {
  export function startFx(): unknown;
  export function startAnim(): unknown;
  export function startBoxes(): unknown;
  export function startSpells(): unknown;
  export function startSpellsAbilities(): unknown;
  export function startSpellsMoves(): unknown;
  export function startSpellsMachines(): unknown;
  export function startSpellsSecret(): unknown;
  export function startPowers(): unknown;
  export function startChaos(): unknown;
  export function startChaosArt(): unknown;
  export function startTrailActs(): unknown;
  export function startBoardShows(): unknown;
  export function startCorruption(): unknown;
  export function startCorruptionRift(): unknown;
  export function startCorruptionDunes(): unknown;
  export function startCorruptionHollow(): unknown;
  export function startCorruptionAtlantis(): unknown;
  export function startCorruptionCave(): unknown;
  export function startCorruptionOverdrive(): unknown;
  export function startWorlds(): unknown;
  export function startWorldArcade(): unknown;
  export function startWorldCandy(): unknown;
  export function startWorldCarnival(): unknown;
  export function startWorldClassic(): unknown;
  export function startWorldDesert(): unknown;
  export function startWorldGarden(): unknown;
  export function startWorldLibrary(): unknown;
  export function startWorldOcean(): unknown;
  export function startWorldOverdrive(): unknown;
  export function startWorldPaper(): unknown;
  export function startWorldRain(): unknown;
  export function startWorldRift(): unknown;
  export function startWorldRobot(): unknown;
  export function startWorldSecretCompanions(): unknown;
  export function startWorldSecretWins(): unknown;
  export function startWorldSecretWorlds(): unknown;
  export function startWorldSky(): unknown;
  export function startWorldSnow(): unknown;
  export function startWorldSpace(): unknown;
  export function startWorldSquirrel(): unknown;
  export function startWorldVolcano(): unknown;
}
