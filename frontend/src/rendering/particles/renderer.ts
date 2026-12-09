// The game's particles drawn by PixiJS (WebGL) instead of the 2D canvas. FX in web/js/fx.js still makes and moves
// them and decides when a frame is drawn (the shared animation clock), so PixiJS runs no loop of its own.
//
// Its own file in the build, downloaded only when switched on. "pixi.js/unsafe-eval" is what lets PixiJS work under
// the site's security policy, which forbids eval (despite the name, it replaces PixiJS's use of it).
import "pixi.js/unsafe-eval";
import { Container, Sprite, Texture, Ticker, WebGLRenderer } from "pixi.js";
import { compose, type Particle, type Quad } from "./compose";
import { pictureSource } from "./pictures";
import { quietPixi } from "./quiet";

const MAX_TEXTURES = 600;

export interface ParticleRenderer {
  /** Draws a frame. False if it couldn't, and the caller should draw the particles itself. */
  draw(particles: Particle[], width: number, height: number, resolution: number): boolean;
  /** Nothing left to show. */
  clear(): void;
}

export async function createRenderer(after: Element): Promise<ParticleRenderer> {
  quietPixi();                    // or PixiJS asks for frames for ever, whether or not anything is on screen
  const gl = new WebGLRenderer();
  await gl.init({ backgroundAlpha: 0, antialias: false, autoDensity: false, width: 1, height: 1 });
  const canvas = gl.canvas as HTMLCanvasElement;
  canvas.className = "fx-layer";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.visibility = "hidden";
  // straight after the 2D effects canvas, so particles stay above effects as before
  after.after(canvas);

  let lost = false;
  canvas.addEventListener("webglcontextlost", () => { lost = true; canvas.style.visibility = "hidden"; });
  canvas.addEventListener("webglcontextrestored", () => { lost = false; });

  const stage = new Container();
  // sprites are kept and reused, in drawing order, from one frame to the next
  const pool: Sprite[] = [];
  const textures = new Map<string, Texture>();
  let used = 0, size = "";

  const texture = (quad: Quad): Texture => {
    const { key, paint } = pictureSource(quad.picture);
    let found = textures.get(key);
    if (!found) {
      found = Texture.from(paint(), true);
      textures.set(key, found);
    }
    return found;
  };

  const emit = (quad: Quad) => {
    let sprite = pool[used];
    if (!sprite) {
      sprite = new Sprite();
      sprite.anchor.set(0.5);
      pool.push(sprite);
      stage.addChild(sprite);
    }
    used++;
    sprite.texture = texture(quad);
    sprite.visible = true;
    sprite.position.set(quad.x, quad.y);
    sprite.setSize(quad.w, quad.h);
    sprite.rotation = quad.rot;
    sprite.alpha = quad.alpha;
    sprite.tint = quad.tint ?? 0xffffff;
    sprite.blendMode = quad.add ? "add" : "normal";
  };

  return {
    draw(particles, width, height, resolution) {
      if (lost) return false;
      const now = `${width}x${height}@${resolution}`;
      if (now !== size) {
        size = now;
        gl.resize(width, height, resolution);
      }
      // too many colours collected: start the pictures again
      if (textures.size > MAX_TEXTURES) {
        for (const sprite of pool) sprite.texture = Texture.EMPTY;
        for (const t of textures.values()) t.destroy(true);
        textures.clear();
      }
      used = 0;
      for (const particle of particles) compose(particle, emit);
      for (let i = used; i < pool.length; i++) pool[i]!.visible = false;
      canvas.style.visibility = "";
      Ticker.system.update();     // PixiJS's housekeeping, only while there is something to draw
      gl.render(stage);
      return true;
    },
    clear() {
      if (canvas.style.visibility === "hidden") return;
      canvas.style.visibility = "hidden";
    },
  };
}
