// Sound (redesign): every sound is made in code with the Web Audio API.
// No sound files, so nothing to download and no licenses to check.
//
//   Sound.play("word")      plays the current world's version of a sound (or the shared one)
//   Sound.tone({...})       one note: frequency f (sliding to f2), wave type, start t, length d, volume v...
//   Sound.noise({...})      a burst of filtered noise (whooshes, scratches, crashes, crowds)
//
// Browsers only allow sound after the first click or key press, so the engine wakes up then.

export function startSound() {
    let ctx = null, master, echoIn, noiseBuf = null, crushCurve = null;
    const gates = {};
    const CHANNELS = { fx: "fxVolume", boss: "bossFxVolume", ability: "abilityVolume", typing: "typingVolume", click: "clickVolume" };
    const buses: Record<string, any> = {};
    let channel = "fx", quiet = 1;       // what play() is playing now: its channel, and how softly

    // an echo (a delay that feeds back into itself) for spacey, dreamy sounds
    let echoOut = null;
    function makeEcho() {
        echoIn = ctx.createGain();
        const delay = ctx.createDelay(1), feedback = ctx.createGain();
        echoOut = ctx.createGain();
        delay.delayTime.value = 0.27;
        feedback.gain.value = 0.38;
        echoOut.gain.value = 0.55;
        echoIn.connect(delay);
        delay.connect(feedback).connect(delay);
        delay.connect(echoOut).connect(master);
    }

    function init() {
        if (ctx) {
            // (iPhones also have "interrupted", after a call or another app's sound)
            if (ctx.state !== "running" && ctx.state !== "closed" && !document.hidden) ctx.resume().catch(() => {});
            return true;
        }
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return false;
        ctx = new AudioCtx();
        const comp = ctx.createDynamicsCompressor();     // keeps loud moments from clipping
        comp.threshold.value = -16;
        comp.ratio.value = 4;
        master = ctx.createGain();
        master.gain.value = Settings.gain("volume");
        // a gentle low-pass on everything takes the harsh edge off high, bright sounds
        const soften = ctx.createBiquadFilter();
        soften.type = "lowpass";
        soften.frequency.value = 6500;
        master.connect(soften).connect(comp).connect(ctx.destination);
        for (const c of Object.keys(CHANNELS)) {
            buses[c] = ctx.createGain();
            buses[c].gain.value = fxLevel(c);
            buses[c].connect(master);
        }
        makeEcho();
        // 1.5 seconds of white noise, reused by every noise() call
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        // a gentle distortion curve, for crunchy arcade sounds
        crushCurve = new Float32Array(1024);
        for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; crushCurve[i] = Math.tanh(x * 5); }
        return true;
    }
    // A phone only allows sound once the finger lifts (touchend, click), a computer as soon as the mouse is pressed.
    for (const type of ["pointerdown", "keydown", "touchend", "click"]) {
        addEventListener(type, () => { init(); wakeSong(); }, { capture: true, passive: true });
    }
    // Making the audio context takes a tenth to half a second, which froze the first click. It's made while the page
    // is idle instead: it waits silently until the first press resumes it.
    const warm = () => {
        const go = () => { if (Settings.get("sound")) warmRec(); };           // (and the everyday sounds, so the first key is heard)
        if (typeof requestIdleCallback === "function") requestIdleCallback(go, { timeout: 3000 }); else setTimeout(go, 1500);
    };
    if (document.readyState === "complete") warm(); else addEventListener("load", warm, { once: true });
    document.addEventListener("visibilitychange", () => {
        if (!ctx) return;
        if (document.hidden) ctx.suspend(); else ctx.resume().catch(() => {});
        // (the level song pauses with everything else: it's played through the same audio context)
    });
    // Every sound that isn't music goes through one of these channels, each with its own slider under the Master Volume (every
    // volume follows the loudness curve in Settings.gain): the bosses' attacks, your abilities, typing on the board,
    // clicks in the menus, and everything else. play() picks the channel by the sound's name; boss: true means a fight's.
    function fxLevel(c) { return Settings.get("sound") ? 0.6 * Settings.gain(CHANNELS[c]) : 0; }
    const audible = c => Settings.gain(CHANNELS[c]) > 0;
    Settings.on(key => {
        if (!ctx) return;
        if (key === "volume") master.gain.setTargetAtTime(Settings.gain("volume"), ctx.currentTime, 0.05);
        for (const c of Object.keys(CHANNELS)) if (key === "sound" || key === CHANNELS[c]) buses[c].gain.setTargetAtTime(fxLevel(c), ctx.currentTime, 0.05);
    });

    const ready = () => ctx && ctx.state === "running";

    // Effects playing or queued, so that skipping a scene can cut them off (hush). Music is left alone.
    const sounding = new Set<{ src: any; gain: any; start: number }>();
    function keep(src, gain, start) {
        const one = { src, gain, start };
        sounding.add(one);
        src.onended = () => sounding.delete(one);
    }
    function hush() {
        if (!ctx) return;
        const now = ctx.currentTime;
        for (const { src, gain, start } of sounding) {
            try {
                if (start >= now) { src.stop(now); continue; }         // not started yet: it never does
                gain.gain.cancelScheduledValues(now);
                gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);          // (a short fade: no click)
                src.stop(now + 0.06);
            } catch (err) { /* already over */ }
        }
        sounding.clear();
        const old = echoOut;
        old.gain.setTargetAtTime(0, now, 0.015);
        setTimeout(() => old.disconnect(), 200);
        makeEcho();
    }

    // ---- building blocks ----
    // Boss-fight sounds (powers.js and the spells files mark theirs boss: true) play at a level set for each move or
    // ability, from how loud each one measured, so none is louder than the boss music. bossLevel(x, ms): for the next ms, marked sounds play at x (the
    // quietest one wins when two overlap). Everything else is left alone. kind: "boss" (an attack) or "ability" (yours):
    // which slider they're on; the latest one wins.
    const levels = [];
    function bossLevel(x, ms, kind = "boss") { levels.push({ x, kind, until: performance.now() + ms }); }
    function channelOf(boss) {
        if (!boss) return channel;
        const now = performance.now();
        for (let i = levels.length - 1; i >= 0; i--) if (levels[i].until >= now) return levels[i].kind;
        return "boss";
    }
    function bossGain() {
        const now = performance.now();
        for (let i = levels.length - 1; i >= 0; i--) if (levels[i].until < now) levels.splice(i, 1);
        let g = 1;
        for (const l of levels) g = Math.min(g, l.x);
        return g;
    }
    function tone({ f = 440, f2, type = "sine", t = 0, d = 0.15, v = 0.2, a = 0.006, filt, echo = 0, crush = false, detune = 0, vib = 0, boss = false }) {
        if (!ctx) return;
        v *= quiet;                                        // small, frequent sounds play softer (see play)
        const ch = channelOf(boss);
        if (boss) v *= bossGain();
        if (!(v > 0) || !audible(ch)) return;              // silent: nothing to play, and a ramp to 0 would throw
        if (f > 1800) v *= 0.5;                            // very high notes sound piercing: turn them down
        const start = ctx.currentTime + t;
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, start);
        if (f2) osc.frequency.exponentialRampToValueAtTime(f2, start + d);
        if (detune) osc.detune.value = detune;
        if (vib) {                                         // vibrato: a slow wobble in pitch
            const lfo = ctx.createOscillator(), depth = ctx.createGain();
            lfo.frequency.value = 5.5;
            depth.gain.value = vib;
            lfo.connect(depth).connect(osc.frequency);
            lfo.start(start);
            lfo.stop(start + d + 0.05);
        }
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(v, start + a);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + d);
        let out = osc;
        if (crush) { const sh = ctx.createWaveShaper(); sh.curve = crushCurve; out.connect(sh); out = sh; }
        if (filt) {
            const fl = ctx.createBiquadFilter();
            fl.type = filt.type || "lowpass";
            fl.frequency.value = filt.f;
            fl.Q.value = filt.q || 0.8;
            out.connect(fl);
            out = fl;
        }
        out.connect(gain).connect(buses[ch]);
        if (echo) { const send = ctx.createGain(); send.gain.value = echo * Settings.gain(CHANNELS[ch]); gain.connect(send).connect(echoIn); }
        osc.start(start);
        osc.stop(start + d + 0.05);
        keep(osc, gain, start);
    }
    function noise({ t = 0, d = 0.2, v = 0.2, type = "bandpass", f = 1000, f2, q = 1, a = 0.005, echo = 0, boss = false }) {
        if (!ctx) return;
        v *= quiet;
        const ch = channelOf(boss);
        if (boss) v *= bossGain();
        if (!(v > 0) || !audible(ch)) return;              // silent: nothing to play, and a ramp to 0 would throw
        // No crash or clap sounds : short bursts of noise (claps, clicks, hi-hats,
        // crackles) and hissy high-pass noise (cymbal crashes) are skipped everywhere. Soft whooshes, wind and
        // low rumbles still play.
        if (d < 0.25 || type === "highpass") return;
        const start = ctx.currentTime + t;
        const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), gain = ctx.createGain();
        src.buffer = noiseBuf;
        src.loop = true;
        fl.type = type;
        fl.frequency.setValueAtTime(f, start);
        if (f2) fl.frequency.exponentialRampToValueAtTime(f2, start + d);
        fl.Q.value = q;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(v, start + a);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + d);
        src.connect(fl).connect(gain).connect(buses[ch]);
        if (echo) { const send = ctx.createGain(); send.gain.value = echo * Settings.gain(CHANNELS[ch]); gain.connect(send).connect(echoIn); }
        src.start(start, Math.random());
        src.stop(start + d + 0.05);
        keep(src, gain, start);
    }
    const midi = n => 440 * 2 ** ((n - 69) / 12);       // MIDI note number -> frequency
    const chord = (t, notes, opts) => notes.forEach(n => tone({ ...opts, t, f: midi(n) }));

    // ---- the shared sound library (a world can replace any of these with its own version) ----
    const LIB = {
        select: () => { tone(({ f: 1320, type: "triangle", d: 0.05, v: 0.06 } as any)); tone(({ t: 0.04, f: 1760, type: "triangle", d: 0.07, v: 0.05 } as any)); },
        nav: () => { noise({ f: 400, f2: 3200, d: 0.22, v: 0.1, q: 0.8 }); tone(({ f: 520, f2: 880, type: "triangle", d: 0.16, v: 0.05 } as any)); },
        whoosh: () => noise({ f: 250, f2: 2800, d: 0.45, v: 0.18, q: 0.7 }),
        // changing worlds: no noise at all, a soft rising
        // sweep of two sine voices that lands on a pair of bell notes
        // changing worlds: a soft, low rise into a warm two-note chord (no high sweep or bell)
        worldSwap: () => {
            tone(({ f: 196, f2: 294, type: "sine", d: 0.5, v: 0.08, a: 0.1 } as any));
            tone(({ t: 0.22, f: midi(60), type: "sine", d: 0.8, v: 0.05, a: 0.04 } as any));
            tone(({ t: 0.3, f: midi(64), type: "sine", d: 0.8, v: 0.04, a: 0.04 } as any));
        },
        pop: () => tone(({ f: 600, f2: 1200, type: "sine", d: 0.08, v: 0.12 } as any)),
        thud: () => { tone(({ f: 140, f2: 55, d: 0.22, v: 0.4 } as any)); noise(({ type: "lowpass", f: 700, d: 0.1, v: 0.2 } as any)); },
        boom: () => { tone(({ f: 120, f2: 32, d: 1.1, v: 0.6 } as any)); noise({ type: "lowpass", f: 1800, f2: 120, d: 0.9, v: 0.4 }); },
        sparkle: () => [1, 1.25, 1.5, 2].forEach((m, i) => tone(({ t: i * 0.05, f: 1568 * m, d: 0.22, v: 0.05, echo: 0.3 } as any))),
        coin: () => { tone(({ f: 988, type: "square", d: 0.07, v: 0.05 } as any)); tone(({ t: 0.06, f: 1319, type: "square", d: 0.18, v: 0.05 } as any)); },
        type: () => tone(({ f: 1100, type: "triangle", d: 0.05, v: 0.08 } as any)),
        erase: () => tone(({ f: 700, type: "triangle", d: 0.05, v: 0.06 } as any)),
        move: () => {},
        word: () => [0, 4, 7].forEach((n, i) => tone(({ t: i * 0.07, f: midi(76 + n), type: "triangle", d: 0.18, v: 0.1 } as any))),
        wrong: () => { tone(({ f: 330, f2: 300, d: 0.16, v: 0.16 } as any)); tone(({ t: 0.13, f: 300, f2: 250, d: 0.22, v: 0.14 } as any)); },
        right: () => [0, 7, 12].forEach((n, i) => tone(({ t: i * 0.06, f: midi(79 + n), type: "sine", d: 0.25, v: 0.08 } as any))),
        reveal: () => { tone(({ f: 880, f2: 1320, d: 0.2, v: 0.08 } as any)); tone(({ t: 0.1, f: 660, d: 0.25, v: 0.06 } as any)); },
        flip: () => noise({ f: 2600, f2: 5200, d: 0.07, v: 0.1, q: 2 }),
        win: () => [60, 64, 67, 72, 76].forEach((n, i) => tone(({ t: i * 0.12, f: midi(n), type: "triangle", d: i === 4 ? 0.9 : 0.25, v: 0.12 } as any))),
        streak: () => { noise(({ type: "highpass", f: 2000, d: 0.5, v: 0.06 } as any)); [67, 72, 79].forEach((n, i) => tone(({ t: i * 0.09, f: midi(n), type: "triangle", d: 0.35, v: 0.09 } as any))); },
        achievement: () => { [72, 76, 79, 84].forEach((n, i) => tone(({ t: i * 0.08, f: midi(n), type: "square", d: 0.14, v: 0.04 } as any))); tone(({ t: 0.34, f: midi(88), type: "triangle", d: 0.6, v: 0.08, echo: 0.3 } as any)); },
        title: () => { LIB.whoosh(); tone(({ t: 0.15, f: midi(67), type: "triangle", d: 0.4, v: 0.1 } as any)); tone(({ t: 0.3, f: midi(72), type: "triangle", d: 0.6, v: 0.1 } as any)); },
        tile: i => tone(({ f: midi(72 + (i % 8) * 2), type: "triangle", d: 0.09, v: 0.07 } as any)),
        start: () => { [48, 55, 60, 64, 67, 72].forEach((n, i) => tone(({ t: i * 0.05, f: midi(n), type: "sawtooth", d: 0.5, v: 0.03, filt: { f: 2400 } } as any))); tone(({ f: 90, f2: 40, d: 0.5, v: 0.4 } as any)); },
        // the start-up: all soft sine voices in C, the same in every world. A low chord opens it, each logo tile is one
        // note of a rising pentatonic scale, and the title settles into a warm chord.
        introStart: () => [48, 55, 60, 64].forEach((n, i) => tone(({ t: i * 0.06, f: midi(n), type: "sine", d: 1.1, v: 0.05, a: 0.04 } as any))),
        introTile: i => tone(({ f: midi(72 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(i || 0, 9)]), type: "sine", d: 0.28, v: 0.05, a: 0.004 } as any)),
        introTitle: () => [60, 64, 67, 72].forEach((n, i) => tone(({ t: i * 0.05, f: midi(n), type: "sine", d: 1.6, v: 0.05, a: 0.06, echo: 0.2 } as any))),
        toggle: on => tone(({ f: on ? 880 : 520, f2: on ? 1320 : 360, type: "triangle", d: 0.1, v: 0.08 } as any)),
        blip: () => { tone(({ f: 740, f2: 990, type: "triangle", d: 0.06, v: 0.045 } as any)); tone(({ t: 0.06, f: 990, f2: 1320, type: "triangle", d: 0.06, v: 0.035 } as any)); },
        mascot: () => { tone(({ f: 700, f2: 1400, type: "sine", d: 0.12, v: 0.07 } as any)); tone(({ t: 0.1, f: 1400, f2: 1000, type: "sine", d: 0.1, v: 0.05 } as any)); }
    };

    // play("word") -> the current world's "word" sound if it has one, otherwise the shared one
    // The sounds that happen all the time (clicks, moving, typing) are kept quiet, so they never feel in your face
    const SOFT = { select: 0.35, nav: 0.45, move: 0.35, type: 0.55, erase: 0.5, flip: 0.4, tile: 0.6, toggle: 0.5, blip: 0.4 };
    // two groups with sliders of their own (the sound menu): typing on the board, and clicks in the menus
    const TYPING = { type: 1, erase: 1, move: 1 }, CLICKS = { select: 1, nav: 1, toggle: 1, blip: 1 };
    // The everyday sounds are standard interface sounds (Kenney's CC0 Interface Sounds, audio/sfx/ui/), the same in
    // every world: clean clicks, selects, confirmations and errors. Each has a few takes, played in turn with a touch
    // of pitch drift so a run of them never sounds machine-made. [group, takes, volume, pitch, pitch drift]
    const REC = {
        type: ["click", 5, 0.22, 1, 0.05], erase: ["back", 4, 0.18, 1, 0.04],
        flip: ["pluck", 2, 0.28, 1, 0.04], word: ["confirm", 4, 0.4, 1, 0.02], right: ["maximize", 4, 0.36, 1, 0.02],
        wrong: ["error", 4, 0.3, 1, 0.02], reveal: ["open", 4, 0.34, 1, 0.02], coin: ["glass", 5, 0.32, 1.1, 0.04],
        pop: ["drop", 4, 0.3, 1, 0.04], thud: ["minimize", 4, 0.4, 0.85, 0.02],
        title: ["open", 4, 0.34, 0.9, 0.02]
    };
    const TAKES = { click: 5, select: 5, switch: 4, toggle: 4, tick: 3, back: 4, pluck: 2, confirm: 4, maximize: 4, minimize: 4, error: 4, open: 4, drop: 4, glass: 5, scroll: 4, bong: 1 };
    const turn = {};
    function rec(group, { v = 0.4, rate = 1, drift = 0.05, t = 0 } = {}) {
        const n = TAKES[group] || 1, i = turn[group] = ((turn[group] || 0) + 1 + (n > 2 && Math.random() < 0.3 ? 1 : 0)) % n;
        sample(`ui/${group}${i + 1}`, { v, rate: rate * (1 + (Math.random() * 2 - 1) * drift), t });
    }
    // the moments that are more than one sound
    const REC_MULTI = {
        sparkle: () => [1, 1.2, 1.45].forEach((r, i) => rec("glass", { v: 0.2, rate: r, t: i * 0.06, drift: 0.02 })),
        achievement: () => { rec("confirm", { v: 0.38, drift: 0.01 }); rec("glass", { v: 0.26, rate: 1.3, t: 0.1, drift: 0.01 }); },
        streak: () => { rec("maximize", { v: 0.36, drift: 0.01 }); rec("glass", { v: 0.24, rate: 1.5, t: 0.08, drift: 0.01 }); },
        win: () => { rec("confirm", { v: 0.46, drift: 0.01 }); rec("glass", { v: 0.26, rate: 1.2, t: 0.12, drift: 0.01 }); rec("glass", { v: 0.22, rate: 1.5, t: 0.24, drift: 0.01 }); },
        tile: i => rec("tick", { v: 0.16, rate: 1 + ((i || 0) % 8) * 0.04, drift: 0.02 })
    };
    // The click (menus, changing screens, toggles): one bright two-note click, the same everywhere
    const CLICK_SOUNDS = { select: 1, nav: 1, toggle: 1, blip: 1 };
    function click(t = 0) {
        tone(({ f: 1318, type: "square", d: 0.05, v: 0.05, t } as any));
        tone(({ t: t + 0.045, f: 1976, type: "square", d: 0.09, v: 0.05 } as any));
    }
    // Changing worlds: the click, then a short sound of the world you're going to
    const WORLD_SOUND = {
        classic: () => { tone(({ t: 0.1, f: 1318, d: 0.45, v: 0.09 } as any)); tone(({ t: 0.1, f: 1976, d: 0.3, v: 0.04 } as any)); },
        paper: () => { for (let i = 0; i < 6; i++) noise(({ t: 0.1 + i * 0.07 + Math.random() * 0.03, f: 3600, q: 1.4, d: 0.06, v: 0.08 } as any)); },
        garden: () => { for (let i = 0; i < 2; i++) { tone(({ t: 0.1 + i * 0.26, f: 3300, f2: 2400, d: 0.11, v: 0.05 } as any)); tone(({ t: 0.22 + i * 0.26, f: 2600, f2: 3700, d: 0.1, v: 0.05 } as any)); } },
        squirrel: () => { [0.1, 0.22].forEach(t => { tone(({ t, f: 520, f2: 300, type: "triangle", d: 0.08, v: 0.16 } as any)); noise(({ t, type: "lowpass", f: 1400, d: 0.06, v: 0.1 } as any)); }); noise({ t: 0.32, f: 2400, f2: 1200, q: 0.7, d: 0.35, v: 0.06 }); },
        candy: () => [0, 1, 2].forEach(i => tone(({ t: 0.1 + i * 0.08, f: 600 * (1 + i * 0.33), f2: 900 * (1 + i * 0.33), d: 0.07, v: 0.12 } as any))),
        ocean: () => { noise({ t: 0.1, f: 400, f2: 1400, q: 0.6, d: 0.5, v: 0.12, a: 0.15 }); for (let i = 0; i < 4; i++) tone(({ t: 0.2 + i * 0.08 + Math.random() * 0.03, f: 500 + i * 140, f2: 1100 + i * 200, d: 0.05, v: 0.08 } as any)); },
        snow: () => { for (let i = 0; i < 5; i++) tone(({ t: 0.1 + i * 0.05, f: 2600 + (i % 2) * 400, type: "triangle", d: 0.18, v: 0.05 } as any)); noise(({ t: 0.1, type: "highpass", f: 6000, d: 0.3, v: 0.04 } as any)); },
        rain: () => { for (let i = 0; i < 10; i++) noise(({ t: 0.1 + Math.random() * 0.45, f: 3000 + Math.random() * 3000, q: 4, d: 0.03, v: 0.06 } as any)); tone(({ t: 0.15, f: 70, f2: 45, d: 0.7, v: 0.2 } as any)); },
        sky: () => { noise({ t: 0.1, f: 300, f2: 2200, q: 0.8, d: 0.55, v: 0.12, a: 0.12 }); tone(({ t: 0.3, f: 1568, d: 0.4, v: 0.05 } as any)); tone(({ t: 0.38, f: 2093, d: 0.35, v: 0.035 } as any)); },
        desert: () => [[587, 0.1], [622, 0.24], [587, 0.38]].forEach(([f, t]) => tone(({ t, f, type: "sawtooth", d: 0.16, v: 0.05, vib: 1, filt: { f: 1800 } } as any))),
        carnival: () => [523, 659, 784, 1047].forEach((f, i) => tone(({ t: 0.1 + i * 0.06, f, type: "triangle", d: 0.12, v: 0.08 } as any))),
        arcade: () => { tone(({ t: 0.1, f: 988, type: "square", d: 0.07, v: 0.06 } as any)); tone(({ t: 0.16, f: 1319, type: "square", d: 0.16, v: 0.06 } as any)); },
        library: () => { noise({ t: 0.1, f: 2600, f2: 5200, d: 0.12, v: 0.1, q: 2 }); tone(({ t: 0.18, f: 196, d: 0.6, v: 0.12, type: "triangle" } as any)); tone(({ t: 0.18, f: 294, d: 0.5, v: 0.06, type: "triangle" } as any)); },
        robot: () => { tone({ t: 0.1, f: 300, f2: 900, type: "sawtooth", d: 0.18, v: 0.05, filt: { f: 1500 } }); tone(({ t: 0.32, f: 1760, type: "square", d: 0.06, v: 0.04 } as any)); tone(({ t: 0.4, f: 1760, type: "square", d: 0.06, v: 0.04 } as any)); },
        volcano: () => { tone(({ t: 0.1, f: 60, f2: 38, d: 0.8, v: 0.3 } as any)); noise({ t: 0.1, type: "lowpass", f: 500, f2: 150, d: 0.7, v: 0.2 }); },
        space: () => { tone(({ t: 0.1, f: 220, f2: 1320, d: 0.5, v: 0.08 } as any)); tone(({ t: 0.2, f: 1760, f2: 2640, d: 0.4, v: 0.03 } as any)); },
        rift: () => { [523, 659, 784].forEach(f => tone(({ t: 0.1, f, d: 0.9, v: 0.05, a: 0.08 } as any))); tone(({ t: 0.12, f: 2093, d: 0.6, v: 0.03 } as any)); }
    };
    Object.assign(WORLD_SOUND, { hollow: WORLD_SOUND.squirrel, atlantis: WORLD_SOUND.ocean, dunes: WORLD_SOUND.desert, cave: WORLD_SOUND.volcano, overdrive: WORLD_SOUND.arcade });
    let recWarm = false;
    function warmRec() {                                           // fetched once, the first time a sound plays
        if (recWarm || !init()) return;
        recWarm = true;
        for (const [g, n] of Object.entries(TAKES)) for (let i = 1; i <= n; i++) load(`audio/sfx/ui/${g}${i}.mp3`);
    }
    function play(name, ...args) {
        if (!Settings.get("sound") || !init() || !ready()) return;
        const on = TYPING[name] ? "typing" : CLICKS[name] ? "click" : "fx";
        if (!audible(on)) return;
        const now = performance.now();
        const gap = name === "type" || name === "tile" ? 28 : 45;   // no machine-gun repeats
        if (now - (gates[name] || 0) < gap) return;
        gates[name] = now;
        channel = on;
        try { voice(name, args); } finally { channel = "fx"; }
    }
    function voice(name: string, args: any[]) {
        const world = typeof Worlds !== "undefined" && Worlds.current;
        warmRec();
        if (CLICK_SOUNDS[name]) { click(); return; }
        if (name === "worldSwap") {
            click();
            const to = WORLD_SOUND[args[0]];
            if (to) { quiet = 1; try { to(); } catch (err) { console.error("Sound", name, err); } }
            return;
        }
        // the standard set, unless the world keeps its own on purpose (the Neon Arcade's chiptune)
        if (!(world && world.keepSynth)) {
            const r = REC[name];
            if (r) { rec(r[0], { v: r[2], rate: r[3], drift: r[4] }); return; }
            if (REC_MULTI[name]) { REC_MULTI[name](...args); return; }
        }
        const fn = (world && world.sounds && world.sounds[name]) || LIB[name];
        quiet = SOFT[name] || 1;
        try { if (fn) fn(...args); } catch (err) { console.error("Sound", name, err); } finally { quiet = 1; }
    }


    // ---- recorded sounds and boss music (free CC0 sound libraries, see static/audio/CREDITS.txt) ----
    // sample("punch")  plays audio/sfx/punch.mp3 (loaded the first time it's asked for; a sound that isn't loaded
    //                  yet just doesn't play that once)
    // music("paper-loop", { loop, rate, then })  plays a music track from audio/music, fading out the one before.
    //                  then: a track that starts when this one ends (a boss's intro runs into its fight loop)
    const buffers = {}, loadingBuf = {};
    // The quiet at the front of a recording (seconds): sample() starts after it, so the sound is heard when it's asked for
    const starts = new WeakMap();
    function leadIn(buf) {
        const x = buf.getChannelData(0), end = Math.min(x.length, buf.sampleRate * 0.4);
        let top = 0;
        for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > top) top = a; }
        for (let i = 0; i < end; i++) if (Math.abs(x[i]) > top * 0.03) return Math.max(0, i / buf.sampleRate - 0.002);
        return 0;
    }
    function load(path) {
        if (buffers[path]) return Promise.resolve(buffers[path]);
        if (loadingBuf[path]) return loadingBuf[path];              // already on its way (preloaded): wait for that one
        if (!ctx) return Promise.resolve(null);
        loadingBuf[path] = fetch(path).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
            .then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)))
            .then((buf: any) => {
                buffers[path] = buf;
                if (path.startsWith("audio/sfx/")) starts.set(buf, leadIn(buf));
                return buf;
            })
            .catch(() => { delete loadingBuf[path]; return null; });    // a failed download can be tried again later
        return loadingBuf[path];
    }
    function preload(names) { if (init()) names.forEach(n => load(n.includes("/") ? n : `audio/sfx/${n}.mp3`)); }
    // A decoded song is big (about 50 MB for 2.5 minutes), so only the last few songs stay in memory
    const MUSIC_KEEP = 3, musicUsed = [];
    function keepSong(path) {
        const i = musicUsed.indexOf(path);
        if (i >= 0) musicUsed.splice(i, 1);
        musicUsed.push(path);
        while (musicUsed.length > MUSIC_KEEP) { const old = musicUsed.shift(); if (!track || `audio/music/${track.name}.mp3` !== old) { delete buffers[old]; delete loadingBuf[old]; } }
    }
    // start loading a song now, so it can play the moment it's needed (a boss's next phase)
    function preloadMusic(name) { if (!init() || !name || !musicOn(kindOf(name))) return; const path = `audio/music/${name}.mp3`; keepSong(path); load(path); }
    function sample(name, { v = 0.5, rate = 1, t = 0, boss = false } = {}) {
        const ch = channelOf(boss);
        if (boss) v *= bossGain();
        if (!(v > 0) || !audible(ch)) return;
        if (!Settings.get("sound") || !init() || !ready()) return;
        const path = `audio/sfx/${name}.mp3`, buf = buffers[path];
        if (!buf) {
            // the first time: played as soon as it's here, unless its moment has passed
            const asked = performance.now();
            load(path).then(b => { const late = (performance.now() - asked) / 1000; if (b && (late < 0.15 || late < t)) start(b, v, rate, Math.max(0, t - late), ch); });
            return;
        }
        start(buf, v, rate, t, ch);
    }
    function start(buf, v, rate, t, ch) {
        const src = ctx.createBufferSource(), gain = ctx.createGain();
        src.buffer = buf;
        src.playbackRate.value = rate;
        gain.gain.value = v;
        src.connect(gain).connect(buses[ch]);
        const at = ctx.currentTime + t;
        src.start(at, starts.get(buf) || 0);
        keep(src, gain, at);
    }
    // A scene's soundtrack (audio/sfx/<name>.mp3), on the effects volume. It runs on the scene's clock: if the file
    // arrives late it starts partway in, and a skipped scene stops it.
    function cue(name, { v = 1 } = {}) {
        let src = null, gain = null, dead = false;
        const handle = { stop(fade = 0.4) {
            dead = true;
            if (!src) return;
            gain.gain.setTargetAtTime(0.0001, ctx.currentTime, fade / 4);
            src.stop(ctx.currentTime + fade);
            src = null;
        } };
        if (!Settings.get("sound") || !init() || !ready()) return handle;
        const asked = ctx.currentTime;
        load(`audio/sfx/${name}.mp3`).then(buf => {
            const late = ctx.currentTime - asked;
            if (!buf || dead || late >= buf.duration) return;
            src = ctx.createBufferSource();
            gain = ctx.createGain();
            src.buffer = buf;
            gain.gain.value = v;
            src.connect(gain).connect(buses.fx);
            src.start(0, Math.max(0, late));
        });
        return handle;
    }
    // Music: three buses under the Master Volume, each with its own slider: Boss Music (the boss songs) and Story Music (the
    // story's scenes, winning and losing), both played by music() below, and Level Music (levelSong()). A slider at 0 is
    // off: that kind of song isn't even downloaded.
    const MUSIC = { boss: "bossMusicVolume", story: "storyMusicVolume", level: "levelMusicVolume" };
    const musicBuses: Record<string, any> = {};
    let track = null, trial = null;
    const kindOf = name => (/^(story|win$|lose$)/.test(name) ? "story" : "boss");
    const musicOn = kind => !!Settings.get("sound") && (Settings.get(MUSIC[kind]) ?? 1) > 0;
    // (while one kind is being previewed, the others hold their breath)
    const musicLevel = kind => (Settings.get("sound") && (!trial || trial.kind === kind) ? Settings.gain(MUSIC[kind]) : 0);
    const makeBus = () => {
        for (const kind of Object.keys(MUSIC)) {
            if (musicBuses[kind]) continue;
            const bus = musicBuses[kind] = ctx.createGain();
            bus.gain.value = musicLevel(kind);
            bus.connect(master);
        }
    };
    // songs.json: each boss song's loop points. A song file starts with its build-up, the song proper starts at "hit", then the browser loops
    // [loopStart, loopEnd] exactly, forever (built so the seam can't be heard; see audio/CREDITS.txt)
    let songs = null;
    const songList = () => songs || (songs = fetch("audio/music/songs.json").then(r => (r.ok ? r.json() : {})).catch(() => ({})));
    async function music(name, { loop = true, v = 0.32, fade = 0.8, rate = 1, then = null, thenOpts = {}, offset = 0, fromLoop = false } = {}) {
        if (!init()) return;
        makeBus();
        stopMusic(fade);
        if (name) levelSong(null, { fade: Math.max(0.3, fade) });        // a boss song (or the win or lose music) takes over
        if (!name) return;
        const path = `audio/music/${name}.mp3`;
        let started;
        const me = (track = { name, gain: null, src: null, hit: 0, t0: 0, rate, offset, ready: new Promise(r => (started = r)), args: { loop, v, rate, then, thenOpts } });
        // music switched off: remember what would be playing, but don't download or decode it (a song is ~50 MB
        // decoded); it starts if music is switched back on (see Settings.on below)
        if (!musicOn(kindOf(name))) { started(false); return; }
        keepSong(path);
        const [buf, list] = await Promise.all([buffers[path] || load(path), songList()]);
        if (!buf || track !== me) { started(false); return; }
        const info = list[name];
        const src = ctx.createBufferSource(), gain = ctx.createGain();
        src.buffer = buf;
        src.loop = loop;
        src.playbackRate.value = rate;
        if (!loop && then) src.onended = () => { if (track === me) music(then, { v, fade: 0.05, ...thenOpts }); };
        if (loop && info && info.loopEnd) { src.loopStart = info.loopStart; src.loopEnd = Math.min(info.loopEnd, buf.duration); }
        else if (loop) { src.loopStart = 0.03; src.loopEnd = buf.duration - 0.03; }      // skip the MP3's silent padding
        if (fromLoop && info && info.loopStart) offset = info.loopStart;               // skip the intro (a fight that's already going)
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(v, ctx.currentTime + 0.25);
        src.connect(gain).connect(musicBuses[kindOf(name)]);
        src.start(0, offset);
        me.gain = gain;
        me.src = src;
        Object.assign(me, { hit: (info && info.hit) || 0, t0: ctx.currentTime, offset });
        started(true);
    }
    // Resolves when the playing song's build-up reaches the song proper (its "hit"), so a cinematic's big moment can
    // land on the downbeat (lead ms before it, for a moment that takes that long to strike). Right away when there's
    // no music (or it's off); never later than max ms.
    async function buildDone(max = 12000, lead = 0) {
        const me = track;
        if (!me || !musicOn(kindOf(me.name))) return;
        const ok = await Promise.race([me.ready, new Promise(r => setTimeout(() => r(false), 4000))]);
        if (!ok || track !== me || !me.hit) return;
        const pos = me.offset + (ctx.currentTime - me.t0) * me.rate, wait = (me.hit - pos) / me.rate - lead / 1000;
        if (wait > 0) await new Promise(r => setTimeout(r, Math.min(max, wait * 1000)));
    }
    function stopMusic(fade = 0.8) {
        const old = track;
        track = null;
        if (!old || !old.src || !ctx) return;
        old.gain.gain.cancelScheduledValues(ctx.currentTime);
        old.gain.gain.setValueAtTime(old.gain.gain.value, ctx.currentTime);
        old.gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fade);
        old.src.stop(ctx.currentTime + fade + 0.05);
    }
    Settings.on(key => {
        for (const kind of Object.keys(musicBuses)) if (key === "sound" || key === MUSIC[kind]) musicBuses[kind].gain.setTargetAtTime(musicLevel(kind), ctx.currentTime, 0.05);
        const kind = track && kindOf(track.name);
        // its slider down to 0: the song stops (but is remembered, so turning it back up brings it back)
        if (track && key === MUSIC[kind] && !musicOn(kind) && track.src) { const { name, args } = track; stopMusic(0.4); track = { name, src: null, args, hit: 0, ready: Promise.resolve(false) }; }
        if (key === "sound" || key === "levelMusicVolume") { if (songOn()) wakeSong(); else pauseSong(); }
        // turned back up in the middle of a fight: the song that was skipped starts now (from its loop, no build-up)
        if (track && (key === "sound" || key === MUSIC[kind]) && musicOn(kind) && !track.src && track.args && track.args.loop) {
            const { name, args } = track;
            music(name, { ...args, fade: 0.05, fromLoop: true });
        }
    });

    // ---- level songs ----
    // levelSong("level-garden-2") plays audio/music/level-garden-2.mp3, fading in; levelSong(null) fades it out.
    // It loops on itself: the file
    // plays once from the top, then [loopStart, loopEnd] from level-loops.json repeats forever with no gap, so it's
    // decoded and played like the boss songs (an <audio> element can't loop part of a file, and leaves a gap when
    // it loops the whole). Only one plays at a time and only it is kept decoded; it's under the Level Music slider (0
    // = off), and a boss song (or the win or lose music) stops it.
    let song = null, loops = null;
    const songOn = () => musicOn("level");
    const loopList = () => loops || (loops = fetch("audio/music/level-loops.json").then(r => (r.ok ? r.json() : {})).catch(() => ({})));
    function levelSong(name, { v = 0.55, fade = 1.2 } = {}) {
        if (name && song && song.name === name) { wakeSong(); return; }
        const old = song;
        song = null;
        if (old && old.src && ctx) {
            old.gain.gain.cancelScheduledValues(ctx.currentTime);
            old.gain.gain.setValueAtTime(Math.max(0.0001, old.gain.gain.value), ctx.currentTime);
            old.gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fade);
            old.src.stop(ctx.currentTime + fade + 0.05);
        }
        if (old) setTimeout(() => { if (old.gain) old.gain.disconnect(); old.buf = null; }, fade * 1000 + 200);
        if (!name) return;
        song = { name, v, src: null, buf: null, loop: null, gain: null, pos: 0, faded: false, loading: null };
        wakeSong();
    }
    // where the song is now (seconds into the file), counting the loops
    function songPos(me) {
        let p = me.pos0 + (ctx.currentTime - me.t0);
        const ls = me.src.loopStart, le = me.src.loopEnd;
        if (le > ls && p > le) p = ls + ((p - ls) % (le - ls));
        return p;
    }
    // Level Music turned down to 0: stop, but remember the spot to carry on from
    function pauseSong() {
        if (!song || !song.src) return;
        song.pos = songPos(song);
        song.src.stop();
        song.src = null;
    }
    // start (or carry on with) the level song; it's only downloaded and decoded while Level Music is above 0
    async function wakeSong() {
        if (!song || !songOn() || !init()) return;
        makeBus();
        const me = song;
        if (me.src) return;
        if (!me.buf) {
            if (!me.loading) me.loading = Promise.all([fetch(`audio/music/${me.name}.mp3`).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
                .then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))), loopList()]).catch(() => null);
            const got = await me.loading;
            if (song !== me) return;
            if (!got) { me.loading = null; return; }                        // couldn't download it: tried again on the next click
            [me.buf, me.loop] = [got[0], got[1][me.name] || null];
        }
        if (me.src || !songOn()) return;
        if (!me.gain) { me.gain = ctx.createGain(); me.gain.gain.value = 0.0001; me.gain.connect(musicBuses.level); }
        const src = ctx.createBufferSource(), L = me.loop, dur = me.buf.duration;
        src.buffer = me.buf;
        src.loop = true;
        if (L && L.loopEnd) { src.loopStart = L.loopStart; src.loopEnd = Math.min(L.loopEnd, dur); }
        else { src.loopStart = 0.03; src.loopEnd = dur - 0.03; }                // (a song with no loop points: the whole file)
        src.connect(me.gain);
        src.start(0, me.pos);
        Object.assign(me, { src, t0: ctx.currentTime, pos0: me.pos });
        if (!me.faded) {                                                         // the first time it starts: a slow fade in
            me.faded = true;
            me.gain.gain.setValueAtTime(0.0001, ctx.currentTime);
            me.gain.gain.exponentialRampToValueAtTime(me.v, ctx.currentTime + 2.5);
        }
    }

    // A few seconds of one kind of music at its own volume, for the sound menu ("level", "boss" or "story"); other music goes
    // quiet meanwhile. Gives how long it lasts in ms, or 0 when that music is already playing (or its slider is at 0).
    const TRIALS = { level: 0.55, boss: 0.4, story: 0.38 };           // (as loud as the real songs)
    async function previewMusic(kind) {
        stopPreview();
        if (!musicOn(kind) || !init()) return 0;
        makeBus();
        if (kind === "level" ? song && song.src : track && track.src && kindOf(track.name) === kind) return 0;
        const me: any = trial = { kind };
        const buf = await load(`audio/music/preview-${kind}.mp3`);
        if (trial !== me) return 0;
        if (!buf) { trial = null; return 0; }
        for (const k of Object.keys(musicBuses)) musicBuses[k].gain.setTargetAtTime(musicLevel(k), ctx.currentTime, 0.08);
        me.src = ctx.createBufferSource();
        me.gain = ctx.createGain();
        me.src.buffer = buf;
        me.gain.gain.value = TRIALS[kind];
        me.src.connect(me.gain).connect(musicBuses[kind]);
        me.src.onended = () => { if (trial === me) stopPreview(); };
        me.src.start();
        return buf.duration * 1000;
    }
    function stopPreview() {
        const me = trial;
        if (!me) return;
        trial = null;
        if (me.src) {
            me.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
            try { me.src.stop(ctx.currentTime + 0.3); } catch (err) { /* already over */ }
        }
        for (const k of Object.keys(musicBuses)) musicBuses[k].gain.setTargetAtTime(musicLevel(k), ctx.currentTime, 0.3);
    }

    // a one-off sound written somewhere else (each campaign ability and boss move has its own, see powers.js)
    function custom(fn, ...args) {
        if (!Settings.get("sound") || !init() || !ready() || !fn) return;
        try { fn(...args); } catch (err) { console.error("Sound", err); }
    }

    const hasSong = async name => !!(await songList())[name];
    return { play, hush, custom, sample, cue, bossLevel, preload, preloadMusic, music, stopMusic, hasSong, buildDone, levelSong, previewMusic, stopPreview, get levelSongName() { return song ? song.name : null; }, get bossMusicOn() { return musicOn("boss"); }, get storyMusicOn() { return musicOn("story"); }, get musicPlaying() { return track ? track.name : null; }, tone, noise, chord, midi, init, LIB, get ctx() { return ctx; } };
}
