// What the Kernel Panic looks like: old error windows forking open over the squares, static creeping in, a progress
// bar filling toward the wipe, and four arrows to press to hold it back.
import type { Make } from "./custom-views";
import { ARROWS, PANIC, type PanicShow } from "./effects-new";
import { captureKeys } from "./keys";
import { clamp, ease, hash, INK, type Kit, kitView, markCss } from "./kit";

export const PANIC_CSS = markCss("static", "background:repeating-linear-gradient(90deg,rgba(235,235,245,.9) 0 2px,rgba(30,28,48,.95) 2px 5px,rgba(150,150,170,.9) 5px 6px,rgba(20,18,36,.95) 6px 9px),#222;box-shadow:inset 0 0 8px 2px rgba(255,77,210,.8)")
  + `
.uk-panel.kpanic-arrows{inset:auto;z-index:41;left:0;top:0;width:max-content;padding:8px 10px 10px;overflow:visible;pointer-events:auto;text-align:center;color:#fff;background:#16204a;border:3px solid #ff4dd2;box-shadow:0 0 0 2px #1b1626,0 10px 30px rgba(0,0,0,.55);font:700 13px monospace}
.kpanic-arrows.last{border-color:#fff36a}
.kpanic-seq{display:flex;gap:6px;justify-content:center;margin:6px 0 8px}
.kpanic-seq b{width:36px;height:36px;display:grid;place-items:center;font-size:24px;background:#0b1030;border:2px solid #47529a}
.kpanic-seq b.got{background:#0d5a44;border-color:#6dffb0}
.kpanic-seq b.now{border-color:#fff36a;box-shadow:0 0 10px #fff36a}
.kpanic-pad{display:flex;gap:6px;justify-content:center}
.kpanic-pad button{width:46px;height:40px;padding:0;font-size:22px;color:#fff;background:#2a3470;border:2px solid #7a86d8;cursor:pointer;touch-action:manipulation}
.kpanic-pad button:active{background:#ff4dd2}
.kpanic-seq svg,.kpanic-pad svg{width:22px;height:22px;fill:currentColor}
`;

/** A drawn arrow (the page would swap an arrow character for one of its own icons). */
function arrow(key: string) {
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), path = document.createElementNS(ns, "path");
  svg.setAttribute("viewBox", "-12 -12 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.style.transform = `rotate(${ARROWS.indexOf(key) * 90}deg)`;
  path.setAttribute("d", "M0 -9 L8 0 H3.5 V9 H-3.5 V0 H-8 Z");
  svg.append(path);
  return svg;
}
const TITLES = ["ERROR", "FAULT", "0x0000", "PANIC", "OOPS", "SEGV", "HALT", "BOOM"];

function errorWindow(k: Kit<PanicShow>, x: number, y: number, w: number, age: number, title: number, urgent: number) {
  const { ctx } = k, h = w * 0.78, grow = ease(clamp(age / 0.18));
  const l = x - (w * grow) / 2, top = y - (h * grow) / 2, ww = w * grow, hh = h * grow;
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(l + 5, top + 6, ww, hh);
  ctx.fillStyle = "#d9d6e8"; ctx.fillRect(l, top, ww, hh);
  ctx.fillStyle = urgent > 0.65 && Math.floor(k.t * 12) % 2 ? "#ff3b5c" : "#2b3a9a"; ctx.fillRect(l + 3, top + 3, ww - 6, hh * 0.27);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(l, top, ww, hh);
  if (grow < 0.9) return;
  ctx.font = `700 ${Math.round(w * 0.15)}px monospace`; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff";
  ctx.fillText(TITLES[title % TITLES.length]!, l + 6, top + hh * 0.17);
  const bx = l + ww - hh * 0.25;
  ctx.fillStyle = "#e8e4f4"; ctx.fillRect(bx, top + 5, hh * 0.21, hh * 0.21);
  k.line([[bx + 3, top + 8], [bx + hh * 0.21 - 3, top + 5 + hh * 0.21 - 3]], INK, 2);
  k.line([[bx + hh * 0.21 - 3, top + 8], [bx + 3, top + 5 + hh * 0.21 - 3]], INK, 2);
  k.oval(l + ww * 0.25, top + hh * 0.6, w * 0.13, w * 0.13, "#e8452f", INK, 2);
  k.line([[l + ww * 0.25 - 4, top + hh * 0.6 - 4], [l + ww * 0.25 + 4, top + hh * 0.6 + 4]], "#fff", 2.6);
  k.line([[l + ww * 0.25 + 4, top + hh * 0.6 - 4], [l + ww * 0.25 - 4, top + hh * 0.6 + 4]], "#fff", 2.6);
  for (let i = 0; i < 2; i++) k.line([[l + ww * 0.44, top + hh * (0.52 + i * 0.14)], [l + ww * (0.9 - i * 0.14), top + hh * (0.52 + i * 0.14)]], "#6c6890", 3);
  ctx.fillStyle = "#1b1626"; ctx.fillRect(l + 4, top + hh - 7, (ww - 8) * urgent, 3);
}

export const createPanicView: Make = (host, still, click, tone, shake) => {
  let panel: HTMLElement | null = null, off: (() => void) | null = null, shown = "", gone = false;
  const close = () => { off?.(); off = null; panel?.remove(); panel = null; };
  function press(key: string) { click("key:" + key); tone(520 + ARROWS.indexOf(key) * 130, 520 + ARROWS.indexOf(key) * 130, 0.08, "square", 0, 0.05); }
  function build() {
    panel = document.createElement("div");
    panel.className = "uk uk-panel kpanic-arrows";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Press the arrows");
    const title = document.createElement("div"), seq = document.createElement("div"), pad = document.createElement("div");
    seq.className = "kpanic-seq"; pad.className = "kpanic-pad";
    for (const key of ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"]) {
      const el = document.createElement("button");
      el.type = "button"; el.append(arrow(key)); el.tabIndex = -1; el.dataset.key = key; el.setAttribute("aria-label", key.slice(5));
      el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); press(key); });
      pad.append(el);
    }
    panel.append(title, seq, pad);
    document.body.append(panel);
    off = captureKeys(k => ARROWS.includes(k), press);
    shown = "";
  }

  const base = kitView<PanicShow>("panic", "#ff4dd2", k => {
    const { ctx, board: b, t, state: s } = k, c = b.cell, mid = b.left + b.side / 2, floor = b.top + b.side;
    const up = ease(clamp(t / 2.4)), done = clamp((t - PANIC.bar.full - 0.8) / 2), frame = Math.floor(t * 16);
    ctx.fillStyle = `rgba(12,16,44,${0.42 * up * (1 - done)})`; ctx.fillRect(0, 0, b.w, b.h);
    if (k.once("omen")) { k.tone(60, 62, 2.6, "sawtooth", 0, 0.08); k.tone(120, 121, 2.6, "square", 0, 0.03); }
    // static that thickens as the bar fills, kept off the board
    const dots = Math.round(260 * s.bar * up * (1 - done));
    for (let i = 0; i < dots; i++) {
      const x = hash(i, frame) * b.w, y = hash(i, frame + 7) * b.h;
      if (x > b.left - 8 && x < b.left + b.side + 8 && y > b.top - 8 && y < floor + 8) continue;
      ctx.fillStyle = i % 3 ? "rgba(230,230,245,.55)" : "rgba(255,77,210,.6)";
      ctx.fillRect(x, y, 3 + hash(i, 3) * 9, 2.4);
    }
    // the bar
    const bw = Math.min(b.w - 40, Math.max(b.side, 320)), bx = mid - bw / 2, by = Math.max(10, b.top - c * 1.05), bh = Math.max(20, c * 0.4);
    ctx.save(); ctx.globalAlpha = clamp((t - 2) / 0.8) * (1 - done);
    ctx.fillStyle = "#d9d6e8"; ctx.fillRect(bx - 6, by - 6, bw + 12, bh + 12);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(bx - 6, by - 6, bw + 12, bh + 12);
    ctx.fillStyle = "#0b1030"; ctx.fillRect(bx, by, bw, bh);
    const blocks = 24;
    for (let i = 0; i < blocks * s.bar; i++) { ctx.fillStyle = i > blocks * 0.75 ? "#ff3b5c" : i > blocks * 0.45 ? "#ffb02e" : "#ff4dd2"; ctx.fillRect(bx + 2 + i * (bw - 4) / blocks, by + 3, (bw - 4) / blocks - 3, bh - 6); }
    ctx.font = `800 ${Math.round(bh * 0.66)}px monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    const label = s.result === "ok" ? "HALTED AT 99%" : `WIPING ${Math.floor(s.bar * 100)}%`;
    ctx.strokeText(label, mid, by + bh / 2); ctx.fillText(label, mid, by + bh / 2);
    ctx.restore();

    for (const w of s.windows) {
      const age = t - w.from, after = t - w.crash, x = k.cx(w.c), y = k.cy(w.r);
      if (age < 0) continue;
      if (w.shut) { if (k.once("shut:" + w.id)) { k.puff(x, y, 10, "217,214,232", c * 3, c * 0.11, "chunk", 0.5, c * 8); k.tone(900, 180, 0.12, "square", 0, 0.05); } continue; }
      if (after < 0 && !s.result) {
        if (k.once("open:" + w.id)) k.tone(400 + (w.title % 6) * 90, 300, 0.1, "square", 0, 0.045);
        errorWindow(k, x, y, c * 1.12, age, w.title, clamp(age / PANIC.window));
        k.hit(w.id, x, y, Math.max(52, c * 1.1), "Shut the window");
      } else if (after >= 0 && after < 0.4 && !s.result) {
        if (k.once("crash:" + w.id)) { k.puff(x, y, 14, "255,77,210", c * 4, c * 0.1, "spark", 0.4); k.tone(140, 50, 0.3, "sawtooth", 0, 0.09); k.shake(5, 220); }
        errorWindow(k, x + (hash(w.title, frame) - 0.5) * 14, y, c * 1.12 * (1 - after), 1, w.title, 1);
      }
    }

    // the arrows asked for
    const seq = s.seq;
    if (seq.open && !gone) {
      if (!panel) { build(); k.tone(880, 1320, 0.2, "square", 0, 0.06); }
      if (panel) {
        const key = seq.keys.join() + seq.typed + seq.last + Math.ceil(seq.left);
        if (key !== shown) {
          shown = key;
          panel.classList.toggle("last", seq.last);
          (panel.children[0] as HTMLElement).textContent = (seq.last ? "LAST CHANCE  " : "HOLD THE BAR  ") + Math.max(0, Math.ceil(seq.left)) + "s";
          (panel.children[1] as HTMLElement).replaceChildren(...seq.keys.map((a, i) => { const el = document.createElement("b"); el.append(arrow(a)); el.dataset.key = a; el.className = i < seq.typed ? "got" : i === seq.typed ? "now" : ""; return el; }));
        }
        const w = panel.offsetWidth, h = panel.offsetHeight;
        const under = floor + 12 + h <= b.h - 4, beside = b.left - w - 14 >= 4;
        const left = under || !beside ? clamp(mid - w / 2, 4, b.w - w - 4) : b.left - w - 14;
        panel.style.transform = `translate(${left}px,${clamp(under ? floor + 12 : floor - h, 4, b.h - h - 4)}px)`;
      }
    } else if (panel) close();

    if (s.result && k.once("result")) {
      const ok = s.result === "ok";
      k.shake(ok ? 8 : 22, 800); k.flash(ok ? 0.4 : 1);
      if (ok) [659, 784, 1047].forEach((f, i) => k.tone(f, f, 0.12, "square", i * 0.09, 0.06)); else { k.tone(240, 24, 1.8, "sawtooth", 0, 0.22); k.tone(61, 60, 1.6, "square", 0, 0.08); }
      for (const w of s.windows) if (!w.shut && t < w.crash) k.puff(k.cx(w.c), k.cy(w.r), 12, "217,214,232", c * 4, c * 0.12, "chunk", 0.8, c * 8);
      for (let i = 0; i < 6; i++) k.puff(b.left + b.side * i / 5, b.top + hash(i) * b.side, ok ? 6 : 16, ok ? "110,255,176" : "230,230,245", c * 5, c * 0.12, "chunk", 1, c * 6);
    }
  })(host, still, click, tone, shake);

  return {
    tick: effect => base.tick(effect),
    drain() { gone = true; close(); base.drain(); },
    stop() { gone = true; close(); base.stop(); },
  };
};
