// /demo/loops.html: the new songs (loops/new.json) and the loops still waiting on a pick (loops/options.json)
const NAMES = { carnival: "The Ringmaster" };
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const time = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const player = src => el("audio", { controls: true, preload: "none", src });
function row(label, src, note) {
    const line = el("div", { className: "row" });
    line.append(el("b", { textContent: label }), player(src), el("small", { textContent: note || "" }));
    return line;
}
function songRows(box, song) {
    const credit = song.author === "Composed for the game" ? "new, composed for the game" : song.author;
    box.append(row(song.phase, song.src, `${song.title}, ${credit}`));
    if (song.before) {
        const was = row("Before", song.before.src, song.before.title);
        was.className = "row was";
        box.append(was);
    }
}
// only one clip at a time
document.addEventListener("play", e => { for (const a of document.querySelectorAll("audio")) if (a !== e.target) a.pause(); }, true);

const fail = id => () => { document.getElementById(id).textContent = "The clips are only on the computer they were made on."; };

fetch("loops/options.json").then(r => r.json()).then(songs => {
    for (const [song, data] of Object.entries(songs)) {
        const box = el("section");
        box.append(el("h3", { textContent: NAMES[song] || song }));
        box.append(row("As It Is", `loops/${song}-now.mp3`, "the jump back, as it is in the game"));
        for (const o of data.options) {
            const name = "Option " + o.letter.toUpperCase();
            box.append(row(name, `loops/${song}-${o.letter}.mp3`, `${o.label}: the jump back, ${o.bars} bars`));
            const whole = row("Whole Song", `loops/${song}-${o.letter}-whole.mp3`, "the build-up, the loop once, then 10 seconds of the repeat");
            whole.className = "row was";
            box.append(whole);
        }
        document.getElementById("list").append(box);
    }
}).catch(fail("list"));

fetch("loops/new.json").then(r => r.json()).then(page => {
    for (const boss of page.bosses) {
        const box = el("section");
        box.append(el("h3", { textContent: boss.boss }));
        for (const song of boss.songs) songRows(box, song);
        document.getElementById("bosses").append(box);
    }
    const levels = el("section");
    for (const song of page.levels) songRows(levels, song);
    document.getElementById("levels").append(levels);
    if (page.plain) {
        const box = el("section");
        box.append(row("Built Amp", page.plain.amp, "what's in the game"), row("Plain Samples", page.plain.plain, "the same notes with the sample set's own distortion"));
        document.getElementById("guitars").append(box);
    } else document.getElementById("guitar-part").hidden = true;
}).catch(fail("bosses"));
