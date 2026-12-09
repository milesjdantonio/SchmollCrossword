// The one drawing layer every ultimate shares, drawn by PixiJS: the Everbook's page (four strips of mesh that bend,
// and come away one by one), the screen being swept away (new strokes only, kept in a render texture), and thousands
// of flecks, letters and loose pages. It draws only when told to (the view's frames), so PixiJS runs no loop of its own.
// "pixi.js/unsafe-eval" is what lets PixiJS work under the site's security policy, which forbids eval.
import "pixi.js/unsafe-eval";
import { Container, MeshPlane, Particle, ParticleContainer, Rectangle, RenderTexture, Sprite, Texture, Ticker, WebGLRenderer } from "pixi.js";
import { quietPixi } from "./quiet";

const PAGE_W = 340;
const BANDS = [86, 62, 62, 70];             // the heading, then one strip for each line
const PAGE_H = BANDS.reduce((a, b) => a + b, 0);
const COLS = 18, ROWS = 5;
const LETTERS = 26;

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

function canvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return [c, c.getContext("2d")!];
}

function fit(ctx: CanvasRenderingContext2D, text: string, size: number, width: number) {
  ctx.font = `700 ${size}px Caveat, cursive`;
  const wide = ctx.measureText(text).width;
  if (wide > width) ctx.font = `700 ${Math.floor(size * width / wide)}px Caveat, cursive`;
}

const noise = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };

// one strip of the page: old paper, ruled, ragged at the sides; the first and last are torn at their outer edge
function paintBand(ctx: CanvasRenderingContext2D, theme: Theme, band: number, written: number) {
  const w = PAGE_W, h = BANDS[band]!;
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  for (let x = 0; x <= w; x += 12) ctx.lineTo(x, band === 0 ? 3 + noise(x) * 11 : 0);
  for (let y = 0; y <= h; y += 9) ctx.lineTo(w - noise(y + band * 50) * 5, y);
  for (let x = w; x >= 0; x -= 12) ctx.lineTo(x, band === BANDS.length - 1 ? h - 3 - noise(x + 7) * 12 : h);
  for (let y = h; y >= 0; y -= 9) ctx.lineTo(noise(y + band * 70) * 5, y);
  ctx.closePath();
  const paper = ctx.createLinearGradient(0, 0, w, 0);
  paper.addColorStop(0, "#e6d4a8");
  paper.addColorStop(0.12, "#fbf1d4");
  paper.addColorStop(0.9, "#f6e9c4");
  paper.addColorStop(1, "#dcc795");
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(90,120,170,.22)";
  for (let y = h - 12; y > 14; y -= 24) { ctx.beginPath(); ctx.moveTo(18, y + 0.5); ctx.lineTo(w - 18, y + 0.5); ctx.stroke(); }
  for (let i = 0; i < 90; i++) { ctx.fillStyle = "rgba(120,90,40,.09)"; ctx.fillRect(noise(i + band) * w, noise(i * 3 + band) * h, 1 + noise(i) * 2, 1); }
  if (band === 0) {
    ctx.fillStyle = "#8a2f46";
    ctx.font = "700 13px Cinzel, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("T H E   E V E R B O O K", w / 2, 36);
    ctx.fillStyle = theme.ink;
    fit(ctx, theme.name, 30, w - 36);
    ctx.fillText(theme.name, w / 2, 70);
  } else {
    // a perforation to tear along
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(90,60,30,.35)";
    ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(w, 1); ctx.stroke();
    ctx.setLineDash([]);
    const text = theme.lines[band - 1] ?? "";
    fit(ctx, text, 31, w - 40);
    ctx.textAlign = "left";
    const width = ctx.measureText(text).width, x = (w - width) / 2, y = h * 0.62;
    ctx.fillStyle = "rgba(60,40,60,.12)";
    ctx.fillText(text, x, y);                       // the words to come, barely there
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 4, 0, (width + 8) * written, h);
    ctx.clip();
    ctx.shadowColor = theme.glow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = theme.ink;
    ctx.fillText(text, x, y);
    ctx.restore();
    if (written > 0 && written < 1) {               // the nib
      const nib = x + width * written;
      const glow = ctx.createRadialGradient(nib, y - 8, 0, nib, y - 8, 20);
      glow.addColorStop(0, "rgba(255,255,255,.95)");
      glow.addColorStop(0.4, theme.glow + "b3");
      glow.addColorStop(1, theme.glow + "00");
      ctx.fillStyle = glow;
      ctx.fillRect(nib - 20, y - 28, 40, 40);
    }
  }
  ctx.restore();
}

// darkness with ragged edges and a few stars, stamped along a sweep
function paintDab(): HTMLCanvasElement {
  const [c, ctx] = canvas(128, 256);
  for (let y = 0; y < 256; y += 2) {
    const edge = Math.min(y, 255 - y) / 14;
    const soft = Math.min(1, Math.max(0, edge + noise(y) * 0.8 - 0.4));
    ctx.fillStyle = `rgba(14,8,34,${soft * 0.92})`;
    const left = 8 + noise(y * 3) * 26;
    ctx.fillRect(left, y, 128 - left - 8 - noise(y * 5) * 26, 2);
  }
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = i % 4 ? "rgba(255,255,255,.7)" : "rgba(170,140,255,.9)";
    ctx.fillRect(24 + noise(i) * 80, 12 + noise(i * 7) * 232, 1 + noise(i * 2) * 2.5, 1 + noise(i * 2) * 2.5);
  }
  return c;
}

/** The boss's own drawing as a picture; null if the browser won't read it. */
function bossPicture(svg: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    const sized = svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" ');
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(sized);
  });
}

interface Bit { p: Particle; vx: number; vy: number; spin: number; life: number; max: number; gravity: number }

class Pool {
  readonly container: ParticleContainer;
  private bits: Bit[] = [];
  private next = 0;
  alive = 0;

  constructor(count: number, texture: Texture) {
    this.container = new ParticleContainer({ dynamicProperties: { position: true, rotation: true, color: true, vertex: true, uvs: true } });
    for (let i = 0; i < count; i++) {
      const p = new Particle({ texture, anchorX: 0.5, anchorY: 0.5, x: -99, y: -99 });
      p.alpha = 0;
      this.bits.push({ p, vx: 0, vy: 0, spin: 0, life: 0, max: 1, gravity: 0 });
      this.container.addParticle(p);
    }
  }

  spawn(x: number, y: number, vx: number, vy: number, life: number, scale: number, tint: number, gravity = 900, texture?: Texture) {
    if (!this.bits.length) return;
    const bit = this.bits[this.next]!;
    this.next = (this.next + 1) % this.bits.length;
    Object.assign(bit, { vx, vy, spin: (Math.random() - 0.5) * 14, life, max: life, gravity });
    const p = bit.p;
    if (texture) p.texture = texture;
    p.x = x;
    p.y = y;
    p.scaleX = p.scaleY = scale;
    p.tint = tint;
    p.alpha = 1;
    p.rotation = Math.random() * 6;
  }

  step(dt: number) {
    this.alive = 0;
    for (const bit of this.bits) {
      if (bit.life <= 0) continue;
      bit.life -= dt;
      const p = bit.p;
      bit.vy += bit.gravity * dt;
      bit.vx *= 1 - dt * 0.8;
      p.x += bit.vx * dt;
      p.y += bit.vy * dt;
      p.rotation += bit.spin * dt;
      p.alpha = bit.life <= 0 ? 0 : Math.min(1, (bit.life / bit.max) * 2);
      if (bit.life > 0) this.alive++;
    }
    this.container.update();
  }

  clear() {
    for (const bit of this.bits) { bit.life = 0; bit.p.alpha = 0; }
    this.alive = 0;
    this.container.update();
  }
}

interface Strip { mesh: MeshPlane; ctx: CanvasRenderingContext2D; top: number; torn: number; vx: number; vy: number; spin: number; shown: number }

export async function createLayer(parent: HTMLElement): Promise<Layer> {
  quietPixi();                              // before the renderer adds its housekeeping
  const renderer = new WebGLRenderer();
  const resolution = Math.min(window.devicePixelRatio || 1, 1.5);
  await renderer.init({ backgroundAlpha: 0, antialias: true, autoDensity: true, resolution, width: innerWidth, height: innerHeight });
  const view = renderer.canvas as HTMLCanvasElement;
  view.className = "ult-canvas";
  view.setAttribute("aria-hidden", "true");
  view.style.visibility = "hidden";
  parent.append(view);
  try { await Promise.all(["700 30px Caveat", "700 13px Cinzel", "800 32px Nunito"].map(f => document.fonts.load(f))); } catch { /* the fallback font */ }

  let theme: Theme = { name: "The Everbook", lines: ["", "", ""], ink: "#33263c", glow: "#e2456c" };
  const stage = new Container();
  const dabTexture = Texture.from(paintDab());
  const dab = new Sprite(dabTexture);
  const stamp = new Container();            // drawn through a parent, so the dab's own place and size count
  stamp.addChild(dab);
  let wipe = RenderTexture.create({ width: innerWidth, height: innerHeight, resolution });
  const wiped = new Sprite(wipe);
  stage.addChild(wiped);

  const page = new Container();
  const strips: Strip[] = BANDS.map((h, band) => {
    const [c, ctx] = canvas(PAGE_W, h);
    paintBand(ctx, theme, band, 0);
    const mesh = new MeshPlane({ texture: Texture.from(c), verticesX: COLS, verticesY: ROWS });
    mesh.autoResize = false;
    page.addChild(mesh);
    return { mesh, ctx, top: BANDS.slice(0, band).reduce((a, b) => a + b, 0), torn: 0, vx: 0, vy: 0, spin: 0, shown: 0 };
  });
  stage.addChild(page);

  const sweeper = new Sprite(Texture.EMPTY);
  sweeper.anchor.set(0.5, 0.55);
  sweeper.visible = false;
  stage.addChild(sweeper);
  let drawing = "";                                  // whose picture the sweeper wears

  const small = innerWidth < 700;
  const [crumbCanvas, crumbCtx] = canvas(16, 11);
  crumbCtx.fillStyle = "#fff";
  crumbCtx.strokeStyle = "#5a2440";              // an edge that stays dark under any tint
  crumbCtx.lineWidth = 2;
  crumbCtx.beginPath();
  crumbCtx.roundRect(1, 1, 14, 9, 4);
  crumbCtx.fill();
  crumbCtx.stroke();
  const crumbs = new Pool(small ? 900 : 2600, Texture.from(crumbCanvas));
  stage.addChild(crumbs.container);

  // letters thrown off the squares and the page: one picture of the alphabet, cut into 26
  const [abc, abcCtx] = canvas(26 * 40, 44);
  abcCtx.fillStyle = "#fff";
  abcCtx.strokeStyle = "#3a1030";
  abcCtx.lineWidth = 6;
  abcCtx.lineJoin = "round";
  abcCtx.font = "900 32px Nunito, sans-serif";
  abcCtx.textAlign = "center";
  for (let i = 0; i < 26; i++) {
    abcCtx.strokeText(String.fromCharCode(65 + i), i * 40 + 20, 34);
    abcCtx.fillText(String.fromCharCode(65 + i), i * 40 + 20, 34);
  }
  const abcSource = Texture.from(abc).source;
  const glyphs = Array.from({ length: LETTERS }, (_, i) => new Texture({ source: abcSource, frame: new Rectangle(i * 40, 0, 40, 44) }));
  const letters = new Pool(small ? 160 : 420, glyphs[0]!);
  stage.addChild(letters.container);

  // loose pages, for the angel's book
  const [leaf, leafCtx] = canvas(26, 34);
  leafCtx.fillStyle = "#fbf1d4";
  leafCtx.strokeStyle = "#8a6a2a";
  leafCtx.lineWidth = 2;
  leafCtx.fillRect(1, 1, 24, 32);
  leafCtx.strokeRect(1, 1, 24, 32);
  leafCtx.fillStyle = "rgba(90,60,30,.45)";
  for (let y = 7; y < 30; y += 5) leafCtx.fillRect(5, y, 16, 1.5);
  const leaves = new Pool(small ? 50 : 120, Texture.from(leaf));
  stage.addChild(leaves.container);

  let still = false;
  let swept = false;
  let pose: PagePose = { x: 0, y: 0, scale: 1, turn: 0, curl: 0, alpha: 0 };

  function clearWipe() {
    renderer.render({ container: new Container(), target: wipe, clear: true });
  }

  function resize() {
    renderer.resize(innerWidth, innerHeight);
    wipe.destroy(true);
    wipe = RenderTexture.create({ width: innerWidth, height: innerHeight, resolution });
    wiped.texture = wipe;
    clearWipe();
  }

  // a point of the page, bent: waves run along it and its corners lift
  function bend(u: number, v: number, time: number): [number, number] {
    const curl = still ? 0 : pose.curl;
    const wave = Math.sin(u * 5 + v * 3 - time * 6) * 9 * curl;
    const lift = (u - 0.5) ** 2 * 90 * curl * (0.4 + v);
    const x = (u - 0.5) * PAGE_W * (1 - curl * 0.06 * Math.sin(v * 3 + time * 2)) + Math.sin(v * 6 + time * 4) * 5 * curl;
    const y = (v - 0.5) * PAGE_H + wave - lift;
    return [x, y];
  }

  function shape(strip: Strip, band: number, time: number) {
    const h = BANDS[band]!;
    const buffer = strip.mesh.geometry.getBuffer("aPosition");
    const data = buffer.data as Float32Array;
    const cos = Math.cos(pose.turn), sin = Math.sin(pose.turn);
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const i = (row * COLS + col) * 2;
        const [x, y] = bend(col / (COLS - 1), (strip.top + (row / (ROWS - 1)) * h) / PAGE_H, time);
        data[i] = pose.x + (x * cos - y * sin) * pose.scale;
        data[i + 1] = pose.y + (x * sin + y * cos) * pose.scale;
      }
    }
    buffer.update();
  }

  function flecks(x: number, y: number, amount: number, colors: number[], speed: number, gravity: number) {
    for (let i = 0; i < amount; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.25 + Math.random());
      crumbs.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v - speed * 0.4, 0.5 + Math.random() * 1.1, 0.35 + Math.random() * 1.1, colors[i % colors.length]!, gravity);
    }
  }
  const hex = (color: string) => parseInt(color.slice(1), 16);

  addEventListener("resize", resize);

  // Everything is drawn once while the canvas is hidden, so the shaders and pictures are ready before the first
  // ultimate (building them then held it up for about a third of a second).
  function warm() {
    pose = { x: innerWidth / 2, y: innerHeight / 2, scale: 1, turn: 0, curl: 0.5, alpha: 1 };
    strips.forEach((strip, band) => shape(strip, band, 0));
    for (const pool of [crumbs, letters, leaves]) { pool.spawn(10, 10, 0, 0, 1, 1, 0xffffff); pool.step(0); }
    renderer.render({ container: stamp, target: wipe, clear: false });
    renderer.render(stage);
    for (const pool of [crumbs, letters, leaves]) pool.clear();
    clearWipe();
    pose = { ...pose, alpha: 0 };
    page.visible = false;
    renderer.render(stage);
  }

  function repaint() {
    strips.forEach((strip, band) => {
      paintBand(strip.ctx, theme, band, strip.shown);
      strip.mesh.texture.source.update();
    });
  }

  const made: Layer = {
    theme(next, svg) {
      theme = next;
      repaint();
      if (svg === drawing) return;
      drawing = svg;
      sweeper.texture = Texture.EMPTY;
      void bossPicture(svg).then(image => { if (image && drawing === svg) sweeper.texture = Texture.from(image); });
    },
    begin(reduce) {
      still = reduce;
      view.style.visibility = "";
      clearWipe();
      wiped.alpha = 1;
      crumbs.clear();
      letters.clear();
      leaves.clear();
      sweeper.visible = false;
      page.visible = true;
      strips.forEach(strip => {
        Object.assign(strip, { torn: 0, shown: 0 });
        strip.mesh.visible = true;
        strip.mesh.alpha = 1;
        strip.mesh.position.set(0, 0);
      });
      repaint();
    },
    page(next) { pose = next; },
    write(line, done) {
      const strip = strips[line + 1]!;
      if (strip.torn || strip.shown === done) return;
      strip.shown = done;
      paintBand(strip.ctx, theme, line + 1, done);
      strip.mesh.texture.source.update();
      if (!still && done < 1 && Math.random() < 0.7) {
        const [x, y] = bend(0.18 + done * 0.64, (strip.top + BANDS[line + 1]! * 0.5) / PAGE_H, performance.now() / 1000);
        letters.spawn(pose.x + x * pose.scale, pose.y + y * pose.scale, (Math.random() - 0.5) * 220, -80 - Math.random() * 200, 0.9, 0.35 + Math.random() * 0.4, hex(theme.glow), 260, glyphs[Math.floor(Math.random() * LETTERS)]);
      }
    },
    // the bottom-most line still there comes away along its perforation
    tear(line) {
      const band = BANDS.length - 1 - line;
      const strip = strips[band]!;
      Object.assign(strip, { torn: 1, vx: (line % 2 ? -1 : 1) * (140 + line * 40), vy: -190, spin: (line % 2 ? -1 : 1) * 1.7 });
      const y = pose.y + ((strip.top - PAGE_H / 2) * pose.scale);
      if (still) { strip.mesh.visible = false; return; }
      for (let i = 0; i < 90; i++) crumbs.spawn(pose.x + (Math.random() - 0.5) * PAGE_W * pose.scale, y, (Math.random() - 0.5) * 260, -Math.random() * 220, 0.8, 0.3 + Math.random() * 0.6, i % 3 ? 0xf6e9c4 : 0xffffff);
    },
    burst() {
      if (still) return;
      for (let i = 0; i < (small ? 260 : 700); i++) {
        const x = pose.x + (Math.random() - 0.5) * PAGE_W * pose.scale, y = pose.y + (Math.random() - 0.5) * PAGE_H * pose.scale;
        const dx = x - pose.x, dy = y - pose.y;
        crumbs.spawn(x, y, dx * 4 + (Math.random() - 0.5) * 300, dy * 3 - Math.random() * 380, 0.6 + Math.random() * 1.2, 0.6 + Math.random() * 1.6, [0xfff0b8, hex(theme.glow), 0xffc23c, 0xffffff][i % 4]!);
      }
      for (let i = 0; i < (small ? 60 : 140); i++) {
        letters.spawn(pose.x, pose.y, (Math.random() - 0.5) * 900, -Math.random() * 700 + 100, 0.9 + Math.random(), 0.7 + Math.random() * 1.3, [0xffffff, 0xffe27a, hex(theme.glow)][i % 3]!, 700, glyphs[i % LETTERS]);
      }
    },
    flecks(x, y, amount, colors, speed, gravity) { if (!still) flecks(x, y, amount, colors, speed, gravity); },
    letter(x, y, char, tint) {
      const glyph = glyphs[char.toUpperCase().charCodeAt(0) - 65];
      if (still || !glyph) return;
      letters.spawn(x, y, (Math.random() - 0.5) * 200, -160 - Math.random() * 160, 1.2, 1.1, tint, 300, glyph);
    },
    whirl(x, y, radius, amount) {
      if (still) return;
      for (let i = 0; i < amount; i++) {
        const a = Math.random() * Math.PI * 2, r = radius * (0.5 + Math.random() * 0.6);
        // off along the circle, so together they turn about the point
        leaves.spawn(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, -Math.sin(a) * radius * 1.6, Math.cos(a) * radius, 1 + Math.random(), 0.4 + Math.random() * 0.5, 0xffffff, 0);
      }
    },
    sweeper(x, y, size, turn, shown) {
      sweeper.visible = shown && sweeper.texture !== Texture.EMPTY;
      if (!sweeper.visible) return;
      sweeper.position.set(x, y);
      sweeper.width = sweeper.height = size;
      sweeper.rotation = turn;
    },
    sweep(from, to, top, height) {
      const left = Math.min(from, to), span = Math.abs(to - from);
      if (span < 1) return;
      const width = Math.max(70, height * 0.45);
      const steps = Math.ceil(span / (width * 0.35));
      for (let i = 0; i <= steps; i++) {
        dab.position.set(left + (span * i) / steps - width / 2, top - height * 0.06);
        dab.width = width;
        dab.height = height * 1.12;
        renderer.render({ container: stamp, target: wipe, clear: false });
      }
      swept = true;
    },
    wipeAlpha(alpha) {
      wiped.alpha = alpha;
      if (alpha <= 0) swept = false;
    },
    frame(time, dt) {
      page.visible = pose.alpha > 0.01;
      strips.forEach((strip, band) => {
        if (!page.visible || !strip.mesh.visible) return;
        shape(strip, band, time);
        if (strip.torn && !still) {
          strip.torn += dt;
          strip.vy += 900 * dt;
          const seconds = strip.torn - 1;
          // it flutters away on its own, turning about its middle
          const [cx, cy] = bend(0.5, (strip.top + BANDS[band]! / 2) / PAGE_H, time);
          const px = pose.x + cx * pose.scale, py = pose.y + cy * pose.scale;
          strip.mesh.pivot.set(px, py);
          strip.mesh.position.set(px + strip.vx * seconds, py + strip.vy * seconds * 0.5);
          strip.mesh.rotation = strip.spin * seconds;
          strip.mesh.alpha = Math.max(0, 1 - seconds / 1.1);
          if (seconds > 1.1) strip.mesh.visible = false;
        } else {
          strip.mesh.pivot.set(0, 0);
          strip.mesh.position.set(0, 0);
          strip.mesh.rotation = 0;
          strip.mesh.alpha = pose.alpha;
        }
      });
      crumbs.step(dt);
      letters.step(dt);
      leaves.step(dt);
      Ticker.system.update();
      renderer.render(stage);
      return page.visible || sweeper.visible || swept || crumbs.alive + letters.alive + leaves.alive > 0;
    },
    end() {
      sweeper.visible = false;
      if (swept) clearWipe();
      swept = false;
      crumbs.clear();
      letters.clear();
      leaves.clear();
      view.style.visibility = "hidden";
    },
  };
  warm();
  return made;
}

/** For when the graphics card can't be used: the words, the marks and the chip still say everything. */
export const noLayer: Layer = {
  theme() {}, begin() {}, page() {}, write() {}, tear() {}, burst() {}, flecks() {}, letter() {}, whirl() {}, sweeper() {},
  sweep() {}, wipeAlpha() {}, frame: () => false, end() {},
};
