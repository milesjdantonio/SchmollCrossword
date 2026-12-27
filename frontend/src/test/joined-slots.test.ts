// @vitest-environment jsdom
// The built site joins the one-line scripts that start each ported module (scripts/page.mjs joinSlots). That must not
// change what runs when: same order, the same places among the other scripts, a failure stops only its own line, and
// queued follow-up work still runs before the next start.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { promiseHooks } from "node:v8";
import { describe, expect, it, vi } from "vitest";
import { ENDS_A_FILE, joinSlots, rewritePage, slotName, SLOTS } from "../../scripts/page.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
const web = resolve(__dirname, "../../../web");
const page = rewritePage(readFileSync(resolve(web, "index.html"), "utf8"), { entry: "js/islands.js", css: "css/site.css" });
const scripts = (html: string) => [...html.matchAll(/<script[^>]* src="([^"]+)"/g)].map(m => m[1]!);
const lineOf = new Map(Object.entries(SLOTS).map(([src, line]) => [slotName(src), line]));

describe("joining the slot scripts", () => {
  const joined = joinSlots(page);

  it("runs the same starts in the same order, among the same other scripts", () => {
    const flat = (html: string, content: (src: string) => string[]) => scripts(html).flatMap(content);
    const before = flat(page, src => [lineOf.get(src) ?? src]);
    const after = flat(joined.page, src => joined.files[src]
      ? joined.files[src]!.trim().split("\n").map(l => l.replace(/^try\{(.*)\}catch\(e\)\{reportError\(e\)\}$/, "$1"))
      : [src]);
    expect(after).toEqual(before);
    expect(Object.keys(joined.files).length).toBeLessThanOrEqual(12);
    expect(scripts(joined.page).some(src => lineOf.has(src))).toBe(false);
    expect(joined.page.replace(/^.*<script .*\n/gm, "")).toBe(page.replace(/^.*<script .*\n/gm, ""));
  });

  it("lets the other starts run when one fails", () => {
    const first = joined.files["js/slots-1.js"]!;
    const reported: unknown[] = [];
    const ran: string[] = [];
    const lines = first.trim().split("\n").length;
    const slots = new Proxy({}, { get: (_t, name: string) => () => { ran.push(name); if (ran.length === 1) throw new Error("broken"); return {}; } });
    new Function("window", "reportError", first)({ __slots: slots }, (e: unknown) => reported.push(e));
    expect(reported).toHaveLength(1);
    expect(ran).toHaveLength(lines);
  });

  // the whole app, started line by line, with a checkpoint after each as between separate scripts
  it("ends a file after every start that queues follow-up work", async () => {
    const g = globalThis as any;
    vi.stubGlobal("setInterval", () => 0);   // (the page's clocks would tick on after the test has ended)
    document.body.innerHTML = page.slice(page.indexOf("<body"), page.lastIndexOf("</body>")).replace(/<body[^>]*>/, "").replace(/<script[\s\S]*?<\/script>/g, "");
    // anything that answers later in a browser (the network, fonts, frames) never answers here
    const never = () => new Promise(() => {});
    g.fetch = never;
    g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
    g.requestAnimationFrame = () => 1;
    g.cancelAnimationFrame = () => {};
    g.requestIdleCallback = () => 1;
    g.scrollTo = () => {};
    g.ResizeObserver = g.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
    g.Path2D = class { moveTo() {} lineTo() {} arc() {} closePath() {} ellipse() {} rect() {} bezierCurveTo() {} quadraticCurveTo() {} addPath() {} };
    Object.defineProperty(document, "fonts", { configurable: true, value: { ready: never(), load: never, check: () => true, addEventListener() {}, add() {} } });
    const answer = () => ({ width: 1, data: [], addColorStop() {} });
    const canvas = new Proxy({}, { get: () => answer, set: () => true });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(canvas as never);
    let queued = 0;
    const microtask = g.queueMicrotask, Observer = g.MutationObserver;
    g.queueMicrotask = (f: () => void) => { queued++; microtask(f); };
    g.MutationObserver = class extends Observer { constructor(f: MutationCallback) { super((records: MutationRecord[], observer: MutationObserver) => { queued++; f(records, observer); }); } };
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});

    new Function(readFileSync(resolve(web, "js/boot.js"), "utf8"))();
    await import("../main");
    await new Promise(r => setTimeout(r, 20));

    let jobs = 0;
    const stop = promiseHooks.createHook({ before: () => { jobs++; } }) as () => void;
    const checkpoint = async () => { for (let i = 0; i < 50; i++) await null; };
    await checkpoint();
    jobs = 0;
    await checkpoint();
    const own = jobs;       // what the checkpoint itself counts
    const queuing: string[] = [];
    let started = 0;
    for (const [src, line] of Object.entries(SLOTS).sort((a, b) => scripts(page).indexOf(slotName(a[0])) - scripts(page).indexOf(slotName(b[0])))) {
      jobs = 0;
      queued = 0;
      new Function(line)();
      started++;
      await checkpoint();
      if (jobs > own || queued) queuing.push(src);
    }
    stop();
    expect(started).toBe(Object.keys(SLOTS).length);
    expect(queuing.length).toBeGreaterThan(0);
    expect(queuing.filter(src => !ENDS_A_FILE.includes(src))).toEqual([]);
  }, 60000);
});
