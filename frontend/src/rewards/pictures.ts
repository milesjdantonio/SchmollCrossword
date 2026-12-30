// The pictures the win effects and typing trails draw with: the painted ones (img/fx/stage), the game's own icons drawn
// large, and small things painted once by code. Each is made once and kept.
import { compile, type Part } from "./icon-acts";
import { MODELS } from "./models";

export type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement;

const PAINTED = new Set(["galaxy", "nova", "sun", "heart", "diamond", "crown", "moon", "quill", "dragon", "coin", "trophy"]);
const pictures = new Map<string, Picture | null>();

function source(name: string, small: boolean): string | null {
  if (PAINTED.has(name)) return `/img/fx/stage/${small ? "s/" : ""}${name}.webp`;      // (unpacking the large one to shrink it takes a tenth of a second)
  const icon = name.replace(/^icon:/, "");                    // ("icon:moon" is the drawn one, where there's a painted one too)
  const art = (MODELS[icon] ?? Glyph.shapes(icon)) as Part[] | undefined;
  if (!art) return null;
  const { svg } = compile(icon, art.map((_, i) => i), art, 0);
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '));
}

/** gets a picture ready; `small` keeps it as a small copy, for things drawn no bigger than a square */
export function load(name: string, small = false): void {
  const key = small ? "s:" + name : name;
  if (pictures.has(key)) return;
  pictures.set(key, null);
  const src = source(name, small);
  if (!src) return;
  const img = new Image();
  img.src = src;
  img.decode().then(() => {
    if (!small) { pictures.set(key, img); return; }
    const cv = document.createElement("canvas");
    cv.width = cv.height = 160;
    const c = cv.getContext("2d", { willReadFrequently: true })!;
    c.imageSmoothingQuality = "high";
    c.drawImage(img, 0, 0, 160, 160);
    pictures.set(key, cv);
  }, () => { pictures.delete(key); });
}
export const picture = (name: string, small = false): Picture | null | undefined => pictures.get(small ? "s:" + name : name);

const made = new Map<string, HTMLCanvasElement>();
export function drawn(key: string, size: number, paint: (c: CanvasRenderingContext2D, n: number) => void): HTMLCanvasElement {
  let cv = made.get(key);
  if (!cv) {
    cv = document.createElement("canvas");
    cv.width = cv.height = size;
    paint(cv.getContext("2d", { willReadFrequently: true })!, size);
    made.set(key, cv);
  }
  return cv;
}
