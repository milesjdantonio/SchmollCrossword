// The ultimates' styles, added to the page by their own script (so a fight without one loads none of it).
// Marks on squares move only by transform and opacity; the stage (stage.ts) loops only while an ultimate is on.
import { MAGMA_CSS } from "./cutscene-magma";
import { MAGMA_VIEW_CSS } from "./magma-view";
import { STAGE_CSS } from "./stage";

const READ_CSS = `
.ult-read { position: fixed; left: 0; right: 0; top: 40%; z-index: 622; pointer-events: none; text-align: center; }
.ult-read span { display: block; margin: .5vmin auto; font: italic 700 clamp(1.4rem, 5.2vmin, 3.4rem)/1.15 "Cinzel", "Lilita One", serif; color: #fff; text-shadow: 0 0 2vmin var(--ult-glow), 0 0 6vmin var(--ult-glow), 0 .4vmin 0 rgba(0, 0, 0, .6); opacity: 0; animation: ult-read 1.6s ease-out forwards; }
@keyframes ult-read { 0% { opacity: 0; transform: translateY(2vmin) scale(.94); letter-spacing: .2em; } 25% { opacity: 1; transform: none; letter-spacing: .02em; } 100% { opacity: 1; } }
.ult-read.still span { animation: none; opacity: 1; }
`;
export const CSS = READ_CSS + STAGE_CSS + MAGMA_CSS + MAGMA_VIEW_CSS + `
.ult-meter { position: relative; flex: 0 0 auto; width: 22px; height: 34px; border: 2.5px solid #2b2233; border-radius: 3px 9px 3px 3px;
  background: #fbf1d4; overflow: hidden; }
.ult-meter i { position: absolute; inset: 0; background: var(--ult, #7a3a8a); transform-origin: bottom; transform: scaleY(0); transition: transform .12s linear; }
.ult-meter::after { content: ""; position: absolute; left: 4px; right: 4px; top: 8px; height: 17px;
  background: repeating-linear-gradient(rgba(43,34,51,.35) 0 1.5px, transparent 1.5px 6px); }
.ult-meter.near { animation: ult-flutter .5s ease-in-out infinite alternate; }
@keyframes ult-flutter { from { transform: rotate(-9deg); } to { transform: rotate(9deg) scale(1.12); } }
.ult-canvas { position: fixed; inset: 0; z-index: 640; pointer-events: none; }
.ult-dim { position: fixed; inset: 0; z-index: 630; pointer-events: none; visibility: hidden; opacity: 0;
  background: radial-gradient(ellipse at center, transparent 55%, rgba(10, 4, 24, .5) 100%); }
.ult-title { position: fixed; left: 50%; top: 8px; z-index: 650; pointer-events: none; visibility: hidden; opacity: 0;
  translate: -50% 0; width: max-content; max-width: calc(100vw - 20px); text-align: center; padding: 8px 18px; border-radius: 16px;
  background: #1c1030; border: 2.5px solid var(--ult-glow, #ffd23f); color: #fff; box-shadow: 0 8px 24px rgba(0,0,0,.4); }
.ult-title b { display: block; font: 900 clamp(1rem, 3.4vw, 1.7rem)/1.15 var(--font-body); }
.ult-title span { display: block; font: 800 clamp(.95rem, 3vw, 1.35rem)/1.2 var(--font-display, var(--font-body)); color: var(--ult-glow, #ffd23f); }
.ult-title small { display: block; font: 800 .8rem/1.4 var(--font-body); }
.cell .ult-mark { position: absolute; inset: 0; z-index: 3; pointer-events: none; border-radius: inherit; transform: translateZ(1px);
  animation: ult-in .35s ease-out; }
@keyframes ult-in { from { opacity: 0; transform: translateZ(1px) scale(1.6); } }
.ult-mark.ult-ice { background: repeating-linear-gradient(125deg, rgba(190,232,255,.62) 0 7px, rgba(120,196,240,.42) 7px 11px);
  box-shadow: inset 0 0 0 2px #eaf9ff, inset 0 0 12px #5fb8ee; }
.ult-mark.ult-gone { border: 2px dashed #8f6cf0; background: radial-gradient(circle at 30% 28%, #fff 0 1px, transparent 2px),
  radial-gradient(circle at 72% 64%, #fff 0 1px, transparent 2px), rgba(30, 16, 64, .38); }
.ult-mark.ult-seal::after { content: "✦"; position: absolute; right: 0; bottom: 0; width: 46%; height: 46%; display: grid; place-items: center;
  border-radius: 50%; background: #ffd964; border: 1.5px solid #6b4508; color: #6b4508; font: 900 .6em/1 serif; }
.ult-mark.ult-seal { box-shadow: inset 0 0 0 3px #e8b227; }
.ult-book { position: fixed; z-index: 635; pointer-events: none; visibility: hidden; width: 260px; height: 190px; margin: -95px 0 0 -130px; }
.ult-book svg { width: 100%; height: 100%; overflow: visible; }
.ult-book .leaf-l, .ult-book .leaf-r { transform-origin: 130px 95px; transition: transform .5s cubic-bezier(.3,1.4,.5,1); }
.ult-book .clasp { transition: opacity .3s; }
.ult-book .clasp.broken { opacity: .16; }
.ult-scene { position: fixed; inset: 0; z-index: 620; pointer-events: none; overflow: hidden; animation: ult-scene 3.6s ease-in-out both; }
.ult-scene::before { content: ""; position: absolute; inset: -6%; background: var(--wash); }
.ult-scene.from-bottom::before { animation: ult-from-bottom 3.6s ease-in-out both; }
.ult-scene.from-top::before { animation: ult-from-top 3.6s ease-in-out both; }
.ult-scene.from-centre::before { animation: ult-from-centre 3.6s ease-in-out both; }
.ult-scene i { position: absolute; left: var(--x); top: -10%; font-style: normal; font-size: var(--s); opacity: 0; animation: ult-bit 2.4s ease-in var(--d) both; }
.ult-scene.from-bottom i { top: auto; bottom: -10%; animation-name: ult-bit-up; }
.ult-scene.from-centre i { top: 50%; animation-name: ult-bit-out; }
.ult-scene.still, .ult-scene.still::before, .ult-scene.still i { animation: none; }
.ult-scene.still { opacity: .75; }
.ult-scene.still i { display: none; }
@keyframes ult-scene { 0% { opacity: 0; } 14% { opacity: 1; } 78% { opacity: 1; } 100% { opacity: 0; } }
@keyframes ult-from-bottom { from { transform: translateY(100%); } 40%, 70% { transform: none; } to { transform: translateY(40%); } }
@keyframes ult-from-top { from { transform: translateY(-100%); } 40%, 70% { transform: none; } to { transform: translateY(-40%); } }
@keyframes ult-from-centre { from { transform: scale(.2); opacity: 0; } 45%, 72% { transform: none; opacity: 1; } to { transform: scale(1.4); opacity: 0; } }
@keyframes ult-bit { 0% { opacity: 0; transform: translateY(0) rotate(0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translateY(115vh) rotate(260deg); } }
@keyframes ult-bit-up { 0% { opacity: 0; transform: translateY(0) rotate(0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translateY(-115vh) rotate(-200deg); } }
@keyframes ult-bit-out { 0% { opacity: 0; transform: scale(.2); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(calc((var(--x) - 50%) * 6), -40vh) scale(2.4) rotate(160deg); } }
@keyframes ult-rumble { 0% { translate: 0 0; } 25% { translate: 2px -2px; } 50% { translate: -2px 1px; } 75% { translate: 1px 2px; } 100% { translate: 0 0; } }
.ult-mark.ult-bolt { border-radius: 50%; border: 3px solid #ffe45c; box-shadow: 0 0 10px #ffe45c, inset 0 0 8px #2c3350; }
.ult-mark.ult-rock { background: radial-gradient(circle, rgba(255, 90, 20, .55), rgba(255, 60, 0, .12) 70%); box-shadow: inset 0 0 0 3px #ff5a14, inset 0 0 16px #ff3d00; animation: ult-hot .5s ease-in-out infinite alternate; }
@keyframes ult-hot { from { opacity: .55; } to { opacity: 1; } }
.ult-mark.ult-rock::after, .ult-mark.ult-held::after { content: ""; position: absolute; right: 6%; top: 6%; width: 26%; height: 26%; border-radius: 45% 55% 40% 60%; background: #ff7a2b; }
.ult-mark.ult-held { background: radial-gradient(circle, rgba(60, 40, 50, .6), rgba(30, 20, 30, .85)); box-shadow: inset 0 0 0 3px #7fd4ff, inset 0 0 14px rgba(127, 212, 255, .8); }
.ult-mark.ult-magmalava { background: transparent; }
.ult-mark.ult-lava { background: linear-gradient(0deg, rgba(255, 90, 20, .85), rgba(255, 170, 40, .7)); box-shadow: inset 0 0 14px #ffdf80; }
.ult-mark.ult-held { box-shadow: inset 0 0 0 3px #6f6a66; }
.ult-mark.ult-held::after { background: #6f6a66; }
.ult-mark.ult-belt { top: auto; height: 14%; background: repeating-linear-gradient(115deg, #26303a 0 4px, #ffb02e 4px 8px); animation: none; }
.ult-mark[class*="ult-flag"]::after { position: absolute; right: 0; bottom: 0; width: 44%; height: 44%; display: grid; place-items: center;
  background: #ff8fb0; border: 1.5px solid #7a1f3d; border-radius: 3px; color: #3a0a1c; font: 900 .6em/1 var(--font-body); }
.ult-mark.ult-flag1::after { content: "1"; }
.ult-mark.ult-flag2::after { content: "2"; }
.ult-mark.ult-flag3::after { content: "3"; }
.ult-mark.ult-flag4::after { content: "4"; }
.ult-mark.ult-hole { background: radial-gradient(ellipse at 50% 55%, #120a04 0 48%, #6b4423 52% 68%, transparent 72%); }
.ult-mark.ult-trial { box-shadow: inset 0 0 0 3px #4fe3d0, inset 0 0 12px #4fe3d0; }
.ult-mark.ult-trial::after, .ult-mark.ult-sealed::after { content: "🔱"; position: absolute; right: 0; bottom: 0; font-size: .7em; line-height: 1; }
.ult-mark.ult-sealed { background: repeating-linear-gradient(45deg, rgba(8,58,78,.7) 0 5px, rgba(79,227,208,.5) 5px 8px); box-shadow: inset 0 0 0 3px #083a4e; }
.ult-mark.ult-swallowed { animation: ult-in .35s ease-out, ult-swim 1.7s ease-in-out .35s infinite alternate; background: repeating-linear-gradient(172deg, #d9ad5e 0 5px, #c08f3e 5px 8px); box-shadow: inset 0 0 0 2px #7a521c; }
.ult-mark.ult-overdue { background: rgba(163, 18, 31, .14); box-shadow: inset 0 0 0 2px rgba(163, 18, 31, .55); }
.ult-mark.ult-iron { background: linear-gradient(145deg, #5b5f66, #2d3036); box-shadow: inset 0 0 0 2px #ff7a2b, inset 0 0 10px #ff3d00; }
.ult-wins { position: fixed; inset: 0; z-index: 625; pointer-events: none; }
.ult-win { position: absolute; left: 0; top: 0; pointer-events: auto; border: 2px solid #1b1b2e; border-radius: 6px; background: #fff; box-shadow: 3px 4px 0 rgba(0,0,0,.35); overflow: hidden; }
.ult-win b { display: block; padding: 2px 6px; font: 800 .7rem/1.3 var(--font-body); color: #fff; background: var(--w, #3b1670); }
.ult-win button { position: absolute; right: 2px; top: 1px; width: 22px; height: 18px; padding: 0; border: 0; border-radius: 3px; cursor: pointer; background: #ff5c8a; color: #fff; font: 900 .8rem/1 var(--font-body); }
.ult-win::after { content: "!"; position: absolute; left: 50%; top: 58%; translate: -50% -50%; font: 900 1.6rem/1 var(--font-body); color: var(--w, #3b1670); }
.ult-win.c0 { --w: #3b1670; } .ult-win.c1 { --w: #0b7285; } .ult-win.c2 { --w: #a3121f; }
.cell.ult-moving { transition: translate .45s cubic-bezier(.3,1.2,.5,1); }
.ult-pop { position: absolute; left: 0; top: 0; pointer-events: none; width: 52px; height: 52px; }
.ult-pop button { pointer-events: auto; width: 100%; height: 100%; padding: 0; border: 3px solid var(--ult-glow, #fff); border-radius: 50%; cursor: pointer;
  background: rgba(20, 16, 40, .88); color: #fff; font: 900 1.5rem/1 var(--font-body); box-shadow: 0 0 14px var(--ult-glow, #fff), 0 3px 0 rgba(0,0,0,.4); }
.ult-pop-drift button { border-color: #bfe9ff; background: rgba(226, 244, 255, .94); }
.ult-pop-charge button { border-color: #ffe45c; background: #2c3350; animation: ult-pulse .5s ease-in-out infinite alternate; }
.ult-pop-twister button { width: 64px; height: 64px; margin: -8px; font-size: 2.4rem; background: rgba(200, 220, 235, .85); border-color: #fff; }
.ult-pop-key button { border-radius: 8px; border-color: #4dfcff; background: #0a0626; color: #4dfcff; font-size: 1.8rem; }
.ult-pop-invader button, .ult-pop-runner button { background: rgba(20, 16, 40, .55); border-color: transparent; box-shadow: none; font-size: 1.9rem; }
@keyframes ult-pulse { from { transform: scale(.94); } to { transform: scale(1.1); } }
.ult-mark.ult-snowed { background: repeating-linear-gradient(125deg, #fff 0 6px, #dcefff 6px 10px); box-shadow: inset 0 0 0 2px #9fd2f2; }
.ult-mark.ult-hiero { background: #d9ad5e; box-shadow: inset 0 0 0 2px #7a521c; }
.ult-mark.ult-hiero::after { content: "𓂀"; position: absolute; inset: 0; display: grid; place-items: center; color: #5c3310; font-size: .9em; }
.ult-mark.ult-water { background: linear-gradient(180deg, rgba(79, 227, 208, .28), rgba(8, 58, 78, .55)); }
@media (max-width: 760px) { .ult-pop, .ult-pop button { width: 52px; height: 52px; } }
html.ult-nocursor, html.ult-nocursor * { cursor: none !important; }
.ult-cursor { position: fixed; left: 0; top: 0; z-index: 99990; pointer-events: none; display: none; filter: drop-shadow(0 2px 2px rgba(0,0,0,.45)); }
.ult-cursor.on { display: block; }
.ult-cursor-slip svg { filter: drop-shadow(0 0 4px #9fd8ff); }
.ult-pop.slide button { animation: ult-slide 1.3s ease-in-out infinite alternate; }
@keyframes ult-slide { from { transform: translateX(-14px); } to { transform: translateX(14px); } }
.ult-gauge { position: fixed; left: 50%; top: 92px; z-index: 614; translate: -50% 0; width: min(340px, 80vw); pointer-events: none; text-align: center; }
.ult-gauge b { display: block; font: 900 .85rem/1.3 var(--font-body); color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,.8); }
.ult-gauge span { display: block; height: 12px; margin-top: 3px; border-radius: 7px; border: 2px solid #1c1030; background: rgba(28, 16, 48, .7); overflow: hidden; }
.ult-gauge i { display: block; height: 100%; transform-origin: left; transform: scaleX(0); background: var(--ult-glow, #ffd23f); transition: transform .12s linear; }
.ult-gauge.hot i { background: #ff4d4d; }
@keyframes ult-swim { from { transform: translateZ(1px) translate(-6%, 3%) scale(1.02); } to { transform: translateZ(1px) translate(6%, -3%) scale(.97); } }
@media (max-width: 760px) {
  .ult-meter { width: 15px; height: 26px; }
  .ult-meter::after { top: 5px; height: 14px; }
  .ult-title { padding: 5px 10px; top: 4px; }
  .ult-title small { font-size: .7rem; }
  .ult-book { scale: .5; }
}
@media (prefers-reduced-motion: reduce) {
  .ult-pop.slide button, .ult-meter.near, .cell .ult-mark, .ult-mark.ult-swallowed, .ult-scene, .ult-scene::before, .ult-scene i { animation: none; }
  .ult-scene { opacity: .75; }
  .ult-scene i { display: none; }
  .cell.ult-moving { transition: none; }
}
`;
