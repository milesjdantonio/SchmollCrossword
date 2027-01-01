// When the game breaks in someone's browser, the server is told what went wrong (CrashController.java), so it can be
// fixed without anyone having to write in. Only the error, where in the game's own code it was, the screen and the kind
// of browser: nothing typed, no ID, and nothing from someone whose browser asks not to be tracked. It's in the Privacy
// Notice (legal/documents.ts): change both together.
const MOST = 5;                    // a page sends this many at most, and never the same one twice

/** Not a bug in the game: the connection, a request given up, and a harmless note browsers make about layouts. */
const NOISE = /failed to fetch|load failed|networkerror|network error|^(\w+: )?(offline|network)$|aborted|aborterror|resizeobserver loop|^script error/i;

/** What an error says, without anything that could be someone's own text: quoted pieces of data, addresses, long codes. */
export const plain = (text: string): string => text
  .replace(/"[^"]*"/g, '"…"').replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "…")
  .replace(/https?:\/\/[^\s)]+/g, "…").replace(/\b(?=\w*\d)\w{16,}\b/g, "…").slice(0, 300);

/** "Chrome 143 Android": a browser in a few words, never its whole description. */
export function browserOf(ua: string): string {
  const os = /android/i.test(ua) ? "Android" : /iphone|ipad|ipod/i.test(ua) ? "iOS" : /windows/i.test(ua) ? "Windows" : /mac os/i.test(ua) ? "Mac" : /cros/i.test(ua) ? "ChromeOS" : /linux/i.test(ua) ? "Linux" : "Other";
  const found = ([["Edge", /Edg\w*\/(\d+)/], ["Opera", /OPR\/(\d+)/], ["Samsung", /SamsungBrowser\/(\d+)/], ["Firefox", /(?:Firefox|FxiOS)\/(\d+)/],
    ["Chrome", /(?:Chrome|CriOS)\/(\d+)/], ["Safari", /Version\/(\d+)[\d.]* .*Safari/]] as [string, RegExp][])
    .map(([name, re]) => [name, re.exec(ua)?.[1]] as const).find(([, v]) => v);
  return `${found ? `${found[0]} ${found[1]}` : "Other"} ${os}`;
}

/** The report for an error, or null when it isn't the game's own (an extension's script, the connection). */
export function reportOf(err: unknown, origin: string): { message: string; stack: string } | null {
  if (!(err instanceof Error) || NOISE.test(`${err.name}: ${err.message}`) || NOISE.test(err.message) || (err as { network?: boolean }).network) return null;
  const stack = err.stack ?? "";
  if (!stack.includes(origin + "/") || /(chrome|moz|safari-web|webkit-masked)-extension:|webkit-masked-url:/.test(stack)) return null;
  // the lines that name a place in the code (the first ones repeat the message), without the site's address or what follows a "?"
  const lines = stack.split("\n").filter(l => /:\d+:\d+\)?\s*$/.test(l))
    .map(l => l.trim().split(origin + "/").join("").replace(/\?[^\s:)]*/g, "")).slice(0, 8);
  return { message: plain(`${err.name}: ${err.message}`), stack: lines.join("\n").slice(0, 1500) };
}

/** Call before anything else starts. */
export function startCrashes(): void {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.globalPrivacyControl || nav.doNotTrack === "1" || nav.webdriver) return;
  const ask = window.fetch.bind(window), sent = new Set<string>();
  const tell = (err: unknown) => {
    try {
      const report = reportOf(err, location.origin);
      if (!report || sent.size >= MOST || sent.has(report.message + report.stack)) return;
      sent.add(report.message + report.stack);
      const view = /^#([a-z]{1,20})/.exec(location.hash)?.[1] ?? "home";
      ask("/api/crash", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...report, view, browser: browserOf(navigator.userAgent) }) }).catch(() => {});
    } catch { /* telling about a crash must never make another */ }
  };
  addEventListener("error", e => tell(e.error));
  addEventListener("unhandledrejection", e => tell(e.reason));
}
