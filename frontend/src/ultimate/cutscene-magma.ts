// The Magma Wyrm's arrival, a 3.6 s cutscene over the whole screen while the fight waits: the screen darkens and
// shakes, cracks of fire run across it, lava wells up, the Wyrm rears out of it and roars, meteors streak down and
// burst, the name slams in, and everything sinks away. One-shot CSS animations on transform and opacity, removed
// when it ends. Reduced motion gets one still frame.

export const MAGMA_SECONDS = 3.6;

const CRACKS = [
  "M50 100 L46 84 L52 70 L44 56 L49 42 L40 28 L43 12",
  "M50 100 L56 86 L51 72 L60 60 L55 46 L66 34 L62 18",
  "M50 100 L38 92 L30 80 L33 66 L22 58 L20 44",
  "M50 100 L62 94 L72 82 L69 68 L80 60 L84 46",
  "M46 84 L34 78 L26 70 L12 72",
  "M56 86 L68 80 L78 74 L92 76",
];

export function magmaCutscene(bossSvg: string, tone: (f: number, f2: number, d: number, type: OscillatorType, at: number, vol: number) => void, still: boolean): HTMLElement {
  const root = document.createElement("div");
  root.className = "mc" + (still ? " still" : "");
  root.setAttribute("aria-hidden", "true");
  const embers = Array.from({ length: 46 }, (_, i) =>
    `<i style="--x:${(i * 29 + 5) % 100}%;--d:${(0.3 + (i % 13) * 0.17).toFixed(2)}s;--s:${(0.5 + (i % 5) * 0.3).toFixed(1)};--w:${(i % 7) - 3}vw"></i>`).join("");
  const meteors = Array.from({ length: 9 }, (_, i) => {
    const x = 8 + ((i * 41) % 84);
    const at = (1.7 + i * 0.16).toFixed(2);
    return `<b class="mc-met" style="--x:${x}%;--at:${at}s"></b><u class="mc-hit" style="--x:${x + 14}%;--at:${(+at + 0.45).toFixed(2)}s"></u>`;
  }).join("");
  const ash = Array.from({ length: 34 }, (_, i) =>
    `<i style="--x:${(i * 43 + 3) % 100}%;--d:${(i % 11) * 0.27}s;--s:${(0.6 + (i % 4) * 0.35).toFixed(2)}"></i>`).join("");
  const plume = [0, 1, 2, 3, 4, 5, 6].map(i =>
    `<s style="--x:${(i % 3 - 1) * 5}vmin;--d:${(i * 0.32).toFixed(2)}s;--s:${(1 + (i % 4) * 0.4).toFixed(2)}"></s>`).join("");
  root.innerHTML = `
    <div class="mc-dark"></div>
    <div class="mc-stage">
      <div class="mc-volcano">
        <svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMax slice"><path d="M-10 100 L52 46 Q70 30 82 34 L96 40 L104 40 L118 34 Q130 30 148 46 L210 100Z"/><path class="rim" d="M82 34 L96 40 L104 40 L118 34"/></svg>
        <div class="mc-plume">${plume}</div>
      </div>
      <svg class="mc-cracks" viewBox="0 0 100 100" preserveAspectRatio="none">${CRACKS.map((d, i) => `<path d="${d}" style="--n:${i}"/>`).join("")}</svg>
      <div class="mc-glow"></div>
      <i class="mc-fall l"></i><i class="mc-fall r"></i>
      <div class="mc-wyrm"><div class="mc-breath"></div><div class="mc-roar"></div>${bossSvg}</div>
      <div class="mc-lava"><svg viewBox="0 0 200 40" preserveAspectRatio="none"><path d="M0 14 Q 12 4 25 14 T 50 14 T 75 14 T 100 14 T 125 14 T 150 14 T 175 14 T 200 14 V40 H0Z"/></svg><div class="mc-pool"></div></div>
      ${meteors}
      <div class="mc-embers">${embers}</div>
      <div class="mc-ash">${ash}</div>
      <div class="mc-ring"></div>
    </div>
    <div class="mc-flash"></div>
    <div class="mc-bar top"></div><div class="mc-bar bottom"></div>
    <div class="mc-title"><span>Rising Lava</span><em>Meteor Shower</em></div>`;
  document.body.append(root);
  setTimeout(() => root.remove(), MAGMA_SECONDS * 1000 + 150);
  if (still) return root;
  // the sound: a rumble, the roar, whistles and bursts for each meteor, the title's boom
  tone(48, 34, 3.2, "sawtooth", 0, 0.1);
  tone(90, 45, 1.2, "triangle", 0.4, 0.09);
  tone(120, 420, 0.5, "sawtooth", 1.15, 0.07);
  tone(420, 70, 0.9, "sawtooth", 1.5, 0.11);
  tone(160, 60, 0.7, "square", 1.55, 0.06);
  for (let i = 0; i < 9; i++) {
    const at = 1.7 + i * 0.16 + 0.45;
    tone(1500 - i * 70, 220, 0.45, "sawtooth", at - 0.45, 0.03);
    tone(110 - i * 4, 40, 0.3, "triangle", at, 0.08);
  }
  tone(70, 30, 0.9, "sawtooth", 2.0, 0.13);
  tone(200, 50, 0.6, "square", 2.0, 0.05);
  return root;
}

export const MAGMA_CSS = `
.mc { position: fixed; inset: 0; z-index: 640; pointer-events: none; overflow: hidden; animation: mc-shake .09s linear 40; }
.mc * { pointer-events: none; }
@keyframes mc-shake { 0% { transform: translate(0, 0); } 25% { transform: translate(-.5vmin, .4vmin); } 50% { transform: translate(.4vmin, -.5vmin); } 75% { transform: translate(-.3vmin, -.3vmin); } 100% { transform: translate(0, 0); } }
.mc-dark { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 80%, rgba(110, 20, 0, .8), rgba(14, 2, 0, .94) 70%); opacity: 0; animation: mc-dark 3.6s ease-in-out forwards; }
@keyframes mc-dark { 0% { opacity: 0; } 10% { opacity: 1; } 84% { opacity: 1; } 100% { opacity: 0; } }
.mc-cracks { position: absolute; inset: 0; width: 100%; height: 100%; }
.mc-cracks path { fill: none; stroke: #ffb347; vector-effect: non-scaling-stroke; stroke-width: 3px; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 6px #ff5a14) drop-shadow(0 0 16px #ff3d00); stroke-dasharray: 140; stroke-dashoffset: 140; opacity: 0; animation: mc-crack 3.4s ease-out forwards; animation-delay: calc(.1s + var(--n) * .12s); }
@keyframes mc-crack { 0% { opacity: 1; stroke-dashoffset: 140; } 25% { stroke-dashoffset: 0; opacity: 1; } 80% { opacity: 1; stroke-dashoffset: 0; } 100% { opacity: 0; stroke-dashoffset: 0; } }
.mc-glow { position: absolute; left: 50%; bottom: -10%; width: 120vmin; height: 90vmin; margin-left: -60vmin; background: radial-gradient(circle, rgba(255, 160, 40, .75), rgba(255, 70, 10, .3) 45%, transparent 70%); opacity: 0; transform: scale(.4); animation: mc-glow 3.4s ease-out .3s forwards; }
@keyframes mc-glow { 0% { opacity: 0; transform: scale(.4); } 40% { opacity: 1; transform: scale(1.1); } 100% { opacity: 0; transform: scale(1.3); } }
.mc-wyrm { position: absolute; left: 50%; bottom: 0; width: min(78vmin, 90vw); height: min(78vmin, 90vw); margin-left: calc(min(78vmin, 90vw) / -2); transform: translateY(105%); filter: drop-shadow(0 0 3vmin #ff5a14) drop-shadow(0 0 9vmin rgba(255, 90, 20, .7)); animation: mc-rear 3.5s cubic-bezier(.2, .8, .2, 1) .45s forwards; }
.mc-wyrm svg { position: absolute; inset: 0; width: 100%; height: 100%; }
@keyframes mc-rear { 0% { transform: translateY(105%) scale(.9); } 28% { transform: translateY(14%) scale(1); } 36% { transform: translateY(8%) scale(1.14) rotate(-2deg); } 44% { transform: translateY(10%) scale(1.04) rotate(1deg); } 80% { transform: translateY(12%) scale(1.07); } 100% { transform: translateY(110%) scale(.95); } }
.mc-roar { position: absolute; left: 50%; top: 32%; width: 40%; height: 40%; margin-left: -20%; border-radius: 50%; background: radial-gradient(circle, rgba(255, 240, 180, .9), rgba(255, 120, 30, .5) 40%, transparent 70%); opacity: 0; animation: mc-roar 1s ease-out 1.5s forwards; }
@keyframes mc-roar { 0% { opacity: 0; transform: scale(.3); } 30% { opacity: 1; } 100% { opacity: 0; transform: scale(3.4); } }
.mc-lava { position: absolute; left: -2%; right: -2%; bottom: 0; height: 70%; transform: translateY(102%); animation: mc-rise 3.5s cubic-bezier(.35, .1, .3, 1) forwards; }
.mc-lava svg { position: absolute; left: 0; top: -3vmin; width: 100%; height: 6vmin; fill: #ff7a1c; filter: drop-shadow(0 -1vmin 2vmin #ffd070); animation: mc-wave .9s ease-in-out infinite alternate; }
.mc-pool { position: absolute; left: 0; right: 0; top: 2.9vmin; bottom: 0; background: linear-gradient(180deg, #ff7a1c, #ff4a0a 30%, #a81c04 70%, #4a0800); }
@keyframes mc-rise { 0% { transform: translateY(102%); } 40% { transform: translateY(44%); } 78% { transform: translateY(40%); } 100% { transform: translateY(104%); } }
@keyframes mc-wave { from { transform: translateX(-1.5%) scaleY(1); } to { transform: translateX(1.5%) scaleY(1.35); } }
.mc-embers i { position: absolute; left: var(--x); bottom: -4%; width: calc(.9vmin * var(--s) + 2px); height: calc(.9vmin * var(--s) + 2px); border-radius: 50%; background: #ffd27a; box-shadow: 0 0 1.2vmin #ff7a1c; opacity: 0; animation: mc-ember 2.2s ease-out var(--d) infinite; }
@keyframes mc-ember { 0% { opacity: 0; transform: translate(0, 0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--w), -95vh); } }
.mc-met { position: absolute; top: -20%; left: var(--x); width: 1.6vmin; height: 20vmin; border-radius: 50%; background: linear-gradient(180deg, transparent, #ff9a3c 55%, #fff6c8); box-shadow: 0 0 3vmin 1vmin rgba(255, 110, 20, .8); opacity: 0; transform: rotate(-22deg); animation: mc-meteor .45s ease-in var(--at) forwards; }
@keyframes mc-meteor { 0% { opacity: 1; transform: translate(0, 0) rotate(-22deg); } 100% { opacity: 1; transform: translate(14vw, 128vh) rotate(-22deg); } }
.mc-hit { position: absolute; top: 74%; left: var(--x); width: 16vmin; height: 16vmin; margin: -8vmin 0 0 -8vmin; border-radius: 50%; background: radial-gradient(circle, #fff6c8, rgba(255, 140, 30, .8) 35%, transparent 70%); opacity: 0; animation: mc-burst .5s ease-out var(--at) forwards; }
@keyframes mc-burst { 0% { opacity: 1; transform: scale(.2); } 100% { opacity: 0; transform: scale(2.6); } }
.mc-ring { position: absolute; left: 50%; top: 55%; width: 30vmin; height: 30vmin; margin: -15vmin 0 0 -15vmin; border-radius: 50%; border: 1vmin solid #ffd27a; box-shadow: 0 0 4vmin #ff5a14, inset 0 0 4vmin #ff5a14; opacity: 0; animation: mc-wave-out 1s ease-out 1.5s forwards; }
@keyframes mc-wave-out { 0% { opacity: 1; transform: scale(.2); } 100% { opacity: 0; transform: scale(5); } }
.mc-flash { position: absolute; inset: 0; background: #fff2cc; mix-blend-mode: screen; opacity: 0; animation: mc-flash .5s ease-out 1.95s forwards; }
@keyframes mc-flash { 0% { opacity: .85; } 100% { opacity: 0; } }
.mc-title { position: absolute; left: 0; right: 0; top: 14%; text-align: center; font-family: "Lilita One", "Rye", system-ui, sans-serif; text-transform: uppercase; opacity: 0; animation: mc-title 1.55s ease-out 2s forwards; }
.mc-title span { display: block; font-size: clamp(2.6rem, 11vmin, 8rem); line-height: 1; color: #fff1b8; letter-spacing: .04em; -webkit-text-stroke: .5vmin #7a1400; text-shadow: 0 .6vmin 0 #b02a04, 0 0 4vmin #ff6a14, 0 0 10vmin #ff3d00; }
.mc-title em { display: block; margin-top: 1vmin; font-style: normal; font-size: clamp(1.1rem, 3.6vmin, 2.4rem); color: #ffb347; letter-spacing: .3em; text-shadow: 0 0 2vmin #ff5a14; opacity: 0; animation: mc-sub .5s ease-out 2.4s forwards; }
@keyframes mc-title { 0% { opacity: 0; transform: scale(3.2) rotate(-4deg); } 12% { opacity: 1; transform: scale(.96) rotate(-1deg); } 20% { transform: scale(1.04) rotate(-1deg); } 75% { opacity: 1; transform: scale(1) rotate(-1deg); } 100% { opacity: 0; transform: scale(1.1) translateY(-3vh) rotate(-1deg); } }
@keyframes mc-sub { from { opacity: 0; letter-spacing: .8em; } to { opacity: 1; letter-spacing: .3em; } }
.mc-stage { position: absolute; inset: 0; transform-origin: 50% 70%; animation: mc-zoom 3.6s ease-in-out forwards; }
@keyframes mc-zoom { 0% { transform: scale(1); } 40% { transform: scale(1.04); } 42% { transform: scale(1.16); } 52% { transform: scale(1.07); } 100% { transform: scale(1.12); } }
.mc-bar { position: absolute; left: 0; right: 0; height: 11vh; background: #000; transform: translateY(0); animation: mc-bar 3.6s ease-in-out forwards; }
.mc-bar.top { top: 0; --o: -100%; } .mc-bar.bottom { bottom: 0; --o: 100%; }
@keyframes mc-bar { 0% { transform: translateY(var(--o)); } 10%, 88% { transform: none; } 100% { transform: translateY(var(--o)); } }
.mc-volcano { position: absolute; left: 0; right: 0; bottom: 0; height: 80%; opacity: 0; animation: mc-vol 3.4s ease-out .1s forwards; }
.mc-volcano svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.mc-volcano path { fill: #1a0603; stroke: #5a1405; stroke-width: 2px; vector-effect: non-scaling-stroke; }
.mc-volcano path.rim { fill: none; stroke: #ff9a3c; stroke-width: 4px; filter: drop-shadow(0 0 8px #ff5a14); }
@keyframes mc-vol { 0% { opacity: 0; transform: translateY(8%); } 25% { opacity: .95; transform: none; } 100% { opacity: .95; } }
.mc-plume { position: absolute; left: 50%; top: 14%; width: 0; height: 0; }
.mc-plume s { position: absolute; left: var(--x); top: 0; width: calc(15vmin * var(--s)); height: calc(15vmin * var(--s)); margin: -7vmin 0 0 -7vmin; border-radius: 50%; background: radial-gradient(circle, rgba(255, 190, 90, .85), rgba(190, 60, 14, .6) 45%, rgba(40, 16, 10, .55) 72%, transparent); filter: blur(.6vmin); opacity: 0; animation: mc-puff 2.2s ease-out infinite; animation-delay: var(--d); }
@keyframes mc-puff { 0% { opacity: 0; transform: translateY(6vmin) scale(.4); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(-48vmin) scale(1.9); } }
.mc-fall { position: absolute; top: 0; width: 2.6vmin; height: 0; background: linear-gradient(180deg, #ff3d00, #ffb347 70%, #fff2c0); box-shadow: 0 0 3vmin #ff5a14; border-radius: 0 0 1.3vmin 1.3vmin; animation: mc-fall 3.4s ease-in .5s forwards; }
.mc-fall.l { left: 7%; } .mc-fall.r { right: 9%; animation-delay: .8s; }
@keyframes mc-fall { 0% { height: 0; opacity: 1; } 55% { height: 95%; opacity: 1; } 100% { height: 95%; opacity: 0; } }
.mc-breath { position: absolute; left: 50%; bottom: 62%; width: 22%; height: 130%; margin-left: -11%; transform-origin: 50% 100%; transform: scaleY(0); background: radial-gradient(ellipse at 50% 100%, #fff6c8, #ffb347 22%, rgba(255, 90, 20, .8) 48%, transparent 72%); filter: blur(.5vmin); opacity: 0; animation: mc-breath .95s ease-out 1.5s forwards; }
@keyframes mc-breath { 0% { opacity: 1; transform: scaleY(0) scaleX(.5); } 25% { opacity: 1; transform: scaleY(1) scaleX(1); } 60% { opacity: .9; transform: scaleY(1.1) scaleX(1.25); } 100% { opacity: 0; transform: scaleY(1.2) scaleX(1.5); } }
.mc-ash i { position: absolute; left: var(--x); top: -3%; width: calc(.55vmin * var(--s) + 1px); height: calc(.55vmin * var(--s) + 1px); background: #8a817c; border-radius: 40%; opacity: 0; animation: mc-ash 2.6s linear infinite; animation-delay: var(--d); }
@keyframes mc-ash { 0% { opacity: 0; transform: translate(0, 0) rotate(0); } 15% { opacity: .85; } 100% { opacity: 0; transform: translate(-6vw, 108vh) rotate(260deg); } }
.mc.still .mc-stage { animation: none; }
.mc.still .mc-bar { transform: none; animation: none; }
.mc.still .mc-volcano { opacity: .9; }
.mc.still .mc-plume, .mc.still .mc-fall, .mc.still .mc-breath, .mc.still .mc-ash { display: none; }

.mc.still, .mc.still * { animation: none !important; }
.mc.still .mc-dark { opacity: 1; }
.mc.still .mc-wyrm { transform: translateY(14%); }
.mc.still .mc-lava { transform: translateY(46%); }
.mc.still .mc-title { opacity: 1; }
.mc.still .mc-title em { opacity: 1; }
.mc.still .mc-cracks path, .mc.still .mc-met, .mc.still .mc-hit, .mc.still .mc-embers, .mc.still .mc-ring, .mc.still .mc-flash, .mc.still .mc-roar { display: none; }
`;
