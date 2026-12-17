#!/bin/bash
S="<SCRATCH>"; REPO="<REPO>"; LOG="$S/modes-run.log"; : > "$LOG"
say() { echo "[$(date +%H:%M:%S)] $*" >> "$LOG"; }
finish() { P=$(netstat -ano | grep ":8091 .*LISTEN" | awk '{print $5}' | head -1); [ -n "$P" ] && powershell -NoProfile -Command "Stop-Process -Id $P -Force" >> "$LOG" 2>&1; rm -rf "$REPO/frontend/dist"; say "server stopped, dist deleted"; }
cd "$REPO/frontend" && npm run build > "$S/modes-build.out" 2>&1 || { say "ERROR build"; tail -5 "$S/modes-build.out" >> "$LOG"; exit 1; }
cd "$REPO"; PORT=8091 PUZZLE_DIR="$S/puzzles" mvn -q spring-boot:run "-Dspring-boot.run.jvmArguments=-Duser.home=$S/home" > "$S/modes-server.out" 2>&1 &
for i in $(seq 1 90); do curl -s -o /dev/null http://localhost:8091/ && break; sleep 2; done
curl -s -o /dev/null http://localhost:8091/ || { say "ERROR server"; finish; exit 1; }
say "server up"
for i in $(seq 1 100); do
  (cd "$REPO/frontend" && OLD_SITE=http://localhost:8091 timeout 600 node scripts/modes-check.mjs "$S/prof/modes") > "$S/modes-check.out" 2>&1
  grep -q "Another browser" "$S/modes-check.out" && { sleep 15; continue; }; break
done
cat "$S/modes-check.out" >> "$LOG"
finish; echo FINISHED >> "$LOG"
