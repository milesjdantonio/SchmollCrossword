// What the view needs to know about the drawing layer. The layer itself (layer.ts, with PixiJS) is a script of its own,
// fetched only once a fight's page is nearly ready, so nothing here may import it.
export interface PagePose { x: number; y: number; scale: number; turn: number; curl: number; alpha: number }

/** What a boss's page looks like. */
export interface Theme {
  name: string;
  lines: readonly string[];
  ink: string;
  glow: string;
}

export interface Layer {
  /** A new boss's page. sweeper: its drawing, for a sweep across the screen. */
  theme(theme: Theme, sweeper: string): void;
  /** A new run: everything blank, the canvas shown. */
  begin(still: boolean): void;
  page(pose: PagePose): void;
  write(line: number, done: number): void;
  tear(line: number): void;
  /** The page comes apart. */
  burst(): void;
  flecks(x: number, y: number, amount: number, colors: number[], speed: number, gravity: number): void;
  letter(x: number, y: number, char: string, tint: number): void;
  /** Loose pages circling a point. */
  whirl(x: number, y: number, radius: number, amount: number): void;
  sweeper(x: number, y: number, size: number, turn: number, shown: boolean): void;
  /** Sweeps a stretch of the screen away to darkness and stars. */
  sweep(from: number, to: number, y: number, height: number): void;
  wipeAlpha(alpha: number): void;
  /** Moves and draws; false once there's nothing left to show. */
  frame(seconds: number, dt: number): boolean;
  /** The canvas is hidden. */
  end(): void;
}

/** For when the graphics card can't be used: the words, the marks and the chip still say everything. */
export const noLayer: Layer = {
  theme() {}, begin() {}, page() {}, write() {}, tear() {}, burst() {}, flecks() {}, letter() {}, whirl() {}, sweeper() {},
  sweep() {}, wipeAlpha() {}, frame: () => false, end() {},
};

/** How many flecks a burst throws: half as many (at least one) in Lite motion. */
export const fleckCount = (amount: number, lite: boolean): number => (lite ? Math.max(1, Math.ceil(amount / 2)) : amount);
