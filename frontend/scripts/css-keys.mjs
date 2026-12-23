// Makes the finished stylesheet quicker for a browser to match, without changing what it means.
//
// A browser files each rule under the last thing its selector names (.cell, #board, li...) and only tries it on
// elements that have it. A rule that ends in :is(A, B) can't be filed that way, so it is tried on every element of the
// page each time anything is restyled, and there were over a hundred of them. Each one is given its keys back:
//     :is(#board .cell, #clue-bar .cb-slot).buried
//  -> :where(.cell):is(#board .cell, #clue-bar .cb-slot).buried, :where(.cb-slot):is(...).buried   (and so on)
// :where() adds nothing to a selector's weight, and anything :is(A, B) matches ends in A's key or B's, so the rule
// matches the same elements with the same priority as before.
import postcss from "postcss";

// Split at the top level only: not inside (), [] or a string
function split(text, isBreak) {
    const parts = [];
    let depth = 0, quote = "", from = 0;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === "\\") { i++; continue; }
        if (quote) { if (c === quote) quote = ""; continue; }
        if (c === '"' || c === "'") quote = c;
        else if (c === "(" || c === "[") depth++;
        else if (c === ")" || c === "]") depth--;
        else if (!depth && isBreak(c)) { parts.push(text.slice(from, i)); from = i + 1; }
    }
    parts.push(text.slice(from));
    return parts;
}
export const commas = text => split(text, c => c === ",").map(s => s.trim());
const lastCompound = selector => split(selector.trim(), c => /[\s>+~]/.test(c)).at(-1);

// A compound selector's simple parts: .a, #b, tag, [x], :is(...), ::before
export function simples(compound) {
    const out = [];
    let i = 0;
    while (i < compound.length) {
        let j = i, depth = 0, quote = "";
        if (compound[j] === ":") { j++; if (compound[j] === ":") j++; } else j++;
        for (; j < compound.length; j++) {
            const c = compound[j];
            if (c === "\\") { j++; continue; }
            if (quote) { if (c === quote) quote = ""; continue; }
            if ((c === '"' || c === "'") && (depth || compound[i] === "[")) { quote = c; continue; }
            if (c === "(" || (c === "[" && depth)) depth++;
            else if (c === ")") { depth--; if (!depth) { j++; break; } }
            else if (c === "]" && depth) depth--;
            else if (c === "]" && compound[i] === "[") { j++; break; }
            else if (!depth && compound[i] !== "[" && /[.#:[]/.test(c)) break;
        }
        out.push(compound.slice(i, j));
        i = j;
    }
    return out;
}
const named = s => /^[.#]/.test(s) || /^[a-z]/i.test(s);

// The keys a compound can be filed under, or null when it has none
function keysOf(compound) {
    const parts = simples(compound);
    const own = parts.find(s => s[0] === "#") || parts.find(s => s[0] === ".") || parts.find(named);
    if (own) return [own];
    const list = parts.find(s => /^:(is|where)\(/.test(s));
    if (!list) return null;
    const keys = commas(list.slice(list.indexOf("(") + 1, -1)).map(s => keysOf(lastCompound(s)));
    if (keys.some(k => !k)) return null;
    return [...new Set(keys.flat())];
}

// How much a selector weighs: [ids, classes, tags]. Null for anything not needed here.
export function weight(selector) {
    const sum = [0, 0, 0], add = w => { for (let i = 0; i < 3; i++) sum[i] += w[i]; };
    const heaviest = list => commas(list).map(weight).reduce((a, w) => (!a || !w ? null : heavier(w, a) > 0 ? w : a));
    for (const compound of split(selector.trim(), c => /[\s>+~]/.test(c)).filter(Boolean)) for (const s of simples(compound)) {
        const list = s.match(/^:(is|not|has|where)\(([^]*)\)$/);
        if (list) { if (list[1] === "where") continue; const w = heaviest(list[2]); if (!w) return null; add(w); }
        else if (s[0] === "#") sum[0]++;
        else if (s.startsWith("::")) sum[2]++;
        else if (s[0] === ":" && s.includes("(") && !/^:nth-(child|of-type)\([^o]*(odd)?\)$/.test(s)) return null;
        else if (/^[.:[]/.test(s)) sum[1]++;
        else if (named(s)) sum[2]++;
        else if (s !== "*") return null;
    }
    return sum;
}
const heavier = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

// The browser throws out a rule at a glance when it names a class or id that nothing above the element has, but it
// doesn't look inside :is() for one. So where that changes nothing about its weight, the choice is written out:
//     :is(.pi, .bn):not(.live) *              ->  .pi:not(.live) *, .bn:not(.live) *
//     :is(html.on #board .cell, .hl)::after   ->  html.on #board .cell::after, :where(.hl):is(html.on #board .cell, .hl)::after
// (in the second only the heaviest choices can stand alone: the rest borrow their weight from them)
function spread(selector) {
    const last = lastCompound(selector), head = selector.trimEnd().slice(0, -last.length);
    const m = /:is\((\.[\w-]+(?:\s*,\s*\.[\w-]+)+)\)/.exec(head);
    if (!m || /[(]/.test(head.slice(0, m.index).replace(/\([^()]*\)/g, ""))) return [selector];
    const picks = commas(m[1]);
    // a tag can't follow a class, and a list this long would only make the stylesheet bigger
    if (picks.length > 4) return [selector];
    return picks.flatMap(k => spread(selector.slice(0, m.index) + k + selector.slice(m.index + m[0].length)));
}

function own(selector) {
    const last = lastCompound(selector), parts = simples(last);
    if (!last || parts.some(named) || !parts.some(s => /^:(is|where)\(/.test(s)) || /&/.test(selector)) return [selector];
    const keys = keysOf(last);
    if (!keys || keys.length > 12) return [selector];
    const before = selector.trimEnd().slice(0, -last.length);
    // (a tag inside :where() reads the same as anywhere else)
    const filed = of => of.map(k => `${before}:where(${k})${last}`);
    if (before || !parts[0].startsWith(":is(")) return filed(keys);
    const choices = commas(parts[0].slice(4, -1)), weights = choices.map(weight), rest = last.slice(parts[0].length);
    if (weights.some(w => !w)) return filed(keys);
    const top = weights.reduce((a, w) => (heavier(w, a) > 0 ? w : a));
    const alone = choices.filter((c, i) => !heavier(weights[i], top)), others = choices.filter((c, i) => heavier(weights[i], top));
    return [...alone.map(c => c + rest), ...filed([...new Set(others.flatMap(c => keysOf(lastCompound(c))))])];
}

export const keyed = selector => spread(selector).flatMap(own);

// The highlight and letter effect being worn are attributes of <html>; the finished page has them as classes too
// (core/collection.ts), because the browser can throw out a rule by its class but not by an attribute's value, and
// there are over a hundred of these to try on every square.
const worn = selector => selector.replace(/\bhtml\[data-(hlfx|letterfx)="?([\w-]+)"?\]/g, "html.on-$1-$2");

export function keyStyles(css) {
    let changed = 0;
    const root = postcss.parse(css);
    root.walkRules(rule => {
        if (rule.parent.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
        const all = commas(rule.selector), next = /:(is|where)\(|\[data-(hlfx|letterfx)/.test(rule.selector) ? all.map(worn).flatMap(keyed) : all;
        if (next.length !== all.length || next.some((s, i) => s !== all[i])) { rule.selector = next.join(","); changed++; }
    });
    return { css: root.toString(), changed };
}
