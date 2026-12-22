// What the Total System Crash looks like: the picture tearing, colours splitting, scan lines, squares turned to
// garbage glyphs, and a recovery screen over the board where the reboot code has to be typed.
import type { Make } from "./custom-views";
import { CRASH, type CrashShow } from "./effects-new";
import { captureKeys } from "./keys";
import { clamp, ease, hash, INK, kitView, markCss, TAU } from "./kit";

export const SYS_CSS = markCss("glitch", "background:repeating-linear-gradient(0deg,rgba(10,6,30,.95) 0 4px,rgba(255,40,190,.85) 4px 6px,rgba(10,6,30,.95) 6px 11px,rgba(60,250,255,.8) 11px 13px);box-shadow:3px 0 0 rgba(255,40,190,.8),-3px 0 0 rgba(60,250,255,.8)")
  + markCss("boot", "background:rgba(8,4,28,.86);box-shadow:inset 0 0 0 1px rgba(77,252,255,.45)")
  + `
.uk-panel.crash-boot{inset:auto;z-index:41;left:0;top:0;box-sizing:border-box;width:min(360px,94vw);padding:14px 14px 12px;overflow:visible;pointer-events:auto;text-align:center;color:#dffcff;background:rgba(9,5,30,.96);border:3px solid #4dfcff;box-shadow:6px 0 0 rgba(255,40,190,.7),-6px 0 0 rgba(77,252,255,.45),0 14px 40px rgba(0,0,0,.6);font-family:monospace;animation:crash-in .25s steps(5) both}
.crash-boot h3{margin:0 0 8px;font-size:15px;letter-spacing:.06em;color:#ff5ad2}
.crash-code{display:flex;justify-content:center;gap:6px;margin:6px 0 10px}
.crash-code b{width:34px;height:44px;display:grid;place-items:center;font-size:27px;background:#140b3c;border:2px solid #4b3d8f}
.crash-code b.got{background:#0d5a44;border-color:#6dffb0;color:#eafff3}
.crash-code b.now{border-color:#fff36a;box-shadow:0 0 12px #fff36a;animation:crash-blink .5s steps(2) infinite}
.crash-time{height:8px;background:#241a52;margin-bottom:10px}
.crash-time i{display:block;height:100%;background:#4dfcff}
.crash-keys{display:grid;grid-template-columns:repeat(10,1fr);gap:3px}
.crash-keys button{padding:0;height:34px;font:700 15px monospace;color:#dffcff;background:#1d1350;border:1.5px solid #5a49a8;cursor:pointer;touch-action:manipulation}
.crash-keys button:active{background:#4dfcff;color:#0a0620}
@keyframes crash-in{from{clip-path:inset(48% 0 48% 0);filter:hue-rotate(180deg)}}
@keyframes crash-blink{50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){.uk-panel.crash-boot,.crash-code b.now{animation:none}}
`;

const GLYPHS = "▓▒░█▚▞#@%&?!01";

export const createSysView: Make = (host, still, click, tone, shake) => {
  let panel: HTMLElement | null = null, off: (() => void) | null = null, shownCode = "";
  let open = false, gone = false;
  const close = () => { off?.(); off = null; panel?.remove(); panel = null; open = false; };
  function press(key: string) { click("key:" + key); tone(700 + hash(key.charCodeAt(0)) * 500, 700, 0.06, "square", 0, 0.05); }
  function build() {
    panel = document.createElement("div");
    panel.className = "uk uk-panel crash-boot";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Type the reboot code");
    const title = document.createElement("h3"), code = document.createElement("div"), time = document.createElement("div"), keys = document.createElement("div");
    title.textContent = "TYPE THE REBOOT CODE";
    code.className = "crash-code"; time.className = "crash-time"; keys.className = "crash-keys";
    time.append(document.createElement("i"));
    for (const k of "QWERTYUIOPASDFGHJKLZXCVBNM") {
      const el = document.createElement("button");
      el.type = "button"; el.textContent = k; el.tabIndex = -1;
      el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); press(k); });
      keys.append(el);
    }
    panel.append(title, code, time, keys);
    document.body.append(panel);
    off = captureKeys(k => /^[A-Z]$/.test(k), press);
    open = true; shownCode = "";
  }

  const base = kitView<CrashShow>("syscrash", "#4dfcff", k => {
    const { ctx, board: b, t, state: s } = k, c = b.cell, mid = b.left + b.side / 2;
    const up = ease(clamp(t / 2.6)), done = clamp((t - CRASH.wipe) / 2.4), frame = Math.floor(t * 12);
    ctx.fillStyle = `rgba(14,6,40,${0.34 * up * (1 - done)})`; ctx.fillRect(0, 0, b.w, b.h);
    if (k.once("omen")) for (let i = 0; i < 14; i++) k.tone(90 + hash(i) * 900, 60 + hash(i, 2) * 500, 0.09, "square", i * 0.16, 0.035);
    // torn strips running in from both edges, colour split
    for (let i = 0; i < 16; i++) {
      if (hash(i, frame >> 1) > 0.42 + 0.4 * (1 - up)) continue;
      const y = hash(i, frame + 1) * b.h, h = 2 + hash(i, frame + 2) * 16, side = i % 2;
      const clear = side ? b.w - (b.left + b.side) : b.left, w = Math.max(30, clear * (0.25 + hash(i, frame + 3) * 0.75));
      const x = side ? b.w - w : 0;
      ctx.globalAlpha = 0.7 * up * (1 - done);
      ctx.fillStyle = "#ff28be"; ctx.fillRect(x + 6, y, w, h);
      ctx.fillStyle = "#3cfaff"; ctx.fillRect(x - 6, y + 3, w, h);
      ctx.fillStyle = "#0a0620"; ctx.fillRect(x, y + 1, w, h);
      ctx.globalAlpha = 1;
    }
    // scan lines and columns of garbage down the sides
    ctx.fillStyle = `rgba(0,0,0,${0.16 * up * (1 - done)})`;
    for (let y = 0; y < b.h; y += 4) ctx.fillRect(0, y, b.w, 1.4);
    ctx.font = `700 ${Math.round(c * 0.26)}px monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = 0; i < 22; i++) {
      const x = i < 11 ? b.left * (i / 11) + 12 : b.left + b.side + (b.w - b.left - b.side) * ((i - 11) / 11) + 18;
      if (Math.abs(x - mid) < b.side / 2 + c * 0.3) continue;
      for (let j = 0; j < 9; j++) {
        const y = ((t * (60 + hash(i) * 130) + j * 26) % (b.h + 240)) - 120;
        ctx.fillStyle = `rgba(${j === 8 ? "230,255,255" : "77,252,255"},${(j / 9) * 0.55 * up * (1 - done)})`;
        ctx.fillText(GLYPHS[Math.floor(hash(i * 31 + j, frame >> 2) * GLYPHS.length)]!, x, y);
      }
    }
    // corrupted squares: garbage that jitters, with its repair target
    ctx.font = `800 ${Math.round(c * 0.62)}px monospace`;
    for (const x of s.bad) {
      const px = k.cx(x.c) + (hash(x.r, frame) - 0.5) * 6, py = k.cy(x.r) + (hash(x.c, frame) - 0.5) * 4, g = GLYPHS[Math.floor(hash(x.r * 9 + x.c, frame >> 1) * GLYPHS.length)]!;
      ctx.fillStyle = "#ff28be"; ctx.fillText(g, px - 3, py);
      ctx.fillStyle = "#3cfaff"; ctx.fillText(g, px + 3, py);
      ctx.fillStyle = "#fff"; ctx.fillText(g, px, py);
      const age = clamp((s.t - x.since) / CRASH.rot);
      ctx.strokeStyle = age < 1 ? `rgba(255,243,106,${0.5 + 0.5 * Math.sin(t * 14)})` : "rgba(255,40,190,.8)"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(k.cx(x.c), k.cy(x.r), c * 0.46, -Math.PI / 2, -Math.PI / 2 + TAU * (age < 1 ? 1 - age : 1)); ctx.stroke();
      k.hit(x.id, k.cx(x.c), k.cy(x.r), Math.max(48, c), "Repair the square");
      if (k.once("bad:" + x.id)) { k.tone(1500, 90, 0.14, "sawtooth", 0, 0.035); k.puff(k.cx(x.c), k.cy(x.r), 7, "255,70,200", c * 3, c * 0.1, "chunk", 0.45, 0); }
    }
    // the recovery screen
    const boot = s.boot;
    if (boot.open && !gone) {
      if (!panel) { build(); k.shake(14, 600); k.flash(0.8); k.tone(60, 40, 0.9, "sawtooth", 0, 0.18); }
      if (panel) {
        const code = panel.children[1] as HTMLElement, key = boot.code + ":" + boot.typed;
        if (key !== shownCode) {
          shownCode = key;
          code.replaceChildren(...Array.from(boot.code, (ch, i) => { const el = document.createElement("b"); el.textContent = ch; el.className = i < boot.typed ? "got" : i === boot.typed ? "now" : ""; return el; }));
        }
        ((panel.children[2] as HTMLElement).firstChild as HTMLElement).style.width = (100 * clamp(boot.left / CRASH.time)) + "%";
        const w = panel.offsetWidth, h = panel.offsetHeight;
        const left = clamp(mid - w / 2, 4, b.w - w - 4), top = clamp(b.top + b.side / 2 - h / 2, 4, b.h - h - 4);
        panel.style.transform = `translate(${left + (boot.left < 3 && !still ? Math.sin(t * 60) * 3 : 0)}px,${top}px)`;
      }
      if (k.once("tick:" + Math.ceil(boot.left))) k.tone(boot.left < 3 ? 1200 : 660, boot.left < 3 ? 1200 : 660, 0.09, "square", 0, 0.05);
    } else if (open) {
      close();
    }
    if (boot.result && k.once("result")) {
      const ok = boot.result === "ok";
      k.shake(ok ? 8 : 20, 800); k.flash(ok ? 0.45 : 1);
      if (ok) [523, 659, 784].forEach((f, i) => k.tone(f, f, 0.12, "square", i * 0.1, 0.06)); else k.tone(200, 30, 1.6, "sawtooth", 0, 0.2);
      for (let i = 0; i < 6; i++) k.puff(b.left + b.side * i / 5, b.top + hash(i) * b.side, 10, ok ? "110,255,176" : "255,60,120", c * 5, c * 0.13, "chunk", 1, c * 7);
    }
    // the wipe: a bright line that sweeps the screen clean
    if (done > 0 && done < 1) {
      const y = done * (b.h + 60) - 30;
      k.glow(mid, y, c * 1.4, "160,255,255", 0.8);
      k.line([[0, y], [b.w, y]], "rgba(230,255,255,.95)", 5);
      k.line([[0, y + 9], [b.w, y + 9]], "rgba(255,40,190,.7)", 3);
      k.shape([[0, -10], [0, -9], [1, -9]], INK, INK, 0);
    }
  })(host, still, click, tone, shake);

  return {
    tick: effect => base.tick(effect),
    drain() { gone = true; close(); base.drain(); },
    stop() { gone = true; close(); base.stop(); },
  };
};
