#!/bin/bash
S="<SCRATCH>"; REPO="<REPO>"; LOG="$S/long-run.log"; : > "$LOG"
say() { echo "[$(date +%H:%M:%S)] $*" >> "$LOG"; }
finish() { P=$(netstat -ano | grep ":8091 .*LISTEN" | awk '{print $5}' | head -1); [ -n "$P" ] && powershell -NoProfile -Command "Stop-Process -Id $P -Force" >> "$LOG" 2>&1; rm -rf "$REPO/frontend/dist"; say "server stopped, dist deleted"; }
cd "$REPO/frontend" && npm run build > "$S/long-build.out" 2>&1 || { say "ERROR build"; exit 1; }
cd "$REPO"; PORT=8091 PUZZLE_DIR="$S/puzzles" mvn -q spring-boot:run "-Dspring-boot.run.jvmArguments=-Duser.home=$S/home" > "$S/long-server.out" 2>&1 &
for i in $(seq 1 90); do curl -s -o /dev/null http://localhost:8091/ && break; sleep 2; done
curl -s -o /dev/null http://localhost:8091/ || { say "ERROR server"; finish; exit 1; }
say "server up"
OUT=""
for m in 5 10; do
  for i in $(seq 1 160); do
    (cd "$REPO/frontend" && OLD_SITE=http://localhost:8091 timeout $((m*60+240)) node scripts/long-fight.mjs "$S/prof/long" $m rain) > "$S/long-$m.out" 2>&1
    grep -q "Another browser" "$S/long-$m.out" && { sleep 15; continue; }; break
  done
  say "$m min run done"
  OUT="$OUT"$'\n'"### $m minutes (rain)"$'\n'"$(grep -E '^\{|SUMMARY|rror' "$S/long-$m.out" | cut -c1-220)"
done
cd "$REPO"
{ echo; echo "## Long boss-fight recording (frontend/scripts/long-fight.mjs, rain, a letter every 2 s)"; echo; echo '```'; echo "$OUT"; echo '```'; } >> PERF_PLAN.md
G="git -c gc.auto=0 -c maintenance.auto=false"
$G add PERF_PLAN.md frontend/scripts/long-fight.mjs && $G commit -q -m "Long boss-fight recording: 5 and 10 minute runs

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
$G pull -q --no-rebase origin claude/boss-ultimates >> "$LOG" 2>&1; $G push -q origin claude/boss-ultimates >> "$LOG" 2>&1 && say pushed || say "push failed"
finish; echo FINISHED >> "$LOG"
