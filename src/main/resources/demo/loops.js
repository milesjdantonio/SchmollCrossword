const NAMES = { squirrel: "Old Grumbleowl", candy: "King Sourgum", ocean: "The Kraken", snow: "The Yeti", rain: "Thunderhead",
    "sky-p2": "Sir Squall, Phase 2", desert: "The Sphinx", carnival: "The Ringmaster", robot: "Mega Unit X",
    "robot-p2": "Mega Unit X, Phase 2", volcano: "Magma Wyrm", "volcano-p2": "Magma Wyrm, Phase 2",
    "space-p3": "The Void (Trance Boss Battle)", "space-p5": "The Void (Pandemia)", rift: "The Cursed Angel" };
const GAP = { "volcano-p2": "As it is, the music fades to silence for about two seconds before every repeat.",
    rift: "As it is, there is about three seconds of near silence before every repeat." };
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const time = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
fetch("loops/loops.json").then(r => r.json()).then(rows => {
    for (const row of rows) {
        const box = el("section");
        box.append(el("h2", { textContent: NAMES[row.song] || row.song }), el("small", { textContent: row.title }));
        if (GAP[row.song]) box.append(el("p", { className: "gap", textContent: GAP[row.song] }));
        for (const [name, label, loop] of [["now", "As It Is", row.now], ["new", "Proposed", row.found]]) {
            const line = el("div", { className: "row" });
            line.append(el("b", { textContent: label }), el("audio", { controls: true, preload: "none", src: `loops/${row.song}-${name}.mp3` }),
                el("small", { textContent: `${time(loop.start)} to ${time(loop.end)}` }));
            box.append(line);
        }
        document.getElementById("list").append(box);
    }
}).catch(() => { document.getElementById("list").textContent = "The clips are only on the computer they were made on."; });
