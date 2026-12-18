// The looks the Magma Wyrm's lava and meteors can wear, each a way of drawing the same things: the lava body, a meteor
// with its target, the burst where it lands, and the steam. All five are SVG that moves by transform and opacity.
export interface Style {
  name: string;
  lava(width: number, cell: number, height: number): string;
  meteor(radius: number): string;
  target(): string;
  burst(): string;
  cloud: string;
}

// ---- 1. Inked: flat colour with thick warm-dark outlines, like the boss art ----
const INK = "#2a1220", ROCK = "#4b2a2a", ROCK_HI = "#7a4a3e";
/** A row of round scallops: a lip of lava. */
function scallops(width: number, step: number, rise: number, y: number) {
  let d = `M${-step} ${y}`;
  for (let x = -step; x < width + step; x += step) d += ` a${step / 2} ${rise} 0 0 1 ${step} 0`;
  return d;
}

function inkedLava(w: number, cell: number, h: number) {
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
function inkedMeteor(r: number) {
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

function inkedTarget() {
  const ticks = [0, 90, 180, 270].map(a => `<path d="M0 -58 L-9 -44 L9 -44Z" transform="rotate(${a})" fill="#ff7a1c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`).join("");
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true">
    <circle r="40" fill="rgba(255, 110, 30, .22)" stroke="${INK}" stroke-width="11"/>
    <circle r="40" fill="none" stroke="#ff9a3c" stroke-width="5" stroke-dasharray="14 9"/>
    ${ticks}</svg>`;
}

function inkedBurst() {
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

const inkedCloud = `<svg viewBox="-60 -40 120 80" aria-hidden="true"><path d="M-44 20 a20 20 0 0 1 4 -36 a26 26 0 0 1 46 -10 a22 22 0 0 1 38 22 a16 16 0 0 1 -4 24Z" fill="#f4f8fb" stroke="rgba(60, 40, 60, .55)" stroke-width="4" stroke-linejoin="round"/><path d="M-30 8 q10 -10 22 -4" fill="none" stroke="#cfe3ee" stroke-width="4" stroke-linecap="round"/></svg>`;


// ---- shared by the other four ----
const jitter = (i: number) => ((i * 9301 + 49297) % 233280) / 233280;
/** A smooth wave across the width at y. */
function wave(width: number, step: number, amp: number, y: number) {
  let d = `M${-step} ${y} q${step / 4} ${-amp} ${step / 2} 0`;
  for (let x = -step; x < width + step; x += step / 2) d += ` t${step / 2} 0`;
  return d;
}
const polyStar = (r1: number, r2: number, n: number, rot = 0) =>
  Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 + rot, r = i % 2 ? r2 : r1; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(" ");
const flying = (n: number, pick: (i: number) => string) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 + 0.4, d = 70 + (i % 3) * 22;
  return `<span class="mv-chunk" style="--dx:${(Math.cos(a) * d).toFixed(0)};--dy:${(Math.sin(a) * d * 0.7 - 30).toFixed(0)};--fall:${70 + (i % 3) * 25};--sz:${0.13 + (i % 3) * 0.05}">${pick(i)}</span>`;
}).join("");
const LIP = 0.9;

// ---- 2. Paper: layers of cut paper, each with the shadow it casts on the one below ----
const PAPER_SHADOW = "rgba(50, 10, 4, .38)";
function paperLava(w: number, cell: number, h: number) {
  const L = cell * LIP, sh = cell * 0.09;
  const layer = (y: number, step: number, amp: number, fill: string) => {
    const d = `${wave(w, step, amp, y)} V${h} H${-step}Z`;
    return `<path d="${d}" transform="translate(0 ${sh})" fill="${PAPER_SHADOW}"/><path d="${d}" fill="${fill}"/>`;
  };
  const shard = (x: number, y: number, s: number) => { const d = `M0 0 l${s * 0.8} ${-s * 0.2} l${s * 0.7} ${s * 0.25} l${-s * 0.3} ${s * 0.4} l${-s * 0.9} ${s * 0.05}Z`; return `<g class="mv-plate" transform="translate(${x} ${y})"><path d="${d}" transform="translate(0 ${sh})" fill="${PAPER_SHADOW}"/><path d="${d}" fill="#5b2a1c"/><path d="M${s * 0.1} ${s * 0.04} l${s * 0.6} ${-s * 0.18}" stroke="#8a4a2e" stroke-width="3" stroke-linecap="round"/></g>`; };
  const dot = (x: number, y: number, r: number, d: string) => `<g class="mv-bub" style="--d:${d}s"><circle cx="${x}" cy="${y + sh * 0.6}" r="${r}" fill="${PAPER_SHADOW}"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffd27a"/></g>`;
  let extras = "";
  for (let i = 0; i < 5; i++) extras += shard(((i * 0.23 + 0.06) % 1) * w, L + cell * (1 + (i % 3) * 0.85), cell * (0.9 + (i % 2) * 0.35));
  for (let i = 0; i < 6; i++) extras += dot(((i * 0.17 + 0.07) % 1) * w, L + cell * (0.5 + (i % 3) * 0.5), cell * (0.09 + (i % 3) * 0.04), (i * 0.7).toFixed(2));
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    ${layer(L + cell * 1.3, cell * 1.5, cell * 0.2, "#8f1d0a")}
    ${layer(L + cell * 0.62, cell * 1.1, cell * 0.17, "#c93a0d")}
    <g class="mv-lip b">${layer(L, cell * 0.9, cell * 0.14, "#ff6a1a")}</g>
    <g class="mv-lip a"><path d="${wave(w, cell * 0.9, cell * 0.14, L - cell * 0.02)}" fill="none" stroke="#ffc15a" stroke-width="${cell * 0.1}" stroke-linecap="round"/></g>
    ${extras}</svg>`;
}
function paperMeteor(r: number) {
  const k = r / 17, s = 3;
  const flame = (d: string, fill: string) => `<path d="${d}" transform="translate(${s} ${s})" fill="${PAPER_SHADOW}"/><path d="${d}" fill="${fill}"/>`;
  return `<svg viewBox="-150 -50 200 100" width="${200 * k}" height="${100 * k}" style="left:${-150 * k}px;top:${-50 * k}px" aria-hidden="true">
    <g class="mv-tail">${flame("M-8 -14 L-70 -34 L-52 -14 L-120 -20 L-60 -2 L-146 2 L-58 8 L-98 24 L-8 14Z", "#d9330c")}${flame("M-8 -9 L-52 -20 L-42 -6 L-92 -6 L-44 4 L-70 14 L-8 9Z", "#ff8a22")}${flame("M-8 -4 L-34 -8 L-30 0 L-58 2 L-30 6 L-8 4Z", "#ffe08a")}</g>
    ${flame("M-17 -3 L-9 -17 L6 -15 L17 -4 L14 9 L2 17 L-12 12Z", "#5b2a1c")}
    <path d="M-9 -17 L6 -15 L0 -2Z" fill="#8a4a2e"/><path d="M17 -4 L14 9 L0 -2Z" fill="#3e1a10"/><path d="M-17 -3 L-12 12 L0 -2Z" fill="#6e3524"/></svg>`;
}
function paperTarget() {
  const notch = Array.from({ length: 8 }, (_, i) => `<circle r="7" cx="0" cy="-42" transform="rotate(${i * 45})" fill="#fff4d6"/>`).join("");
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true"><circle r="50" cy="4" fill="${PAPER_SHADOW}"/><circle r="50" fill="#ff6a1a"/>${notch}<circle r="30" cy="3" fill="${PAPER_SHADOW}"/><circle r="30" fill="#fff4d6"/><circle r="14" cy="2" fill="${PAPER_SHADOW}"/><circle r="14" fill="#c93a0d"/></svg>`;
}
function paperBurst() {
  const star = (r1: number, r2: number, fill: string, dy: number) => `<polygon points="${polyStar(r1, r2, 8, dy * 0.07)}" transform="translate(0 ${dy})" fill="${PAPER_SHADOW}"/><polygon points="${polyStar(r1, r2, 8, dy * 0.07)}" fill="${fill}"/>`;
  const bit = (i: number) => `<svg viewBox="-12 -12 24 24"><rect x="-8" y="-5" width="16" height="10" rx="1" fill="${["#ff6a1a", "#ffc15a", "#5b2a1c"][i % 3]}" stroke="${PAPER_SHADOW}" stroke-width="2"/></svg>`;
  return `<svg class="mv-star" viewBox="-60 -60 120 120" aria-hidden="true">${star(56, 30, "#c93a0d", 5)}${star(44, 24, "#ff6a1a", 4)}${star(30, 17, "#ffd27a", 3)}</svg>
    <svg class="mv-shock" viewBox="-60 -60 120 120" aria-hidden="true"><circle r="46" fill="none" stroke="${PAPER_SHADOW}" stroke-width="8" transform="translate(0 3)"/><circle r="46" fill="none" stroke="#ffc15a" stroke-width="7"/></svg>
    <svg class="mv-scorch" viewBox="-60 -60 120 120" aria-hidden="true"><path d="M-40 -6 L-22 -34 L8 -26 L36 -30 L42 0 L26 34 L-6 40 L-34 28Z" fill="#3e1a10"/><path d="M-30 -2 L-18 -24 L6 -18 L28 -22" fill="none" stroke="#7a3a22" stroke-width="5" stroke-linecap="round"/></svg>${flying(8, bit)}`;
}
const paperCloud = `<svg viewBox="-60 -40 120 80" aria-hidden="true"><g fill="${PAPER_SHADOW}" transform="translate(0 5)"><circle cx="-26" cy="8" r="20"/><circle cx="0" cy="-4" r="26"/><circle cx="28" cy="8" r="20"/><rect x="-26" y="8" width="54" height="20"/></g><g fill="#fffaf0"><circle cx="-26" cy="8" r="20"/><circle cx="0" cy="-4" r="26"/><circle cx="28" cy="8" r="20"/><rect x="-26" y="8" width="54" height="20"/></g></svg>`;

// ---- 3. Watercolour: pigment washed on wet paper, edges bleeding and darker where it pooled ----
const WC = "#e8531f", WC2 = "#f59a2a", WC3 = "#b3261e", WCDARK = "#3a1d18";
const wcDefs = (cell: number) => `<defs>
  <filter id="mvwc" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${(cell * 0.4).toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="mvwcs" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${(cell * 0.28).toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".6"/></filter>
  <filter id="mvgrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .1  0 0 0 0 .05  0 0 0 1.3 -.55"/></filter></defs>`;
function wcLava(w: number, cell: number, h: number) {
  const L = cell * LIP;
  const body = (y: number, step: number, amp: number) => `${wave(w, step, amp, y)} V${h} H${-step}Z`;
  const wash = (d: string, fill: string, op: number) => `<path d="${d}" fill="${fill}" opacity="${op}" filter="url(#mvwc)"/><path d="${d}" fill="none" stroke="${WC3}" stroke-width="${cell * 0.1}" opacity=".4" filter="url(#mvwc)"/>`;
  const front = body(L, cell * 1.1, cell * 0.16);
  const bloom = (x: number, y: number, r: number, c: string) => `<g class="mv-plate"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".55" filter="url(#mvwcs)"/></g>`;
  let extra = "";
  for (let i = 0; i < 6; i++) extra += bloom(((i * 0.19 + 0.08) % 1) * w, L + cell * (0.8 + (i % 3) * 0.9), cell * (0.5 + (i % 2) * 0.25), i % 2 ? WC2 : WC3);
  for (let i = 0; i < 5; i++) extra += `<g class="mv-bub" style="--d:${(i * 0.8).toFixed(2)}s"><circle cx="${((i * 0.21 + 0.1) % 1) * w}" cy="${L + cell * (0.5 + (i % 3) * 0.5)}" r="${cell * 0.1}" fill="none" stroke="#ffe3a0" stroke-width="3" opacity=".9" filter="url(#mvwcs)"/></g>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${wcDefs(cell)}
    ${wash(body(L + cell * 1.3, cell * 1.6, cell * 0.2), WC3, 0.85)}${wash(body(L + cell * 0.6, cell * 1.2, cell * 0.18), WC, 0.85)}${wash(front, WC2, 0.92)}
    <clipPath id="mvclip"><path d="${front}"/></clipPath>
    <g clip-path="url(#mvclip)"><rect x="0" y="${L - cell}" width="${w}" height="${h}" fill="#fff" filter="url(#mvgrain)" style="mix-blend-mode:multiply" opacity=".6"/></g>
    <g class="mv-lip a"><path d="${wave(w, cell * 1.1, cell * 0.16, L + cell * 0.18)}" fill="none" stroke="#ffe08a" stroke-width="${cell * 0.16}" stroke-linecap="round" opacity=".75" filter="url(#mvwcs)"/></g>
    ${extra}</svg>`;
}
function wcMeteor(r: number) {
  const k = r / 17;
  const brush = (d: string, c: string, wd: number, op: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${wd}" stroke-linecap="round" opacity="${op}" filter="url(#mvwcs)"/>`;
  return `<svg viewBox="-150 -50 200 100" width="${200 * k}" height="${100 * k}" style="left:${-150 * k}px;top:${-50 * k}px" aria-hidden="true">${wcDefs(r * 3)}
    <g class="mv-tail">${brush("M-10 -6 C -60 -26 -100 -14 -146 -2", WC, 22, 0.8)}${brush("M-10 4 C -60 20 -96 10 -130 4", WC2, 15, 0.85)}${brush("M-10 0 C -50 -4 -80 -2 -108 2", "#ffe08a", 8, 0.95)}
    <circle cx="-120" cy="-24" r="3" fill="${WC}" opacity=".7"/><circle cx="-92" cy="26" r="2.5" fill="${WC2}" opacity=".7"/><circle cx="-70" cy="-30" r="2" fill="${WC3}" opacity=".7"/></g>
    <path d="M-17 -3 L-9 -17 L6 -15 L17 -4 L14 9 L2 17 L-12 12Z" fill="${WCDARK}" filter="url(#mvwcs)"/><path d="M-10 -10 L2 -12 L8 -4" fill="none" stroke="#a86a4a" stroke-width="3" stroke-linecap="round" opacity=".8" filter="url(#mvwcs)"/></svg>`;
}
function wcTarget() {
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true">${wcDefs(40)}<circle r="40" fill="${WC2}" opacity=".3" filter="url(#mvwc)"/><circle r="40" fill="none" stroke="${WC}" stroke-width="9" stroke-dasharray="46 12 20 8" stroke-linecap="round" opacity=".9" filter="url(#mvwcs)"/><circle r="40" fill="none" stroke="${WC3}" stroke-width="3" opacity=".5" filter="url(#mvwcs)"/>
    ${[0, 90, 180, 270].map(a => `<path d="M0 -62 L0 -46" stroke="${WC3}" stroke-width="7" stroke-linecap="round" transform="rotate(${a})" opacity=".85" filter="url(#mvwcs)"/>`).join("")}</svg>`;
}
function wcBurst() {
  const drops = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.2, d = 34 + (i % 3) * 8; return `<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d).toFixed(1)}" r="${3 + (i % 3) * 2}" fill="${i % 2 ? WC : WC3}"/><path d="M${(Math.cos(a) * 14).toFixed(1)} ${(Math.sin(a) * 14).toFixed(1)} L${(Math.cos(a) * (d - 4)).toFixed(1)} ${(Math.sin(a) * (d - 4)).toFixed(1)}" stroke="${WC}" stroke-width="${2 + (i % 2)}" stroke-linecap="round"/>`; }).join("");
  const blot = () => `<svg viewBox="-12 -12 24 24"><circle r="8" fill="${WCDARK}" opacity=".85"/><circle cx="4" cy="-3" r="3" fill="${WCDARK}" opacity=".6"/></svg>`;
  return `<svg class="mv-star" viewBox="-60 -60 120 120" aria-hidden="true">${wcDefs(40)}<g filter="url(#mvwcs)"><circle r="46" fill="${WC2}" opacity=".5"/><circle r="30" fill="${WC}" opacity=".85"/><circle r="15" fill="#ffe08a"/>${drops}</g></svg>
    <svg class="mv-shock" viewBox="-60 -60 120 120" aria-hidden="true">${wcDefs(40)}<circle r="46" fill="none" stroke="${WC}" stroke-width="6" opacity=".7" filter="url(#mvwcs)"/></svg>
    <svg class="mv-scorch" viewBox="-60 -60 120 120" aria-hidden="true">${wcDefs(40)}<path d="M-40 -6 L-22 -34 L8 -26 L36 -30 L42 0 L26 34 L-6 40 L-34 28Z" fill="${WCDARK}" opacity=".7" filter="url(#mvwc)"/><circle r="10" fill="${WC}" opacity=".6" filter="url(#mvwcs)"/></svg>${flying(7, blot)}`;
}
const wcCloud = `<svg viewBox="-60 -40 120 80" aria-hidden="true">${wcDefs(30)}<g fill="#bfd4e0" opacity=".75" filter="url(#mvwc)"><circle cx="-26" cy="8" r="20"/><circle cx="0" cy="-4" r="26"/><circle cx="28" cy="8" r="20"/><rect x="-26" y="8" width="54" height="20"/></g><path d="M-40 26 q40 8 80 0" fill="none" stroke="#7d97a8" stroke-width="3" opacity=".4" filter="url(#mvwcs)"/></svg>`;

// ---- 4. Woodcut: dark ink line and hatching with one spot colour printed slightly off ----
const WK = "#1b1210", WKO = "#ff6a1a", WKP = "#f6e7c6";
const wkDefs = `<defs><pattern id="mvhatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><line x1="0" y1="0" x2="0" y2="10" stroke="${WK}" stroke-width="2.4"/></pattern><pattern id="mvhatch2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><line x1="0" y1="0" x2="0" y2="6" stroke="${WK}" stroke-width="1.6"/></pattern></defs>`;
function wkLava(w: number, cell: number, h: number) {
  const L = cell * LIP;
  const body = `${wave(w, cell * 1.0, cell * 0.14, L)} V${h} H${-cell}Z`;
  const lines = [0, 0.3, 0.68, 1.12, 1.66].map((o, i) => `<path d="${wave(w, cell * (1.1 + i * 0.16), cell * (0.15 - i * 0.015), L + cell * o)}" fill="none" stroke="${WK}" stroke-width="${(4.5 - i * 0.6).toFixed(1)}" stroke-linecap="round"/>`).join("");
  const shard = (x: number, y: number, s: number) => `<g class="mv-plate" transform="translate(${x} ${y})"><path d="M0 0 l${s * 0.8} ${-s * 0.2} l${s * 0.7} ${s * 0.25} l${-s * 0.3} ${s * 0.4} l${-s * 0.9} ${s * 0.05}Z" fill="${WK}"/><path d="M${s * 0.15} ${s * 0.02} l${s * 0.5} ${-s * 0.12} M${s * 0.3} ${s * 0.18} l${s * 0.3} ${-s * 0.04}" stroke="${WKO}" stroke-width="3" stroke-linecap="round"/></g>`;
  let extras = "";
  for (let i = 0; i < 5; i++) extras += shard(((i * 0.23 + 0.06) % 1) * w, L + cell * (1 + (i % 3) * 0.85), cell * (0.9 + (i % 2) * 0.35));
  for (let i = 0; i < 6; i++) extras += `<g class="mv-bub" style="--d:${(i * 0.7).toFixed(2)}s"><circle cx="${((i * 0.17 + 0.07) % 1) * w}" cy="${L + cell * (0.5 + (i % 3) * 0.5)}" r="${cell * (0.1 + (i % 3) * 0.04)}" fill="none" stroke="${WK}" stroke-width="3.5"/></g>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${wkDefs}
    <path d="${body}" transform="translate(5 4)" fill="${WKO}"/>
    <clipPath id="mvwk"><path d="${body}"/></clipPath>
    <g clip-path="url(#mvwk)"><rect x="0" y="${L + cell * 0.7}" width="${w}" height="${h}" fill="url(#mvhatch)" opacity=".7"/><rect x="0" y="${L + cell * 1.6}" width="${w}" height="${h}" fill="url(#mvhatch2)" opacity=".85"/></g>
    <g class="mv-lip b">${lines}</g>${extras}</svg>`;
}
function wkMeteor(r: number) {
  const k = r / 17;
  const streak = (y: number, len: number, wd: number, c: string, dx = 0) => `<path d="M${-10 + dx} ${y} L${-10 - len + dx} ${y * 0.4} L${-10 + dx} ${y + wd}Z" fill="${c}"/>`;
  return `<svg viewBox="-150 -50 200 100" width="${200 * k}" height="${100 * k}" style="left:${-150 * k}px;top:${-50 * k}px" aria-hidden="true">
    <g class="mv-tail">${streak(-14, 120, 6, WKO, 4)}${streak(-6, 146, 5, WK)}${streak(2, 100, 6, WKO, 4)}${streak(8, 130, 5, WK)}${streak(-1, 80, 4, WKO)}</g>
    <path d="M-16 -4 L-8 -17 L6 -15 L17 -4 L14 9 L2 17 L-11 12 L-18 4Z" transform="translate(3 3)" fill="${WKO}"/>
    <path d="M-16 -4 L-8 -17 L6 -15 L17 -4 L14 9 L2 17 L-11 12 L-18 4Z" fill="${WK}"/>
    <path d="M-10 -8 l10 -3 M-12 -2 l16 -5 M-8 5 l14 -6 M-2 11 l12 -6" stroke="${WKO}" stroke-width="1.8" stroke-linecap="round"/></svg>`;
}
function wkTarget() {
  const ticks = [0, 90, 180, 270].map(a => `<path d="M0 -62 L-8 -46 L8 -46Z" transform="rotate(${a})" fill="${WK}"/>`).join("");
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true">${wkDefs}<circle r="40" transform="translate(5 4)" fill="${WKO}" opacity=".6"/><circle r="40" fill="none" stroke="${WK}" stroke-width="10"/><circle r="40" fill="url(#mvhatch2)" opacity=".5"/>${ticks}<path d="M-12 0 H12 M0 -12 V12" stroke="${WK}" stroke-width="4" stroke-linecap="round"/></svg>`;
}
function wkBurst() {
  const spikes = (r1: number, r2: number, n: number) => polyStar(r1, r2, n);
  const bit = () => `<svg viewBox="-12 -12 24 24"><path d="M-9 -3 L-3 -10 L8 -6 L10 4 L2 10 L-8 6Z" fill="${WK}"/><path d="M-4 -4 l8 -2 M-5 2 l10 -3" stroke="${WKO}" stroke-width="2"/></svg>`;
  return `<svg class="mv-star" viewBox="-60 -60 120 120" aria-hidden="true">${wkDefs}<polygon points="${spikes(54, 20, 12)}" transform="translate(4 3)" fill="${WKO}"/><polygon points="${spikes(54, 20, 12)}" fill="${WKP}" stroke="${WK}" stroke-width="4" stroke-linejoin="round"/><polygon points="${spikes(30, 14, 12)}" fill="url(#mvhatch2)"/><circle r="9" fill="${WK}"/></svg>
    <svg class="mv-shock" viewBox="-60 -60 120 120" aria-hidden="true"><circle r="46" fill="none" stroke="${WK}" stroke-width="7"/><circle r="38" fill="none" stroke="${WK}" stroke-width="2.5" stroke-dasharray="8 6"/></svg>
    <svg class="mv-scorch" viewBox="-60 -60 120 120" aria-hidden="true">${wkDefs}<path d="M-40 -6 L-22 -34 L8 -26 L36 -30 L42 0 L26 34 L-6 40 L-34 28Z" fill="url(#mvhatch)"/><path d="M-40 -6 L-22 -34 L8 -26 L36 -30 L42 0 L26 34 L-6 40 L-34 28Z" fill="none" stroke="${WK}" stroke-width="4" stroke-linejoin="round"/></svg>${flying(7, bit)}`;
}
const wkCloud = `<svg viewBox="-60 -40 120 80" aria-hidden="true">${wkDefs}<path d="M-44 20 a20 20 0 0 1 4 -36 a26 26 0 0 1 46 -10 a22 22 0 0 1 38 22 a16 16 0 0 1 -4 24Z" transform="translate(4 3)" fill="${WKO}" opacity=".5"/><path d="M-44 20 a20 20 0 0 1 4 -36 a26 26 0 0 1 46 -10 a22 22 0 0 1 38 22 a16 16 0 0 1 -4 24Z" fill="${WKP}" stroke="${WK}" stroke-width="4" stroke-linejoin="round"/><path d="M-30 12 q14 -12 30 -4 M-10 22 q20 -10 40 -2" fill="none" stroke="${WK}" stroke-width="2" opacity=".7"/></svg>`;

// ---- 5. Stained glass: panes of ruby, amber and gold held by black lead, lit from behind ----
const LEAD = "#16100e", GLASS = ["#a3121a", "#c62318", "#e8761a", "#f29a1e", "#ffc83a"];
function glassLava(w: number, cell: number, h: number) {
  const L = cell * LIP, pw = cell * 0.95, ph = cell * 0.88;
  const cols = Math.ceil(w / pw) + 2, rows = Math.ceil((h - L) / ph) + 1;
  const P: [number, number][][] = [];
  for (let r = 0; r <= rows; r++) {
    P.push([]);
    for (let c = 0; c <= cols; c++) {
      const j = (n: number) => (jitter(r * 97 + c * 31 + n) - 0.5) * cell * 0.3;
      P[r]!.push([(c - 1) * pw + (r % 2 ? pw * 0.3 : 0) + j(1), L + r * ph + (r === 0 ? j(2) * 0.6 : j(2))]);
    }
  }
  let panes = "", glow = "", n = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = P[r]![c]!, b = P[r]![c + 1]!, d = P[r + 1]![c + 1]!, e = P[r + 1]![c]!;
      const depth = Math.min(1, r / (rows * 0.7)), pick = Math.min(GLASS.length - 1, Math.floor((1 - depth * 0.75) * GLASS.length * 0.999 - jitter(n + 5) * 1.6 + 0.4));
      const fill = GLASS[Math.max(0, pick)]!;
      const pts = [a, b, d, e];
      panes += `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ")}" fill="${fill}" stroke="${LEAD}" stroke-width="${cell * 0.1}" stroke-linejoin="round"/>`;
      const mx = (a[0] + b[0] + d[0] + e[0]) / 4, my = (a[1] + b[1] + d[1] + e[1]) / 4;
      const inner = pts.map(p => `${(mx + (p[0] - mx) * 0.5).toFixed(1)},${(my + (p[1] - my) * 0.5).toFixed(1)}`).join(" ");
      if (jitter(n + 9) > 0.35) glow += `<polygon class="${jitter(n + 3) > 0.7 ? "mv-crack" : ""}" points="${inner}" fill="#fff4c0" opacity="${(0.16 + jitter(n + 1) * 0.22).toFixed(2)}"/>`;
      n++;
    }
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g class="mv-lip b">${panes}</g><g class="mv-lip a">${glow}</g></svg>`;
}
function glassMeteor(r: number) {
  const k = r / 17;
  const shard = (x: number, y: number, s: number, c: string) => `<polygon points="${x},${y - s} ${x + s * 0.7},${y} ${x},${y + s} ${x - s * 0.7},${y}" fill="${c}" stroke="${LEAD}" stroke-width="3" stroke-linejoin="round"/>`;
  return `<svg viewBox="-150 -50 200 100" width="${200 * k}" height="${100 * k}" style="left:${-150 * k}px;top:${-50 * k}px" aria-hidden="true">
    <g class="mv-tail">${shard(-40, 0, 14, "#f29a1e")}${shard(-70, -6, 10, "#e8761a")}${shard(-92, 6, 8, "#ffc83a")}${shard(-112, -2, 6, "#c62318")}${shard(-128, 4, 4, "#ffc83a")}</g>
    <polygon points="-17,-3 -9,-17 6,-15 17,-4 14,9 2,17 -12,12" fill="#a3121a" stroke="${LEAD}" stroke-width="5" stroke-linejoin="round"/>
    <polygon points="-17,-3 -9,-17 6,-15 17,-4 14,9 2,17 -12,12" fill="none" stroke="#ffc83a" stroke-width="1.6"/>
    <path d="M-9 -17 L0 -2 L-17 -3 M6 -15 L0 -2 L14 9 M0 -2 L2 17" fill="none" stroke="${LEAD}" stroke-width="2.4"/><polygon points="-9,-17 6,-15 0,-2" fill="#e8761a"/><polygon points="14,9 2,17 0,-2" fill="#c62318"/></svg>`;
}
function glassTarget() {
  const petal = Array.from({ length: 8 }, (_, i) => `<ellipse cx="0" cy="-42" rx="10" ry="16" transform="rotate(${i * 45})" fill="${GLASS[i % 2 ? 2 : 0]}" stroke="${LEAD}" stroke-width="3.5"/>`).join("");
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true"><circle r="62" fill="rgba(255, 200, 60, .16)"/>${petal}<circle r="28" fill="#ffc83a" stroke="${LEAD}" stroke-width="5"/><circle r="14" fill="#c62318" stroke="${LEAD}" stroke-width="4"/></svg>`;
}
function glassBurst() {
  const shards = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, a2 = ((i + 1) / 12) * Math.PI * 2, r = 54 - (i % 3) * 8; return `<polygon points="0,0 ${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)} ${(Math.cos(a2) * (r - 6)).toFixed(1)},${(Math.sin(a2) * (r - 6)).toFixed(1)}" fill="${GLASS[(i * 2) % GLASS.length]}" stroke="${LEAD}" stroke-width="3.5" stroke-linejoin="round"/>`; }).join("");
  const tri = (i: number) => `<svg viewBox="-12 -12 24 24"><polygon points="-9,6 0,-10 10,4" fill="${GLASS[i % GLASS.length]}" stroke="${LEAD}" stroke-width="3" stroke-linejoin="round"/></svg>`;
  return `<svg class="mv-star" viewBox="-60 -60 120 120" aria-hidden="true">${shards}<circle r="10" fill="#fff4c0" stroke="${LEAD}" stroke-width="3"/></svg>
    <svg class="mv-shock" viewBox="-60 -60 120 120" aria-hidden="true"><circle r="46" fill="none" stroke="${LEAD}" stroke-width="8"/><circle r="46" fill="none" stroke="#ffc83a" stroke-width="3"/></svg>
    <svg class="mv-scorch" viewBox="-60 -60 120 120" aria-hidden="true"><circle r="40" fill="rgba(160, 20, 28, .28)"/><path d="M0 0 L-40 -10 M0 0 L-24 -38 M0 0 L10 -42 M0 0 L38 -16 M0 0 L34 24 M0 0 L0 42 M0 0 L-34 28 M-26 -8 L-14 -24 L8 -26 L26 -10 L22 14 L2 28 L-20 18Z" fill="none" stroke="${LEAD}" stroke-width="2.6" stroke-linejoin="round"/></svg>${flying(8, tri)}`;
}
const glassCloud = `<svg viewBox="-60 -40 120 80" aria-hidden="true"><path d="M-44 20 a20 20 0 0 1 4 -36 a26 26 0 0 1 46 -10 a22 22 0 0 1 38 22 a16 16 0 0 1 -4 24Z" fill="#cfe8f2" stroke="${LEAD}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-40 -14 L-10 -34 L8 -24 L30 -30 L40 -6 L-20 4Z" fill="#eaf6fb" opacity=".8"/><path d="M-14 6 V22 M14 -2 V20 M-38 4 H40" stroke="${LEAD}" stroke-width="2.4"/></svg>`;

export const STYLES: Style[] = [
  { name: "Inked", lava: inkedLava, meteor: inkedMeteor, target: inkedTarget, burst: inkedBurst, cloud: inkedCloud },
  { name: "Paper", lava: paperLava, meteor: paperMeteor, target: paperTarget, burst: paperBurst, cloud: paperCloud },
  { name: "Watercolour", lava: wcLava, meteor: wcMeteor, target: wcTarget, burst: wcBurst, cloud: wcCloud },
  { name: "Woodcut", lava: wkLava, meteor: wkMeteor, target: wkTarget, burst: wkBurst, cloud: wkCloud },
  { name: "Stained Glass", lava: glassLava, meteor: glassMeteor, target: glassTarget, burst: glassBurst, cloud: glassCloud },
];
