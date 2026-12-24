// Plays a cutscene's SVG on the graphics chip. The scene is drawn once as pictures (each still piece between two moving
// parts is one picture, only as large as the scene ever shows it), and after that PixiJS only moves the pictures: the
// browser doesn't paint the drawing again on every frame.
//
// The scene's code doesn't know: it writes transform, opacity and so on to what it thinks are the SVG's elements, and
// for the parts that move those are Actors here. First the scene is run through once without being shown (`rehearse`), to
// learn how large each piece gets, which part of it is ever on screen, and which lines change their shape: those are
// drawn as lines (LiveLines).
import "pixi.js/unsafe-eval";
import { ColorMatrixFilter, Container, Graphics, GraphicsPath, ImageSource, Matrix, Rectangle, Sprite, Texture, WebGLRenderer } from "pixi.js";
import { quietPixi } from "../ultimate/quiet";
import { type Box, boxOf, invert, join, type M, meet, mul, ONE, parse, scaleOf } from "./matrix";
import { pack } from "./pack";

const NS = "http://www.w3.org/2000/svg";
const MOVES = "[data-k],[data-par],[data-amb],.bz-float,.bz-eyes,.bz-sway,.bz-glow";
const SHAPES = "path,circle,ellipse,rect,line,polyline,polygon";
// what a group passes on to the shapes in it
const HANDED = ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset", "fill-rule", "fill-opacity",
  "stroke-opacity", "font-family", "font-size", "font-weight", "text-anchor", "letter-spacing"];
const TILE = 1000, PAGE = 2048;
/** The most pixels one scene's pictures may take (about 4 bytes each, and a third more for their smaller copies). */
const MOST = 48e6;

type Attrs = Record<string, string>;

/** The colours CSS's saturate() and then brightness() make, as PixiJS takes them. */
export function tone(s: number, b: number): ColorMatrixFilter["matrix"] {
  return [
    (0.213 + 0.787 * s) * b, (0.715 - 0.715 * s) * b, (0.072 - 0.072 * s) * b, 0, 0,
    (0.213 - 0.213 * s) * b, (0.715 + 0.285 * s) * b, (0.072 - 0.072 * s) * b, 0, 0,
    (0.213 - 0.213 * s) * b, (0.715 - 0.715 * s) * b, (0.072 + 0.928 * s) * b, 0, 0,
    0, 0, 0, 1, 0,
  ];
}

/** Stands in for one moving SVG element. */
class Actor {
  readonly box = new Container();
  private own: M = ONE;
  private css: M | null = null;
  private alpha = 1;
  private fades = 1;
  private shown = true;
  lines: LiveLines | null = null;
  private colour: ColorMatrixFilter | null = null;
  changes: Attrs = {};
  /** A plain rectangle whose colour changes (the scene's tint). */
  plain: Sprite | null = null;
  readonly style: Record<string, string>;

  constructor(readonly el: SVGElement, private readonly origin: readonly [number, number]) {
    this.reset();
    // (the scenes write n.style.opacity and so on)
    this.style = new Proxy({} as Record<string, string>, {
      set: (_, name, value) => { this.styled(String(name), String(value)); return true; },
      get: () => "",
    });
  }

  /** As it stands in the drawing, before anything has moved it. */
  reset() {
    const el = this.el;
    this.own = parse(el.getAttribute("transform") ?? "");
    this.css = null;
    this.alpha = parseFloat(el.style.opacity || el.getAttribute("opacity") || "1");
    this.fades = 1;
    this.shown = (el.style.visibility || el.getAttribute("visibility")) !== "hidden";
    this.changes = {};
    if (this.lines) this.lines.stale = true;
    if (this.plain) this.plain.tint = el.getAttribute("fill") ?? "#000";
    if (el.style.filter) this.filter(el.style.filter);
    this.place();
    this.show();
  }

  get matrix(): M { return this.css ? mul(this.own, this.css) : this.own; }
  get seen(): number { return this.shown ? this.alpha * this.fades : 0; }

  setAttribute(name: string, value: string) {
    if (name === "transform") { this.own = parse(value); this.place(); }
    else if (name === "opacity") { this.alpha = Number(value); this.show(); }
    else if (name === "fill" && this.plain) this.plain.tint = value;
    else this.change(name, value);
  }

  private styled(name: string, value: string) {
    switch (name) {
      case "opacity": this.alpha = Number(value); this.show(); break;
      case "visibility": this.shown = value !== "hidden"; this.show(); break;
      case "fillOpacity": case "strokeOpacity": this.fades = Number(value); this.show(); break;
      case "filter": this.filter(value); break;
      case "transform": {
        const [x, y] = this.origin;
        this.css = value ? mul(mul([1, 0, 0, 1, x, y], parse(value)), [1, 0, 0, 1, -x, -y]) : null;
        this.place();
        break;
      }
      default: this.change(name.replace(/[A-Z]/g, c => "-" + c.toLowerCase()), value);
    }
  }

  private change(name: string, value: string) {
    if (this.changes[name] === value) return;
    this.changes[name] = value;
    if (this.lines) this.lines.stale = true;
  }

  private filter(value: string) {
    const amount = (name: string) => parseFloat(new RegExp(name + "\\(([\\d.]+)").exec(value)?.[1] ?? "1");
    if (!this.colour) { this.colour = new ColorMatrixFilter(); this.box.filters = [this.colour]; }
    this.colour.matrix = tone(amount("saturate"), amount("brightness"));
  }

  private place() {
    const [a, b, c, d, e, f] = this.matrix;
    PLACE.set(a, b, c, d, e, f);
    this.box.setFromMatrix(PLACE);
  }
  private show() {
    const a = Math.max(0, Math.min(1, this.alpha * this.fades));
    this.box.alpha = a;
    this.box.visible = this.shown && a > 0.002;
  }
}
const PLACE = new Matrix();

const num = (v: string | null | undefined, or = 0) => { const n = parseFloat(v ?? ""); return Number.isFinite(n) ? n : or; };

/** Lines that change their shape, their dashes or their width while the scene plays. */
class LiveLines {
  stale = true;
  readonly art = new Graphics();
  private points = new Map<string, { at: [number, number][]; length: number }>();
  private readonly parts: { el: SVGGeometryElement; own: M; look: CSSStyleDeclaration }[];

  constructor(private readonly actor: Actor) {
    const el = actor.el, shapes = el.matches(SHAPES) ? [el] : [...el.querySelectorAll<SVGElement>(SHAPES)];
    this.parts = shapes.map(s => {
      let own = ONE;
      for (let at: Element | null = s; at && at !== el; at = at.parentElement) own = mul(parse(at.getAttribute("transform") ?? ""), own);
      return { el: s as SVGGeometryElement, own, look: getComputedStyle(s) };
    });
    // (the values are read now: the drawing itself is taken away once the scene plays)
    for (const p of this.parts) {
      const kept: Attrs = {};
      for (const name of [...HANDED, "opacity"]) kept[name] = p.look.getPropertyValue(name);
      if (p.el === el) kept.opacity = "1";               // (its own is the Actor's)
      p.look = { getPropertyValue: (n: string) => kept[n] ?? "" } as CSSStyleDeclaration;
    }
  }

  /** The shape's outline as points close together, for cutting into dashes. */
  private outline(d: string, el: SVGGeometryElement) {
    let found = this.points.get(d);
    if (!found) {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      const length = path.getTotalLength(), steps = Math.max(2, Math.min(240, Math.ceil(length / 6)));
      found = { length, at: Array.from({ length: steps + 1 }, (_, i) => { const p = path.getPointAtLength(length * i / steps); return [p.x, p.y]; }) };
      if (this.points.size > 8) this.points.clear();
      this.points.set(d, found);
    }
    void el;
    return found;
  }

  draw() {
    if (!this.stale) return;
    this.stale = false;
    const g = this.art, now = this.actor.changes;
    g.clear();
    for (const { el, own, look } of this.parts) {
      const value = (name: string) => now[name] ?? el.getAttribute(name) ?? "", styled = (name: string) => now[name] ?? look.getPropertyValue(name);
      const colour = styled("stroke"), width = num(styled("stroke-width"), 1) * scaleOf(own);
      const stroke = {
        color: solid(colour, el), width, alpha: num(look.getPropertyValue("opacity"), 1) * num(styled("stroke-opacity"), 1),
        cap: styled("stroke-linecap") as "round" | "butt" | "square", join: styled("stroke-linejoin") === "round" ? "round" as const : "miter" as const,
      };
      if (colour === "none" || width <= 0) continue;
      if (own !== ONE) g.setTransform(own[0], own[1], own[2], own[3], own[4], own[5]); else g.resetTransform();
      const dashes = styled("stroke-dasharray").split(/[\s,]+/).map(parseFloat).filter(n => n >= 0);
      if (el.tagName === "circle" || el.tagName === "ellipse") {
        const cx = num(value("cx")), cy = num(value("cy")), rx = num(value(el.tagName === "circle" ? "r" : "rx")), ry = el.tagName === "circle" ? rx : num(value("ry"));
        if (rx <= 0 || ry <= 0) continue;
        if (!dashes.length) { g.ellipse(cx, cy, rx, ry).stroke(stroke); continue; }
        this.dashed(g, `M${cx + rx} ${cy}A${rx} ${ry} 0 0 1 ${cx - rx} ${cy}A${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`, el, dashes, num(styled("stroke-dashoffset")), stroke);
      } else {
        const d = value("d");
        if (!d) continue;
        if (dashes.length) this.dashed(g, d, el, dashes, num(styled("stroke-dashoffset")), stroke);
        else g.path(new GraphicsPath(d)).stroke(stroke);
      }
    }
  }

  private dashed(g: Graphics, d: string, el: SVGGeometryElement, dashes: number[], offset: number, stroke: Parameters<Graphics["stroke"]>[0]) {
    const { at, length } = this.outline(d, el);
    if (!length) return;
    const said = num(el.getAttribute("pathLength")), unit = said ? length / said : 1;
    const list = (dashes.length % 2 ? [...dashes, ...dashes] : dashes).map(n => n * unit), round = list.reduce((a, b) => a + b, 0);
    if (round <= 0) return;
    let from = -((((offset * unit) % round) + round) % round), some = false;
    const point = (s: number): [number, number] => {
      const k = Math.max(0, Math.min(1, s / length)) * (at.length - 1), i = Math.min(at.length - 2, Math.floor(k)), p = at[i]!, q = at[i + 1]!, u = k - i;
      return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
    };
    const step = length / (at.length - 1);
    for (let i = 0; from < length; i = (i + 1) % list.length) {
      const to = from + list[i]!;
      if (i % 2 === 0 && to > 0.01 && to > from) {
        const a = Math.max(0, from), b = Math.min(length, to);
        if (b - a > 0.05) {
          g.moveTo(...point(a));
          for (let n = Math.floor(a / step) + 1; n * step < b; n++) g.lineTo(...at[n]!);
          g.lineTo(...point(b));
          some = true;
        }
      }
      from = to;
    }
    if (some) g.stroke(stroke);
  }
}

/** A colour PixiJS can use: a gradient's middle colour stands in for it on a line. */
function solid(paint: string, el: Element): string {
  const id = /url\(["']?#([^"')]+)/.exec(paint)?.[1];
  if (!id) return paint || "#fff";
  const stops = [...(el.ownerDocument.getElementById(id)?.querySelectorAll("stop") ?? [])];
  return stops[stops.length >> 1]?.getAttribute("stop-color") ?? "#fff";
}

/** A still piece: neighbours in the drawing with nothing moving among them. */
interface Piece { actor: Actor; at: number; code: string; box: Box; seen: Box | null; scale: number; soft: boolean; holder: Container; sprites: Sprite[] }

export interface Stage {
  readonly canvas: HTMLCanvasElement;
  /** What the scene should write to instead of this element. */
  on(el: Element): Element;
  /** Run the scene through unseen, then draw its pictures. show: puts the scene at one moment. */
  rehearse(show: (t: number) => void, length: number): Promise<void>;
  draw(): void;
  resize(): void;
  readonly info: { pieces: number; megapixels: number; ms: number; steps: string };
  readonly lost: boolean;
  end(): void;
}

let renderer: Promise<WebGLRenderer> | null = null;
function theRenderer() {
  renderer ??= (async () => {
    const canvas = document.createElement("canvas");
    // (not on a graphics driver that only pretends, in software: the SVG is faster there)
    const context = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, stencil: true, antialias: devicePixelRatio < 1.5, failIfMajorPerformanceCaveat: true, powerPreference: "high-performance" });
    if (!context) throw new Error("no graphics chip to draw with");
    quietPixi();
    const made = new WebGLRenderer();
    await made.init({ canvas, context, backgroundAlpha: 0, resolution: 1, width: 8, height: 8, preference: "webgl" } as Parameters<WebGLRenderer["init"]>[0]);
    return made;
  })().catch(err => { renderer = null; throw err; });
  return renderer;
}

/** Ready the graphics chip before a scene is wanted. */
export const warm = (): Promise<unknown> => theRenderer();

/** Lets the page draw a frame between two pieces of work. */
const breather = () => new Promise<void>(done => { const ch = new MessageChannel(); ch.port1.onmessage = () => { ch.port1.close(); done(); }; requestAnimationFrame(() => ch.port2.postMessage(0)); setTimeout(() => ch.port2.postMessage(0), 100); });

/**
 * @param sharp pixels drawn for each of the screen's, at the most 2 to a CSS pixel (a little under 1 looks the same and costs less)
 */
export async function createStage(svg: SVGSVGElement, W: number, H: number, sharp: number): Promise<Stage> {
  const started = performance.now(), pixi = await theRenderer();
  const canvas = pixi.canvas as HTMLCanvasElement;
  canvas.className = "tv-gl";
  canvas.setAttribute("aria-hidden", "true");
  const root = new Container(), actors = new Map<Element, Actor>(), pieces: Piece[] = [], live: LiveLines[] = [];
  const top = new Actor(svg as unknown as SVGElement, [0, 0]);
  root.addChild(top.box);
  const parents = new Map<Actor, Actor>(), textures: Texture[] = [], sources: ImageSource[] = [];
  const room = svg.parentElement!;          // (the page's scroll bar takes some of the window's width)
  let view: M = ONE, wide = 1, tall = 1;

  const originOf = (el: SVGElement): readonly [number, number] => {
    if (!/\bbz-(sway|eyes|float)\b/.test(el.getAttribute("class") ?? "")) return [0, 0];
    const look = getComputedStyle(el), [x = 0, y = 0] = look.transformOrigin.split(" ").map(parseFloat);
    if (look.transformBox !== "fill-box") return [x, y];
    const b = (el as SVGGraphicsElement).getBBox();
    return [b.x + x, b.y + y];
  };
  // the look a piece had from the groups round it
  const handed = (el: Element) => {
    const out: Attrs = {};
    for (let at: Element | null = el; at && at !== svg.parentElement; at = at.parentElement) for (const name of HANDED) {
      const v = (at as SVGElement).style?.getPropertyValue(name) || at.getAttribute(name);
      if (v && !(name in out)) out[name] = v;
    }
    return Object.entries(out).map(([k, v]) => `${k}="${v.replace(/"/g, "'")}"`).join(" ");
  };
  function piece(actor: Actor, run: SVGElement[], self: boolean) {
    let box: Box | null = null;
    for (const el of run) {
      const b = (el as SVGGraphicsElement).getBBox();
      const widest = Math.max(0, ...[el, ...el.querySelectorAll<SVGElement>("[stroke-width],[stroke]")].map(n => num(n.getAttribute("stroke-width"), n.hasAttribute("stroke") ? 1 : 0)), num(getComputedStyle(el).strokeWidth));
      const pad = widest * 0.75 + (/filter/.test(el.outerHTML) ? 40 : 3);
      if (!b.width && !b.height && !widest) continue;
      const local = { x0: b.x - pad, y0: b.y - pad, x1: b.x + b.width + pad, y1: b.y + b.height + pad };
      box = join(box, self ? local : boxOf(parse(el.getAttribute("transform") ?? ""), local));
    }
    if (!box) return;
    let code: string;
    if (self) {
      const copy = run[0]!.cloneNode(true) as SVGElement;
      for (const name of ["transform", "opacity", "visibility"]) copy.removeAttribute(name);
      for (const name of ["opacity", "visibility", "transform", "filter"]) copy.style.removeProperty(name);
      code = copy.outerHTML;
    } else code = run.map(el => el.outerHTML).join("");
    const holder = new Container();
    actor.box.addChild(holder);
    // a large plain wash of colour can be a small picture: nothing in it has an edge
    const only = run.length === 1 ? run[0]! : null;
    const soft = !!only && only.matches("rect,circle") && !only.getAttribute("stroke") && box.x1 - box.x0 > (only.matches("circle") ? 160 : W * 0.95) && (only.matches("rect") || /url/.test(only.getAttribute("fill") ?? ""));
    pieces.push({ actor, at: pieces.length, code: `<g ${handed(run[0]!.parentElement!)}>${code}</g>`, box, seen: null, scale: 0, soft, holder, sprites: [] });
  }
  function clip(el: SVGElement, actor: Actor) {
    const id = /#([^"')]+)/.exec(el.getAttribute("clip-path") ?? "")?.[1], shape = id && document.getElementById(id)?.firstElementChild;
    if (!shape) return;
    const g = new Graphics(), v = (n: string) => num(shape.getAttribute(n));
    if (shape.matches("rect")) g.rect(v("x"), v("y"), v("width"), v("height"));
    else if (shape.matches("circle")) g.circle(v("cx"), v("cy"), v("r"));
    else g.path(new GraphicsPath(shape.getAttribute("d") ?? ""));
    g.fill(0xffffff);
    actor.box.addChild(g);
    actor.box.mask = g;
  }
  function walk(el: SVGElement, actor: Actor) {
    let run: SVGElement[] = [];
    const flush = () => { if (run.length) piece(actor, run, false); run = []; };
    for (const child of [...el.children] as SVGElement[]) {
      if (child.matches("defs,clipPath,linearGradient,radialGradient,filter,title,style")) continue;
      const moves = child.matches(MOVES);
      if (!moves && !child.querySelector(MOVES)) { run.push(child); continue; }
      flush();
      const next = new Actor(child, originOf(child));
      actors.set(child, next); parents.set(next, actor);
      actor.box.addChild(next.box);
      if (child.getAttribute("clip-path")) clip(child, next);
      if (child.matches("g")) walk(child, next);
      else if (child.dataset.k === "tint") {
        const s = new Sprite(Texture.WHITE);
        s.position.set(-W, -H); s.width = W * 3; s.height = H * 3; s.tint = child.getAttribute("fill") ?? "#000";
        next.plain = s; next.box.addChild(s);
      } else piece(next, [child], true);
    }
    flush();
  }
  walk(svg as unknown as SVGElement, top);

  function frameSize() {
    const d = Math.min(2, devicePixelRatio || 1) * sharp;
    wide = Math.max(1, Math.round(room.clientWidth * d)); tall = Math.max(1, Math.round(room.clientHeight * d));
    const s = Math.max(wide / W, tall / H);
    view = [s, 0, 0, s, (wide - W * s) / 2, (tall - H * s) / 2];
    pixi.resize(wide, tall);
    root.setFromMatrix(new Matrix(...view));
  }
  frameSize();

  // where everything is at this moment: grows what each piece must show, and how sharp it must be
  function look() {
    const edge = 50, screen: Box = { x0: -edge, y0: -edge, x1: wide + edge, y1: tall + edge }, known = new Map<Actor, { m: M; a: number }>();
    const place = (a: Actor): { m: M; a: number } => {
      let k = known.get(a);
      if (!k) {
        const up = parents.get(a), p = up ? place(up) : { m: view, a: 1 };
        known.set(a, k = { m: mul(p.m, a.matrix), a: p.a * a.seen });
      }
      return k;
    };
    for (const p of pieces) {
      const { m, a } = place(p.actor);
      if (a <= 0.002) continue;
      const back = invert(m), shown = back && meet(p.box, boxOf(back, screen));
      if (!shown || !meet(boxOf(m, p.box), screen)) continue;
      p.seen = join(p.seen, shown);
      p.scale = Math.max(p.scale, scaleOf(m));
    }
  }

  const info = { pieces: 0, megapixels: 0, ms: 0, steps: "" };
  let marked = started;
  const mark = (name: string) => { const now = performance.now(); info.steps += `${name} ${Math.round(now - marked)} `; marked = now; };
  async function paint() {
    const shown = pieces.filter(p => p.seen && !p.actor.lines);
    const area = shown.reduce((n, p) => n + (p.seen!.x1 - p.seen!.x0) * (p.seen!.y1 - p.seen!.y0) * (p.soft ? 0.09 : 1) * p.scale * p.scale, 0);
    const shrink = Math.min(1, Math.sqrt(MOST / Math.max(1, area)));
    const tiles: { p: Piece; x: number; y: number; w: number; h: number; s: number; pw: number; ph: number }[] = [];
    for (const p of shown) {
      const s = p.scale * shrink * (p.soft ? 0.3 : 1), { x0, y0, x1, y1 } = p.seen!, step = TILE / s;
      for (let x = x0; x < x1; x += step) for (let y = y0; y < y1; y += step) {
        const w = Math.min(step, x1 - x), h = Math.min(step, y1 - y);
        tiles.push({ p, x, y, w, h, s, pw: Math.max(1, Math.ceil(w * s)), ph: Math.max(1, Math.ceil(h * s)) });
      }
    }
    const most = Math.min(PAGE, pixi.gl.getParameter(pixi.gl.MAX_TEXTURE_SIZE) as number), { spots, pages } = pack(tiles.map(t => ({ w: t.pw + 2, h: t.ph + 2 })), most);
    const own = svg.querySelector("defs")?.innerHTML ?? "";
    const drawn: HTMLCanvasElement[] = [];
    const made: ImageSource[] = [];
    for (const [n, page] of pages.entries()) {
      let body = "";
      tiles.forEach((t, i) => {
        const spot = spots[i]!;
        // (one pixel more on each side, so neighbours meet without a seam)
        if (spot.page === n) body += `<svg x="${spot.x}" y="${spot.y}" width="${t.pw + 2}" height="${t.ph + 2}" viewBox="${t.x - 1 / t.s} ${t.y - 1 / t.s} ${(t.pw + 2) / t.s} ${(t.ph + 2) / t.s}" overflow="hidden">${t.p.code}</svg>`;
      });
      const seen = new Set<string>();
      let more = "";
      for (const [, id] of body.matchAll(/url\(["']?(?:&quot;)?#([\w-]+)/g)) if (!seen.has(id!) && !own.includes(`id="${id}"`) && !body.includes(`id="${id}"`)) { seen.add(id!); more += document.getElementById(id!)?.outerHTML ?? ""; }
      const url = URL.createObjectURL(new Blob([`<svg xmlns="${NS}" width="${page.w}" height="${page.h}"><defs>${own}${more}</defs>${body}</svg>`], { type: "image/svg+xml" }));
      try {
        const im = new Image();
        im.src = url;
        await im.decode();
        const sheet = document.createElement("canvas");
        sheet.width = page.w; sheet.height = page.h;
        sheet.getContext("2d")!.drawImage(im, 0, 0);
        const source = new ImageSource({ resource: sheet, alphaMode: "premultiply-alpha-on-upload", autoGenerateMipmaps: true, scaleMode: "linear" });
        pixi.texture.initSource(source);
        made.push(source); drawn.push(sheet);
      } finally { URL.revokeObjectURL(url); }
      await breather();
    }
    mark("drawn");
    clear();
    sources.push(...made);
    info.megapixels = drawn.reduce((n, s) => n + s.width * s.height, 0) / 1e6;
    tiles.forEach((t, i) => {
      const spot = spots[i]!, texture = new Texture({ source: sources[spot.page]!, frame: new Rectangle(spot.x + 1, spot.y + 1, t.pw, t.ph) });
      const s = new Sprite(texture);
      s.position.set(t.x, t.y); s.scale.set(1 / t.s);
      textures.push(texture); t.p.sprites.push(s);
      t.p.holder.addChild(s);
    });
    info.pieces = tiles.length;
    info.megapixels = Math.round(info.megapixels * 10) / 10;
    // (the pictures hold everything now)
    for (const sheet of drawn) sheet.width = sheet.height = 0;
  }
  function clear() {
    for (const p of pieces) { for (const s of p.sprites) s.destroy(); p.sprites = []; }
    for (const t of textures.splice(0)) t.destroy(false);
    for (const s of sources.splice(0)) s.destroy();
    info.megapixels = 0;
  }

  return {
    canvas, info,
    on: el => (actors.get(el) as unknown as Element | undefined) ?? el,
    async rehearse(show, length) {
      mark("built");
      let since = performance.now();
      for (let t = 0; t <= length; t += 1 / 30) {
        show(t); look();
        if (performance.now() - since > 9) { await breather(); since = performance.now(); }
      }
      mark("run through");
      for (const a of actors.values()) {
        if (!Object.keys(a.changes).length || !(a.el.matches(SHAPES) || a.el.querySelector(SHAPES))) continue;
        a.lines = new LiveLines(a);
        a.box.addChild(a.lines.art);
        live.push(a.lines);
      }
      for (const a of actors.values()) a.reset();
      await paint();
      info.ms = Math.round(performance.now() - started);
    },
    draw() {
      for (const l of live) if (l.stale) l.draw();
      pixi.render(root);
    },
    resize: frameSize,
    get lost() { return pixi.gl.isContextLost(); },
    end() {
      clear();
      root.destroy({ children: true });
      canvas.remove();
      pixi.resize(8, 8);
    },
  };
}
