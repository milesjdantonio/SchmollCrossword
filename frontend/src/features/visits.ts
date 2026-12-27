// Counts visits without knowing who anyone is: when the page opens it tells the server "one more visit" and, in one
// word, where from; later, how much the page has downloaded (the host charges for that). No cookie, no ID, nothing
// saved in the browser, and nothing at all from someone whose browser asks not to be tracked. The server only keeps
// daily totals (Traffic.java).
const SITES: [RegExp, string][] = [
  [/(^|\.)reddit\.com$/, "reddit"], [/(^|\.)ycombinator\.com$/, "hn"], [/(^|\.)itch\.(io|zone)$/, "itch"],
  [/(^|\.)producthunt\.com$/, "producthunt"], [/(^|\.)github\.(com|io)$/, "github"], [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)tiktok\.com$/, "tiktok"], [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"], [/^(t\.co|(.*\.)?(x|twitter)\.com)$/, "twitter"],
  [/(^|\.)bsky\.app$/, "bluesky"], [/(^|\.)facebook\.com$/, "facebook"], [/^(lnkd\.in|(.*\.)?linkedin\.com)$/, "linkedin"],
  [/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|ecosia\.org|yahoo\.com|brave\.com)$/, "search"]
];

/** Where a visit came from, in one word: a link's own ?from=, a shared puzzle, or a site we know. Never the address itself. */
export function sourceOf(search: string, referrer: string, host: string): string {
  const q = new URLSearchParams(search), from = (q.get("from") || "").toLowerCase();
  if (/^[a-z]{2,12}$/.test(from)) return from;
  if (q.get("play") || q.get("puzzle") || q.get("friend")) return "share";
  if (!referrer) return "direct";
  let site = "";
  try { site = new URL(referrer).hostname; } catch { return "direct"; }
  if (site === host) return "direct";
  return SITES.find(([re]) => re.test(site))?.[1] ?? "other";
}

/** Bytes a list of downloads took from the network. Those that went through the service worker are counted there. */
export const bytesOf = (list: PerformanceEntry[]): number =>
  (list as PerformanceResourceTiming[]).reduce((sum, e) => sum + (e.workerStart ? 0 : e.transferSize || 0), 0);

const EVERY = 60_000;          // ms between looks at how much has been downloaded
const WORTH = 100_000;         // bytes: less than this waits for the page to close

/** Call first, before anything tidies the page's address or replaces fetch. */
export function startVisits(): void {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.globalPrivacyControl || nav.doNotTrack === "1" || nav.webdriver) return;
  const ask = window.fetch.bind(window);
  const from = sourceOf(location.search, document.referrer, location.hostname);
  let first = false;
  try { first = localStorage.getItem("schmoll.introSeen") === null; } catch { /* private window */ }
  const url = new URL(location.href);
  if (url.searchParams.has("from")) {              // a link copied from here shouldn't claim the same source
    url.searchParams.delete("from");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  let bytes = bytesOf(performance.getEntriesByType("navigation"));
  const take = () => { const kb = Math.round(bytes / 1000); bytes -= kb * 1000; return kb; };
  const send = (body: object) => {
    ask("/api/visit", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {});
  };
  try { new PerformanceObserver(l => { bytes += bytesOf(l.getEntries()); }).observe({ type: "resource", buffered: true }); } catch { /* an old browser: visits only */ }

  const how = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
  const fresh = how !== "reload" && how !== "back_forward";
  // after the page has settled, so counting never competes with opening the game
  setTimeout(() => {
    if (fresh) send({ visit: true, first, from, kb: take() });
    setInterval(() => { if (bytes > WORTH && !document.hidden) send({ kb: take() }); }, EVERY);
  }, 5000);
  addEventListener("pagehide", () => { if (bytes > 1000) send({ kb: take() }); });
}
