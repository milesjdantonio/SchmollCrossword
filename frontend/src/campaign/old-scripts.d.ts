// The old scripts campaign.ts calls that nothing else typed yet. Loose on purpose, and only for the translated files
// (tsconfig.translated.json). Replace each with real types as its script is moved.
declare const Powers: any;
declare const Companions: any;
declare const Bosses: any;
declare const Corruption: any;
declare const Story: any;
declare const AtlasMap: any;
declare const AtlasPaint: any;
declare const Spells: any;
declare const Travel: any;
declare const HowTo: any;
declare const Heist: any;
declare const IslePaint: any;
declare const AtlasView: any;
declare const Lairs: any;
declare const CoverArt: any;
declare const BossPace: any;

// what the page's own searches find is used as whatever it is
interface ParentNode {
  querySelector(selectors: string): any;
  querySelectorAll(selectors: string): any;
}

// more of what the old scripts use. (only the translated files' check reads this one; the strict code keeps the exact shapes)
declare const BossLooks: any;
declare const MateLooks: any;
declare const IconModels: { svg(key: string): string | null } | undefined;
declare const Press: { play(el: HTMLElement, light: (plain: string) => string): void } | undefined;
declare const IconActs: any;
interface WorldsApi { [more: string]: any }
interface GlyphApi { [more: string]: any }
interface CampaignApi { [more: string]: any }
declare const Ultimates: any;
declare const UltimateKit: any;
declare const Achievements: any;
