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

export function keyed(selector) {
    const last = lastCompound(selector), parts = simples(last);
    if (!last || parts.some(named) || !parts.some(s => /^:(is|where)\(/.test(s)) || /&/.test(selector)) return [selector];
    const keys = keysOf(last);
    if (!keys || keys.length > 8) return [selector];
    const before = selector.trimEnd().slice(0, -last.length);
    // (a tag inside :where() reads the same as anywhere else)
    return keys.map(k => `${before}:where(${k})${last}`);
}

export function keyStyles(css) {
    let changed = 0;
    const root = postcss.parse(css);
    root.walkRules(rule => {
        if (rule.parent.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
        if (!/:(is|where)\(/.test(rule.selector)) return;
        const all = commas(rule.selector), next = all.flatMap(keyed);
        if (next.length !== all.length || next.some((s, i) => s !== all[i])) { rule.selector = next.join(","); changed++; }
    });
    return { css: root.toString(), changed };
}
