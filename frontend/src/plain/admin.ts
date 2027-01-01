/*
 * The developer's admin page. The key is kept in sessionStorage (gone when the tab closes) and sent in the
 * X-Admin-Key header. Everything from the server is shown with textContent, so a report can never run as code.
 */
(() => {
  "use strict";
  const KEY = "schmoll.adminKey";
  const $ = (id) => document.getElementById(id);
  const KINDS = { "wrong-answer": "Wrong Answer", "unclear-clue": "Unclear Clue", typo: "Typo", offensive: "Offensive", technical: "Technical", other: "Other" };
  const DAILY_DIGIT = { 1: "easy", 2: "medium", 3: "hard", 4: "challenge" };
  let reports = [];

  const key = () => { try { return sessionStorage.getItem(KEY) || ""; } catch { return ""; } };
  const setKey = (k) => { try { k ? sessionStorage.setItem(KEY, k) : sessionStorage.removeItem(KEY); } catch { /* private window */ } };

  async function api(path, body?) {
    const opts = { headers: { "X-Admin-Key": key() } };
    if (body) {
      (opts as any).method = "POST";
      opts.headers["Content-Type"] = "application/json";
      (opts as any).body = JSON.stringify(body);
    }
    const res = await fetch(path, opts);
    if (res.status === 404) throw Object.assign(new Error("That key isn't right, or no key is set on the server."), { wrongKey: true });
    if (!res.ok) {
      let msg = "The server said " + res.status + ".";
      try { const j = await res.json(); if (j.message || j.error) msg = j.message || j.error; } catch { /* not JSON */ }
      throw new Error(msg);
    }
    return (res.headers.get("Content-Type") || "").includes("json") ? res.json() : res.text();
  }

  function el(tag, cls?, text?) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---- signing in ----
  function showPanel(on) {
    $("sign-in").hidden = on;
    $("panel").hidden = !on;
    $("sign-out").hidden = !on;
  }

  $("sign-in").addEventListener("submit", async (e) => {
    e.preventDefault();
    setKey(($("key") as any).value.trim());
    $("sign-in-error").textContent = "";
    try {
      await load();
      ($("key") as any).value = "";
    } catch (err) {
      setKey("");
      $("sign-in-error").textContent = err.message;
    }
  });

  $("sign-out").addEventListener("click", () => {
    setKey("");
    showPanel(false);
    $("key").focus();
  });

  async function load() {
    const status = await api("/api/admin/status");
    showPanel(true);
    // the address the limits count this device as: it must differ on another network
    const me = await api("/api/admin/client").catch(() => null);
    drawStatus(status, me?.person);
    await loadReports();
    await loadMessages();
    await loadCrashes();
    await loadHistory();
    $("updated").textContent = "Updated " + new Date().toLocaleTimeString();
  }

  // ---- status ----
  function tile(label, value, sub, bad?) {
    const t = el("div", "tile");
    t.append(el("div", "k", label), el("div", "v" + (bad ? " bad" : ""), String(value)));
    if (sub) t.append(el("div", "s", sub));
    return t;
  }

  function ago(iso) {
    if (!iso) return "Not yet";
    const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return mins + " min ago";
    return Math.round(mins / 60) + " h ago";
  }

  function drawStatus(s, person?: string) {
    const d = s.dailies || {}, c = s.claudeSinceStart || {}, sv = s.server || {}, t = s.traffic || {};
    const tiles = $("tiles");
    tiles.replaceChildren(
      tile("Your Address", person || "Not Found", "Should change on another network", !person),
      tile("Dailies Ready", d.daysInStock + (d.daysInStock === 1 ? " day" : " days"),
        d.makeAheadDays > 0 ? "Keeping " + d.makeAheadDays + " ahead" : "Making ahead is off", d.daysInStock < 2),
      tile("Last Run", ago(d.lastRun), d.lastRun ? d.lastMade + " made, " + d.lastFailed + " failed" : "", d.lastFailed > 0),
      tile("Claude Cost", "$" + (c.estimatedCostUsd ?? 0).toFixed(3), (c.calls ?? 0) + " calls since start"),
      tile("API Key", s.apiKeySet ? "Set" : "Missing", "", !s.apiKeySet),
      tile("Saving", s.dataFolderWritable ? "Works" : "Can't Write", s.dataFolderWritable ? "" : "Check the disk's owner", !s.dataFolderWritable),
      tile("Players Today", s.playersToday ?? "?", (s.playersYesterday ?? "?") + " yesterday"),
      tile("Visits Today", t.visitsToday ?? "?", (t.firstToday ?? 0) + " new · " + (t.visitsYesterday ?? 0) + " yesterday"),
      tile("Traffic This Month", (t.percent ?? 0) + "%", "About " + (t.usedGb ?? 0) + " of " + (t.limitGb ?? 0) + " GB, heading for " + (t.projectedGb ?? 0), (t.percent ?? 0) >= 80),
      tile("Reports", s.reports ?? "?", "All time"),
      tile("Up For", upFor(s.upMinutes), "Server date " + s.serverDate),
      tile("Memory", sv.heapUsedMb != null ? sv.heapUsedMb + " MB" : "?", sv.heapMaxMb ? "of " + sv.heapMaxMb + " MB" : "", sv.heapMaxMb && sv.heapUsedMb / sv.heapMaxMb > 0.85),
      tile("Server", sv.processors != null ? sv.processors + " cores" : "?", sv.threads != null ? sv.threads + " threads · Java " + sv.java : ""),
      tile("Claude Tokens", compact((c.inputTokens || 0) + (c.outputTokens || 0)), compact(c.inputTokens || 0) + " in · " + compact(c.outputTokens || 0) + " out")
    );
    drawClaude(c);
    const notes = [];
    if (d.lastError) notes.push("Last error: " + d.lastError);
    if (s.error) notes.push(s.error);
    if (t.percent >= 80) notes.push("Traffic is an estimate: check the host's Billing page");
    $("status-note").textContent = notes.join(" · ");
    $("status-note").className = "note" + (notes.length ? " bad" : "");
    const from = Object.entries(t.sources || {}).map(([k, v]) => cap(k) + " " + v);
    $("visit-note").textContent = from.length ? "Visits in the last 7 days: " + from.join(", ") : "";
  }

  function upFor(mins) {
    if (mins == null) return "?";
    if (mins < 60) return mins + " min";
    if (mins < 60 * 48) return Math.floor(mins / 60) + " h";
    return Math.floor(mins / 1440) + " days";
  }

  $("refresh").addEventListener("click", () => load().catch(fail));

  // ---- reports ----
  async function loadReports() {
    const text = await api("/api/admin/reports");
    reports = String(text).split("\n").filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean).reverse();
    drawReports();
    drawReportStats();
  }

  // ---- messages from the Contact page ----
  async function loadMessages() {
    const text = await api("/api/admin/messages");
    const messages = String(text).split("\n").filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean).reverse().slice(0, 200);
    $("messages").replaceChildren(...messages.map((m) => {
      const li = el("li"), meta = el("div", "meta");
      meta.append(el("span", "kind", cap(m.topic)), el("span", null, new Date(m.time).toLocaleString()), el("span", null, m.email || "No reply address"));
      li.append(meta, el("p", "msg", m.message));
      return li;
    }));
    $("messages-empty").hidden = messages.length > 0;
  }

  // ---- what broke in players' browsers: the same crash is one entry, with how often ----
  async function loadCrashes() {
    let list = null;
    try { list = await api("/api/admin/crashes"); } catch (err) { if (!err.wrongKey) throw err; /* a server from before this page */ }
    const crashes = Array.isArray(list) ? list.slice(0, 200) : [];
    $("crashes").replaceChildren(...crashes.map((c) => {
      const li = el("li"), meta = el("div", "meta");
      meta.append(el("span", "kind", plural(c.count, ["Time", "Times"])), el("span", null, "Last " + new Date(c.last).toLocaleString()), el("span", null, cap(c.view || "") + " · " + c.browser));
      li.append(meta, el("p", "msg", c.message));
      if (c.stack) li.append(el("p", "clue", String(c.stack).split(" | ").join("\n")));
      return li;
    }));
    $("crashes-empty").hidden = crashes.length > 0;
  }

  // A daily's seed is its date and a digit: 202611081 = Nov 8, 2026, Easy
  function dailyOf(r) {
    const s = String(r.seed || "");
    if (r.mode !== "daily" || !/^20\d{7}$/.test(s)) return null;
    const kind = DAILY_DIGIT[s[8]];
    if (!kind) return null;
    return { date: s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6, 8), kind };
  }

  function drawReports() {
    const want = ($("report-kind") as any).value;
    const list = $("reports");
    const shown = reports.filter((r) => !want || r.category === want).slice(0, 200);
    list.replaceChildren(...shown.map((r) => {
      const li = el("li");
      const meta = el("div", "meta");
      meta.append(el("span", "kind" + (r.category === "offensive" ? " offensive" : ""), KINDS[r.category] || "Other"));
      const daily = dailyOf(r);
      meta.append(el("span", null, new Date(r.time).toLocaleString()));
      meta.append(el("span", null, daily ? daily.date + " " + cap(daily.kind) : cap(r.mode || "") + " " + cap(r.difficulty || "") + " · seed " + r.seed));
      if (r.world) meta.append(el("span", null, r.world));
      li.append(meta);
      if (r.clue) li.append(el("p", "clue", r.clue));
      if (r.message) li.append(el("p", "msg", r.message));
      const own = r.mode === "custom" && /^\[puzzle ([a-z2-9]{10})\]/.exec(r.clue || "");
      if (own) {
        const open = el("a", "small", "Open the Puzzle");
        open.href = "/?puzzle=" + own[1];
        open.target = "_blank";
        open.rel = "noopener";
        const off = el("button", "small danger", "Switch Off This Puzzle");
        off.type = "button";
        off.addEventListener("click", async () => {
          if (!confirm("Switch off puzzle " + own[1] + "?")) return;
          try {
            const res = await api("/api/admin/custom/off", { id: own[1] });
            off.textContent = res.disabled ? "Switched Off" : "Already Gone";
            off.disabled = true;
          } catch (err) { fail(err); }
        });
        li.append(open, off);
      }
      if (daily) {
        const b = el("button", "small danger", "Switch Off This Daily");
        b.type = "button";
        b.addEventListener("click", () => { ($("disable-date") as any).value = daily.date; ($("disable-kind") as any).value = daily.kind; $("disable").scrollIntoView({ behavior: "smooth", block: "center" }); $("disable-kind").focus(); });
        li.append(b);
      }
      return li;
    }));
    $("reports-empty").hidden = shown.length > 0;
  }

  const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";

  $("report-kind").addEventListener("change", drawReports);

  // ---- charts: drawn as plain SVG, every label set with textContent ----
  const SVGNS = "http://www.w3.org/2000/svg";
  const KIND_COLOURS = { easy: "#4caf7a", medium: "#e0a82e", hard: "#e0603e", challenge: "#7a5cd6", boss: "#c23b7a" };
  const METRIC_NAMES = { players: ["Player", "Players"], solves: ["Daily Solved", "Dailies Solved"], points: ["Point", "Points"] };
  let history = [];
  let span = 30;

  function svg(tag, attrs, text?) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    if (text != null) e.textContent = text;
    return e;
  }

  // a round top for the axis: 1, 2, 5 or 10 times a power of ten
  function niceMax(v) {
    if (v <= 4) return 4;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
    return 10 * p;
  }

  const shortDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const plural = (n, names) => n + " " + (n === 1 ? names[0] : names[1]);

  // the frame shared by both charts: gridlines, axis labels, and where each day sits
  function frame(days, top, W, H) {
    const L = 38, R = 10, T = 12, B = 24;
    const root = svg("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none" });
    const innerW = W - L - R, innerH = H - T - B;
    const y = (v) => T + innerH - (v / top) * innerH;
    const slot = innerW / Math.max(1, days.length);
    const x = (i) => L + slot * (i + 0.5);
    for (let t = 0; t <= 4; t++) {
      const v = (top / 4) * t;
      root.append(svg("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "grid" }));
      root.append(svg("text", { x: L - 6, y: y(v) + 4, "text-anchor": "end" }, String(Math.round(v * 10) / 10)));
    }
    const every = Math.max(1, Math.ceil(days.length / 7));
    days.forEach((d, i) => {
      if (i % every === 0 || i === days.length - 1) root.append(svg("text", { x: x(i), y: H - 6, "text-anchor": "middle" }, shortDate(d.date)));
    });
    return { root, x, y, slot, L, R, T, B, innerH };
  }

  function drawPlayers() {
    const metric = ($("chart-metric") as any).value;
    const days = history;
    const box = $("chart");
    if (!days.length) { box.replaceChildren(); $("chart-summary").replaceChildren(); $("chart-readout").textContent = "No data yet."; return; }
    const values = days.map((d) => Number(d[metric]) || 0);
    const top = niceMax(Math.max(1, ...values));
    const f = frame(days, top, 720, 260);
    const line = values.map((v, i) => (i ? "L" : "M") + f.x(i).toFixed(1) + " " + f.y(v).toFixed(1)).join(" ");
    const base = f.y(0).toFixed(1);
    f.root.append(svg("path", { d: line + " L" + f.x(values.length - 1).toFixed(1) + " " + base + " L" + f.x(0).toFixed(1) + " " + base + " Z", class: "area" }));
    f.root.append(svg("path", { d: line, class: "line" }));
    const last = days.length - 1;
    if (days.length <= 45) values.forEach((v, i) => f.root.append(svg("circle", { cx: f.x(i), cy: f.y(v), r: i === last ? 4 : 2.6, class: "dot" })));
    const names = METRIC_NAMES[metric];
    const summary = () => {
      const today = values[last], before = values[last - 1] ?? 0;
      $("chart-readout").textContent = shortDate(days[last].date) + ": " + plural(today, names) + (last ? " (" + (today - before >= 0 ? "+" : "") + (today - before) + " on the day before)" : "");
    };
    days.forEach((d, i) => {
      const hot = svg("rect", { x: f.x(i) - f.slot / 2, y: f.T, width: f.slot, height: f.innerH, class: "hot", tabindex: 0 });
      const say = () => { $("chart-readout").textContent = shortDate(d.date) + ": " + plural(values[i], names) + " · " + plural(d.solves, ["Daily Solved", "Dailies Solved"]); };
      hot.addEventListener("mouseenter", say);
      hot.addEventListener("focus", say);
      hot.addEventListener("mouseleave", summary);
      hot.addEventListener("blur", summary);
      f.root.append(hot);
    });
    box.replaceChildren(f.root);
    summary();

    // the numbers under the chart
    const sum = values.reduce((a, b) => a + b, 0);
    let peak = 0;
    values.forEach((v, i) => { if (v > values[peak]) peak = i; });
    const recent = values.slice(-7), earlier = values.slice(-14, -7);
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
    const change = earlier.length && avg(earlier) > 0 ? Math.round((avg(recent) / avg(earlier) - 1) * 100) : null;
    const active = values.filter((v) => v > 0).length;
    $("chart-summary").replaceChildren(
      tile("Peak", values[peak], shortDate(days[peak].date)),
      tile("Average a Day", avg(values).toFixed(1), "Over " + days.length + " days"),
      tile("Last 7 Days", avg(recent).toFixed(1), change == null ? "a day" : "a day, " + (change >= 0 ? "+" : "") + change + "% on the week before", change != null && change < -25),
      tile("Total", sum, plural(active, ["Day with play", "Days with play"]))
    );
  }

  function drawKinds() {
    const days = history;
    const kinds = Object.keys(KIND_COLOURS);
    $("kinds-legend").replaceChildren(...kinds.map((k) => { const s = el("span"); const i = el("i"); i.style.background = KIND_COLOURS[k]; s.append(i, document.createTextNode(cap(k))); return s; }));
    if (!days.length) { $("kinds").replaceChildren(); return; }
    const totals = days.map((d) => kinds.reduce((a, k) => a + (d.kinds && d.kinds[k] || 0), 0));
    const top = niceMax(Math.max(1, ...totals));
    const f = frame(days, top, 720, 190);
    const w = Math.max(2, f.slot * 0.7);
    days.forEach((d, i) => {
      let at = 0;
      for (const k of kinds) {
        const n = d.kinds && d.kinds[k] || 0;
        if (!n) continue;
        const bar = svg("rect", { x: f.x(i) - w / 2, y: f.y(at + n), width: w, height: f.y(at) - f.y(at + n), fill: KIND_COLOURS[k], class: "bar" });
        bar.append(svg("title", {}, shortDate(d.date) + ": " + n + " " + cap(k)));
        f.root.append(bar);
        at += n;
      }
    });
    $("kinds").replaceChildren(f.root);
  }

  async function loadHistory() {
    let res = null;
    try { res = await api("/api/admin/history?days=" + span); } catch (err) { if (err.wrongKey) throw err; }
    history = res && Array.isArray(res.days) ? res.days : [];
    drawPlayers();
    drawKinds();
  }

  $("range").addEventListener("click", (e) => {
    const b = (e.target as any).closest ? (e.target as any).closest("button") : null;
    if (!b || !b.getAttribute("data-days")) return;
    span = Number(b.getAttribute("data-days"));
    for (const other of $("range").querySelectorAll("button")) other.classList.toggle("on", other === b);
    loadHistory().catch(fail);
  });
  $("chart-metric").addEventListener("change", drawPlayers);

  // ---- what Claude has cost, by model ----
  function drawClaude(c) {
    const rows = Object.entries((c && c.byModel) || {}).map(([model, u]: [string, any]) => {
      const tr = el("tr");
      tr.append(el("td", null, model), el("td", null, String(u.calls)), el("td", null, compact(u.inputTokens)), el("td", null, compact(u.outputTokens)));
      return tr;
    });
    const body = $("claude-table").querySelector("tbody");
    body.replaceChildren(...rows);
    $("claude-note").textContent = rows.length
      ? "About $" + ((c.estimatedCostUsd || 0)).toFixed(3) + " in all. Counted from when the server started."
      : "No calls since the server started.";
  }
  const compact = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : String(n || 0));

  // ---- reports: how many of each kind, and how many a day lately ----
  function drawReportStats() {
    const counts = {};
    for (const r of reports) counts[r.category] = (counts[r.category] || 0) + 1;
    $("report-kinds").replaceChildren(...Object.keys(counts).sort((a, b) => counts[b] - counts[a]).map((k) => el("span", null, (KINDS[k] || "Other") + " " + counts[k])));
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      days.push({ date: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"), n: 0 });
    }
    for (const r of reports) {
      const t = new Date(r.time);
      const key = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
      const day = days.find((d) => d.date === key);
      if (day) day.n++;
    }
    const top = niceMax(Math.max(1, ...days.map((d) => d.n)));
    const f = frame(days, top, 720, 150);
    const w = Math.max(2, f.slot * 0.7);
    days.forEach((d, i) => {
      if (!d.n) return;
      const bar = svg("rect", { x: f.x(i) - w / 2, y: f.y(d.n), width: w, height: f.y(0) - f.y(d.n), fill: "#e0603e", class: "bar" });
      bar.append(svg("title", {}, shortDate(d.date) + ": " + plural(d.n, ["report", "reports"])));
      f.root.append(bar);
    });
    $("report-days").replaceChildren(f.root);
  }

  // ---- keeping it fresh ----
  let timer;
  function schedule() {
    clearTimeout(timer);
    if (!($("auto") as any).checked) return;
    timer = setTimeout(() => { load().catch(fail).then(schedule); }, 60000);
  }
  $("auto").addEventListener("change", schedule);

  // ---- moderation ----
  function result(id, text, good) {
    $(id).textContent = text;
    $(id).className = "note " + (good ? "good" : "bad");
  }

  $("disable").addEventListener("submit", async (e) => {
    e.preventDefault();
    const date = ($("disable-date") as any).value, kind = ($("disable-kind") as any).value;
    if (!confirm("Switch off the " + kind + " daily for " + date + "?")) return;
    try {
      const r = await api("/api/admin/daily/disable", { date, kind });
      result("disable-result", r.disabled ? "Switched off. The next request makes a new one." : "There was no daily to switch off.", r.disabled);
    } catch (err) { result("disable-result", err.message, false); }
  });

  $("hide").addEventListener("submit", async (e) => {
    e.preventDefault();
    const date = ($("hide-date") as any).value, name = ($("hide-name") as any).value.trim();
    try {
      const r = await api("/api/admin/leaderboard/hide", { date, name });
      result("hide-result", r.removed ? "Took off " + r.removed + (r.removed === 1 ? " entry." : " entries.") : "No entries under that name that day.", r.removed > 0);
    } catch (err) { result("hide-result", err.message, false); }
  });

  function fail(err) {
    if (err.wrongKey) { setKey(""); showPanel(false); $("sign-in-error").textContent = err.message; return; }
    $("status-note").textContent = err.message;
    $("status-note").className = "note bad";
  }

  // today in the date fields; sign straight in if this tab already has the key
  const today = new Date();
  const iso = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  ($("disable-date") as any).value = iso;
  ($("hide-date") as any).value = iso;
  if (key()) load().catch(fail).then(schedule);
})();
