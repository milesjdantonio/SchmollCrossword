// A trial: the boss knock-out (Bosses.ko) with GSAP doing the movement. Only the demo page uses it.
// The beats, sounds, particles and length are the knock-out's own; what moves, and how, is new.
// The timeline is moved by the game's frame clock from wall time (GSAP_PLAN.md), not by a clock of its own.
import { gsap } from "gsap";

const END = 3.35; // seconds, as long as the knock-out it stands beside

const CRACKS = "M50 50 L30 10 M50 50 L80 20 M50 50 L90 60 M50 50 L60 95 M50 50 L10 70 M30 10 L20 0 M80 20 L95 8 M10 70 L0 76";

// the sixteen pieces, cut as Bosses.ko cuts them, each with the way it flies
function pieces(art: string) {
  const cols = 4, rows = 4;
  const out: { html: string; dx: number; dy: number; rot: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let q = 0; q < cols; q++) {
      const j = (v: number, i: number) => Math.max(0, Math.min(100, v + ((i * 37 + r * 11 + q * 7) % 9) - 4));
      const x0 = (q * 100) / cols, x1 = ((q + 1) * 100) / cols, y0 = (r * 100) / rows, y1 = ((r + 1) * 100) / rows;
      const poly = `${j(x0, 1)}% ${j(y0, 2)}%, ${j(x1, 3)}% ${j(y0, 4)}%, ${j(x1, 5)}% ${j(y1, 6)}%, ${j(x0, 7)}% ${j(y1, 8)}%`;
      const angle = Math.atan2((y0 + y1) / 2 - 50, (x0 + x1) / 2 - 50);
      out.push({
        html: `<div class="kog-piece" style="clip-path:polygon(${poly})">${art}</div>`,
        dx: Math.cos(angle) * (300 + r * 40),
        dy: Math.sin(angle) * (300 + q * 40) - 120,
        rot: (q - 1.5) * 50 + (r - 1.5) * 30,
      });
    }
  }
  return out;
}

export async function koGsap(c: Cinematic, world: string): Promise<void> {
  const b = Bosses.info(world) as { name: string; color: string; arena: string[] };
  const art = Bosses.svg(world);
  const cut = pieces(art);
  const still = U.motion() === "still";
  const el = U.el("div", { class: "bfx-ko kog", style: { "--boss": b.color, "--a1": b.arena[0], "--a2": b.arena[1] }, "aria-hidden": "true",
    html: `<div class="kog-bg"></div><div class="kog-boss">${art}<svg class="kog-cracks" viewBox="0 0 100 100" preserveAspectRatio="none"><path pathLength="100" d="${CRACKS}"/></svg></div>
      <div class="kog-shards">${cut.map(p => p.html).join("")}</div><div class="kog-text"><small>${U.esc(b.name.toUpperCase())}</small><b>DEFEATED!</b></div>` });
  document.getElementById("overlay")!.appendChild(el);

  const find = <T extends Element = HTMLElement>(sel: string) => el.querySelector(sel) as unknown as T;
  const bg = find(".kog-bg"), boss = find(".kog-boss"), cracks = find<SVGElement>(".kog-cracks"), line = find<SVGPathElement>(".kog-cracks path");
  const shards = find(".kog-shards"), text = find(".kog-text"), bossArt = find<SVGElement>(".kog-boss .boss-art");
  const bits = [...el.querySelectorAll<HTMLElement>(".kog-piece")];

  gsap.set([boss, shards, text], { xPercent: -50, yPercent: -50 });
  gsap.set(boss, still ? { scale: 1 } : { scale: 0.15, rotation: -18 });
  gsap.set(shards, { autoAlpha: 0 });
  gsap.set(text, still ? { autoAlpha: 0 } : { autoAlpha: 0, scale: 3.2, rotation: -7 });
  gsap.set(line, { strokeDasharray: 100, strokeDashoffset: still ? 0 : 100 });

  const mid = () => ({ x: innerWidth / 2, y: innerHeight * 0.45 });
  const big = () => Math.max(innerWidth, innerHeight);
  const tl = gsap.timeline({ paused: true });

  // 0 s: it slams into view
  tl.to(bg, { autoAlpha: 1, duration: 0.35 }, 0);
  if (!still) {
    tl.to(boss, { scale: 1, rotation: 0, duration: 0.6, ease: "elastic.out(1, 0.55)" }, 0);
    // it shudders harder and harder, swelling, until it breaks
    for (let i = 0; i < 12; i++) {
      const push = 3 + i * 1.6;
      tl.to(boss, { x: i % 2 ? push : -push, rotation: (i % 2 ? 1 : -1) * i * 0.25, duration: 0.055, ease: "sine.inOut" }, 0.62 + i * 0.056);
    }
    tl.to(boss, { scale: 1.12, duration: 0.5, ease: "power2.in" }, 0.8);
  }

  // 0.7 s: the cracks run out from the middle
  tl.call(() => {
    Sound.play("thud");
    FX.burst({ ...mid(), n: 24, colors: ["#ffffff", "#ffd23f"], shape: "spark", glow: true, speed: [200, 500], gravity: 300, drag: 1.3, life: [0.3, 0.6], size: [1.5, 3] });
  }, [], 0.7);
  tl.set(cracks, { autoAlpha: 1 }, 0.7);
  tl.set(bossArt, { filter: "brightness(1.4) saturate(.6)" }, 0.7);
  if (!still) {
    tl.to(line, { strokeDashoffset: 0, duration: 0.42, ease: "power3.out" }, 0.7);
    tl.to(boss, { scaleY: 0.9, duration: 0.06 }, 0.7);
    tl.to(boss, { scaleY: 1.06, duration: 0.14, ease: "back.out(3)" }, 0.76);
  }

  // 1.3 s: it bursts; the pieces are thrown and fall
  tl.call(() => {
    FX.flash("#fff", 400, 0.8);
    Sound.play("boom");
    const at = mid();
    FX.burst({ ...at, n: 90, colors: ["#fff", b.color, "#ffd23f", "#ff5c6c"], shape: "star", speed: [250, 750], gravity: 500, life: [0.7, 1.5], size: [3, 9] });
    FX.ring({ ...at, color: b.color, r1: big() * 0.6, width: 20, dur: 0.9 });
    FX.ring({ ...at, color: "#ffffff", r1: big() * 0.4, width: 9, dur: 0.6 });
    FX.burst({ ...at, n: 40, colors: [b.color, "#ffffff"], shape: "pixel", speed: [200, 650], gravity: 700, life: [0.8, 1.4], size: [5, 10], spin: 10 });
    FX.burst({ ...at, n: 10, colors: ["rgba(60,50,60,.45)", "rgba(110,100,110,.4)"], shape: "circle", speed: [40, 120], gravity: -40, drag: 1.5, life: [1, 1.6], size: [14, 26] });
  }, [], 1.3);
  tl.set(boss, { autoAlpha: 0 }, 1.3);
  tl.set(shards, { autoAlpha: 1 }, 1.3);
  if (still) {
    tl.set(shards, { autoAlpha: 0 }, 1.3);
    tl.set(text, { autoAlpha: 1 }, 1.3);
  } else {
    bits.forEach((bit, i) => {
      const p = cut[i]!;
      const late = (i % 4) * 0.012;
      tl.to(bit, { x: p.dx * 1.25, rotation: p.rot * 3, scale: 0.65, duration: 1.45, ease: "power2.out" }, 1.3 + late);
      // up first, then down off the screen
      tl.to(bit, { y: p.dy * 0.8, duration: 0.45, ease: "power2.out" }, 1.3 + late);
      tl.to(bit, { y: () => innerHeight * 0.75 + p.dy * 0.3, duration: 1.0, ease: "power2.in" }, 1.75 + late);
      tl.to(bit, { autoAlpha: 0, duration: 0.35 }, 2.35 + late);
    });
    // the word is stamped down, and gives once as it lands
    tl.to(text, { autoAlpha: 1, scale: 1, rotation: -3, duration: 0.28, ease: "power4.in" }, 1.34);
    tl.to(text, { scaleX: 1.14, scaleY: 0.86, duration: 0.07 }, 1.62);
    tl.to(text, { scaleX: 1, scaleY: 1, duration: 0.45, ease: "elastic.out(1.2, 0.4)" }, 1.69);
  }

  // 3 s: gone
  tl.to(el, { autoAlpha: 0, duration: 0.3 }, 3.0);
  tl.set({}, {}, END);

  Sound.play("boom");
  FX.shake(12, 500);

  // moved from wall time, so a slow frame never slows the scene down; the timer keeps it going in a hidden tab
  const began = performance.now();
  let over = false;
  const step = () => {
    if (over || c.skipped) return false;
    const t = Math.min(END, (performance.now() - began) / 1000);
    tl.totalTime(t, false);
    return t < END;
  };
  const stopFrames = U.frames.add(step, 60, 0, "ko-trial");
  const timer = setInterval(step, 100);
  const stop = () => {
    over = true;
    stopFrames();
    clearInterval(timer);
    tl.kill();                       // never progress(1): that would fire every beat still to come
  };
  c.cleanup(() => {
    stop();
    el.remove();
  });
  await c.wait(END * 1000);
}
