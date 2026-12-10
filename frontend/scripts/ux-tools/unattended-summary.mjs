// Reads the unattended run outputs and appends a short "Unattended runs" section to REVIEW.md.
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
const [dir, review] = process.argv.slice(2);
const lines = [];
const trace = (name, count) => {
  const rows = [];
  for (let i = 1; i <= count; i++) {
    const f = `${dir}/${name}-${i}.log`;
    if (!existsSync(f)) { rows.push(`run ${i}: no output`); continue; }
    try {
      const d = JSON.parse(readFileSync(f, "utf8").split("\n")[0]);
      const lt = d.longtasks || [];
      const worstTask = lt.reduce((m, t) => Math.max(m, t[1]), 0);
      const late = lt.filter(t => t[0] > 3000).map(t => `${t[0]}ms+${t[1]}`).join(" ") || "none";
      rows.push(`run ${i}: worst frame ${Math.round(d.report.worst)} ms, fps ${Math.round(d.report.fps)}, ${lt.length} long tasks (longest ${worstTask} ms), after 3 s: ${late}`);
    } catch { rows.push(`run ${i}: could not read (${readFileSync(f, "utf8").slice(0, 80).replace(/\s+/g, " ")})`); }
  }
  return rows;
};
const tail = (f, n) => existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(l => l.trim()).slice(-n) : ["no output"];
lines.push("", "## Unattended runs (" + new Date().toISOString().slice(0, 16).replace("T", " ") + ")", "",
  "Run by scratchpad/unattended.sh on a game server at 8123; raw output in C:\\Users\\miles\\AppData\\Local\\Temp\\claude\\s\\556118205712\\scratchpad\\unattended\\.", "",
  "Home load trace (fresh #home, longtask observer, 5 runs):", ...trace("home", 5).map(r => "- " + r), "",
  "Atlas warm-up trace (worker message times beside long tasks, 5 runs):", ...trace("atlas", 5).map(r => "- " + r), "",
  "Leave-check (corruption and heist rows), last lines:", ...tail(`${dir}/leave.log`, 12).map(r => "    " + r), "",
  "Screens (screens.mjs, 1366 and 390), last lines:", ...tail(`${dir}/screens.log`, 12).map(r => "    " + r),
  "", "Frames to look at before merging: unattended\\screens\\ (and unattended\\leave\\).", "");
const raw = readFileSync(review, "utf8"), crlf = raw.includes("\r\n");
const text = raw.replace(/\r\n/g, "\n").replace(/\n+$/, "\n") + lines.join("\n");
writeFileSync(review, crlf ? text.replace(/\n/g, "\r\n") : text);
console.log("summary appended");
