// The pictures the particle renderer puts on the GPU. The game's own sprite painters are used where it has them
// (FX.art), so those look identical; the rest are painted here once, following drawParticle in web/js/fx.js.
import type { Picture } from "./compose";

type Paint = (c: CanvasRenderingContext2D) => void;

function canvas(width: number, height: number, paint: Paint): HTMLCanvasElement {
  const node = document.createElement("canvas");
  node.width = width;
  node.height = height;
  paint(node.getContext("2d")!);
  return node;
}

const TAU = Math.PI * 2;

function plain(kind: "square" | "dot" | "ring" | "streak" | "flare"): HTMLCanvasElement {
  switch (kind) {
    case "square":
      return canvas(4, 4, c => { c.fillStyle = "#fff"; c.fillRect(0, 0, 4, 4); });
    case "dot":
      return canvas(32, 32, c => { c.fillStyle = "#fff"; c.beginPath(); c.arc(16, 16, 16, 0, TAU); c.fill(); });
    case "ring":
      return canvas(64, 64, c => { c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 30, 0, TAU); c.stroke(); });
    case "streak":
      return canvas(64, 8, c => {
        const g = c.createLinearGradient(0, 0, 64, 0);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(1, "#fff");
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 8);
      });
    case "flare":
      return canvas(100, 80, c => {
        const w = 4.5;
        c.fillStyle = "rgba(255,255,255,.95)";
        c.beginPath();
        c.moveTo(0, 40); c.lineTo(50, 40 - w); c.lineTo(100, 40); c.lineTo(50, 40 + w); c.closePath();
        c.moveTo(50, 0); c.lineTo(50 + w, 40); c.lineTo(50, 80); c.lineTo(50 - w, 40); c.closePath();
        c.fill();
      });
  }
}

// petals, leaves and bubbles are drawn at radius 32 in a 96 x 96 (leaves' stems reach past the radius)
function petal(color: string, light: string, back: string): HTMLCanvasElement {
  return canvas(96, 96, c => {
    const s = 32;
    c.translate(48, 48);
    c.beginPath();
    c.moveTo(-s, 0);
    c.bezierCurveTo(-s * 0.6, -s * 0.78, s * 0.75, -s * 0.72, s, -s * 0.14);
    c.lineTo(s * 0.78, 0);
    c.lineTo(s, s * 0.14);
    c.bezierCurveTo(s * 0.75, s * 0.72, -s * 0.6, s * 0.78, -s, 0);
    c.fillStyle = color;
    c.fill();
    c.globalAlpha = 0.5;
    c.fillStyle = light;
    c.beginPath(); c.ellipse(s * 0.28, -s * 0.12, s * 0.48, s * 0.2, 0, 0, TAU); c.fill();
    c.globalAlpha = 0.7;
    c.strokeStyle = back;
    c.lineWidth = s * 0.07;
    c.beginPath(); c.moveTo(-s * 0.85, 0); c.quadraticCurveTo(0, s * 0.07, s * 0.62, 0); c.stroke();
  });
}

function leaf(color: string, light: string): HTMLCanvasElement {
  return canvas(96, 96, c => {
    const s = 32;
    c.translate(48, 48);
    c.beginPath();
    c.moveTo(-s, 0);
    c.quadraticCurveTo(-s * 0.1, -s * 0.66, s, 0);
    c.quadraticCurveTo(-s * 0.1, s * 0.66, -s, 0);
    c.fillStyle = color;
    c.fill();
    c.globalAlpha = 0.32;
    c.fillStyle = light;
    c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(-s * 0.1, -s * 0.66, s, 0); c.closePath(); c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = "rgba(60, 28, 8, .42)";
    c.lineWidth = s * 0.08;
    c.beginPath();
    c.moveTo(-s * 1.32, 0); c.lineTo(s * 0.85, 0);
    for (const x of [-0.45, 0, 0.42]) for (const side of [-1, 1]) { c.moveTo(x * s, 0); c.lineTo((x + 0.32) * s, side * s * 0.3); }
    c.stroke();
  });
}

// radius 40 in an 88 x 88, shown 2.2 radii across
function bubble(color: string): HTMLCanvasElement {
  return canvas(88, 88, c => {
    const r = 40;
    c.translate(44, 44);
    c.beginPath(); c.arc(0, 0, r, 0, TAU);
    c.globalAlpha = 0.16;
    c.fillStyle = color;
    c.fill();
    c.globalAlpha = 1;
    const rim = c.createLinearGradient(-r, -r, r, r);
    rim.addColorStop(0, "rgba(190,240,255,.95)");
    rim.addColorStop(0.42, "rgba(255,190,240,.95)");
    rim.addColorStop(0.68, "rgba(180,255,235,.95)");
    rim.addColorStop(1, "rgba(190,230,255,.95)");
    c.strokeStyle = rim;
    c.lineWidth = r * 0.11;
    c.stroke();
    c.fillStyle = "rgba(255,255,255,.9)";
    c.beginPath(); c.ellipse(-r * 0.38, -r * 0.4, r * 0.24, r * 0.13, -0.7, 0, TAU); c.fill();
    c.beginPath(); c.arc(r * 0.42, r * 0.4, r * 0.08, 0, TAU); c.fill();
  });
}

/** A name for the picture (the same name is the same picture), and how to paint it. */
export function pictureSource(picture: Picture): { key: string; paint: () => HTMLCanvasElement } {
  if ("plain" in picture) return { key: picture.plain, paint: () => plain(picture.plain) };
  const { art, color, extra = "", glow = false } = picture;
  const key = `${art}|${color}|${extra}|${glow}`;
  const paint = (): HTMLCanvasElement => {
    switch (art) {
      case "halo": return FX.art.halo(color);
      case "ball": return FX.art.ball(color);
      case "star": return FX.art.starImg(color, extra, glow);
      case "flake": return FX.art.flake(color);
      case "acorn": return FX.art.acorn(color, extra);
      case "text": return FX.art.text(extra, color);
      case "petal": return petal(color, ...(extra.split("|") as [string, string]));
      case "leaf": return leaf(color, extra);
      case "bubble": return bubble(color);
    }
  };
  return { key, paint };
}
