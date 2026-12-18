// What Rising Lava and Meteor Shower look like while they last: a body of lava rising over the board's rows with two
// waves on its surface, bubbles and a glow that spills up onto the squares above; every meteor shows a target closing
// on its square and then a fireball, with a burst, a scorch and a shockwave where it lands; cooled lava and turned-aside
// meteors steam. Everything moves by transform and opacity; the lava's height changes only when a row comes or goes.
import type { Effect, Happening } from "./effects";
import type { Host, Square } from "./host";

export interface MagmaState {
  rows: number;
  coming: { at: Square; left: number; of: number }[];
}

const FIREBALL = 1.0;

const el = (tag: string, className: string) => {
  const node = document.createElement(tag);
  node.className = className;
  return node;
};

export function createMagmaView(host: Host, still: boolean) {
  const root = el("div", "mv");
  root.setAttribute("aria-hidden", "true");
  const body = el("div", "mv-body");
  body.innerHTML = `<svg class="mv-wave w1" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q12 0 25 10 T50 10 T75 10 T100 10 T125 10 T150 10 T175 10 T200 10 V20H0Z"/></svg>
    <svg class="mv-wave w2" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q12 20 25 10 T50 10 T75 10 T100 10 T125 10 T150 10 T175 10 T200 10 V20H0Z"/></svg>
    <div class="mv-pool"></div>
    ${Array.from({ length: 9 }, (_, i) => `<i class="mv-bub" style="--x:${(i * 37 + 9) % 94}%;--d:${(i * 0.53).toFixed(2)}s;--s:${(0.6 + (i % 4) * 0.35).toFixed(2)}"></i>`).join("")}`;
  root.append(body);
  document.body.append(root);
  const shots = new Map<string, { target: HTMLElement; ball: HTMLElement; angle: number }>();
  let rows = -1, box = { left: 0, top: 0, width: 0, height: 0, cell: 0 };

  function measure() {
    const a = host.cell(0, 0)?.getBoundingClientRect(), b = host.cell(host.size - 1, host.size - 1)?.getBoundingClientRect();
    if (!a || !b || !b.width) return false;
    const next = { left: a.left, top: a.top, width: b.right - a.left, height: b.bottom - a.top, cell: (b.bottom - a.top) / host.size };
    if (next.left !== box.left || next.top !== box.top || next.width !== box.width || next.height !== box.height) {
      box = next;
      root.style.left = box.left + "px";
      root.style.top = box.top + "px";
      root.style.width = box.width + "px";
      root.style.height = box.height + "px";
      root.style.setProperty("--cell", box.cell + "px");
      rows = -1;
    }
    return true;
  }
  const centre = ([r, c]: Square) => ({ x: (c + 0.5) * box.cell, y: (r + 0.5) * box.cell });
  const k = ([r, c]: Square) => r + "," + c;

  return {
    tick(effect: Effect) {
      const s = effect.magma?.();
      if (!s || !measure()) return;
      if (s.rows !== rows) {
        const grew = s.rows > rows;
        rows = s.rows;
        body.style.transform = `translateY(${box.height - rows * box.cell + (rows ? 0 : box.cell * 0.6)}px)`;
        body.classList.toggle("up", rows > 0);
        if (grew && rows && !still) body.classList.add("surge"), setTimeout(() => body.classList.remove("surge"), 700);
      }
      const live = new Set(s.coming.map(m => k(m.at)));
      for (const [id, shot] of shots) if (!live.has(id)) { shot.target.remove(); shot.ball.remove(); shots.delete(id); }
      for (const m of s.coming) {
        let shot = shots.get(k(m.at));
        const p = centre(m.at);
        if (!shot) {
          const target = el("div", "mv-target");
          const ball = el("div", "mv-ball");
          ball.innerHTML = "<b></b>";
          root.append(target, ball);
          shot = { target, ball, angle: Math.atan2(box.height * 0.9 + p.y, 0.28 * box.width) };
          shots.set(k(m.at), shot);
          target.style.left = p.x + "px";
          target.style.top = p.y + "px";
        }
        const closing = 1 - Math.max(0, m.left) / m.of;
        shot.target.style.transform = `translate(-50%, -50%) scale(${(2.4 - 1.6 * closing).toFixed(3)}) rotate(${(closing * 180).toFixed(1)}deg)`;
        shot.target.style.opacity = String(0.45 + closing * 0.55);
        const q = Math.max(0, 1 - Math.max(0, m.left) / FIREBALL);
        if (q <= 0 || still) {
          shot.ball.style.opacity = "0";
        } else {
          // from above and to the left of the square, falling faster as it comes
          const e = q * q, fromX = p.x - 0.28 * box.width, fromY = p.y - box.height * 0.9 - 80;
          const x = fromX + (p.x - fromX) * e, y = fromY + (p.y - fromY) * e;
          shot.ball.style.opacity = "1";
          shot.ball.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${shot.angle}rad)`;
        }
      }
    },

    /** Where a meteor landed, or lava cooled or a meteor was turned aside. */
    hit(h: Happening, burst: (x: number, y: number, kind: "boom" | "steam") => void) {
      if (!measure()) return;
      for (const cell of h.cells) {
        const p = centre(cell);
        burst(box.left + p.x, box.top + p.y, h.type === "took" ? "boom" : "steam");
        const mark = el("div", h.type === "took" ? "mv-boom" : "mv-steam");
        mark.style.left = p.x + "px";
        mark.style.top = p.y + "px";
        root.append(mark);
        setTimeout(() => mark.remove(), 3200);
      }
    },

    stop() {
      root.remove();
    },
  };
}

export const MAGMA_VIEW_CSS = `
.mv { position: fixed; z-index: 560; pointer-events: none; overflow: visible; }
.mv.out { opacity: 0; transition: opacity .6s; }
.mv-body { position: absolute; left: -2%; right: -2%; top: 0; height: 100%; transform: translateY(110%); transition: transform .9s cubic-bezier(.3, .1, .2, 1); will-change: transform; }
.mv-body::before { content: ""; position: absolute; left: -6%; right: -6%; top: -16vmin; height: 16vmin; background: linear-gradient(0deg, rgba(255, 110, 30, .5), transparent); opacity: 0; transition: opacity .6s; }
.mv-body.up::before { opacity: 1; }
.mv-body { opacity: 0; }
.mv-body.up { opacity: 1; }
.mv-body.surge { transition-duration: .5s; }
.mv-pool { position: absolute; left: 0; right: 0; top: 1.6vmin; bottom: -4vmin; background: linear-gradient(180deg, #ffb347 0, #ff6a14 6%, #e8420a 30%, #a81c04 70%, #5a0c00); box-shadow: inset 0 1.6vmin 2vmin -1vmin rgba(255, 238, 160, .9); opacity: .96; }
.mv-pool::after { content: ""; position: absolute; inset: 0; background: repeating-linear-gradient(100deg, transparent 0 9%, rgba(255, 220, 120, .22) 9% 10.5%, transparent 10.5% 23%); animation: mv-flow 5s linear infinite; }
@keyframes mv-flow { to { transform: translateX(23%); } }
.mv-wave { position: absolute; left: -6%; width: 112%; height: 3.4vmin; fill: #ff8a22; }
.mv-wave.w1 { top: -1.3vmin; filter: drop-shadow(0 -.6vmin 1.4vmin #ffd070); animation: mv-w1 1.9s ease-in-out infinite alternate; }
.mv-wave.w2 { top: -.2vmin; fill: #ff5a14; animation: mv-w2 2.6s ease-in-out infinite alternate; }
@keyframes mv-w1 { from { transform: translateX(-3%); } to { transform: translateX(3%); } }
@keyframes mv-w2 { from { transform: translateX(3%); } to { transform: translateX(-3%); } }
.mv-bub { position: absolute; left: var(--x); top: 4vmin; width: calc(1.1vmin * var(--s)); height: calc(1.1vmin * var(--s)); border-radius: 50%; border: .25vmin solid rgba(255, 236, 170, .9); background: radial-gradient(circle at 35% 30%, rgba(255, 255, 220, .8), rgba(255, 150, 40, .2)); opacity: 0; animation: mv-bub 2.8s ease-in infinite; animation-delay: var(--d); }
@keyframes mv-bub { 0% { opacity: 0; transform: translateY(14vmin) scale(.5); } 25% { opacity: 1; } 85% { opacity: 1; transform: translateY(-.4vmin) scale(1.2); } 100% { opacity: 0; transform: translateY(-1.4vmin) scale(1.8); } }
.mv-target { position: absolute; width: calc(var(--cell) * 1.15); height: calc(var(--cell) * 1.15); border-radius: 50%; border: .5vmin dashed #ff5a14; box-shadow: 0 0 2vmin #ff3d00, inset 0 0 2vmin rgba(255, 80, 20, .6); background: radial-gradient(circle, rgba(255, 100, 20, .35), transparent 68%); will-change: transform, opacity; }
.mv-ball { position: absolute; left: 0; top: 0; width: 0; height: 0; opacity: 0; will-change: transform; }
.mv-ball b { position: absolute; left: -3.2vmin; top: -3.2vmin; width: 6.4vmin; height: 6.4vmin; border-radius: 50%; background: radial-gradient(circle at 40% 38%, #fff6c8, #ffb347 34%, #ff5a14 62%, #7a1400); box-shadow: 0 0 3vmin 1vmin rgba(255, 110, 20, .85), 0 0 8vmin 2vmin rgba(255, 60, 0, .5); }
.mv-ball b::before { content: ""; position: absolute; right: 90%; top: 18%; width: 30vmin; height: 64%; border-radius: 0 50% 50% 0; background: linear-gradient(90deg, transparent, rgba(255, 90, 20, .5) 60%, rgba(255, 200, 90, .9)); filter: blur(.4vmin); }
.mv-boom { position: absolute; width: calc(var(--cell) * 3.4); height: calc(var(--cell) * 3.4); margin: calc(var(--cell) * -1.7) 0 0 calc(var(--cell) * -1.7); border-radius: 50%; background: radial-gradient(circle, #fff6c8 0, #ffb347 22%, rgba(255, 80, 20, .65) 48%, transparent 70%); opacity: 0; animation: mv-boom .7s ease-out; }
.mv-boom::before { content: ""; position: absolute; inset: 14%; border-radius: 50%; border: .6vmin solid #ffd27a; box-shadow: 0 0 3vmin #ff5a14; animation: mv-shock .7s ease-out; }
.mv-boom::after { content: ""; position: absolute; left: 32%; top: 32%; width: 36%; height: 36%; border-radius: 50%; background: radial-gradient(circle, rgba(20, 4, 0, .8), rgba(80, 14, 0, .55) 55%, transparent 75%); opacity: 0; animation: mv-scorch 3.2s ease-out; }
@keyframes mv-boom { 0% { opacity: 1; transform: scale(.2); } 40% { opacity: 1; } 100% { opacity: 0; transform: scale(1.5); } }
@keyframes mv-shock { 0% { transform: scale(.2); opacity: 1; } 100% { transform: scale(2.2); opacity: 0; } }
@keyframes mv-scorch { 0% { opacity: 0; } 10% { opacity: 1; } 100% { opacity: 0; } }
.mv-steam { position: absolute; width: calc(var(--cell) * 1.8); height: calc(var(--cell) * 1.8); margin: calc(var(--cell) * -.9) 0 0 calc(var(--cell) * -.9); border-radius: 50%; background: radial-gradient(circle, rgba(255, 255, 255, .85), rgba(190, 235, 255, .45) 45%, transparent 70%); opacity: 0; animation: mv-steam 1.4s ease-out; }
.mv-steam::before { content: ""; position: absolute; inset: 10%; border-radius: 50%; border: .5vmin solid rgba(170, 230, 255, .9); box-shadow: 0 0 2vmin #7fd4ff; animation: mv-shock .9s ease-out; }
@keyframes mv-steam { 0% { opacity: 1; transform: translateY(0) scale(.4); } 100% { opacity: 0; transform: translateY(-5vmin) scale(1.5); } }
`;
