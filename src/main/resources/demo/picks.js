// /demo/picks.html: the song choices (loops/pick/picks.json, made on this computer)
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
function row(label, src, note, cls = "row") {
    const line = el("div", { className: cls });
    line.append(el("b", { textContent: label }), el("audio", { controls: true, preload: "none", src }), el("small", { textContent: note }));
    return line;
}
// only one clip at a time
document.addEventListener("play", e => { for (const a of document.querySelectorAll("audio")) if (a !== e.target) a.pause(); }, true);

fetch("loops/pick/picks.json").then(r => r.json()).then(slots => {
    for (const s of slots) {
        const box = el("section");
        box.append(el("h3", { textContent: s.slot }), el("p", { textContent: s.want }));
        box.append(row("Now", s.now.src, `${s.now.title}. ${s.now.busy} hits a second`, "row was"));
        for (const o of s.options) {
            const length = `${Math.floor(o.whole / 60)}:${String(o.whole % 60).padStart(2, "0")}`;
            box.append(row(`Option ${o.letter}`, o.src, `${o.title}, ${o.author} (${o.licence}). ${o.note} ${o.busy} hits a second, ${length} long`));
        }
        document.getElementById("slots").append(box);
    }
}).catch(() => { document.getElementById("slots").textContent = "The clips are only on the computer they were made on."; });
