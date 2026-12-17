#!/bin/bash
# Unattended quiet-machine performance run. Writes everything to quiet-run.log (and raw rows to quiet-rows.txt).
# Order: build, game server on 8091 (no API key: user.home is the scratch folder), then three rounds. Each round:
#   the repo budget.mjs screens (home, atlas, island, everbook, collection, stats, typing), then boss batches.
#   Round 1 runs all 21 boss fights in batches; rounds 2 and 3 run the five (cave space rift volcano garden).
# At the end: append a summary to PERF_PLAN.md, commit, push; stop the server by PID.
S="<SCRATCH>"
REPO="<REPO>"
LOG="$S/quiet-run.log"; ROWS="$S/quiet-rows.txt"
: > "$LOG"; : > "$ROWS"
say() { echo "[$(date +%H:%M:%S)] $*" >> "$LOG"; }
SERVER_PID=""
finish() {
  [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null
  P=$(netstat -ano | grep ":8091 .*LISTEN" | awk '{print $5}' | head -1)
  [ -n "$P" ] && powershell -NoProfile -Command "Stop-Process -Id $P -Force" >> "$LOG" 2>&1
  rm -rf "$REPO/frontend/dist"
  say "server stopped, dist deleted"
}
fail() { say "ERROR: $*"; finish; echo "FAILED" >> "$LOG"; exit 1; }

say "start"
cd "$REPO/frontend" || fail "no repo"
npm run build > "$S/quiet-build.out" 2>&1 || fail "build failed (see quiet-build.out)"
say "built"

cd "$REPO"
PORT=8091 PUZZLE_DIR="$S/puzzles" mvn -q spring-boot:run "-Dspring-boot.run.jvmArguments=-Duser.home=$S/home" > "$S/quiet-server.out" 2>&1 &
SERVER_PID=$!
for i in $(seq 1 90); do curl -s -o /dev/null http://localhost:8091/ && break; sleep 2; done
curl -s -o /dev/null http://localhost:8091/ || fail "server on 8091 did not start (see quiet-server.out)"
say "server up"

# runs a command, waiting while another session holds the browser lock (up to ~40 min); output appended to a file
run() { # $1 label, $2 output file, rest: command
  local label="$1" out="$2"; shift 2
  for i in $(seq 1 160); do
    "$@" > "$out" 2>&1
    if grep -q "Another browser" "$out"; then sleep 15; continue; fi
    break
  done
  if grep -q "Another browser" "$out"; then say "$label: browser lock never freed"; return 1; fi
  { echo "## $label"; grep -E "^(OK|OVER|LEFT)|ERROR|STOPPED|Error" "$out" | cut -c1-240; } >> "$ROWS"
  say "$label done"
}
screens() { cd "$REPO/frontend" && OLD_SITE=http://localhost:8091 timeout 560 node scripts/budget.mjs "$S/prof/q" ; }
bosses()  { cd "$S" && OLD_SITE=http://localhost:8091 timeout 560 node budget-boss.mjs prof/q wide "$@" ; }

ALL=("rain paper garden squirrel" "candy ocean snow sky" "desert carnival arcade library" "robot volcano space rift" "hollow atlantis dunes cave overdrive")
for r in 1 2 3; do
  run "round $r screens" "$S/quiet-out.txt" screens
  if [ "$r" = 1 ]; then
    n=0; for set in "${ALL[@]}"; do n=$((n+1)); run "round 1 bosses batch $n ($set)" "$S/quiet-out.txt" bosses $set; done
  else
    run "round $r bosses batch 1" "$S/quiet-out.txt" bosses cave space rift
    run "round $r bosses batch 2" "$S/quiet-out.txt" bosses volcano garden
  fi
done

# summary into PERF_PLAN.md
cd "$REPO" || fail "no repo"
{
  echo
  echo "## Quiet-machine results (unattended)"
  echo
  echo "Run by quiet-run.sh on $(date +%Y-%m-%d): three rounds, each the repo budget.mjs screens (home, atlas, island, everbook, collection, stats, typing) and then boss fights (round 1: all 21 in batches of 4-5; rounds 2 and 3: cave space rift volcano garden). Budget p95 <= 20, p99 <= 33, 0 long tasks. Other sessions may have been using the machine; raw rows below."
  echo
  echo '```'
  cat "$ROWS"
  echo '```'
} >> PERF_PLAN.md
G="git -c gc.auto=0 -c maintenance.auto=false"
$G add PERF_PLAN.md && $G commit -q -m "PERF_PLAN: quiet-machine results (unattended run)

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" || say "commit failed"
$G pull -q --no-rebase origin claude/boss-ultimates >> "$LOG" 2>&1
$G push -q origin claude/boss-ultimates >> "$LOG" 2>&1 && say "pushed" || say "push failed"
finish
echo "FINISHED" >> "$LOG"
