// The error pages' little game and their buttons. No inline scripts: the site's CSP only allows this file.
(() => {
    const body = document.body, kind = body.dataset.kind, answer = (body.dataset.answer || "").toUpperCase();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $ = s => document.querySelector(s);

    // floating letter tiles
    const drift = $(".drift");
    if (drift && !reduce) for (let i = 0; i < 14; i++) {
        const t = document.createElement("i");
        t.textContent = "ABCDEFGHIJKLMNOPRSTUW"[Math.floor(Math.random() * 21)];
        t.style.left = Math.random() * 100 + "%";
        t.style.animationDuration = 14 + Math.random() * 16 + "s";
        t.style.animationDelay = -Math.random() * 20 + "s";
        t.style.transform = `scale(${0.6 + Math.random() * 0.9})`;
        drift.append(t);
    }

    // Pip: eyes follow the pointer, a click makes it hop and talk
    const pip = $(".pip"), say = $(".say");
    const LINES = kind === "404"
        ? ["I looked everywhere. Not here!", "This page is playing hide and seek.", "Psst. Try the puzzle below.", "Don't worry, you're not in trouble.", "I think we took a wrong turn."]
        : ["Our server needs a nap.", "Not your fault, promise!", "Someone tripped over a cable.", "Give it a moment. Or tap Try Again.", "I'll hold the door while it wakes up."];
    let line = 0;
    const talk = text => { say.textContent = text; };
    talk(LINES[0]);
    if (pip) {
        const pupils = pip.querySelectorAll(".pupil");
        addEventListener("pointermove", e => {
            const r = pip.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * 5;
            pupils.forEach(p => { p.style.transform = `translate(${(dx / d * k).toFixed(1)}px, ${(dy / d * k).toFixed(1)}px)`; });
        }, { passive: true });
        pip.addEventListener("click", () => {
            line = (line + 1) % LINES.length;
            talk(LINES[line]);
            pip.classList.remove("hop"); void pip.offsetWidth; pip.classList.add("hop");
        });
    }

    // the little word game: fill the tiles
    const tiles = [...document.querySelectorAll(".tiles input")], box = $(".tiles"), hint = $(".hint");
    let solved = false;
    const word = () => tiles.map(t => t.value).join("").toUpperCase();
    const check = () => {
        const w = word();
        if (w.length < answer.length) { hint.textContent = ""; return; }
        if (w === answer) {
            solved = true;
            box.classList.add("win");
            tiles.forEach(t => { t.readOnly = true; });
            hint.textContent = kind === "404" ? "You found your way. Where to?" : "Nice one! Ready when you are.";
            talk(kind === "404" ? "Yay! You solved it!" : "Teamwork!");
            if (pip) { pip.classList.remove("hop"); void pip.offsetWidth; pip.classList.add("hop"); }
            $(".go")?.classList.remove("alt");
        } else {
            box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
            hint.textContent = "Not quite. Tap a tile and try again.";
            tiles.forEach(t => { t.value = ""; });
            tiles[0].focus();
        }
    };
    tiles.forEach((t, i) => {
        t.addEventListener("input", () => {
            dispatchEvent(new Event("tiles-busy"));
            t.value = t.value.replace(/[^a-z]/gi, "").slice(-1).toUpperCase();
            if (t.value && tiles[i + 1]) tiles[i + 1].focus();
            check();
        });
        t.addEventListener("keydown", e => {
            if (e.key === "Backspace" && !t.value && tiles[i - 1]) { tiles[i - 1].focus(); tiles[i - 1].value = ""; }
            if (e.key === "ArrowLeft" && tiles[i - 1]) tiles[i - 1].focus();
            if (e.key === "ArrowRight" && tiles[i + 1]) tiles[i + 1].focus();
        });
        t.addEventListener("focus", () => t.select());
    });

    // Surprise Me: a random place on the site
    const SPOTS = ["/#daily", "/#campaign", "/#archive", "/#builder", "/#stats", "/#settings", "/"];
    $(".surprise")?.addEventListener("click", () => { location.href = SPOTS[Math.floor(Math.random() * SPOTS.length)]; });

    // the server-error page tries again by itself
    const retry = $(".retry");
    if (retry) {
        const label = retry.querySelector("span"), fg = retry.querySelector(".fg"), TOTAL = 20;
        const C = 2 * Math.PI * 11;
        if (fg) { fg.style.strokeDasharray = C; }
        let left = TOTAL, paused = false;
        const draw = () => { if (label) label.textContent = paused ? "Try Again" : `Try Again (${left})`; if (fg) fg.style.strokeDashoffset = C * (1 - left / TOTAL); };
        draw();
        setInterval(() => { if (paused) return; left--; draw(); if (left <= 0) location.reload(); }, 1000);
        retry.addEventListener("click", () => location.reload());
        // typing in the tiles holds the countdown so the page never reloads mid-word
        addEventListener("tiles-busy", () => { if (paused) return; paused = true; const p = $(".pause"); if (p) p.textContent = "Resume Auto-Retry"; draw(); }, { once: true });
        $(".pause")?.addEventListener("click", e => { paused = !paused; e.currentTarget.textContent = paused ? "Resume Auto-Retry" : "Pause Auto-Retry"; draw(); });
    }

    // Report: the page and the time, for whoever reads it
    const report = $(".report");
    if (report) {
        const what = `What I was doing:\n\n\n(${location.pathname}${location.search}${location.hash} · ${kind} · ${new Date().toISOString()})`;
        report.href = `mailto:schmollcrossword@gmail.com?subject=${encodeURIComponent("Schmoll Crossword: " + (kind === "404" ? "Page not found" : "Server problem"))}&body=${encodeURIComponent(what)}`;
    }
    tiles[0]?.focus({ preventScroll: true });
})();
