// @vitest-environment jsdom
// Every stylesheet the ultimates add must close its own braces: one left open swallows all the styles after it.
import { expect, it } from "vitest";
import { CUSTOM_VIEWS } from "./custom-views";
import { KIT_CSS } from "./kit";
import { CSS } from "./styles";

it("every ultimate's styles close their braces", () => {
  for (const [name, css] of [["shared", CSS], ["kit", KIT_CSS], ...Object.entries(CUSTOM_VIEWS).map(([k, v]) => [k, v!.css])] as [string, string][]) {
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
    let open = 0;
    for (const ch of plain) { if (ch === "{") open++; if (ch === "}") open--; expect(open, name).toBeGreaterThanOrEqual(0); }
    expect(open, name).toBe(0);
  }
});
