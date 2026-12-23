import { expect, test } from "vitest";
import { commas, keyStyles, keyed } from "./css-keys.mjs";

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
  expect(keyStyles(css).css).toBe('@keyframes a{0%{top:0}}@media (min-width:1px){:is(.a,.b) .c{color:red}}:where(.b):is(.a .b,.c),:where(.c):is(.a .b,.c){color:red}');
});
