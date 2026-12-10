#!/bin/bash
# Unattended long runs: Home load trace x5, Atlas warm-up trace x5, leave-check (corruption + heist rows), screens.mjs captures.
# Each browser run waits for the shared browser lock to be free first. Output: $S/unattended/
S=/c/Users/miles/AppData/Local/Temp/claude/s/556118205712/scratchpad
R=/c/Users/miles/dev/SchmollCrossword-ux
O=$S/unattended
LOCK="$TEMP/schmoll-edge.lock"
mkdir -p "$O"
exec >> "$O/run.log" 2>&1
echo "== started $(date)"
export OLD_SITE=http://localhost:8123

waitlock() {
  local n=0
  while [ $n -lt 540 ]; do
    if [ ! -f "$LOCK" ]; then return 0; fi
    pid=$(cat "$LOCK" 2>/dev/null | tr -d '[:space:]')
    if [ -z "$pid" ] || ! tasklist //FI "PID eq $pid" 2>/dev/null | grep -q " $pid "; then return 0; fi
    sleep 20; n=$((n+1))
  done
  return 1
}

# runlocked <outfile> <command...>: waits for the lock, runs, retries when the browser lock was taken meanwhile
runlocked() {
  local out=$1; shift
  for try in 1 2 3 4 5 6 7 8; do
    waitlock
    "$@" > "$out" 2>&1
    if grep -qE "browser-test lock|Another browser test" "$out"; then echo "lock busy, retry $try for $out"; sleep 30; continue; fi
    return 0
  done
  echo "gave up: $out"
  return 1
}

# the game server on 8123 (mine only)
if [ "$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:8123/api/campaign/map)" != "200" ]; then
  (cd "$R" && PORT=8123 nohup mvn -q spring-boot:run > "$O/server.log" 2>&1 &)
  for i in $(seq 1 90); do
    sleep 5
    [ "$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:8123/api/campaign/map)" = "200" ] && break
  done
fi
echo "server: $(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:8123/api/campaign/map)"

cd "$R/frontend" && npm run build > "$O/build.log" 2>&1
echo "build done $(date)"

for i in 1 2 3 4 5; do runlocked "$O/home-$i.log" node "$S/homehitch.mjs" "$S/unattended/hh-$i"; echo "home $i done $(date)"; done
for i in 1 2 3 4 5; do runlocked "$O/atlas-$i.log" node "$S/homehitch2.mjs" "$S/unattended/ha-$i"; echo "atlas $i done $(date)"; done
runlocked "$O/leave.log" node scripts/leave-check.mjs "$O/leave" corr:hollow corr:atlantis corr:dunes corr:cave corr:overdrive heist:hollow:squirrel heist:atlantis:ocean heist:dunes:desert heist:cave:volcano heist:overdrive:arcade
echo "leave-check done $(date)"
runlocked "$O/screens.log" node scripts/screens.mjs "$O/screens"
echo "screens done $(date)"

# the summary, appended to REVIEW.md, then commit and push
node "$S/unattended-summary.mjs" "$O" "$R/REVIEW.md"
cd "$R" && git add REVIEW.md && git commit -q -m "REVIEW: unattended runs (Home load, Atlas warm-up, leave-check, screens)

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git pull -q --rebase origin claude/frontend-rewrite 2>&1 | grep -v main-wt
git push -q origin claude/ux-pass 2>&1 | grep -v main-wt
git log --oneline -1

# stop only my own server (whatever listens on 8123)
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8123 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id \$_.OwningProcess -Force -ErrorAction SilentlyContinue }"
echo "== finished $(date)"
