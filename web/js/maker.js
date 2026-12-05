// The Puzzle Maker (#make): draw a grid, type the answers, write the clues, and get a link to send.
//
//   Maker.show()        draws the page from the draft saved in this browser
//   Maker.deleteAll()   takes down every puzzle made in this browser (Settings > Reset)
//
// The checks here only help while writing; the server (CustomController.java) checks everything again.
// What a player types only ever goes onto the page as text.

const Maker = (() => {
    const SIZES = [5, 7, 9, 11], KEEP = 30;
    const EMPTY = " ", BLACK = ".";
    const blank = size => ({ size, rows: Array.from({ length: size }, () => EMPTY.repeat(size)), clues: {}, title: "", by: "", mirror: true });

    function loadDraft() {
        const d = U.store.get("maker", null);
        const fine = d && SIZES.includes(d.size) && Array.isArray(d.rows) && d.rows.length === d.size
            && d.rows.every(r => typeof r === "string" && r.length === d.size && /^[A-Z .]+$/.test(r));
        return fine ? { ...blank(d.size), ...d, clues: d.clues && typeof d.clues === "object" ? d.clues : {} } : blank(5);
    }
    const made = () => { const m = U.store.get("made", []); return Array.isArray(m) ? m.filter(x => x && typeof x.id === "string" && typeof x.key === "string") : []; };
    const linkOf = id => `${location.origin}/?puzzle=${id}`;

    let draft = null, blackMode = false, at = { r: 0, c: 0 }, across = true;
    let root, gridEl, cluesEl, problemEl, createBtn, doneEl, mineEl, inputs = [];
    const save = () => U.store.set("maker", draft);
    const get = (r, c) => draft.rows[r][c];
    const put = (r, c, ch) => { draft.rows[r] = draft.rows[r].slice(0, c) + ch + draft.rows[r].slice(c + 1); };
    const open = (r, c) => r >= 0 && c >= 0 && r < draft.size && c < draft.size && get(r, c) !== BLACK;

    // the answers the grid has now: { key: "A:0,0", number, across, cells, word } (a run of 3 or more)
    function slots() {
        const out = [];
        let number = 0;
        for (let r = 0; r < draft.size; r++) for (let c = 0; c < draft.size; c++) {
            if (!open(r, c)) continue;
            const found = [];
            for (const a of [true, false]) {
                const dr = a ? 0 : 1, dc = a ? 1 : 0;
                if (open(r - dr, c - dc)) continue;
                const cells = [];
                for (let k = 0; open(r + dr * k, c + dc * k); k++) cells.push([r + dr * k, c + dc * k]);
                if (cells.length >= 3) found.push({ key: `${a ? "A" : "D"}:${r},${c}`, across: a, cells, word: cells.map(([y, x]) => get(y, x)).join("") });
            }
            if (found.length) { number++; for (const s of found) out.push({ ...s, number }); }
        }
        return out;
    }

    // the first thing still in the way of a link, or ""
    function problem(list) {
        let white = 0, first = null, pair = false, unfilled = 0;
        for (let r = 0; r < draft.size; r++) for (let c = 0; c < draft.size; c++) {
            if (!open(r, c)) continue;
            white++;
            first = first || [r, c];
            if (get(r, c) === EMPTY) unfilled++;
            if (!open(r, c - 1) && open(r, c + 1) && !open(r, c + 2)) pair = true;
            if (!open(r - 1, c) && open(r + 1, c) && !open(r + 2, c)) pair = true;
        }
        if (!white) return "Every square is black.";
        const seen = new Set([String(first)]), next = [first];
        while (next.length) {
            const [r, c] = next.pop();
            for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) if (open(y, x) && !seen.has(String([y, x]))) { seen.add(String([y, x])); next.push([y, x]); }
        }
        if (seen.size !== white) return "All the white squares must connect.";
        if (pair) return "Every answer needs at least 3 letters.";
        if (list.length < 2) return "A puzzle needs at least two answers.";
        if (unfilled) return unfilled === 1 ? "1 Square Left to Fill" : `${unfilled} Squares Left to Fill`;
        const words = new Set();
        for (const s of list) { if (words.has(s.word)) return `${s.word} is in the grid twice.`; words.add(s.word); }
        const bare = list.filter(s => !String(draft.clues[s.key] || "").trim()).length;
        if (bare) return bare === 1 ? "1 Clue Left to Write" : `${bare} Clues Left to Write`;
        const told = list.find(s => String(draft.clues[s.key]).toUpperCase().split(/[^A-Z]+/).includes(s.word));
        if (told) return `The clue for ${told.word} gives the answer away.`;
        if (!draft.title.trim()) return "Give your puzzle a title.";
        return "";
    }

    // ---- the grid ----
    function buildGrid() {
        gridEl.innerHTML = "";
        gridEl.style.setProperty("--n", draft.size);
        inputs = [];
        for (let r = 0; r < draft.size; r++) {
            inputs.push([]);
            for (let c = 0; c < draft.size; c++) {
                const input = U.el("input", { type: "text", class: "mk-in", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "aria-label": `Row ${r + 1}, column ${c + 1}` });
                const cell = U.el("label", { class: "mk-cell" }, U.el("span", { class: "mk-num", "aria-hidden": "true" }), input);
                input.addEventListener("focus", () => { at = { r, c }; paint(); input.select(); });
                input.addEventListener("pointerdown", () => {
                    if (blackMode) return;
                    if (at.r === r && at.c === c && document.activeElement === input) { across = !across; paint(); }
                });
                input.addEventListener("click", () => { if (blackMode) toggle(r, c); });
                input.addEventListener("keydown", e => key(e, r, c));
                input.addEventListener("input", () => typed(input, r, c));
                gridEl.appendChild(cell);
                inputs[r].push(input);
            }
        }
    }
    function focus(r, c) {
        r = (r + draft.size) % draft.size;
        c = (c + draft.size) % draft.size;
        inputs[r][c].focus({ preventScroll: true });
    }
    // the next square along the answer being typed (stays put at its end)
    function step(r, c, by) {
        const y = r + (across ? 0 : by), x = c + (across ? by : 0);
        if (open(y, x)) focus(y, x);
    }
    function toggle(r, c) {
        const to = get(r, c) === BLACK ? EMPTY : BLACK;
        put(r, c, to);
        if (draft.mirror) put(draft.size - 1 - r, draft.size - 1 - c, to);
        Sound.play("select");
        changed();
    }
    function typed(input, r, c) {
        const raw = input.value.toUpperCase();
        if (blackMode) { paint(); return; }
        if (/[. ]$/.test(raw)) { toggle(r, c); return; }
        const letters = raw.replace(/[^A-Z]/g, "");
        if (!letters) {                                                    // deleted (phone keyboards come this way)
            if (get(r, c) !== BLACK) put(r, c, EMPTY);
            changed();
            return;
        }
        const held = get(r, c);
        const ch = letters.length > 1 && letters[0] === held ? letters[1] : letters[letters.length - 1];
        put(r, c, ch);
        Sound.play("type");
        changed();
        step(r, c, 1);
    }
    function key(e, r, c) {
        const move = { ArrowLeft: [0, -1, true], ArrowRight: [0, 1, true], ArrowUp: [-1, 0, false], ArrowDown: [1, 0, false] }[e.key];
        if (move) {
            e.preventDefault();
            across = move[2];
            focus(r + move[0], c + move[1]);
            paint();
        } else if (e.key === "." || e.key === " ") {
            e.preventDefault();
            toggle(r, c);
        } else if (e.key === "Backspace" || e.key === "Delete") {
            e.preventDefault();
            if (get(r, c) === BLACK) toggle(r, c);
            else if (get(r, c) !== EMPTY) { put(r, c, EMPTY); changed(); }
            else if (e.key === "Backspace") { step(r, c, -1); if (get(at.r, at.c) !== BLACK) put(at.r, at.c, EMPTY); changed(); }
        } else if (e.key === "Enter") {
            e.preventDefault();
            across = !across;
            paint();
        }
    }

    function paint(list = slots()) {
        const here = list.find(s => s.across === across && s.cells.some(([y, x]) => y === at.r && x === at.c));
        const numbers = new Map(list.map(s => [String(s.cells[0]), s.number]));
        for (let r = 0; r < draft.size; r++) for (let c = 0; c < draft.size; c++) {
            const input = inputs[r][c], cell = input.parentElement, ch = get(r, c);
            const text = ch === BLACK || ch === EMPTY ? "" : ch;
            if (input.value !== text) input.value = text;
            input.readOnly = blackMode || ch === BLACK;
            input.tabIndex = r === at.r && c === at.c ? 0 : -1;
            cell.classList.toggle("black", ch === BLACK);
            cell.classList.toggle("in-word", !blackMode && !!here && here.cells.some(([y, x]) => y === r && x === c));
            cell.firstChild.textContent = numbers.get(String([r, c])) || "";
        }
        cluesEl.querySelectorAll("li[data-key]").forEach(li => li.classList.toggle("on", !!here && li.dataset.key === here.key));
    }

    // ---- the clues: the rows are rebuilt only when the answers' places change, so typing a clue is never interrupted ----
    let shape = "";
    function drawClues(list) {
        const now = list.map(s => s.key + ":" + s.number + ":" + s.cells.length).join("|");
        if (now !== shape || !cluesEl.firstChild) {
            shape = now;
            cluesEl.innerHTML = "";
            for (const a of [true, false]) {
                const ol = U.el("ol", { class: "mk-list" });
                for (const s of list.filter(x => x.across === a)) {
                    const input = U.el("input", { type: "text", maxlength: 120, placeholder: "Write a clue", "aria-label": `${s.number} ${a ? "Across" : "Down"} clue` });
                    input.value = draft.clues[s.key] || "";
                    input.addEventListener("input", () => { draft.clues[s.key] = input.value; save(); check(slots()); });
                    input.addEventListener("focus", () => { across = a; at = { r: s.cells[0][0], c: s.cells[0][1] }; paint(); });
                    ol.appendChild(U.el("li", { "data-key": s.key }, U.el("b", { text: String(s.number) }), U.el("span", { class: "mk-word" }), input));
                }
                cluesEl.append(U.el("h3", { text: a ? "Across" : "Down" }), ol);
                if (!ol.children.length) ol.appendChild(U.el("li", { class: "mk-none", text: "No answers yet" }));
            }
        }
        for (const s of list) {
            const li = cluesEl.querySelector(`li[data-key="${s.key}"]`);
            if (li) li.querySelector(".mk-word").textContent = s.word.replace(/ /g, "·");
        }
    }
    function check(list) {
        const p = problem(list);
        problemEl.textContent = p;
        problemEl.classList.remove("error");
        createBtn.disabled = !!p;
    }
    function changed() {
        save();
        doneEl.hidden = true;
        const list = slots();
        drawClues(list);
        paint(list);
        check(list);
    }

    // ---- making the link ----
    async function create() {
        const list = slots();
        if (problem(list)) return;
        createBtn.disabled = true;
        problemEl.classList.remove("error");
        problemEl.textContent = "Making Your Link…";
        try {
            const clues = a => list.filter(s => s.across === a).map(s => String(draft.clues[s.key]).trim());
            const r = await fetch("/api/custom", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title: draft.title.trim(), by: draft.by.trim(), rows: draft.rows, across: clues(true), down: clues(false) }) });
            const j = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(typeof j.message === "string" && j.message ? j.message : "Couldn't make the link. Try again.");
            U.store.set("made", [{ id: j.id, key: j.key, title: draft.title.trim(), at: Date.now() }, ...made()].slice(0, KEEP));
            problemEl.textContent = "";
            createBtn.disabled = false;
            showDone(j.id);
            drawMine();
            Sound.play("right");
        } catch (err) {
            problemEl.textContent = err instanceof TypeError ? "Couldn't reach the server. Try again." : err.message;
            problemEl.classList.add("error");
            createBtn.disabled = false;
        }
    }
    async function copy(text, button) {
        const label = button.textContent;
        try {
            await navigator.clipboard.writeText(text);
            button.textContent = "Copied";
            setTimeout(() => { button.textContent = label; }, 1600);
        } catch (err) {
            const box = U.el("input", { type: "text", class: "mk-link", readonly: true, "aria-label": "Puzzle link" });
            box.value = text;
            button.replaceWith(box);
            box.select();
        }
    }
    function showDone(id) {
        const url = linkOf(id);
        const box = U.el("input", { type: "text", class: "mk-link", readonly: true, "aria-label": "Puzzle link" });
        box.value = url;
        const copyBtn = U.el("button", { type: "button", class: "btn primary", text: "Copy Link" });
        copyBtn.addEventListener("click", () => copy(url, copyBtn));
        doneEl.replaceChildren(U.el("h3", { text: "Your Puzzle Is Ready" }), box,
            U.el("div", { class: "mk-row" }, copyBtn,
                navigator.share && U.touch() ? U.el("button", { type: "button", class: "btn", text: "Share", onclick: () => navigator.share({ title: draft.title, url }).catch(() => { }) }) : null,
                U.el("button", { type: "button", class: "btn", text: "Play It", onclick: () => Game.playCustom(id) })),
            U.el("p", { class: "mk-note", text: "Anyone with the link can play it. A puzzle nobody opens for 90 days is deleted." }));
        doneEl.hidden = false;
        doneEl.scrollIntoView({ block: "nearest", behavior: U.motion() === "full" ? "smooth" : "auto" });
    }

    async function takeDown(id, key) {
        const r = await fetch("/api/custom/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, key }) });
        if (!r.ok && r.status !== 403) throw new Error(r.status === 429 ? "Too many requests. Try again later." : "Couldn't reach the server. Try again later.");
        U.store.set("made", made().filter(x => x.id !== id));
    }
    async function deleteAll() {
        for (const m of made()) await takeDown(m.id, m.key);
    }
    function drawMine() {
        const list = made();
        mineEl.hidden = !list.length;
        mineEl.replaceChildren(U.el("h2", { text: "Your Puzzles" }), U.el("ul", {}, ...list.map(m => {
            const copyBtn = U.el("button", { type: "button", class: "btn small", text: "Copy Link" });
            copyBtn.addEventListener("click", () => copy(linkOf(m.id), copyBtn));
            const del = U.el("button", { type: "button", class: "link-btn", text: "Delete" });
            del.addEventListener("click", async () => {
                if (!(await U.ask({ title: "Delete This Puzzle?", text: "Its link stops working for everyone.", yes: "Delete", no: "Keep" }))) return;
                try { await takeDown(m.id, m.key); drawMine(); doneEl.hidden = true; }
                catch (err) { FX.toast({ icon: "⚠️", kicker: "PUZZLE MAKER", title: "Not Deleted", text: err.message, ms: 3200 }); }
            });
            return U.el("li", {}, U.el("b", { text: m.title || "Untitled" }),
                U.el("small", { text: new Date(m.at || Date.now()).toLocaleDateString(undefined, { month: "short", day: "numeric" }) }),
                U.el("button", { type: "button", class: "btn small", text: "Play", onclick: () => Game.playCustom(m.id) }), copyBtn, del);
        })));
    }

    // ---- the page ----
    function segment(label, options, current, pick) {
        const group = U.el("div", { class: "mk-seg", role: "group", "aria-label": label });
        for (const [value, text] of options) {
            const b = U.el("button", { type: "button", text, "aria-pressed": String(value === current()) });
            b.addEventListener("click", async () => {
                if (value === current()) return;
                Sound.play("select");
                await pick(value);
                [...group.children].forEach((x, i) => x.setAttribute("aria-pressed", String(options[i][0] === current())));
            });
            group.appendChild(b);
        }
        return group;
    }
    const used = () => draft.rows.some(r => r.trim()) || Object.values(draft.clues).some(Boolean);
    async function startOver(size) {
        if (used() && !(await U.ask({ title: "Start a New Grid?", text: "The grid and clues you're working on are cleared.", yes: "Clear", no: "Keep" }))) return;
        draft = { ...blank(size), by: draft.by, mirror: draft.mirror };
        at = { r: 0, c: 0 };
        across = true;
        shape = "";
        draw();
    }
    function field(label, key, max, placeholder) {
        const input = U.el("input", { type: "text", maxlength: max, placeholder, autocomplete: "off" });
        input.value = draft[key];
        input.addEventListener("input", () => { draft[key] = input.value; save(); doneEl.hidden = true; check(slots()); });
        return U.el("label", { class: "mk-field" }, U.el("span", { text: label }), input);
    }
    function draw() {
        gridEl = U.el("div", { class: "mk-grid" });
        cluesEl = U.el("div", { class: "mk-clues" });
        problemEl = U.el("p", { class: "mk-problem", "aria-live": "polite" });
        createBtn = U.el("button", { type: "button", class: "btn primary", text: "Create Link", onclick: create });
        doneEl = U.el("div", { class: "mk-done", hidden: true });
        mineEl = U.el("article", { class: "card mk-mine" });
        const mirror = U.el("input", { type: "checkbox" });
        mirror.checked = draft.mirror;
        mirror.addEventListener("change", () => { draft.mirror = mirror.checked; save(); });
        root.replaceChildren(
            U.el("article", { class: "card mk-board" },
                U.el("div", { class: "mk-row" },
                    segment("Grid size", SIZES.map(n => [n, `${n}×${n}`]), () => draft.size, startOver),
                    segment("What a click does", [[false, "Letters"], [true, "Black Squares"]], () => blackMode, v => { blackMode = v; paint(); })),
                gridEl,
                U.el("div", { class: "mk-row" },
                    U.el("label", { class: "mk-check" }, mirror, U.el("span", { text: "Mirror Black Squares" })),
                    U.el("button", { type: "button", class: "link-btn", text: "Clear", onclick: () => startOver(draft.size) })),
                U.el("p", { class: "mk-note", text: "Type to fill. A period or the space bar makes a square black. Arrows move; Enter turns." })),
            U.el("article", { class: "card mk-words" },
                field("Title", "title", 40, "Name your puzzle"),
                field("Your Name (Optional)", "by", 20, "Shown with the puzzle"),
                cluesEl,
                U.el("div", { class: "mk-foot" }, problemEl, createBtn),
                doneEl),
            mineEl);
        buildGrid();
        shape = "";
        changed();
        drawMine();
    }
    function show() {
        const back = document.getElementById("mk-back");
        if (!back.firstChild) back.append(U.icon("back"));
        root = document.getElementById("maker");
        draft = loadDraft();
        draw();
    }

    return { show, deleteAll, count: () => made().length };
})();
