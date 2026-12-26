// @vitest-environment jsdom
// The admin page's charts, drawn from the server's day counts.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

const web = (name: string) => readFileSync(resolve(__dirname, "../../../web", name), "utf8");

describe("admin charts", () => {
  it("draws players per day, the kinds, Claude's use and the report counts", async () => {
    document.body.innerHTML = web("admin.html").replace(/^[\s\S]*<body[^>]*>|<\/body>[\s\S]*$/g, "").replace(/<script[\s\S]*?<\/script>/g, "");
    sessionStorage.setItem("schmoll.adminKey", "test-only");
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(2026, 10, 18 + i);
      return { date: d.toISOString().slice(0, 10), players: i % 7, solves: (i % 7) * 3, points: i * 40, kinds: { easy: i % 3, medium: 1, hard: 0, challenge: i % 2, boss: 0 } };
    });
    const status = { serverDate: "2026-12-17", upMinutes: 90, apiKeySet: true, dataFolderWritable: true, dailies: { daysInStock: 3, makeAheadDays: 2 },
      claudeSinceStart: { calls: 4, inputTokens: 12000, outputTokens: 3400, estimatedCostUsd: 0.12, byModel: { "claude-haiku-5-5": { calls: 4, inputTokens: 12000, outputTokens: 3400 } } },
      server: { heapUsedMb: 120, heapMaxMb: 512, processors: 2, threads: 31, java: "21" }, reports: 1, playersToday: 3, playersYesterday: 5 };
    vi.stubGlobal("fetch", async (url: string) => {
      const json = url.includes("history") ? { days, dailies: ["easy", "medium", "hard", "challenge", "boss"] } : status;
      const text = url.includes("messages") ? JSON.stringify({ time: new Date().toISOString(), topic: "idea", email: "", message: "<b>More owls</b>" }) + "\n" : url.includes("reports") ? JSON.stringify({ time: new Date().toISOString(), category: "typo", message: "<b>x</b>" }) + "\n" : "";
      return { ok: true, status: 200, headers: { get: () => (/reports|messages/.test(url) ? "text/plain" : "application/json") }, json: async () => json, text: async () => text };
    });
    new Function(web("js/admin.js"))();
    for (let i = 0; i < 20; i++) await new Promise(r => setTimeout(r, 0));
    expect(document.querySelectorAll("#chart svg path.line")).toHaveLength(1);
    expect(document.querySelectorAll("#chart svg .hot")).toHaveLength(30);
    expect(document.querySelectorAll("#kinds svg rect.bar").length).toBeGreaterThan(20);
    expect(document.querySelectorAll("#claude-table tbody tr")).toHaveLength(1);
    expect(document.querySelector("#report-kinds")!.textContent).toContain("Typo 1");
    expect(document.querySelector("#messages .msg")!.textContent).toBe("<b>More owls</b>");
    expect(document.querySelectorAll("#chart-summary .tile")).toHaveLength(4);
    expect(document.querySelector("#chart-readout")!.textContent).toMatch(/Dec 16|Dec 17/);
    // a different measure redraws the same chart
    const metric = document.getElementById("chart-metric") as HTMLSelectElement;
    metric.value = "points";
    metric.dispatchEvent(new Event("change"));
    expect(document.querySelector("#chart-readout")!.textContent).toContain("Points");
    // hovering a day says what happened on it
    document.querySelectorAll("#chart svg .hot")[3]!.dispatchEvent(new Event("mouseenter"));
    expect(document.querySelector("#chart-readout")!.textContent).toContain("Dailies Solved");
  });
});
