// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const reply = (status: number, body = "{}", headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { "Content-Type": "application/json", ...headers } });

let calls: string[];
let script: Array<Response | Error>;
const fake = vi.fn(async (input: RequestInfo | URL) => {
  calls.push(String(input));
  const next = script.shift();
  if (!next) return reply(200, '{"ok":true}');
  if (next instanceof Error) throw next;
  return next;
});

async function started() {
  vi.resetModules();
  window.fetch = fake as unknown as typeof fetch;
  const mod = await import("../core/backend");
  mod.startBackend();
  return mod.backend;
}

beforeEach(() => {
  vi.useFakeTimers();
  calls = [];
  script = [];
  fake.mockClear();
  document.body.replaceChildren();
});
afterEach(() => vi.useRealTimers());

describe("a server that isn't up yet", () => {
  it("passes an ordinary answer through, and anything that isn't for the server", async () => {
    await started();
    await vi.advanceTimersByTimeAsync(10);
    calls = [];
    script = [reply(200, '{"a":1}')];
    expect(await (await fetch("/api/daily")).json()).toEqual({ a: 1 });
    await fetch("audio/music/songs.json");
    expect(calls).toEqual(["/api/daily", "audio/music/songs.json"]);
    expect(document.querySelector(".bk-wait")).toBeNull();
  });

  it("passes the server's own answers on untouched (429, and 503 for clues not ready)", async () => {
    await started();
    await vi.advanceTimersByTimeAsync(10);
    calls = [];
    script = [reply(429), reply(503, '{"error":"busy"}', { "Retry-After": "5" })];
    expect((await fetch("/api/daily")).status).toBe(429);
    expect((await fetch("/api/daily")).status).toBe(503);
    expect(calls.length).toBe(2);
  });

  it("shows the card, waits for the health check, then sends the request again", async () => {
    await started();
    await vi.advanceTimersByTimeAsync(10);
    calls = [];
    // the page's first request gets the host's 502; the health check fails once, then answers
    script = [new Response("<html>bad gateway</html>", { status: 502, headers: { "Content-Type": "text/html" } }), new TypeError("down"), reply(200, '{"ok":true}'), reply(200, '{"day":1}')];
    const pending = fetch("/api/daily?difficulty=easy");
    await vi.advanceTimersByTimeAsync(50);
    const card = document.querySelector<HTMLElement>(".bk-wait")!;
    expect(card.hidden).toBe(false);
    expect(card.textContent).toContain("Waking Up the Server");
    await vi.advanceTimersByTimeAsync(3000);
    const done = await pending;
    expect(await done.json()).toEqual({ day: 1 });
    expect(calls.filter(c => c === "/api/health").length).toBeGreaterThanOrEqual(2);
    expect(calls.at(-1)).toBe("/api/daily?difficulty=easy");
    await vi.advanceTimersByTimeAsync(2000);
    expect(card.hidden).toBe(true);
  });

  it("doesn't wait forever for a health check that never answers", async () => {
    const checks: AbortSignal[] = [];
    fake.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) !== "/api/health") return reply(200, '{"day":1}');
      checks.push(init!.signal!);
      if (checks.length > 1) return reply(200, '{"ok":true}');
      return new Promise<Response>((_, no) => init!.signal!.addEventListener("abort", () => no(new DOMException("stopped", "AbortError"))));
    });
    await started();
    await vi.advanceTimersByTimeAsync(9_000);
    expect(checks).toHaveLength(1);
    expect(document.querySelector<HTMLElement>(".bk-wait")!.hidden).toBe(false);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(checks.length).toBeGreaterThan(1);
    expect(document.querySelector<HTMLElement>(".bk-wait")!.hidden).toBe(true);
  });

  it("never repeats a POST the host timed out on (504)", async () => {
    const { hostSaysDown } = await started();
    expect(hostSaysDown(new Response("", { status: 504 }), "POST")).toBe(false);
    expect(hostSaysDown(new Response("", { status: 504 }), "GET")).toBe(true);
    expect(hostSaysDown(new Response("", { status: 502 }), "POST")).toBe(true);
  });
});
