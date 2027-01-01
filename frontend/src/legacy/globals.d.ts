// Types for the parts of the old scripts the React code calls. They are top-level `const`s in classic scripts, so
// they're reachable by name from modules once those scripts have run (never touch them while a module is loading).
// Add only what is used, as it is used.

export type Kind = "easy" | "medium" | "hard" | "challenge";

export interface ScoreRecord {
  seconds?: number;
  points?: number;
  surrendered?: boolean;
  difficulty?: string;
  checked?: number;
  revealed?: number;
  mistakes?: number;
}

export interface Achievement {
  id: string;
  icon: string;
  name: string;
  desc: string;
  campaign?: boolean;
  secret?: boolean;
}

export interface CampaignWorld {
  world: string;
  name: string;
  boss: string;
  color: string;
  locked?: boolean;
  beaten?: boolean;
  glitched?: boolean;
  levels: { level: number; stars: number; done: boolean }[];
}

export interface CampaignRecord {
  worlds: CampaignWorld[];
  coins: number;
  glitched?: boolean;
}

/** An entry of Collection.ITEMS. */
export interface CosmeticItem {
  id: string;
}

export interface SavedSlot {
  solved?: boolean;
  letters?: string[][];
}

declare global {
  interface GlyphApi { shapes(key: string): import("../rewards/icon-acts").Shape[] }
  const Glyph: GlyphApi;
  // from src/art/mate-looks.ts
  const MateLooks: { MATES: Record<string, { shape: string; colors: string[] }>; burst(el: Element): boolean };
  const U: {
    describe(...args: any[]): any;
    need(...args: any[]): any;
    pacer(...args: any[]): any;
    zoom(...args: any[]): any;
    view(): string;
    fmtTime(seconds: number): string;
    motion(): "full" | "lite" | "still";
    pacer(): (now: number) => boolean;
    readonly TOP: number;
    chance(p: number): boolean;
    beat(): number;
    ease60(k: number): number;
    inFrames(n: number): number;
    lerp(a: number, b: number, k: number): number;
    clamp(v: number, min: number, max: number): number;
    ease: Record<string, (k: number) => number>;
    svg(tag: string, attrs?: object, parent?: Element | null): SVGElement;
    pick<T>(list: T[]): T;
    icon(name: string, cls?: string): HTMLElement;
    restart(node: Element, cls: string): void;
    touch(): boolean;
    tapWords(text: string): string;
    keyed(): void;
    rushing(): boolean;
    light(): boolean;
    flash(peak: number): number;
    calm(): boolean;
    dpr(most: number, near?: boolean): number;
    readonly detail: import("../core/detail").Detail;
    readonly autoLevel: 0 | 1 | 2;
    breathe(max?: number): Promise<void>;
    CONTACT: string;
    $<T extends Element = HTMLElement>(selector: string): T;
    clamp(v: number, a: number, b: number): number;
    rand(a: number, b: number): number;
    wait(ms: number): Promise<void>;
    debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number): (...args: A) => void;
    center(node: Element): { x: number; y: number };
    steady(nodes: Iterable<Element | null | undefined>, fn: () => void): void;
    rectOf(node: Element): DOMRect;
    pageSize(): { w: number; h: number };
    scrolled: { x: number; y: number };
    frames: { add(step: (now: number, gap: number) => boolean, fps: number, priority: number, name: string): () => void; screen<T extends Element>(el: T): T; readonly cover: Element | null; readonly step: number; readonly refresh: number; readonly lag: number; tally(): { n: number; ms: number } };
    rng(seed: number): () => number;
    hash(text: string): number;
    esc(text: string): string;
    el<K extends string>(tag: K, attrs?: object, ...kids: unknown[]): K extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[K] : HTMLElement;
    saveRaw(key: string, value: string): void;
    dialog: { open(el: Element): void; close(el: Element): void; top(el: Element): boolean };
    ask(options: { title: string; text?: string; yes: string; no: string; foot?: string }): Promise<boolean>;
    store: {
      get<T = unknown>(key: string, fallback: T): T;
      set(key: string, value: unknown): void;
      remove(key: string): void;
    };
    fetchJson<T = unknown>(url: string, opts?: RequestInit): Promise<T>;
    failCard(box: HTMLElement, err: unknown, options?: { retry?: () => void; home?: boolean }): void;
  };
  /** The puzzle screen (src/game/game.ts). */
  const Game: ReturnType<typeof import("../game/game").startPuzzleScreen>;
  const Sound: {
    buildDone(...args: any[]): any;
    levelSong(...args: any[]): any;
    levelSongName: string | null;
    music(...args: any[]): any;
    musicPlaying: string | null;
    preload(...args: any[]): any;
    preloadMusic(...args: any[]): any;
    sample(...args: any[]): any;
    stopMusic(...args: any[]): any;
    play(name: string, option?: unknown): void;
    init(): void;
    custom(make: () => void): void;
    tone(note: object): void;
    midi(note: number): number;
    music(name: string, options?: { loop?: boolean; v?: number; fade?: number }): Promise<unknown>;
    stopMusic(fade?: number): void;
    musicPlaying: string | null;
    bossMusicOn: boolean;
    storyMusicOn: boolean;
    bossLevel(level: number, ms: number, kind?: "boss" | "ability"): void;
    previewMusic(kind: string): Promise<number>;
    stopPreview(): void;
    levelSong(name: string | null, options?: { v?: number; fade?: number }): void;
  };
  const Chaos: { worlds: string[] };
  const Bosses: {
    info(world: string): { name: string; color: string } | null | undefined;
    list: string[];
    svg(world: string): string;
    box(world: string, pad?: number): string;
    arena(world: string, key: string): HTMLElement;
    chaos(world: string, level: number, options?: { showcase?: boolean }): void;
  };
  const FX: {
    playing: boolean;
    anchor(el: Element): () => void;
    cinematic(play: (c: Cinematic) => unknown, options?: object): Promise<unknown>;
    warm(): void;
    clear(): void;
    swell(el: HTMLElement, shadow: string, ms: number, delay?: number): () => void;
    flash(...args: unknown[]): void;
    transition(kind: string, swap: () => void): Promise<void>;
    ring(options: object): void;
    burst(options: object): void;
    shake(strength: number, ms: number): void;
    flash(color: string, ms: number, strength: number): void;
    toast(options: { icon: string; kicker: string; title: string; text?: string; cls?: string; ms?: number; action?: { label: string; run(): void } }): void;
    countUp(node: Element, to: number, options: { dur: number; fmt?: (n: number) => string }): void;
    add(effect: { update(dt: number): boolean; draw(c: CanvasRenderingContext2D, W: number, H: number): void; fixed?: boolean; show?: boolean; anchor?: Element | null }): void;
    readonly W: number;
    readonly H: number;
    art: {
      fade(color: string, alpha: number): string;
      halo(color: string): HTMLCanvasElement;
      ball(color: string): HTMLCanvasElement;
      starImg(color: string, light: string, glow: boolean): HTMLCanvasElement;
      flake(color: string): HTMLCanvasElement;
      acorn(color: string, back: string): HTMLCanvasElement;
      text(text: string, color: string): HTMLCanvasElement;
    };
  };
  const WinStage: { play(item: { name: string }, board?: Element): boolean; warm(item: { name: string } | null | undefined): void; left(): number; stop(): void } | undefined;
  const TrailStage: { play(item: { name: string }, cell: HTMLElement, letter?: string): boolean; show(item: { name: string }, host: HTMLElement, x: number, y: number, w: number, over?: () => void): boolean; hide(): void; done(): void; warm(item: { name: string } | null | undefined): void; names(): string[] } | undefined;
  const Achievements: { announce(...args: any[]): any; campaign(...args: any[]): any; LIST: Achievement[]; load(): { unlocked: Record<string, string> }; onWin(info: object, world: string): Achievement[] };
  interface CampaignApi {
    hero(): { name?: string } | null | undefined;
    statsRecord(): Promise<CampaignRecord>;
    bossSvg(world: string): string;
    complete(): boolean;
    secretEarned(): boolean;
    secretOpen(world: string): boolean;
    onView(view: string): boolean;
    fight?: { over?: boolean } | null;
    playing: { special?: string; date?: string; world?: string; level?: number } | null;
    biome(world: string): { ground: string; hill: string; path: string };
    anySecret(): boolean;
    corrupts(world: string): boolean;
    apiUrl(): string;
    slotName(): string;
    isBossLevel(puzzle: unknown): boolean;
    cardInfo(puzzle: unknown): object | null;
    bestLine(puzzle: unknown): string;
    titles(): { title: string; sub: string };
    nextPhase(game: unknown): boolean;
    onWin(game: unknown, puzzle: unknown): object;
    bossFinale(c: Cinematic, game: unknown): unknown;
    storyAfterBoss(c: Cinematic, info: unknown): unknown;
    openRift(): unknown;
    next(level: unknown): void;
    backToMode(): void;
    playSpecial(kind: string): void;
    syncSlots(): void;
    takeIn(): void;
    ready(): Promise<void>;
    warmStage(): Promise<void>;
    drawHomeCard(): void;
  }
  const Campaign: CampaignApi;
  /** Which bosses have an ultimate (src/ultimate/list.ts). */
  const Ultimates: typeof import("../ultimate/list").Ultimates;
  const Hero: { svg(look: object, ...more: any[]): string; random(name?: string, beaten?: string[] | null): any; fix(...args: any[]): any; giftNames(...args: any[]): any; maker(...args: any[]): any };
  const Powers: { ABILITIES: { world: string; name: string; icon: string; desc: string; fx?: { on?: string } }[] } & Record<string, any>;
  const Leaderboard: {
    myName(): string;
    hasName(): boolean;
    askForget(): void;
    ticket(day: string, difficulty: string): Promise<string | null>;
    weekTicket(week: string): Promise<string | null>;
    after(score: object, box: HTMLElement): void;
    afterWeek(week: string, record: unknown, box: HTMLElement): void;
    drawHome(box: HTMLElement, count: HTMLElement): void;
    eraseAll(): Promise<void>;
    playerId(): string;
    setName(name: string): Promise<string>;
    NAME_MAX: number;
    who(row: { name: string; icon?: string; banner?: string }, live: boolean): HTMLElement;
    drawFull(card: HTMLElement, options?: { friends?: boolean }): void;
  };
  const Collection: {
    apply(...args: any[]): any;
    everything(...args: any[]): any;
    unowned(...args: any[]): any;
    look(): { banner: CosmeticItem | null; icon: CosmeticItem | null };
    open(kind?: "icon" | "banner" | "colour"): void;
    owns(id: string): boolean;
    ITEMS: Record<string, CosmeticItem & { kind: string }>;
    RARITY_COLOR: Record<string, string>;
    COLOURS: { name: string; cell: string; grid: string; ink: string; live?: unknown }[];
    store(): { badges: string[]; boxes: { kind: string }[]; mastered?: any };
    save(rewards: object): void;
  };
  const Legal: { open(page: string): void };
  const Friends: { codes(): string[]; sync(): Promise<unknown> };
  const Bus: { on(name: string, handler: (info: any) => void): void; emit(name: string, info?: unknown): void };
  /** What a title card or win animation is given (FX.cinematic). */
  interface Cinematic { skipped: boolean; wait(ms: number): Promise<void>; cleanup(fn: () => void): void; later(fn: () => void, ms?: number): void }
  const Anim: { warm(pieces: unknown[]): void };
  const Credits: { show(options: { ending: boolean }): Promise<unknown> };
  interface World {
    id: string; name: string; icon: string; modes: string[]; transition: string;
    plain?: boolean; secret?: boolean; introFlourish?(logo: Element): void;
    mascot?: { draw(g: CanvasRenderingContext2D, pose: object): void } & Record<string, any>;
    rive?: unknown;
    titleCard?(c: Cinematic, info: object): unknown;
    celebrate?(c: Cinematic, options: object): unknown;
  }
  interface WorldsApi {
    cover(...args: any[]): any;
    modeFor(...args: any[]): any;
    current: World;
    list: World[];
    byId: Record<string, World>;
    use(id: string): void;
    preview(canvas: HTMLCanvasElement, id: string, theme: string): { step(dt: number): void };
    place(id: string): number;
    board(what: string, ...args: unknown[]): void;
  }
  const Worlds: WorldsApi;
  const Settings: {
    get(key: string): any;
    set(key: string, value: unknown): void;
    all(): Record<string, any>;
    defaults(): Record<string, any>;
    on(listener: (key: string) => void): void;
  };
  const Mascot: { say(...args: any[]): any; away: boolean; react(event: string, how?: object): void; hush(): void };
  const StatsPage: { draw(): void; want(tab: string): void };
  const LeaderboardPage: { draw(): void; want(tab: string): void };
  const Archive: { show(): void };
  const Account: { show(): void; showInSettings(): void };
  const Maker: { show(): void; deleteAll(): Promise<unknown>; count(): number };
  const Challenge: { accept(date: string, difficulty: string, against: string): boolean; opened(date: string, difficulty: string): void; result(info: object, puzzle: object): Node | null | false; button(link: string): Node | null };
  const Quests: { draw(card: HTMLElement): void; badgeSvg(badge: unknown): string; owns(id: string): boolean };
  interface Window { SCHMOLL_DAMAGED?: string[] }
  const Boxes: {
    SPECIAL: string[];
    KINDS: Record<string, { name: string; colors: string[]; holds: string }>;
    kindFor(seed: string, chance: number): string;
    add(kind: string, from: string): void;
    count(): number;
    boxSvg(kind: string, size: number): string;
    openAll(): void;
  };
  // from src/features/changelog (boot.js says whether this browser has played before)
  const Changelog: { body(): Element[]; offer(): void };
  interface Window { SCHMOLL_RETURNING?: boolean }
  const Cosmetics: {
    banner(item: CosmeticItem, options?: { live?: boolean }): Node;
    icon(item: CosmeticItem, options?: { live?: boolean }): ChildNode;
    sharpen(host: Element | null): void;
  };
  // from src/game/score.ts (the old scripts call these by name)
  function calculateStreaks(scores: Record<string, ScoreRecord>, today?: Date): { current: number; best: number };
  function dayKey(date: Date): string;
}
