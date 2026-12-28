// The arrival and reveal scenes (art/travel.ts, art/heist.ts) wear the same lettering as the boss intros, say how to
// skip in the game's copy style, and keep the old site's copy in step.
// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = (p: string) => readFileSync(new URL("../../../" + p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const css = root("web/css/travel.css"), ts = root("frontend/src/art/travel.ts"), js = root("web/js/travel.js");
const heist = root("frontend/src/art/heist.ts");

describe("cutscene chrome", () => {
    it("the skip hint is Title Case and names the keys", () => {
        for (const src of [ts, js]) {
            expect(src).toContain('<p class="tv-skip">${U.touch() ? "Tap" : "Click or Press Any Key"} to Skip</p>');
            expect(src).not.toContain("Click to skip");
        }
    });
    it("the title card, caption and hint use the boss intros' lettering", () => {
        expect(css).toMatch(/\.tv-card b \{[^}]*"Cinzel"/);
        expect(css).toMatch(/\.tv-card small \{[^}]*"Nunito"/);
        expect(css).toMatch(/\.tv-cap \{[^}]*"Nunito"/);
        expect(css).toMatch(/\.tv-skip \{[^}]*"Nunito"/);
        expect(css).not.toMatch(/\.tv-(card|cap|skip)[^{]*\{[^}]*var\(--font-(head|body)/);
    });
    it("the old and new scene players share the same stage markup", () => {
        const stage = (s: string) => s.match(/<div class="tv-card">[\s\S]*?<p class="tv-skip">[^<]*<\/p>/)?.[0];
        expect(stage(ts)).toBeTruthy();
        expect(stage(js)).toBe(stage(ts));
    });
    it("a reveal runs on the same player, and reduced motion holds the last frame", () => {
        expect(heist).toMatch(/Travel\.perform|perform\(/);
        expect(ts).toContain('U.motion() === "still"');
    });
});
