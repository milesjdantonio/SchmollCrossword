// Before and after the difficulty-model branch's clue rules, acted out on four saved puzzles. Nothing is generated.
(() => {
    // each clue: [number, answer, before, after (only when it changes)]
    const PUZZLES = [
        { id: "easy", name: "Easy: Notebook", title: "The Notebook, Level 1", rule: "definitions", level: true,
            ask: "5x5, Easy clues. Lesson: straight definitions, so no \"?\" puns and no blanks.",
            grid: ["SOLD.", "TROOP", "ABOVE", "RISES", ".TEST"],
            across: [[1, "SOLD", "Traded for money"], [5, "TROOP", "Scout group"], [7, "ABOVE", "Higher than"], [8, "RISES", "Goes up"], [9, "TEST", "Check that something works"]],
            down: [[1, "STAR", "Twinkling light in the sky"], [2, "ORBIT", "Path around the sun"], [3, "LOOSE", "Not tight"], [4, "DOVES", "Birds of peace"], [6, "PEST", "Annoying bug"]],
            flag: "RISES", why: "All 25 saved versions of this level already pass the new check, so no clue changes." },
        { id: "medium", name: "Medium: Carnival", title: "Big Top Carnival, Level 1", rule: "wordplay", level: true,
            ask: "6x6. In the game this level's clues are already Expert. Lesson: wordplay, about a third puns.",
            grid: ["VET...", "EXAMS.", "REPEAT", "BRIDLE", ".TRIOS", "...ANT"],
            across: [[1, "VET", "One who treats patients like animals?"], [4, "EXAMS", "Midterms"], [7, "REPEAT", "Do again"], [9, "BRIDLE", "Horse's headgear"], [10, "TRIOS", "Threesomes"], [11, "ANT", "Worker with a colony?"]],
            down: [[1, "VERB", "Action word, actually?"], [2, "EXERT", "Use"], [3, "TAPIR", "Long-snouted mammal"], [5, "MEDIA", "Press"], [6, "SALON", "Beauty parlor"], [8, "TEST", "It might make you draw a blank?"]],
            flag: "EXERT", why: "All 25 saved versions of this level already pass the new check, so no clue changes." },
        { id: "hard", name: "Hard: The Void", title: "The Void, First Board", rule: "none", level: true,
            ask: "9x9, Expert clues. A boss reviews four lessons at once.",
            grid: ["AGE...MEH", "FOX..MODE", "TOE.MANGA", "..SNORKEL", "...ELK...", "BRAVEST..", "LACES.OWL", "EVER..TOO", "WED...SEW"],
            across: [[1, "AGE", "Number a polite guest won't ask"], [4, "MEH", "Unimpressed shrug word"], [7, "FOX", "Wily one"], [8, "MODE", "Most frequent value, in statistics"], [9, "TOE", "Digit, for one"], [10, "MANGA", "Japanese comics"], [11, "SNORKEL", "Diving tube"], [13, "ELK", "Lodge member"], [14, "BRAVEST", "Most fearless"], [18, "LACES", "Shoe ties"], [19, "OWL", "Hooter"], [22, "EVER", "\"Happily ___ after\""], [23, "TOO", "\"Me ___!\""], [24, "WED", "Day after Tuesday, briefly, or tie the knot?"], [25, "SEW", "Wrap (up), as a deal"]],
            down: [[1, "AFT", "Rear of a starship"], [2, "GOO", "Alien slime"], [3, "EXES", "Former flames"], [4, "MONK", "Friar"], [5, "EDGE", "___ of the universe"], [6, "HEAL", "Get better"], [8, "MARKS", "Grades"], [10, "MOLES", "Spies"], [12, "NEVER", "Not once"], [14, "BLEW", "Exhaled"], [15, "RAVE", "Glowing review"], [16, "ACED", "Sailed through"], [17, "TOTS", "Toddlers"], [20, "WOE", "\"___ is me!\""], [21, "LOW", "___ Earth orbit"]],
            flag: "HEAL", why: "Boss boards are left out of the new lesson checks, so no clue changes." },
        { id: "hollow", name: "Wordplay, 6x6", title: "The Great Hollow, Level 2", rule: "wordplay",
            ask: "Lesson: wordplay. About a third of the clues should be puns ending in \"?\".",
            grid: ["..CROP", "..LANE", ".FENCE", "IRATE.", "RAVE..", "EYED.."],
            across: [[1, "CROP", "Harvest", "Haircut a farmer might grow?"], [5, "LANE", "Bowling alley strip"],
                [6, "FENCE", "Barrier", "Seat for someone who can't decide?"], [7, "IRATE", "Furious"],
                [8, "RAVE", "Glowing review", "A critic's love letter?"], [9, "EYED", "Looked over"]],
            down: [[1, "CLEAVE", "Split with a blade"], [2, "RANTED", "Went off on a tirade"], [3, "ONCE", "Formerly"],
                [4, "PEE", "Tinkle", "Letter that's always ahead of the queue?"], [6, "FRAY", "Unravel"], [7, "IRE", "Wrath"]],
            flag: "FENCE" },
        { id: "dunes", name: "Wordplay, 7x7", title: "The Sunken Dunes, Level 3", rule: "wordplay",
            ask: "Lesson: wordplay. About a third of the clues should be puns ending in \"?\".",
            grid: ["SPAR...", "MEME...", "ORIFICE", "KIN.CAD", "ELOPING", "...ALOE", "...DYED"],
            across: [[1, "SPAR", "Box for practice", "Box without really trying to win?"], [5, "MEME", "Internet joke format"],
                [6, "ORIFICE", "Opening"], [10, "KIN", "Next of ___"], [11, "CAD", "Rotter"],
                [12, "ELOPING", "Skipping the big wedding", "Taking a run at marriage?"], [14, "ALOE", "Sunburn soother"],
                [15, "DYED", "Tinted", "Changed one's colors, literally?"]],
            down: [[1, "SMOKE", "Trounce"], [2, "PERIL", "Danger"], [3, "AMINO", "___ acid (protein unit)"],
                [4, "REF", "Ump's counterpart", "One who blows the whistle for a living?"], [7, "ICILY", "Frostily"],
                [8, "CANOE", "Light boat"], [9, "EDGED", "Bordered"], [13, "PAD", "Bachelor ___", "Bachelor's landing spot?"]],
            flag: "REF" },
        { id: "squirrel", name: "Things People Say", title: "Acorn Woods, Level 1", rule: "speech",
            ask: "Lesson: things people say. At least 4 in 10 clues should use quotation marks.",
            grid: ["OATS.", "WROTE", "LEGAL", "SNACK", ".ASKS"],
            across: [[1, "OATS", "Grains"], [5, "WROTE", "\"That's all she ___!\""], [7, "LEGAL", "\"Is that even ___?\""],
                [8, "SNACK", "Bag of chips, say", "\"Just a little something before dinner\""], [9, "ASKS", "Inquires", "Says \"May I?\""]],
            down: [[1, "OWLS", "Hooting birds", "Birds that keep asking \"Who?\""], [2, "ARENA", "Big sports building"], [3, "TOGAS", "Roman robes"],
                [4, "STACK", "Pile of pancakes"], [6, "ELKS", "Large deer"]],
            flag: "SNACK" },
        { id: "paper", name: "Fill in the Blank", title: "The Notebook, Level 2", rule: "blanks",
            ask: "Lesson: fill in the blank. At least half of the clues should be blanks.",
            grid: ["SANK.", "CLONE", "ALIEN", "NOSED", ".WEDS"],
            across: [[1, "SANK", "\"My heart ___\""], [5, "CLONE", "Exact copy", "\"Star Wars: The ___ Wars\""], [7, "ALIEN", "Visitor from outer space"],
                [8, "NOSED", "Sniffed around"], [9, "WEDS", "Marries"]],
            down: [[1, "SCAN", "Look over quickly", "CAT ___ (hospital test)"], [2, "ALLOW", "Let happen", "\"___ me to introduce myself\""], [3, "NOISE", "\"Make some ___!\""],
                [4, "KNEED", "Hit with a leg joint"], [6, "ENDS", "Odds and ___"]],
            flag: "SCAN" },
    ];
    const RULES = {
        definitions: { label: "Clues with \"?\" or a blank", need: "needs none", of: c => c.includes("?") || c.includes("___"), ok: v => v === 0 },
        none: { label: "New lesson check", need: "none for bosses", of: () => false, ok: () => true },
        wordplay: { label: "Clues ending in \"?\"", need: "needs 25-40%", of: c => c.includes("?"), ok: v => v >= .25 && v <= .40 },
        speech: { label: "Clues with quotes", need: "needs 40% or more", of: c => /["“”]/.test(c), ok: v => v >= .40 },
        blanks: { label: "Fill-in-the-blanks", need: "needs 50% or more", of: c => c.includes("___"), ok: v => v >= .50 },
    };

    // the acted-out pipeline: [what it says while working, what it says when done, "ok" or "warn", milliseconds]
    function story(p, side, share) {
        const n = p.across.length + p.down.length, rule = RULES[p.rule], word = p.flag;
        const draft = [`Writing ${n} clues...`, `Draft written: ${n} clues.`, "ok", 1300];
        const flag = ["An editor is reading the draft...", `Editor flagged ${word}: another word also fits its clue.`, "warn", 1200];
        const fix = [`Rewriting ${word}...`, `${word} rewritten.`, "ok", 700];
        const passes = rule.ok(share(p, "before"));
        if (side === "after" && passes) return [draft,
            ["Checking structure and lesson...", p.rule === "none" ? "Structure is fine. A boss board has no lesson check." : "Structure and lesson pass first time.", "ok", 400], flag, fix,
            ["The editor is reading the whole set again...", "Second read passed, rewrite included.", "ok", 1200]];
        if (side === "before") return [draft, ["Checking the structure...", "Structure is fine. The lesson isn't checked.", "ok", 300], flag, fix,
            ["Checking the structure...", "Done. Nobody reads the rewrite again.", "warn", 300]];
        const first = Math.round(share(p, "before") * 100), last = Math.round(share(p, "after") * 100);
        return [draft,
            ["Checking structure and lesson...", `Lesson failed: ${rule.label.toLowerCase()} ${first}%, ${rule.need}. Sending it back.`, "warn", 500],
            [`Writing ${n} clues again...`, "Second draft written.", "ok", 1300],
            ["Checking structure and lesson...", `Lesson passed: ${last}%.`, "ok", 400], flag, fix,
            ["The editor is reading the whole set again...", "Second read passed, rewrite included.", "ok", 1200]];
    }

    const $ = id => document.getElementById(id);
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const clueOf = (c, side) => side === "after" && c[3] ? c[3] : c[2];
    const share = (p, side) => { const all = [...p.across, ...p.down]; return all.filter(c => RULES[p.rule].of(clueOf(c, side))).length / all.length; };
    const words = t => (t.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
    let puzzle = PUZZLES[0], side = "before", run = 0;

    function board() {
        const g = puzzle.grid, b = $("board");
        b.replaceChildren();
        b.style.gridTemplateColumns = `repeat(${g.length}, 1fr)`;
        const open = (r, c) => g[r] && g[r][c] && g[r][c] !== ".";
        let n = 0;
        g.forEach((row, r) => [...row].forEach((ch, c) => {
            const cell = el("div", ch === "." ? "cell black" : "cell");
            if (ch !== ".") {
                const run3 = (dr, dc) => !open(r - dr, c - dc) && open(r + dr, c + dc) && open(r + 2 * dr, c + 2 * dc);
                if (run3(0, 1) || run3(1, 0)) cell.append(el("small", "", ++n));
                cell.append(el("b", "", ch));
            }
            b.append(cell);
        }));
    }

    function clues(waiting) {
        for (const dir of ["across", "down"]) {
            $(dir).replaceChildren(...puzzle[dir].map(c => {
                const changed = side === "after" && c[3];
                const li = el("li", "clue" + (waiting ? " waiting" : changed ? " changed" : ""));
                const text = el("div");
                text.append(el("span", "t", clueOf(c, side)));
                if (changed) text.append(el("del", "", c[2]));
                li.append(el("span", "n", c[0]), text, el("span", "a", c[1]));
                return li;
            }));
        }
        score(waiting);
    }

    function score(waiting) {
        const all = [...puzzle.across, ...puzzle.down].map(c => clueOf(c, side)), rule = RULES[puzzle.rule], v = share(puzzle, side);
        const box = (label, value, cls) => { const d = el("div", cls); d.append(el("span", "", label), el("b", "", waiting ? "..." : value)); return d; };
        const none = puzzle.rule === "none";
        const main = box(rule.label, none ? "None" : Math.round(v * 100) + "%", waiting || none ? "" : "rule" + (rule.ok(v) ? "" : " fail"));
        if (!waiting && !none) main.append(el("i", "", (rule.ok(v) ? "Passes: " : "Fails: ") + rule.need));
        $("score").replaceChildren(main,
            box("Average words", (all.reduce((s, c) => s + words(c), 0) / all.length).toFixed(1)),
            box("One-word clues", Math.round(100 * all.filter(c => words(c) === 1).length / all.length) + "%"),
            box("Calls to Claude", side === "before" ? "3" : rule.ok(share(puzzle, "before")) ? "4" : "5"));
    }

    function show() {
        run++;
        $("go").disabled = false;
        $("steps").replaceChildren();
        $("title").textContent = puzzle.title;
        $("ask").textContent = puzzle.ask;
        $("why").textContent = puzzle.why || "";
        $("why").hidden = !puzzle.why;
        document.querySelectorAll("[data-side]").forEach(b => b.setAttribute("aria-pressed", b.dataset.side === side));
        document.querySelectorAll("[data-puzzle]").forEach(b => b.setAttribute("aria-pressed", b.dataset.puzzle === puzzle.id));
        board();
        clues(false);
    }

    async function generate() {
        const mine = ++run, wait = ms => new Promise(r => setTimeout(r, ms));
        $("go").disabled = true;
        $("steps").replaceChildren();
        clues(true);
        for (const [busy, done, tone, ms] of story(puzzle, side, share)) {
            const li = el("li", "busy", busy);
            $("steps").append(li);
            await wait(ms);
            if (mine !== run) return;
            li.className = tone;
            li.textContent = done;
        }
        clues(false);
        $("go").disabled = false;
    }

    PUZZLES.forEach(p => {
        const b = el("button", "", p.name);
        b.type = "button";
        b.dataset.puzzle = p.id;
        b.addEventListener("click", () => { puzzle = p; show(); });
        $(p.level ? "levels" : "picks").append(b);
    });
    // the three levels side by side, easiest first
    function compare() {
        const row = (label, of) => { const tr = el("tr"); tr.append(el("th", "", label), ...PUZZLES.filter(p => p.level).map(p => el("td", "", of(p, [...p.across, ...p.down].map(c => c[2]))))); return tr; };
        const pct = (all, test) => Math.round(100 * all.filter(test).length / all.length) + "%";
        $("compare").replaceChildren(
            row("", p => p.name),
            row("Board", p => p.grid.length + "x" + p.grid.length),
            row("Clues", (p, all) => all.length),
            row("Average words", (p, all) => (all.reduce((s, c) => s + words(c), 0) / all.length).toFixed(1)),
            row("One-word clues", (p, all) => pct(all, c => words(c) === 1)),
            row("\"?\" puns", (p, all) => pct(all, c => c.includes("?"))),
            row("New lesson check", p => p.rule === "none" ? "None" : "Passes"),
            row("Clues the new rules change", p => p.across.concat(p.down).filter(c => c[3]).length),
            row("Calls to Claude, before and after", p => p.rule === "none" || RULES[p.rule].ok(share(p, "before")) ? "3, then 4" : "3, then 5"));
    }
    compare();
    document.querySelectorAll("[data-side]").forEach(b => b.addEventListener("click", () => { side = b.dataset.side; show(); }));
    $("go").addEventListener("click", generate);
    $("answers").addEventListener("click", () => {
        const hide = !$("board").classList.contains("hide");
        $("board").classList.toggle("hide", hide);
        document.body.classList.toggle("hide-answers", hide);
        $("answers").textContent = hide ? "Show Answers" : "Hide Answers";
    });
    show();
})();
