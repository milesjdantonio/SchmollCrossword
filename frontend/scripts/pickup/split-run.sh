#!/bin/bash
S="<SCRATCH>"; REPO="<REPO>"; LOG="$S/split-run.log"; : > "$LOG"
say() { echo "[$(date +%H:%M:%S)] $*" >> "$LOG"; }
while ! grep -q FINISHED "$S/final-run.log" 2>/dev/null; do sleep 10; done
finish() { P=$(netstat -ano | grep ":8091 .*LISTEN" | awk '{print $5}' | head -1); [ -n "$P" ] && powershell -NoProfile -Command "Stop-Process -Id $P -Force" >> "$LOG" 2>&1; rm -rf "$REPO/frontend/dist"; say "server stopped, dist deleted"; }
cd "$REPO/frontend" && npm run build > "$S/split-build.out" 2>&1 || { say "ERROR build"; exit 1; }
cd "$REPO"; PORT=8091 PUZZLE_DIR="$S/puzzles" mvn -q spring-boot:run "-Dspring-boot.run.jvmArguments=-Duser.home=$S/home" > "$S/split-server.out" 2>&1 &
for i in $(seq 1 90); do curl -s -o /dev/null http://localhost:8091/ && break; sleep 2; done
say "server up"
for w in style-split stats-shot; do
  for i in $(seq 1 100); do
    (cd "$REPO/frontend" && OLD_SITE=http://localhost:8091 timeout 600 node scripts/$w.mjs "$S/prof/$w") > "$S/split-$w.out" 2>&1
    grep -q "Another browser" "$S/split-$w.out" && { sleep 15; continue; }; break
  done
  cat "$S/split-$w.out" >> "$LOG"
done
finish; echo FINISHED >> "$LOG"
