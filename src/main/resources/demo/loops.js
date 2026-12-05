const NAMES = { carnival: "The Ringmaster", "volcano-p2": "Magma Wyrm, Phase 2" };
const LABELS = { a: "Option A", b: "Option B", c: "Option C, Whole Song" };
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const time = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
fetch("loops/options.json").then(r => r.json()).then(songs => {
    for (const [song, row] of Object.entries(songs)) {
        const box = el("section");
        box.append(el("h2", { textContent: NAMES[song] || song }));
        const rows = [["now", "As It Is", row.now, ""]].concat(row.options.map(o =>
            [o.letter, LABELS[o.letter], o, o.fade > 1 ? "blended over a bar" : "quick join"]));
        for (const [name, label, loop, how] of rows) {
            const line = el("div", { className: "row" });
            line.append(el("b", { textContent: label }), el("audio", { controls: true, preload: "none", src: `loops/${song}-${name}.mp3` }),
                el("small", { textContent: `${time(loop.start)} to ${time(loop.end)}${how ? ", " + how : ""}` }));
            box.append(line);
        }
        document.getElementById("list").append(box);
    }
}).catch(() => { document.getElementById("list").textContent = "The clips are only on the computer they were made on."; });
