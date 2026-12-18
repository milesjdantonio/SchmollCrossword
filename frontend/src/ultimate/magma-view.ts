// What Rising Lava and Meteor Shower look like while they last, drawn like the rest of the game: flat colour in a few
// bands, thick warm-dark ink outlines, a painted highlight. The lava is one scalloped body with crust drifting in it
// that climbs the board a row at a time, and drains away slowly when the ultimate ends. Every meteor shows an ink
// target closing on its square and then a rock trailing three tongues of flame; where it lands there is a paper
// starburst, a ring, flying chunks and a scorch. Everything moves by transform and opacity.
import type { Effect, Happening } from "./effects";
import type { Host, Square } from "./host";

const INK = "#2a1220", ROCK = "#4b2a2a", ROCK_HI = "#7a4a3e";
const FIREBALL = 1.1;
const DRAIN = 3.4;

const el = (tag: string, className: string) => {
  const node = document.createElement(tag);
  node.className = className;
  return node;
};

/** A row of round scallops: a lip of lava. */
function scallops(width: number, step: number, rise: number, y: number) {
  let d = `M${-step} ${y}`;
  for (let x = -step; x < width + step; x += step) d += ` a${step / 2} ${rise} 0 0 1 ${step} 0`;
  return d;
}

function lavaSvg(w: number, cell: number, h: number) {
  const step = cell * 0.82, lip = cell * 0.9;
  const top = scallops(w, step, cell * 0.2, lip);
  const mid = scallops(w, step * 1.15, cell * 0.16, lip + cell * 0.5);
  const low = scallops(w, step * 0.95, cell * 0.18, lip + cell * 1.45);
  const body = (d: string) => `${d} V${h} H${-step} Z`;
  const plate = (x: number, y: number, s: number) => `<g class="mv-plate"><path d="M0 0 l${s * 0.9} ${-s * 0.15} l${s * 0.6} ${s * 0.2} l${-s * 0.2} ${s * 0.38} l${-s * 0.7} ${s * 0.1} l${-s * 0.55} ${-s * 0.2}Z" transform="translate(${x} ${y})" fill="${ROCK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M${x + s * 0.1} ${y - s * 0.02} l${s * 0.8} ${-s * 0.12} l${s * 0.4} ${s * 0.12}" fill="none" stroke="#ff9a3c" stroke-width="2.5" stroke-linecap="round"/></g>`;
  const crack = (x: number, y: number, s: number) => `<path class="mv-crack" d="M${x} ${y} l${s * 0.4} ${s * 0.25} l${-s * 0.15} ${s * 0.3} l${s * 0.45} ${s * 0.35}" fill="none" stroke="#ffe08a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const bubble = (x: number, y: number, r: number, d: string) => `<g class="mv-bub" style="--d:${d}s"><circle cx="${x}" cy="${y}" r="${r}" fill="#ffb347" stroke="${INK}" stroke-width="2.5"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.28}" fill="#fff0b0"/></g>`;
  let extras = "";
  for (let i = 0; i < 5; i++) extras += plate(((i * 0.23 + 0.06) % 1) * w, lip + cell * (0.9 + (i % 3) * 0.9), cell * (0.9 + (i % 2) * 0.4)) + crack(((i * 0.19 + 0.14) % 1) * w, lip + cell * (1.1 + (i % 4) * 0.8), cell * 0.5);
  for (let i = 0; i < 7; i++) extras += bubble(((i * 0.147 + 0.05) % 1) * w, lip + cell * (0.55 + (i % 3) * 0.55), cell * (0.1 + (i % 3) * 0.05), (i * 0.61).toFixed(2));
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="${body(low)}" fill="#a3220a"/>
    <path d="${body(mid)}" fill="#d9440f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <g class="mv-lip b"><path d="${body(top)}" fill="#ff7a1c" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/></g>
    <g class="mv-lip a"><path d="${scallops(w, step, cell * 0.2, lip + cell * 0.2)}" fill="none" stroke="#ffd36a" stroke-width="${cell * 0.11}" stroke-linecap="round" stroke-dasharray="${cell * 0.5} ${cell * 0.32}" opacity=".95"/></g>
    ${extras}
  </svg>`;
}

const ROCK_PATH = "M-16 -4 L-8 -17 L6 -15 L17 -4 L14 9 L2 17 L-11 12 L-18 4Z";
function meteorSvg(r: number) {
  const k = r / 17;
  return `<svg viewBox="-150 -50 200 100" width="${200 * k}" height="${100 * k}" style="left:${-150 * k}px;top:${-50 * k}px" aria-hidden="true">
    <g class="mv-tail"><path d="M-10 -12 C -60 -38 -110 -30 -148 -4 C -108 -2 -64 14 -10 12Z" fill="#d9330c" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-10 -8 C -50 -24 -92 -18 -122 -3 C -90 0 -52 10 -10 8Z" fill="#ff8a22"/>
    <path d="M-10 -4 C -40 -12 -70 -8 -92 -2 C -68 2 -40 6 -10 4Z" fill="#ffe08a"/></g>
    <path d="${ROCK_PATH}" fill="${ROCK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-10 -10 L2 -12 L10 -3" fill="none" stroke="${ROCK_HI}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-4 -2 L4 4 L1 12 M6 -8 L9 0" fill="none" stroke="#ff9a3c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function targetSvg() {
  const ticks = [0, 90, 180, 270].map(a => `<path d="M0 -58 L-9 -44 L9 -44Z" transform="rotate(${a})" fill="#ff7a1c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`).join("");
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true">
    <circle r="40" fill="rgba(255, 110, 30, .22)" stroke="${INK}" stroke-width="11"/>
    <circle r="40" fill="none" stroke="#ff9a3c" stroke-width="5" stroke-dasharray="14 9"/>
    ${ticks}</svg>`;
}

function burstSvg() {
  const star = (r1: number, r2: number, n: number) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? r2 : r1; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(" ");
  const chunks = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 + 0.4, d = 70 + (i % 3) * 22;
    return `<span class="mv-chunk" style="--dx:${(Math.cos(a) * d).toFixed(0)};--dy:${(Math.sin(a) * d * 0.7 - 30).toFixed(0)};--fall:${70 + (i % 3) * 25};--sz:${0.13 + (i % 3) * 0.05}"><svg viewBox="-12 -12 24 24"><path d="M-9 -3 L-3 -10 L8 -6 L10 4 L2 10 L-8 6Z" fill="${ROCK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/></svg></span>`;
  }).join("");
  return `<svg class="mv-star" viewBox="-60 -60 120 120" aria-hidden="true">
    <polygon points="${star(56, 30, 9)}" fill="#ff7a1c" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <polygon points="${star(42, 22, 9)}" fill="#ffc94a"/>
    <circle r="15" fill="#fff4c4"/></svg>
    <svg class="mv-shock" viewBox="-60 -60 120 120" aria-hidden="true"><circle r="46" fill="none" stroke="${INK}" stroke-width="9"/><circle r="46" fill="none" stroke="#ffb347" stroke-width="4"/></svg>
    <svg class="mv-scorch" viewBox="-60 -60 120 120" aria-hidden="true"><path d="M-40 -6 L-22 -34 L8 -26 L36 -30 L42 0 L26 34 L-6 40 L-34 28Z" fill="#2a1612" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M-20 -4 L-4 6 L12 -8 M0 6 L6 24" fill="none" stroke="#ff7a1c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>${chunks}`;
}

const cloud = `<svg viewBox="-60 -40 120 80" aria-hidden="true"><path d="M-44 20 a20 20 0 0 1 4 -36 a26 26 0 0 1 46 -10 a22 22 0 0 1 38 22 a16 16 0 0 1 -4 24Z" fill="#f4f8fb" stroke="rgba(60, 40, 60, .55)" stroke-width="4" stroke-linejoin="round"/><path d="M-30 8 q10 -10 22 -4" fill="none" stroke="#cfe3ee" stroke-width="4" stroke-linecap="round"/></svg>`;

export function createMagmaView(host: Host, still: boolean) {
  const root = el("div", "mv");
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
      sheet.innerHTML = lavaSvg(box.width, box.cell, box.height + box.cell * 2.4);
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
          target.innerHTML = targetSvg();
          const ball = el("div", "mv-ball");
          ball.innerHTML = meteorSvg(box.cell * 0.34);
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
        mark.innerHTML = h.type === "took" ? burstSvg() : cloud;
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
        puff.innerHTML = cloud;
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
