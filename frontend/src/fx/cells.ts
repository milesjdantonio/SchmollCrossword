import gsap from "gsap";
import type { BoardFx } from "../stores/game";

/** Plays a board effect on the given cell elements with transform-only GSAP tweens; returns a canceller. */
export function playCellFx(fx: BoardFx, el: (r: number, c: number) => HTMLElement | undefined): () => void {
  const targets = fx.cells.map(([r, c]) => el(r, c)).filter((e): e is HTMLElement => !!e);
  if (!targets.length) return () => {};
  const tl = gsap.timeline({ onComplete: () => gsap.set(targets, { clearProps: "transform" }) });
  switch (fx.kind) {
    case "win":
      tl.fromTo(targets, { y: 0, scale: 1 }, { keyframes: { y: [0, -6, 0], scale: [1, 1.05, 1] }, duration: 0.42, ease: "power1.out", stagger: 0.028 });
      break;
    case "wave":
      tl.to(targets, { keyframes: { y: [0, -6, 1, 0], scale: [1, 1.08, 0.98, 1] }, duration: 0.6, ease: "power1.out", stagger: 0.04 });
      break;
    case "shake":
      tl.to(targets, { keyframes: { x: [0, -5, 5, -3, 3, 0], rotation: [0, -3, 3, 0, 0, 0] }, duration: 0.45, ease: "none" });
      break;
    case "lock":
      tl.to(targets, { keyframes: { scale: [1, 1.05, 1] }, duration: 0.4, ease: "power2.out", stagger: 0.03 });
      break;
    case "flip":
      tl.fromTo(targets, { rotationY: 180, transformPerspective: 300 }, { rotationY: 0, duration: 0.55, ease: "power2.out", stagger: 0.04 });
      break;
  }
  return () => { tl.kill(); gsap.set(targets, { clearProps: "transform" }); };
}
