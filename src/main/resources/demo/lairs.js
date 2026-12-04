// the gallery of boss lairs: each one's layers, stacked as they are in a fight
const NAMES = { paper: "The Big Eraser", garden: "Queen Thistle", squirrel: "Old Grumbleowl", candy: "King Sourgum", ocean: "The Kraken", snow: "The Yeti",
    rain: "Thunderhead", sky: "Sir Squall", desert: "The Sphinx", carnival: "The Ringmaster", arcade: "Glitch", robot: "Mega Unit X",
    library: "The Phantom Librarian", volcano: "Magma Wyrm", space: "The Void", rift: "The Cursed Angel", hollow: "The Giant Squirrel",
    atlantis: "Poseidon", dunes: "The Sandworm", cave: "The Lava Beast" };
const list = document.getElementById("list");
const watch = new IntersectionObserver(seen => seen.forEach(e => {
    if (!e.isIntersecting) return;
    watch.unobserve(e.target);
    for (const img of e.target.querySelectorAll("img")) img.src = URL.createObjectURL(new Blob([Lairs.svg(img.dataset.world, img.className)], { type: "image/svg+xml" }));
}), { rootMargin: "600px" });
for (const world of Object.keys(NAMES)) {
    const figure = document.createElement("figure"), stage = document.createElement("div"), caption = document.createElement("figcaption");
    stage.className = "stage";
    for (const layer of Lairs.LAYERS) {
        const img = document.createElement("img");
        img.className = layer;
        img.dataset.world = world;
        img.alt = layer === "back" ? NAMES[world] + "'s lair" : "";
        stage.append(img);
    }
    stage.addEventListener("click", () => (document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen()));
    caption.textContent = NAMES[world];
    figure.append(stage, caption);
    list.append(figure);
    watch.observe(stage);
}
document.getElementById("wild").addEventListener("click", e => {
    const on = document.body.classList.toggle("later");
    e.target.setAttribute("aria-pressed", String(on));
});
