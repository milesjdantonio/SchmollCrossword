# miles-0b's capture and check scripts (saved 2026-12-10)

Run from `frontend/` after `npm run build`, with the backend on 8123 (`PORT=8123 mvn -q spring-boot:run`) and `OLD_SITE=http://localhost:8123`.
Usage is in each script's first line. Several hardcode `REPO` (the miles-0b worktree path): change it if the worktree is gone.
`rehash.mjs` refreshes the drift fingerprints after editing `web/js`. `patch*.py`, `pz*.py`, `pb.py`, `ptray.py`, `splice_art.py`, `edit_atlas.py`
are one-off edits already applied: do not run them again. `nc/*.mjs` need `npm i @napi-rs/canvas` beside them. Only one browser run at a time (a lock);
a script that waits too long dies with `Error: lock`.
