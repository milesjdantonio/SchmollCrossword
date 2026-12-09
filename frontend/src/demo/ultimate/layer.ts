// The part drawn by PixiJS: the Everbook's page (four strips of mesh that bend, and come away one by one), the screen
// being rubbed to blank paper (new strokes only, kept in a render texture), the boss as a giant eraser, and thousands
// of crumbs and letters. It draws only when told to (the demo's clock), so PixiJS runs no loop of its own.
// "pixi.js/unsafe-eval" is what lets PixiJS work under the site's security policy, which forbids eval.
import "pixi.js/unsafe-eval";
import { Container, MeshPlane, Particle, ParticleContainer, Rectangle, RenderTexture, Sprite, Texture, Ticker, WebGLRenderer } from "pixi.js";
import { type Layer, LINES, type PagePose } from "./conductor";

const PAGE_W = 340;
const BANDS = [86, 62, 62, 70];             // the heading, then one strip for each line
const PAGE_H = BANDS.reduce((a, b) => a + b, 0);
const COLS = 18, ROWS = 5;
const CRUMB_COLORS = [0xf4a3b4, 0xe9859c, 0xf7c6d0, 0xb9b3ad, 0x8d8791, 0xffffff];

function canvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return [c, c.getContext("2d")!];
}

const noise = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };

// one strip of the page: old paper, ruled, ragged at the sides; the first and last are torn at their outer edge
function paintBand(ctx: CanvasRenderingContext2D, band: number, written: number) {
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
    ctx.fillStyle = "#33263c";
    ctx.font = "700 30px Caveat, cursive";
    ctx.fillText("Page the First", w / 2, 70);
  } else {
    // a perforation to tear along
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(90,60,30,.35)";
    ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(w, 1); ctx.stroke();
    ctx.setLineDash([]);
    const text = LINES[band - 1]!;
    ctx.font = "700 31px Caveat, cursive";
    ctx.textAlign = "left";
    const width = ctx.measureText(text).width, x = (w - width) / 2, y = h * 0.62;
    ctx.fillStyle = "rgba(60,40,60,.12)";
    ctx.fillText(text, x, y);                       // the words to come, barely there
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 4, 0, (width + 8) * written, h);
    ctx.clip();
    ctx.shadowColor = "#e2456c";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#2a1530";
    ctx.fillText(text, x, y);
    ctx.restore();
    if (written > 0 && written < 1) {               // the nib
      const nib = x + width * written;
      const glow = ctx.createRadialGradient(nib, y - 8, 0, nib, y - 8, 20);
      glow.addColorStop(0, "rgba(255,255,255,.95)");
      glow.addColorStop(0.4, "rgba(255,110,150,.7)");
      glow.addColorStop(1, "rgba(255,110,150,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(nib - 20, y - 28, 40, 40);
    }
  }
  ctx.restore();
}

// blank paper with ragged edges, stamped along the eraser's path
function paintDab(): HTMLCanvasElement {
  const [c, ctx] = canvas(128, 256);
  for (let y = 0; y < 256; y += 2) {
    const edge = Math.min(y, 255 - y) / 14;
    const soft = Math.min(1, Math.max(0, edge + noise(y) * 0.8 - 0.4));
    ctx.fillStyle = `rgba(250,247,238,${soft})`;
    const left = 8 + noise(y * 3) * 26;
    ctx.fillRect(left, y, 128 - left - 8 - noise(y * 5) * 26, 2);
  }
  ctx.fillStyle = "rgba(150,140,150,.16)";              // the grey smears rubbing leaves
  for (let i = 0; i < 26; i++) ctx.fillRect(20 + noise(i) * 70, 14 + noise(i * 7) * 226, 12 + noise(i * 2) * 30, 1.5);
  return c;
}

function paintEraser(): HTMLCanvasElement {
  const [c, ctx] = canvas(240, 240);
  ctx.fillStyle = "#f4879c";
  ctx.strokeStyle = "#3a2430";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(40, 30, 160, 180, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4f7fd0";
  ctx.fillRect(44, 80, 152, 60);
  return c;
}

/** The boss's own drawing as a picture; a plain eraser if the browser won't read it. */
function bossPicture(svg: string): Promise<HTMLImageElement | HTMLCanvasElement> {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(paintEraser());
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

/**
 * PixiJS keeps a frame loop of its own for housekeeping (clearing out unused textures), which asks for frames for as
 * long as the page is open. Here it never starts; the demo moves it along with each frame it draws itself.
 */
export function quietPixi() {
  for (const ticker of [Ticker.system, Ticker.shared]) {
    ticker.autoStart = false;
    ticker.stop();
  }
}

export async function createLayer(parent: HTMLElement, bossSvg: string): Promise<Layer & { destroy(): void; warm(): void }> {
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
    paintBand(ctx, band, 0);
    const mesh = new MeshPlane({ texture: Texture.from(c), verticesX: COLS, verticesY: ROWS });
    mesh.autoResize = false;
    page.addChild(mesh);
    return { mesh, ctx, top: BANDS.slice(0, band).reduce((a, b) => a + b, 0), torn: 0, vx: 0, vy: 0, spin: 0, shown: 0 };
  });
  stage.addChild(page);

  const eraser = new Sprite(Texture.from(await bossPicture(bossSvg)));
  eraser.anchor.set(0.5, 0.55);
  eraser.visible = false;
  stage.addChild(eraser);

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
  const glyphs = Array.from({ length: 26 }, (_, i) => new Texture({ source: abcSource, frame: new Rectangle(i * 40, 0, 40, 44) }));
  const letters = new Pool(small ? 160 : 420, glyphs[0]!);
  stage.addChild(letters.container);

  let still = false;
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

  function burstCrumbs(x: number, y: number, amount: number, speed: number) {
    for (let i = 0; i < amount; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.25 + Math.random());
      crumbs.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v - speed * 0.4, 0.5 + Math.random() * 1.1, 0.35 + Math.random() * 1.1, CRUMB_COLORS[i % CRUMB_COLORS.length]!);
    }
  }

  addEventListener("resize", resize);

  return {
    begin(reduce) {
      still = reduce;
      view.style.visibility = "";
      clearWipe();
      wiped.alpha = 1;
      crumbs.clear();
      letters.clear();
      eraser.visible = false;
      page.visible = true;
      strips.forEach((strip, band) => {
        Object.assign(strip, { torn: 0, shown: 0 });
        strip.mesh.visible = true;
        strip.mesh.alpha = 1;
        strip.mesh.position.set(0, 0);
        paintBand(strip.ctx, band, 0);
        strip.mesh.texture.source.update();
      });
    },
    page(next) { pose = next; },
    write(line, done) {
      const strip = strips[line + 1]!;
      if (strip.torn || strip.shown === done) return;
      strip.shown = done;
      paintBand(strip.ctx, line + 1, done);
      strip.mesh.texture.source.update();
      if (!still && done < 1 && Math.random() < 0.7) {
        const [x, y] = bend(0.18 + done * 0.64, (strip.top + BANDS[line + 1]! * 0.5) / PAGE_H, performance.now() / 1000);
        letters.spawn(pose.x + x * pose.scale, pose.y + y * pose.scale, (Math.random() - 0.5) * 220, -80 - Math.random() * 200, 0.9, 0.35 + Math.random() * 0.4, 0xffd0dc, 260, glyphs[Math.floor(Math.random() * 26)]);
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
        crumbs.spawn(x, y, dx * 4 + (Math.random() - 0.5) * 300, dy * 3 - Math.random() * 380, 0.6 + Math.random() * 1.2, 0.6 + Math.random() * 1.6, [0xfff0b8, 0xff6f93, 0xffc23c, 0xffffff][i % 4]!);
      }
      for (let i = 0; i < (small ? 60 : 140); i++) {
        letters.spawn(pose.x, pose.y, (Math.random() - 0.5) * 900, -Math.random() * 700 + 100, 0.9 + Math.random(), 0.7 + Math.random() * 1.3, [0xffffff, 0xffe27a, 0xff9db6][i % 3]!, 700, glyphs[i % 26]);
      }
    },
    eraser(x, y, size, turn, shown) {
      eraser.visible = shown;
      if (!shown) return;
      eraser.position.set(x, y);
      eraser.width = eraser.height = size;
      eraser.rotation = turn;
    },
    rub(from, to, top, height) {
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
    },
    crumbs(x, y, amount) { if (!still) burstCrumbs(x, y, amount, 240); },
    letter(x, y, char) {
      const glyph = glyphs[char.toUpperCase().charCodeAt(0) - 65];
      if (still || !glyph) return;
      letters.spawn(x, y, (Math.random() - 0.5) * 260, -360 - Math.random() * 180, 1.3, 1.5, 0xffe27a, 900, glyph);
    },
    wipeAlpha(alpha) { wiped.alpha = alpha; },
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
      Ticker.system.update();
      renderer.render(stage);
    },
    end() {
      eraser.visible = false;
      crumbs.clear();
      letters.clear();
      view.style.visibility = "hidden";
    },
    // Draws everything once while the canvas is hidden, so the shaders and pictures are ready before the first click
    // (building them then held the first run up for about a third of a second).
    warm() {
      pose = { x: innerWidth / 2, y: innerHeight / 2, scale: 1, turn: 0, curl: 0.5, alpha: 1 };
      strips.forEach((strip, band) => shape(strip, band, 0));
      page.visible = true;
      eraser.visible = true;
      eraser.position.set(innerWidth / 2, innerHeight / 2);
      eraser.width = eraser.height = 200;
      for (const pool of [crumbs, letters]) { pool.spawn(10, 10, 0, 0, 1, 1, 0xffffff); pool.step(0); }
      dab.position.set(0, 0);
      renderer.render({ container: stamp, target: wipe, clear: false });
      renderer.render(stage);
      eraser.visible = false;
      page.visible = false;
      crumbs.clear();
      letters.clear();
      clearWipe();
      renderer.render(stage);
    },
    destroy() {
      removeEventListener("resize", resize);
      wipe.destroy(true);
      renderer.destroy(true);
    },
  };
}

/** For when the graphics card can't be used: the demo still runs, with the page, board and words only. */
export const noLayer: Layer = {
  begin() {}, page() {}, write() {}, tear() {}, burst() {}, eraser() {}, rub() {}, crumbs() {}, letter() {}, wipeAlpha() {}, frame() {}, end() {},
};
