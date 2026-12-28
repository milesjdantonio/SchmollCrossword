// Watch the World: a button in the main menu's bottom corner that clears the page away (the top bar stays) so the world can
// just be watched, with that world's calm music playing. A click anywhere (or Escape) brings the page back.
export function startAfk() {
    const root = document.documentElement, btn = document.getElementById("afk-btn");
    const SONG_MS = 150000;                                    // each song plays this long before the next
    let on = false, playing = null, timer = 0, turn = 0, asked = 0, songs = null;

    const list = () => songs || (songs = fetch("audio/music/level-loops.json").then(r => (r.ok ? r.json() : {})).then(Object.keys).catch(() => { songs = null; return []; }));
    async function play() {
        const mine = ++asked, all = await list();
        if (!on || mine !== asked) return;
        const of = w => all.filter(n => n.startsWith(`level-${w}-`)).sort();
        const world = Worlds.current ? Worlds.current.id : "paper";
        const found = of(world).length ? of(world) : of("paper");
        if (!found.length) return;
        playing = found[turn % found.length];
        Sound.levelSong(playing, { v: 0.6, fade: 2 });
        clearTimeout(timer);
        timer = setTimeout(() => { turn++; play(); }, SONG_MS);
    }
    function set(want) {
        if (want === on) return;
        on = want;
        root.classList.toggle("afk", on);
        btn.setAttribute("aria-pressed", String(on));
        btn.textContent = on ? "Back" : "Watch the World";
        clearTimeout(timer);
        if (on) {
            turn = Math.floor(Math.random() * 4);
            Mascot.hush();
            play();
        } else if (playing && Sound.levelSongName === playing) Sound.levelSong(null, { fade: 1 });
        if (!on) playing = null;
    }
    // only the main menu has it, in a world with something to watch (Classic is a plain page)
    function show() {
        const home = U.view() === "home";
        if (!home) set(false);
        btn.hidden = !home || !!(Worlds.current && Worlds.current.plain);
    }
    btn.addEventListener("click", () => { Sound.play("select"); set(!on); });
    // (on the click, not the press: the page is still hidden while the click's target is chosen, so the click that
    // wakes it can't also press something that was out of sight)
    addEventListener("click", e => { if (on && !btn.contains((e.target as any))) set(false); }, true);
    addEventListener("keydown", e => { if (on && e.key === "Escape" && !document.querySelector(".ask-modal, .hm-modal")) set(false); });
    Bus.on("world", () => { show(); if (on) play(); });
    addEventListener("hashchange", () => setTimeout(show, 0));
    setTimeout(show, 0);
}
