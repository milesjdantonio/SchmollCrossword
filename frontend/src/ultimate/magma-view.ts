// What Rising Lava and Meteor Shower look like while they last, drawn like the rest of the game: flat colour in a few
// bands, thick warm-dark ink outlines, a painted highlight. The lava is one scalloped body with crust drifting in it
// that climbs the board a row at a time, and drains away slowly when the ultimate ends. Every meteor shows an ink
// target closing on its square and then a rock trailing three tongues of flame; where it lands there is a paper
// starburst, a ring, flying chunks and a scorch. Everything moves by transform and opacity.
import type { Effect, Happening } from "./effects";
import type { Host, Square } from "./host";
import { STYLES, type Style } from "./magma-styles";

const FIREBALL = 1.1;
const DRAIN = 3.4;

const el = (tag: string, className: string) => {
  const node = document.createElement(tag);
  node.className = className;
  return node;
};

export function createMagmaView(host: Host, still: boolean, look = 1) {
  const style: Style = STYLES[Math.min(STYLES.length, Math.max(1, look)) - 1]!;
  const root = el("div", "mv s" + look);
  root.setAttribute("aria-hidden", "true");
  const sheet = el("div", "mv-sheet");
  root.append(sheet);
  document.body.append(root);
  const shots = new Map<string, { target: HTMLElement; ball: HTMLElement; angle: number }>();
  let rows = -1, built = "", box = { left: 0, top: 0, width: 0, height: 0, cell: 0 }, gone = false;

  function measure() {
    const a = host.cell(0, 0)?.getBoundingClientRect(), b = host.cell(host.size - 1, host.size - 1)?.getBoundingClientRect();
    if (!a || !b || !b.width) return false;
    const next = { left: a.left, top: a.top, width: b.right - a.left, height: b.bottom - a.top, cell: (b.bottom - a.top) / host.size };
    if (Math.abs(next.left - box.left) + Math.abs(next.top - box.top) + Math.abs(next.width - box.width) + Math.abs(next.height - box.height) > 0.5) {
      box = next;
      root.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;--cell:${box.cell}px`;
      rows = -1;
    }
    const sig = Math.round(box.width) + "x" + Math.round(box.cell);
    if (sig !== built) {
      built = sig;
      sheet.innerHTML = style.lava(box.width, box.cell, box.height + box.cell * 2.4);
    }
    return true;
  }
  const centre = ([r, c]: Square) => ({ x: (c + 0.5) * box.cell, y: (r + 0.5) * box.cell });
  const id = ([r, c]: Square) => r + "," + c;
  // where the lava's surface is on the page, for the steam
  const surface = () => box.height - rows * box.cell;
  const place = (node: HTMLElement, p: { x: number; y: number }) => { node.style.left = p.x + "px"; node.style.top = p.y + "px"; };

  return {
    tick(effect: Effect) {
      const s = effect.magma?.();
      if (gone || !s || !measure()) return;
      if (s.rows !== rows) {
        rows = s.rows;
        // the lip is a little above the sheet's top edge
        sheet.style.transform = `translateY(${rows ? surface() - box.cell * 0.9 : box.height + box.cell}px)`;
        sheet.classList.toggle("up", rows > 0);
      }
      const live = new Set(s.coming.map(m => id(m.at)));
      for (const [key, shot] of shots) if (!live.has(key)) { shot.target.remove(); shot.ball.remove(); shots.delete(key); }
      for (const m of s.coming) {
        let shot = shots.get(id(m.at));
        const p = centre(m.at);
        if (!shot) {
          const target = el("div", "mv-target");
          target.innerHTML = style.target();
          const ball = el("div", "mv-ball");
          ball.innerHTML = style.meteor(box.cell * 0.34);
          root.append(target, ball);
          place(target, p);
          shot = { target, ball, angle: Math.atan2(box.height * 0.9 + p.y, 0.28 * box.width) };
          shots.set(id(m.at), shot);
        }
        const closing = 1 - Math.max(0, m.left) / m.of;
        shot.target.style.transform = `translate(-50%, -50%) scale(${(2.2 - 1.25 * closing).toFixed(3)}) rotate(${(closing * 120).toFixed(1)}deg)`;
        shot.target.style.opacity = String(0.5 + closing * 0.5);
        const q = Math.max(0, 1 - Math.max(0, m.left) / FIREBALL);
        if (q <= 0 || still) {
          shot.ball.style.opacity = "0";
        } else {
          // in from above and to the left, quicker as it comes
          const e = q * q, fromX = p.x - 0.28 * box.width, fromY = p.y - box.height * 0.9 - 80;
          shot.ball.style.opacity = "1";
          shot.ball.style.transform = `translate(${(fromX + (p.x - fromX) * e).toFixed(1)}px, ${(fromY + (p.y - fromY) * e).toFixed(1)}px) rotate(${shot.angle}rad)`;
        }
      }
    },

    /** Where a meteor landed, or lava cooled or a meteor was turned aside. */
    hit(h: Happening, burst: (x: number, y: number, kind: "boom" | "steam") => void) {
      if (gone || !measure()) return;
      for (const cell of h.cells) {
        const p = centre(cell);
        burst(box.left + p.x, box.top + p.y, h.type === "took" ? "boom" : "steam");
        if (still) continue;
        const mark = el("div", h.type === "took" ? "mv-boom" : "mv-steam");
        mark.innerHTML = h.type === "took" ? style.burst() : style.cloud;
        place(mark, p);
        root.append(mark);
        setTimeout(() => mark.remove(), 3400);
      }
    },

    /** It ended of itself: the lava goes back down slowly, steaming, and the rest has already gone. */
    drain() {
      if (gone) return;
      gone = true;
      for (const shot of shots.values()) { shot.target.remove(); shot.ball.remove(); }
      shots.clear();
      if (still || rows <= 0) { root.remove(); return; }
      for (let i = 0; i < 9; i++) {
        const puff = el("div", "mv-steam slow");
        puff.innerHTML = style.cloud;
        puff.style.animationDelay = (i * 0.28).toFixed(2) + "s";
        place(puff, { x: ((i * 0.37 + 0.08) % 1) * box.width, y: surface() });
        root.append(puff);
      }
      sheet.style.transition = `transform ${DRAIN}s cubic-bezier(.45, 0, .35, 1)`;
      sheet.style.transform = `translateY(${box.height + box.cell}px)`;
      setTimeout(() => root.remove(), DRAIN * 1000 + 400);
    },

    stop() {
      gone = true;
      root.remove();
    },
  };
}

export const MAGMA_VIEW_CSS = `
.mv { position: fixed; z-index: 560; pointer-events: none; overflow: visible; }
.mv-sheet { position: absolute; left: 0; top: 0; width: 100%; transform: translateY(120%); transition: transform .9s cubic-bezier(.3, .1, .2, 1); will-change: transform; opacity: 0; }
.mv-sheet.up { opacity: 1; }
.mv-sheet svg { display: block; overflow: hidden; }
.mv-lip.a { animation: mv-bob 2.3s ease-in-out infinite alternate; }
.mv-lip.b { animation: mv-bob 2.9s ease-in-out -1.1s infinite alternate-reverse; }
@keyframes mv-bob { from { transform: translate(-3px, 0); } to { transform: translate(3px, 4px); } }
.mv-plate { animation: mv-drift 9s ease-in-out infinite alternate; }
@keyframes mv-drift { from { transform: translateX(-16px); } to { transform: translateX(16px); } }
.mv-crack { animation: mv-flick 1.6s ease-in-out infinite alternate; }
@keyframes mv-flick { from { opacity: .35; } to { opacity: 1; } }
.mv.s3 .mv-lip.b, .mv.s5 .mv-lip.b { animation: none; }
.mv-bub { animation: mv-pop 2.6s ease-out infinite; animation-delay: var(--d); transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes mv-pop { 0% { opacity: 0; transform: translateY(8px) scale(.3); } 35% { opacity: 1; transform: none; } 70% { opacity: 1; transform: scale(1.15); } 82% { opacity: 0; transform: scale(1.6); } 100% { opacity: 0; } }
.mv-target { position: absolute; width: calc(var(--cell) * 1.5); height: calc(var(--cell) * 1.5); will-change: transform, opacity; }
.mv-target svg { width: 100%; height: 100%; }
.mv-ball { position: absolute; left: 0; top: 0; width: 0; height: 0; opacity: 0; will-change: transform; }
.mv-ball svg { position: absolute; overflow: visible; }
.mv-ball .mv-tail { animation: mv-lick .18s ease-in-out infinite alternate; }
@keyframes mv-lick { from { transform: scale(1, 1); } to { transform: scale(.9, 1.1); } }
.mv-boom, .mv-steam { position: absolute; width: 0; height: 0; }
.mv-boom svg { position: absolute; overflow: visible; }
.mv-star { left: calc(var(--cell) * -1.7); top: calc(var(--cell) * -1.7); width: calc(var(--cell) * 3.4); height: calc(var(--cell) * 3.4); opacity: 0; animation: mv-star .55s cubic-bezier(.2, 1.5, .4, 1) forwards; }
@keyframes mv-star { 0% { opacity: 1; transform: scale(.15) rotate(-14deg); } 35% { opacity: 1; transform: scale(1) rotate(3deg); } 100% { opacity: 0; transform: scale(1.18) rotate(6deg); } }
.mv-shock { left: calc(var(--cell) * -2); top: calc(var(--cell) * -2); width: calc(var(--cell) * 4); height: calc(var(--cell) * 4); opacity: 0; animation: mv-shock .7s ease-out forwards; }
@keyframes mv-shock { 0% { opacity: 1; transform: scale(.2); } 100% { opacity: 0; transform: scale(1.3); } }
.mv-scorch { left: calc(var(--cell) * -.9); top: calc(var(--cell) * -.9); width: calc(var(--cell) * 1.8); height: calc(var(--cell) * 1.8); opacity: 0; animation: mv-scorch 3.2s ease-out .15s forwards; }
@keyframes mv-scorch { 0% { opacity: 0; transform: scale(.6); } 8% { opacity: 1; transform: none; } 70% { opacity: .9; } 100% { opacity: 0; } }
.mv-chunk { position: absolute; left: 0; top: 0; width: calc(var(--cell) * var(--sz) * 2); height: calc(var(--cell) * var(--sz) * 2); margin: calc(var(--cell) * var(--sz) * -1) 0 0 calc(var(--cell) * var(--sz) * -1); animation: mv-fly .85s cubic-bezier(.2, .7, .4, 1) forwards; }
.mv-chunk svg { position: static; width: 100%; height: 100%; animation: mv-drop .85s cubic-bezier(.5, 0, 1, .6) forwards, mv-spin .85s linear forwards; }
@keyframes mv-fly { from { transform: translate(0, 0); } to { transform: translate(calc(var(--cell) * var(--dx) / 100), calc(var(--cell) * var(--dy) / 100)); } }
@keyframes mv-drop { 0% { translate: 0 0; opacity: 1; } 75% { opacity: 1; } 100% { translate: 0 calc(var(--cell) * var(--fall) / 100); opacity: 0; } }
@keyframes mv-spin { to { rotate: 300deg; } }
.mv-steam svg { position: absolute; left: calc(var(--cell) * -.9); top: calc(var(--cell) * -.6); width: calc(var(--cell) * 1.8); height: calc(var(--cell) * 1.2); overflow: visible; opacity: 0; animation: mv-steam 1.5s ease-out forwards; }
@keyframes mv-steam { 0% { opacity: 0; transform: translateY(0) scale(.4); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(calc(var(--cell) * -1.8)) scale(1.4); } }
.mv-steam.slow svg { animation-duration: 2.2s; animation-delay: inherit; }
`;
