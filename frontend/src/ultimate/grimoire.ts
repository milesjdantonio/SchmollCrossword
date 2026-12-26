// The angel's book, held open beside the board: it writes its three lines on its own pages, has leaves ripped out of
// it by finished words, and turns a leaf for each chapter. It moves only by transforms, opacity and clips.
import type { Entry } from "./list";
import { LINES } from "./run";

export const BOOK_W = 392, BOOK_H = 262;
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
const TURN = 760;

export const GRIMOIRE_CSS = `
.gr { position: fixed; left: 0; top: 0; z-index: 645; width: ${BOOK_W}px; height: ${BOOK_H}px; margin: ${-BOOK_H / 2}px 0 0 ${-BOOK_W / 2}px; pointer-events: none;
  opacity: 0; transition: opacity .35s ease, transform .9s cubic-bezier(.25,1.2,.4,1); perspective: 1100px; }
.gr.on { opacity: 1; }
.gr-light { position: absolute; inset: -70px; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,224,138,.55), rgba(176,108,255,.22) 62%, transparent); animation: gr-breathe 2.4s ease-in-out infinite alternate; }
.gr-fold { position: absolute; left: 0; top: 0; width: 50%; height: 100%; transform-origin: right center; transform-style: preserve-3d; transition: transform .7s cubic-bezier(.45,.05,.3,1) .3s; }
.gr.closed .gr-fold { transform: rotateY(180deg); transition: none; }
.gr-inside, .gr-front { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.gr-front { transform: rotateY(180deg); display: grid; place-items: center; box-sizing: border-box; border-radius: 4px 12px 12px 4px; border: 3px solid #1b0b18; background: linear-gradient(120deg, #8a2b44, #5c172c 45%, #2a0a16);
  box-shadow: inset 0 0 0 3px rgba(255,214,110,.75), inset 0 0 0 6px rgba(40,8,20,.9); }
.gr-cover { position: absolute; left: 50%; top: 0; right: 0; bottom: 0; border-radius: 0 12px 12px 0; border: 3px solid #1b0b18; border-left: 0; background: linear-gradient(100deg, #2a0a16, #5c172c 6%, #8a2b44 52%, #4d1426);
  box-shadow: 0 16px 34px rgba(0,0,0,.55), inset 0 0 0 3px rgba(255,214,110,.75), inset 0 0 0 6px rgba(40,8,20,.9); }
.gr-inside .gr-cover { left: 0; border-radius: 12px 0 0 12px; border-left: 3px solid #1b0b18; border-right: 0; background: linear-gradient(100deg, #4d1426, #8a2b44 48%, #5c172c 94%, #2a0a16); }
.gr-corner { position: absolute; width: 26px; height: 26px; background: linear-gradient(135deg, #fff2b8, #e0a52c 55%, #8a5a0c); border: 2px solid #3a2204; clip-path: polygon(0 0, 100% 0, 0 100%); }
.gr-corner.a { left: -1px; top: -1px; } .gr-corner.b { right: -1px; top: -1px; rotate: 90deg; } .gr-corner.c { right: -1px; bottom: -1px; rotate: 180deg; } .gr-corner.d { left: -1px; bottom: -1px; rotate: 270deg; }
.gr-page { position: absolute; top: 12px; bottom: 14px; width: 180px; overflow: hidden; color: #3b2410; text-align: center; box-sizing: border-box;
  display: flex; flex-direction: column; align-items: center; justify-content: center; }
.gr-left { left: 15px; border-radius: 6px 3px 3px 10px; background: linear-gradient(90deg, #e9d6a6, #fbf1d4 22%, #f7eac6 78%, #cdb47c); box-shadow: -3px 3px 0 #d9c28c, -6px 6px 0 #c2a86d; }
.gr-right { right: 15px; border-radius: 3px 6px 10px 3px; background: linear-gradient(90deg, #cdb47c, #f7eac6 20%, #fbf1d4 76%, #e9d6a6); box-shadow: 3px 3px 0 #d9c28c, 6px 6px 0 #c2a86d; }
.gr-page small { font: 700 9px/1 Cinzel, Georgia, serif; letter-spacing: .28em; text-transform: uppercase; color: #8a2f46; }
.gr-page strong { display: block; margin: 8px 10px 4px; font: 700 21px/1.15 Cinzel, Georgia, serif; color: #4a1630; }
.gr-rule { width: 110px; height: 2px; margin: 4px 0; background: linear-gradient(90deg, transparent, #a8791c, transparent); }
.gr-seal { width: 62px; height: 62px; margin: 6px 0; border-radius: 50%; display: grid; place-items: center; font-size: 30px; font-style: normal;
  background: radial-gradient(circle at 38% 32%, #fff3b8, #e6a92e 55%, #8a5206); border: 2.5px solid #3a2204; box-shadow: 0 0 14px rgba(255,200,80,.8); }
.gr-dots { display: flex; gap: 6px; margin-top: 6px; min-height: 12px; }
.gr-dots i { width: 10px; height: 10px; rotate: 45deg; border: 1.5px solid #5c3a0a; background: #e9d6a6; }
.gr-dots i.done { background: #8a2f46; } .gr-dots i.now { background: #ffcf4a; box-shadow: 0 0 8px #ffb300; }
.gr-line { position: relative; margin: 0 0 14px; padding: 0 8px; width: 100%; box-sizing: border-box; font: 700 23px/1.2 Caveat, cursive; white-space: nowrap; border-bottom: 1.5px solid rgba(90,120,170,.25); }
.gr-line span { display: block; }
.gr-line .ghost { color: rgba(70,40,60,.14); }
.gr-line .ink { position: absolute; left: 8px; right: 8px; top: 0; color: #5a1a52; text-shadow: 0 0 8px rgba(255,214,110,.9); clip-path: inset(0 100% 0 0); }
.gr-line.gone { animation: gr-rip .8s cubic-bezier(.4,0,.8,1) forwards; }
.gr-scrap { position: absolute; top: 40px; width: 150px; height: 170px; right: 30px; background: repeating-linear-gradient(#fbf1d4 0 17px, #d9c7a0 17px 18px); border: 1.5px solid #8a6a2a;
  clip-path: polygon(8% 0, 100% 3%, 94% 22%, 100% 46%, 93% 70%, 100% 100%, 4% 96%, 12% 74%, 0 50%, 9% 26%); animation: gr-fly 1.1s cubic-bezier(.3,.3,.7,1) forwards; }
.gr-chapter { animation: gr-in .45s ease-out; }
.gr-chapter b { display: block; margin: 8px 8px 0; font: 700 17px/1.2 Cinzel, Georgia, serif; color: #4a1630; }
.gr-chapter i { display: block; margin: 8px 0 0; font-style: normal; font-size: 56px; line-height: 1.1; }
.gr-chapter i img, .gr-chapter i svg { width: 58px; height: 58px; }
.gr-leaf { position: absolute; top: 12px; bottom: 14px; left: 50%; width: 180px; transform-origin: left center; transform-style: preserve-3d; opacity: 0;
  background: linear-gradient(90deg, #cdb47c, #f7eac6 18%, #fbf1d4 80%, #e3cf9c); border-radius: 3px 8px 10px 3px; box-shadow: 0 0 12px rgba(0,0,0,.3); }
.gr-leaf::after { content: ""; position: absolute; inset: 26px 22px; background: repeating-linear-gradient(transparent 0 13px, rgba(90,60,30,.3) 13px 15px); }
.gr-leaf.turning { animation: gr-turn ${TURN}ms cubic-bezier(.45,.05,.35,1); }
.gr.shut { opacity: 0; transition: opacity .35s ease .6s; }
.gr.shut .gr-fold { transform: rotateY(180deg); transition: transform .55s cubic-bezier(.5,.05,.6,1); }
@keyframes gr-breathe { from { opacity: .6; transform: scale(.95); } to { opacity: 1; transform: scale(1.04); } }
@keyframes gr-turn { 0% { opacity: 1; transform: rotateY(0); } 92% { opacity: 1; } 100% { opacity: 0; transform: rotateY(-180deg); } }
@keyframes gr-rip { 30% { transform: translate(10px, -6px) rotate(-5deg); opacity: 1; } 100% { transform: translate(150px, 130px) rotate(48deg); opacity: 0; } }
@keyframes gr-fly { to { transform: translate(230px, 190px) rotate(230deg) scale(.6); opacity: 0; } }
@keyframes gr-in { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .gr, .gr-light, .gr-leaf.turning, .gr-line.gone, .gr-scrap, .gr-chapter { animation: none; transition: opacity .2s; } .gr-fold, .gr.shut .gr-fold { transition: none; } .gr-line.gone { opacity: 0; } .gr-scrap { display: none; } }
`;

export interface Grimoire {
  el: HTMLElement;
  /** Puts it here, `scale` times its size; the first time without moving there. */
  place(x: number, y: number, scale: number): void;
  /** Closed to nothing at a point, ready to grow out of it. */
  from(x: number, y: number): void;
  /** Its three lines, empty. */
  open(): void;
  write(line: number, done: number): void;
  /** A finished word rips a line (and some of its chapters) out. */
  rip(line: number, left: number): void;
  /** A leaf turns to chapter `n` of `of`; with no name, to the turning between chapters. */
  chapter(n: number, of: number, icon: string, name: string): void;
  /** It closes and goes. */
  shut(): void;
  remove(): void;
}

export function createGrimoire(entry: Entry, still: () => boolean): Grimoire {
  const el = document.createElement("div");
  el.className = "gr";
  el.setAttribute("aria-hidden", "true");
  const corner = (k: string) => `<span class="gr-corner ${k}"></span>`;
  // the right-hand half lies still; the left-hand half folds over it, and its outside is the front cover
  el.innerHTML = `<span class="gr-light"></span><span class="gr-cover"></span>${corner("b")}${corner("c")}<div class="gr-page gr-right"></div>`
    + `<div class="gr-fold"><div class="gr-inside"><span class="gr-cover"></span>${corner("a")}${corner("d")}`
    + `<div class="gr-page gr-left"><small>The Everbook</small><strong></strong><span class="gr-rule"></span><i class="gr-seal"></i><span class="gr-dots"></span></div></div>`
    + `<div class="gr-front"><i class="gr-seal"></i></div></div><div class="gr-leaf"></div>`;
  const at = <T extends HTMLElement>(q: string) => el.querySelector(q) as T;
  const right = at(".gr-right"), leaf = at(".gr-leaf"), dots = at(".gr-dots"), seal = at(".gr-seal");
  at(".gr-left strong").textContent = entry.name;
  seal.textContent = entry.icon;
  at(".gr-front .gr-seal").textContent = entry.icon;
  let lines: HTMLElement[] = [], timers: ReturnType<typeof setTimeout>[] = [], shutting = false;

  const later = (ms: number, run: () => void) => { timers.push(setTimeout(run, ms)); };
  /** The right hand page changes under a turning leaf. */
  function turnTo(node: HTMLElement) {
    if (still()) { right.replaceChildren(node); return; }
    leaf.classList.remove("turning");
    void leaf.offsetWidth;                                  // so the turn starts again
    leaf.classList.add("turning");
    later(TURN * 0.2, () => right.replaceChildren(node));
  }

  return {
    el,
    place(x, y, scale) {
      el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) scale(${scale.toFixed(3)})`;
    },
    from(x, y) {
      el.style.transition = "none";
      el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) scale(.08) rotate(-40deg)`;
      el.classList.add("closed");                             // it comes out shut, and opens on its way
      void el.offsetWidth;
      el.classList.remove("closed");
      el.style.transition = "";
      el.classList.add("on");
    },
    open() {
      timers.forEach(clearTimeout);
      timers = [];
      shutting = false;
      el.classList.remove("shut");
      leaf.classList.remove("turning");
      dots.replaceChildren();
      lines = entry.lines.map(text => {
        const p = document.createElement("p");
        p.className = "gr-line";
        for (const kind of ["ghost", "ink"]) p.appendChild(Object.assign(document.createElement("span"), { className: kind, textContent: text }));
        return p;
      });
      right.replaceChildren(...lines);
    },
    write(line, done) {
      const ink = lines[line]?.querySelector<HTMLElement>(".ink");
      if (ink) ink.style.clipPath = `inset(0 ${((1 - done) * 100).toFixed(1)}% 0 0)`;
    },
    rip(line, left) {
      lines[LINES - 1 - line]?.classList.add("gone");
      const scraps = left ? 1 : 3;
      for (let i = 0; i < scraps && !still(); i++) {
        const scrap = el.appendChild(Object.assign(document.createElement("span"), { className: "gr-scrap" }));
        scrap.style.animationDelay = i * 0.12 + "s";
        later(1600, () => scrap.remove());
      }
    },
    chapter(n, of, icon, name) {
      dots.replaceChildren(...Array.from({ length: of }, (_, i) => Object.assign(document.createElement("i"), { className: i < n - 1 || (!name && i === n - 1) ? "done" : i === n - 1 ? "now" : "" })));
      const node = document.createElement("div");
      node.className = "gr-chapter";
      if (name) {
        node.append(Object.assign(document.createElement("small"), { textContent: "Chapter " + (ROMAN[n - 1] ?? n) }));
        node.append(Object.assign(document.createElement("i"), { textContent: icon }), Object.assign(document.createElement("b"), { textContent: name }));
      } else node.append(Object.assign(document.createElement("small"), { textContent: "The Book Turns" }), Object.assign(document.createElement("i"), { textContent: "✦" }));
      turnTo(node);
    },
    shut() {
      if (shutting) return;
      shutting = true;
      el.classList.add("shut");
      // gone for good until it opens again: its glow mustn't go on breathing unseen
      later(1100, () => { el.classList.remove("on"); el.remove(); });
    },
    remove() {
      timers.forEach(clearTimeout);
      timers = [];
      el.classList.remove("on", "shut");
      el.querySelectorAll(".gr-scrap").forEach(x => x.remove());
      el.remove();
    },
  };
}
