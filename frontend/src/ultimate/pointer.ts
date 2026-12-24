// The pointer effects: a mouse cursor that is drawn by the page instead of the system. While one is on, the real cursor is
// hidden over the board and a drawn one takes its place.
//   slip    the drawn cursor slides on ice: it follows the mouse late and overshoots, and clicks land where it is drawn
//   snatch  a squirrel running past grabs the cursor and carries it along; any click scares the squirrel off
// A touch screen has no cursor to draw: those effects change their own rules instead (Effect.touch).
import type { Screen } from "./view";

export type PointerMode = "slip" | "snatch";

/** Pointer events that act on the page; the drawn cursor decides where they land. */
const ACTS = ["pointerdown", "pointerup", "mousedown", "mouseup", "click"] as const;
/** How near a runner has to pass to snatch the cursor, in pixels. */
export const SNATCH = 44;

interface Target { id: string; x: number; y: number; w: number; h: number }

export function createPointer(screen: Pick<Screen, "frames" | "still">, press: (id: string) => void) {
  let mode: PointerMode | null = null;
  let cursor: HTMLElement | null = null;
  let stop: (() => void) | null = null;
  let seen = false;                                       // the mouse has moved since this began
  let real = { x: 0, y: 0 };
  let at = { x: 0, y: 0 }, speed = { x: 0, y: 0 };
  let carried: string | null = null;
  let redirecting = false;
  let hidden = false;

  const targets = (): Target[] => [...document.querySelectorAll<HTMLElement>(".ult-wins .ult-pop")].map(node => {
    const r = node.getBoundingClientRect();
    return { id: node.dataset.id ?? "", x: r.left, y: r.top, w: r.width, h: r.height };
  });
  const within = (t: Target, x: number, y: number, slack = 0) => x >= t.x - slack && x <= t.x + t.w + slack && y >= t.y - slack && y <= t.y + t.h + slack;
  const board = () => document.getElementById("board")?.getBoundingClientRect() ?? null;
  // over the board or anything laid on it: the area the drawn cursor rules
  const zone = (x: number, y: number) => {
    const b = board();
    return carried !== null || (!!b && x >= b.left - 24 && x <= b.right + 24 && y >= b.top - 24 && y <= b.bottom + 24);
  };

  function show(on: boolean) {
    if (on === hidden) return;
    hidden = on;
    document.documentElement.classList.toggle("ult-nocursor", on);
    cursor?.classList.toggle("on", on);
  }

  function move(e: PointerEvent) {
    if (e.pointerType === "touch") return;
    real = { x: e.clientX, y: e.clientY };
    if (!seen) { seen = true; at = { ...real }; }
  }

  // each click is taken by the drawn cursor: it lands where the cursor is, not where the mouse is
  function act(e: Event) {
    if (!mode || redirecting || !(e instanceof MouseEvent) || !seen) return;
    if ((e as PointerEvent).pointerType === "touch") return;
    if (!hidden) return;                                  // the real cursor is showing: nothing to redirect
    e.stopImmediatePropagation();
    e.preventDefault();
    if (carried !== null) {
      if (e.type === "pointerdown") press(carried);       // any click lands on the squirrel
      return;
    }
    const under = document.elementFromPoint(at.x, at.y);
    if (!under) return;
    redirecting = true;
    try {
      const init = { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y, button: e.button, buttons: e.buttons, view: window };
      under.dispatchEvent(e.type.startsWith("pointer") ? new PointerEvent(e.type, { ...init, pointerType: "mouse", isPrimary: true }) : new MouseEvent(e.type, init));
    } finally { redirecting = false; }
  }

  function frame(_now = 0, gap = 1000 / 60): boolean | void {
    const beat = Math.min(3, (gap || 1000 / 60) * 60 / 1000);         // the frame's length in sixtieths: the feel is the same at any rate
    if (!mode) return false;
    const still = screen.still();
    if (!seen) return;
    if (mode === "slip") {
      // a spring with little friction: it overshoots and drifts (reduced motion: a plain slow follow)
      if (still) {
        const k = 1 - 0.8 ** beat;
        at.x += (real.x - at.x) * k;
        at.y += (real.y - at.y) * k;
      } else {
        const keep = 0.9 ** beat;
        speed.x = speed.x * keep + (real.x - at.x) * 0.045 * beat;
        speed.y = speed.y * keep + (real.y - at.y) * 0.045 * beat;
        at.x += speed.x * beat;
        at.y += speed.y * beat;
      }
    } else {
      const list = targets();
      if (carried !== null) {
        const t = list.find(x => x.id === carried);
        if (!t) carried = null;                           // it ran off the edge, and the cursor is back
        else { at.x = t.x + t.w / 2; at.y = t.y + t.h / 2; }
      } else {
        const grab = list.find(t => within(t, real.x, real.y, SNATCH) && !!board() && zone(real.x, real.y));
        if (grab) { carried = grab.id; at.x = grab.x + grab.w / 2; at.y = grab.y + grab.h / 2; }
        else { at.x = real.x; at.y = real.y; }
      }
    }
    if (cursor) cursor.style.translate = `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`;
    show(mode === "slip" ? zone(real.x, real.y) : carried !== null);
  }

  function begin(next: PointerMode) {
    mode = next;
    seen = false;
    carried = null;
    speed = { x: 0, y: 0 };
    cursor = document.createElement("div");
    cursor.className = "ult-cursor ult-cursor-" + next;
    cursor.setAttribute("aria-hidden", "true");
    cursor.innerHTML = next === "slip"
      ? `<svg viewBox="0 0 24 28" width="26" height="30"><path d="M3 2 L3 22 L8 17.5 L11.5 25 L15 23.5 L11.5 16 L18 16 Z" fill="#dff4ff" stroke="#2a6aa0" stroke-width="2" stroke-linejoin="round"/></svg>`
      : `<svg viewBox="0 0 24 28" width="26" height="30"><path d="M3 2 L3 22 L8 17.5 L11.5 25 L15 23.5 L11.5 16 L18 16 Z" fill="#ffd9a6" stroke="#6b3a10" stroke-width="2" stroke-linejoin="round"/><circle cx="19" cy="21" r="3.2" fill="#8a4b1a"/></svg>`;
    document.body.append(cursor);
    document.addEventListener("pointermove", move, true);
    for (const type of ACTS) document.addEventListener(type, act, true);
    stop = screen.frames(frame);
  }

  function end() {
    mode = null;
    stop?.();
    stop = null;
    document.removeEventListener("pointermove", move, true);
    for (const type of ACTS) document.removeEventListener(type, act, true);
    hidden = true;
    show(false);
    cursor?.remove();
    cursor = null;
    carried = null;
  }

  return {
    /** The pointer effect that's on now, or null. Starting and stopping are cheap to ask for every frame. */
    set(next: PointerMode | null | undefined) {
      const want = next ?? null;
      if (want === mode) return;
      if (mode) end();
      if (want) begin(want);
    },
    get mode() { return mode; },
    get carried() { return carried; },
  };
}
