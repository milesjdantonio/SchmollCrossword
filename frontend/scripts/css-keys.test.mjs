import { expect, test } from "vitest";
import { commas, keyStyles, keyed, weight } from "./css-keys.mjs";

const page = () => {
  document.body.innerHTML = `<div id="board"><div class="cell buried"><b class="ltr">A</b></div><div class="cell"></div></div>
    <div id="clue-bar"><i class="cb-slot buried"></i><i class="cb-slot"></i></div><p class="lfx-drop buried"></p><p class="cell buried"></p>`;
};
const same = selector => {
  page();
  const found = s => [...document.querySelectorAll(s)];
  expect(found(keyed(selector).join(","))).toEqual(found(selector));
  return found(selector).length;
};

test("a rewritten rule matches the same elements", () => {
  expect(same(":is(#board .cell, #clue-bar .cb-slot).buried")).toBe(2);
  expect(same(":is(#board .cell, #clue-bar .cb-slot):is(.buried, .crusted)")).toBe(2);
  expect(same("body :is(#board .ltr, .lfx-drop)")).toBe(2);
});
test("rules that already name something, or can't be filed, are left alone", () => {
  for (const s of [".cell:is(.a, .b)", "#board .cell", "a > *", ":is(.a, :not(.b))", ":is(.a, [data-x])"]) expect(keyed(s)).toEqual([s]);
});
test("commas inside brackets and strings don't split a list", () => {
  expect(commas('.a:is(.b, .c), [title="x, y"], .d')).toEqual([".a:is(.b, .c)", '[title="x, y"]', ".d"]);
});
test("keyframes and declarations are untouched", () => {
  const css = '@keyframes a{0%{top:0}}@media (min-width:1px){:is(.a,.b) .c{color:red}}:is(.a .b,.c){color:red}';
  expect(keyStyles(css).css).toBe('@keyframes a{0%{top:0}}@media (min-width:1px){.a .c,.b .c{color:red}}.a .b,:where(.c):is(.a .b,.c){color:red}');
});
test("weights are counted as the browser counts them", () => {
  expect(weight("html.on #board .cell:not(.a, #b)::after")).toEqual([2, 2, 2]);
  expect(weight(":where(#a) :is(.b .c, i)")).toEqual([0, 2, 0]);
  expect(weight(".a:nth-child(2n+1)")).toEqual([0, 2, 0]);
  expect(weight(".a:nth-child(2 of .b)")).toBe(null);
});
test("the choices in :is() are written out only where the weight stays the same", () => {
  expect(keyed(":is(.pi, .bn):not(.live) *")).toEqual([".pi:not(.live) *", ".bn:not(.live) *"]);
  expect(keyed(":is(html.on #board .cell, .hl)::after")).toEqual(["html.on #board .cell::after", ":where(.hl):is(html.on #board .cell, .hl)::after"]);
  expect(keyed(":is(#a, .b) .c")).toEqual([":is(#a, .b) .c"]);
  expect(keyed(":not(:is(.a, .b) i) .c")).toEqual([":not(:is(.a, .b) i) .c"]);
  expect(same("body :is(.cell, .cb-slot, .lfx-drop).buried")).toBe(4);
  expect(same(":is(#board, #clue-bar) :is(.cell, .cb-slot)")).toBe(4);
});
test("the effects being worn become classes of the page", () => {
  expect(keyStyles('html[data-hlfx="fire"] #board .cell{top:0}html[data-ink] b{top:0}').css).toBe('html.on-hlfx-fire #board .cell{top:0}html[data-ink] b{top:0}');
});
