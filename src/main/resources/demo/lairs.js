// the gallery of boss lairs: each one as it hangs in a fight, moving while it's on screen
const NAMES = { paper: "The Big Eraser", garden: "Queen Thistle", squirrel: "Old Grumbleowl", candy: "King Sourgum", ocean: "The Kraken", snow: "The Yeti",
    rain: "Thunderhead", sky: "Sir Squall", desert: "The Sphinx", carnival: "The Ringmaster", arcade: "Glitch", robot: "Mega Unit X",
    library: "The Phantom Librarian", volcano: "Magma Wyrm", space: "The Void", rift: "The Cursed Angel", hollow: "The Giant Squirrel",
    atlantis: "Poseidon", dunes: "The Sandworm", cave: "The Lava Beast" };
const list = document.getElementById("list");
function show(stage) {
    stage.replaceChildren();
    if (stage.dataset.seen) Lairs.hang(stage, stage.dataset.world).catch(err => console.error(stage.dataset.world, err));
}
const watch = new IntersectionObserver(seen => seen.forEach(e => {
    const now = e.isIntersecting ? "1" : "";
    if ((e.target.dataset.seen || "") === now) return;
    e.target.dataset.seen = now;
    show(e.target);
}), { rootMargin: "200px" });
for (const world of Object.keys(NAMES)) {
    const figure = document.createElement("figure"), stage = document.createElement("div"), caption = document.createElement("figcaption");
    stage.className = "stage";
    stage.dataset.world = world;
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", NAMES[world] + "'s lair");
    stage.addEventListener("click", () => (document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen()));
    caption.textContent = NAMES[world];
    figure.append(stage, caption);
    list.append(figure);
    watch.observe(stage);
}
document.addEventListener("fullscreenchange", () => setTimeout(() => list.querySelectorAll(".stage[data-seen='1']").forEach(show), 200));
