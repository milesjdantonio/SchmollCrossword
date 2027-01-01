// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { browserOf, plain, reportOf, startCrashes } from "./crashes";

const HERE = "https://www.schmollcrossword.com";
const broken = (message: string, stack = `TypeError: ${message}\n    at go (${HERE}/v/js/islands-abc.js:1:234)\n    at ${HERE}/?puzzle=abcdefghij:2:3`) =>
  Object.assign(new TypeError(message), { stack });

afterEach(() => vi.unstubAllGlobals());

describe("crash reports", () => {
  it("say what broke and where, without the address's own details", () => {
    expect(reportOf(broken("Cannot read properties of null (reading 'row')"), HERE)).toEqual({
      message: "TypeError: Cannot read properties of null (reading 'row')",
      stack: "at go (v/js/islands-abc.js:1:234)\nat :2:3",
    });
  });

  it("leave out anything someone could have typed", () => {
    expect(plain('Unexpected token \'M\', "Miles D" is not valid JSON')).not.toContain("Miles");
    expect(plain("no user ada@example.com at https://x.co/a?b=c")).toBe("no user … at …");
    expect(plain("bad id 3f2504e04f8941d39a0c0305e82c3301")).toBe("bad id …");
  });

  it("skip what isn't the game's own", () => {
    expect(reportOf(broken("Failed to fetch"), HERE)).toBeNull();
    expect(reportOf(Object.assign(new Error("offline"), { network: true, stack: `${HERE}/a.js:1:1` }), HERE)).toBeNull();
    expect(reportOf(broken("x", "TypeError: x\n at chrome-extension://abc/a.js:1:1\n at " + HERE + "/b.js:1:1"), HERE)).toBeNull();
    expect(reportOf(broken("x", "TypeError: x\n at https://elsewhere.com/a.js:1:1"), HERE)).toBeNull();
    expect(reportOf("just words", HERE)).toBeNull();
    expect(reportOf(undefined, HERE)).toBeNull();
  });

  it("name the browser in a few words", () => {
    expect(browserOf("Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36")).toBe("Chrome 143 Android");
    expect(browserOf("Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1")).toBe("Safari 26 iOS");
    expect(browserOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0")).toBe("Edge 143 Windows");
    expect(browserOf("something else")).toBe("Other Other");
  });

  it("are sent once each, five at most", () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => ({}));
    vi.stubGlobal("fetch", fetch);
    startCrashes();
    const crash = (m: string) => dispatchEvent(new ErrorEvent("error", { error: broken(m, `at ${location.origin}/a.js:1:1`) }));
    crash("one");
    crash("one");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![0]).toBe("/api/crash");
    expect(Object.keys(JSON.parse(fetch.mock.calls[0]![1].body as string)).sort()).toEqual(["browser", "message", "stack", "view"]);
    for (let i = 0; i < 9; i++) crash("crash " + i);
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it("aren't sent for someone who asks not to be tracked", () => {
    const listen = vi.spyOn(window, "addEventListener");
    vi.stubGlobal("navigator", { doNotTrack: "1" });
    startCrashes();
    expect(listen).not.toHaveBeenCalled();
    listen.mockRestore();
  });
});
