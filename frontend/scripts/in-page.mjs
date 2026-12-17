// Run inside the page by play.mjs and boss.mjs (as source text, so it may use nothing from outside itself).
// what the page is helped with: keys, clicks and a description of everything the game shows
export const helpers = () => {
    const key = (k, more = {}) => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...more }));
    const click = selector => document.querySelector(selector)?.click();
    const cell = (r, c) => Game.cellEl(r, c).click();
    // one correct letter into the first square that still needs it
    const solveOne = () => {
        const g = Game.state;
        for (let r = 0; r < g.puzzle.size; r++) for (let c = 0; c < g.puzzle.size; c++) {
            const want = g.puzzle.solution[r][c];
            if (want === "." || g.letters[r][c] === want || Game.isLocked(r, c)) continue;
            if (g.row !== r || g.col !== c) cell(r, c);
            key(want.toLowerCase());
            return true;
        }
        return false;
    };
    const tidy = text => text.replaceAll(location.origin, "(site)")
        .replace(/[0-9]+:[0-9][0-9]/g, "(time)").replace(/card\.png\?t=[0-9]+/g, "card.png?t=0")
        .replace(/"(Solved|Brilliant|Nailed It|Well Done)"/g, '"(cheer)"').replace(/[0-9]+h [0-9]+m( [0-9]+s)?/g, "(left)");
    const outline = selector => {
        const root = document.querySelector(selector);
        if (!root) return "(none)";
        const lines = [];
        const walk = (node, depth) => {
            if (node.nodeType === 3) { const t = node.textContent.replace(/\s+/g, " ").trim(); if (t) lines.push(" ".repeat(depth) + '"' + t + '"'); return; }
            if (node.nodeType !== 1) return;
            // (classes an animation puts on and takes off are about timing, not the game)
            const attrs = [...node.attributes].map(a => a.name === "class"
                ? "class=" + a.value.split(/\s+/).filter(c => c && !/^(typed|flip|shake|wave|ripple|lock-in|pop|slide|deal|drop|hop|cheer|oops|nope|in|on)$/.test(c)).sort().join(" ")
                : a.name === "style" ? "" : a.name + "=" + a.value).filter(a => a && a !== "class=").sort();
            lines.push(" ".repeat(depth) + node.tagName.toLowerCase() + " " + attrs.join(" "));
            for (const child of node.childNodes) walk(child, depth + 1);
        };
        walk(root, 0);
        return tidy(lines.join("\n"));
    };
    const state = () => {
        const g = Game.state;
        const keep = ["letters", "row", "col", "direction", "wrong", "revealed", "locked", "pencil", "pencilMode", "solved", "surrendered",
            "squaresChecked", "squaresRevealed", "checks", "typos", "itemsUsed", "celebrating", "revealWords"];
        return JSON.stringify(Object.fromEntries(keep.map(k => [k, g[k]])));
    };
    const saved = () => ["schmoll.progress", "schmoll.dailyScores", "schmoll.archive", "schmoll.achievements"].map(k => {
        const text = localStorage.getItem(k) || "";
        return k + " " + text.replace(/"(at|seconds|date|ticket|time)":("[^"]*"|[0-9]+)/g, '"$1":0').replace(/[0-9]{4}-[0-9]{2}-[0-9]{2}T[^"]*/g, "(when)").replace(/[0-9]+:[0-9][0-9]/g, "(time)");
    }).join("\n");
    window.__play = {
        key, click, cell, solveOne, outline, state, saved,
        surface: () => Object.keys(Game).sort().map(k => k + ":" + typeof Game[k]).join(" "),
        screen: () => ({
            state: state(),
            board: outline("#board"), clue: outline("#clue-bar"), across: outline("#across-clues"), down: outline("#down-clues"),
            title: tidy((document.querySelector("#game-title")?.textContent || "") + " | " + (document.querySelector("#game-subtitle")?.textContent || "")),
            banner: outline("#result-banner"), points: tidy(document.querySelector("#points-today")?.textContent || ""),
            progress: document.querySelector("#progress-pct")?.textContent || "",
        }),
    };
};
