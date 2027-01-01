// The server behind the page can be asleep or still starting: right after a deploy or a restart, or after a quiet
// spell on a host that sleeps idle services. Then the first requests to /api/ or /r/ fail (no connection, or the
// host's own 502, 503 or 504 page). This keeps the player informed and carries on by itself:
//   - every request to the server goes through a wrapper around fetch; when the server isn't up, it shows a small
//     status card with a progress bar and what's going on, waits for /api/health to answer, and sends the request again
//   - a quiet check when the page opens wakes the server before anyone needs it; the card only appears if it is
//     still not up after a moment, and goes away by itself
// A server answer that means something (our own 503 for clues not ready, 429, 404...) is passed on untouched.

const HEALTH = "/api/health";
const SHOW_AFTER = 1200;          // ms: a server that answers within this never shows the card
const CHECK_LIMIT = 10_000;      // ms: a health check with no answer by then counts as a no (a dropped connection can hang for minutes)
const GIVE_UP = 150_000;          // ms: after this, the request fails as it did before (the error card says so)
const TYPICAL = 25;               // s: a start usually takes about this long (the bar's pace)

let real: typeof fetch;
let installed = false;
let card: HTMLElement | null = null;
let waiting: Promise<boolean> | null = null;
let needed = false;               // a request is waiting for the server (the card says the puzzle will open itself)
let shownAt = 0;
let ticker = 0;

const isRequest = (x: unknown): x is Request => typeof Request !== "undefined" && x instanceof Request;
const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** Is this request for the server (the API, or the share pages)? The health check itself is not. */
function forServer(input: RequestInfo | URL): boolean {
  try {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url, location.href);
    return url.origin === location.origin && (url.pathname.startsWith("/api/") || url.pathname.startsWith("/r/")) && url.pathname !== HEALTH;
  } catch { return false; }
}

/** The host answering instead of the server: not up yet. (The server's own 503 carries Retry-After and JSON.) */
function hostSaysDown(r: Response, method: string): boolean {
  if (r.status === 502) return true;
  if (r.status === 504) return method === "GET" || method === "HEAD";       // a POST may have been done: never repeat it blindly
  return r.status === 503 && !r.headers.get("Retry-After") && !/json/i.test(r.headers.get("Content-Type") || "");
}

function message(seconds: number): string {
  if (!needed) return seconds < 25 ? "Daily puzzles and the leaderboard will be ready in a moment. You can look around meanwhile." : "Still starting. You can keep playing offline; everything online will catch up by itself.";
  if (seconds < 6) return "Getting things ready. This only takes a moment.";
  if (seconds < 20) return "The server is starting up after a quiet spell. Your puzzle opens by itself as soon as it's ready.";
  if (seconds < 45) return "Still starting. Nothing is lost, and this page keeps trying on its own.";
  return "Taking longer than usual, but we're still trying. You can leave this open.";
}

function build(): HTMLElement {
  const el = document.createElement("div");
  el.className = "bk-wait";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.hidden = true;
  const top = document.createElement("div");
  top.className = "bk-top";
  const dot = document.createElement("span");
  dot.className = "bk-dot";
  dot.setAttribute("aria-hidden", "true");
  const title = document.createElement("b");
  title.className = "bk-title";
  const time = document.createElement("span");
  time.className = "bk-time";
  top.append(dot, title, time);
  const text = document.createElement("p");
  text.className = "bk-text";
  const bar = document.createElement("div");
  bar.className = "bk-bar";
  bar.setAttribute("aria-hidden", "true");
  bar.append(document.createElement("i"));
  el.append(top, text, bar);
  document.body.append(el);
  return el;
}

function draw(done = false): void {
  if (!card) return;
  const seconds = (performance.now() - shownAt) / 1000;
  const title = card.querySelector<HTMLElement>(".bk-title")!;
  const text = card.querySelector<HTMLElement>(".bk-text")!;
  const time = card.querySelector<HTMLElement>(".bk-time")!;
  const fill = card.querySelector<HTMLElement>(".bk-bar i")!;
  const share = done ? 1 : Math.min(0.95, 1 - Math.exp(-seconds / (TYPICAL * 0.55)));
  const now = done ? "Server Ready" : "Waking Up the Server";
  if (title.textContent !== now) title.textContent = now;
  const line = done ? "All set." : message(seconds);
  if (text.textContent !== line) text.textContent = line;
  const clock = done ? "" : Math.floor(seconds) + " s";
  if (time.textContent !== clock) time.textContent = clock;
  fill.style.transform = `scaleX(${share.toFixed(3)})`;
  card.classList.toggle("bk-done", done);
}

function show(): void {
  if (card && !card.hidden) return;
  card = card || build();
  shownAt = performance.now();
  card.hidden = false;
  draw();
  clearInterval(ticker);
  ticker = window.setInterval(() => draw(), 250);
}

function hide(ready: boolean): void {
  clearInterval(ticker);
  if (!card || card.hidden) return;
  const el = card;
  if (!ready) { el.hidden = true; return; }
  draw(true);
  setTimeout(() => { if (!waiting) el.hidden = true; }, 900);
}

async function healthy(): Promise<boolean> {
  const stop = new AbortController();
  const limit = setTimeout(() => stop.abort(), CHECK_LIMIT);
  try {
    const r = await real(HEALTH, { cache: "no-store", signal: stop.signal });
    return r.ok;
  } catch { return false; } finally { clearTimeout(limit); }
}

/** Waits until the server answers /api/health (true), or gives up (false). One wait is shared by everything asking. */
function waitUp(forRequest: boolean): Promise<boolean> {
  if (forRequest) { needed = true; show(); }
  if (waiting) return waiting;
  waiting = (async () => {
    const started = Date.now();
    let ok = false;
    while (Date.now() - started < GIVE_UP && !isOffline()) {
      if (await healthy()) { ok = true; break; }
      await sleep(Math.min(4000, 1500 + (Date.now() - started) / 12));
    }
    waiting = null;
    needed = false;
    hide(ok);
    return ok;
  })();
  return waiting;
}

/** Replaces fetch for requests to the server. Everything else goes straight through. */
async function guarded(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (!forServer(input)) return real(input, init);
  const method = (init?.method || (isRequest(input) ? input.method : "GET")).toUpperCase();
  const again = isRequest(input) ? input.clone() : input;            // a Request's body can only be read once
  let reply: Response | null = null;
  let failure: unknown = null;
  try {
    reply = await real(input, init);
    if (!hostSaysDown(reply, method)) return reply;
  } catch (err) {
    if ((err as { name?: string })?.name === "AbortError" || isOffline()) throw err;
    failure = err;
  }
  if (!await waitUp(true)) {
    if (reply) return reply;
    throw failure;
  }
  return real(again, init);
}

/** Installs the wrapper and wakes the server quietly. Call once, as the page starts. */
export function startBackend(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;
  real = window.fetch.bind(window);
  window.fetch = guarded as typeof fetch;
  // a first look at the server: the card shows only if it's still not answering after a moment
  let answered = false;
  const slow = window.setTimeout(() => { if (!answered) { show(); } }, SHOW_AFTER);
  healthy().then(ok => {
    if (ok) {
      answered = true;
      clearTimeout(slow);
      if (card && !card.hidden && !waiting) hide(true);
      return;
    }
    return waitUp(false).then(() => { answered = true; clearTimeout(slow); });
  });
}

export const backend = { startBackend, waitUp, hostSaysDown, forServer };
