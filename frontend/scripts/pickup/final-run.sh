#!/bin/bash
S="<SCRATCH>"; REPO="<REPO>"; LOG="$S/final-run.log"; : > "$LOG"
say() { echo "[$(date +%H:%M:%S)] $*" >> "$LOG"; }
while ! grep -q FINISHED "$S/cpu-run.log" 2>/dev/null; do sleep 10; done
finish() { P=$(netstat -ano | grep ":8091 .*LISTEN" | awk '{print $5}' | head -1); [ -n "$P" ] && powershell -NoProfile -Command "Stop-Process -Id $P -Force" >> "$LOG" 2>&1; rm -rf "$REPO/frontend/dist"; say "server stopped, dist deleted"; }
cd "$REPO/frontend" && npm run build > "$S/final-build.out" 2>&1 || { say "ERROR build"; exit 1; }
cd "$REPO"; PORT=8091 PUZZLE_DIR="$S/puzzles" mvn -q spring-boot:run "-Dspring-boot.run.jvmArguments=-Duser.home=$S/home" > "$S/final-server.out" 2>&1 &
for i in $(seq 1 90); do curl -s -o /dev/null http://localhost:8091/ && break; sleep 2; done
curl -s -o /dev/null http://localhost:8091/ || { say "ERROR server"; finish; exit 1; }
say "server up"
for i in $(seq 1 100); do
  (cd "$REPO/frontend" && OLD_SITE=http://localhost:8091 timeout 900 node scripts/modes-check.mjs "$S/prof/modes") > "$S/final-modes.out" 2>&1
  grep -q "Another browser" "$S/final-modes.out" && { sleep 15; continue; }; break
done
cat "$S/final-modes.out" >> "$LOG"; say "modes check done"
rm -rf "$S/video"; mkdir -p "$S/video"
for i in $(seq 1 100); do
  (cd "$REPO/frontend" && OLD_SITE=http://localhost:8091 timeout 4000 node scripts/ultimates-video.mjs "$S/video" 15 27) > "$S/final-video.out" 2>&1
  grep -q "Another browser" "$S/final-video.out" && { sleep 15; continue; }; break
done
cat "$S/final-video.out" >> "$LOG"; say "filming done"
finish
FF="<SITE-PACKAGES>/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
python "$REPO/frontend/scripts/ultimates-video.py" "$S/video" "$FF" "$S/video/ultimates.mp4" >> "$LOG" 2>&1
echo FINISHED >> "$LOG"
