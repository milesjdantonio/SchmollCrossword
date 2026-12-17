// render.yaml (the static site and the server on Render) stays in step with the server's own code.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = path => readFileSync(new URL("../../../" + path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const yaml = read("render.yaml");
const JAVA = "src/main/java/com/crossword/";
const headers = Object.fromEntries([...yaml.matchAll(/- path: (\S+)\n\s+name: (\S+)\n\s+value: (.+)/g)].map(m => [`${m[1]} ${m[2]}`, m[3].replace(/^"|"$/g, "")]));

test("the static site sends the same protective headers as the server", () => {
    const java = read(JAVA + "SecurityHeaders.java");
    const csp = [...java.slice(java.indexOf("static final String CSP"), java.indexOf("private final String policy")).matchAll(/^\s+"([^"]+)",?/gm)].map(m => m[1]).join("; ");
    // the static site names the Supabase project (sign-in) in connect-src; the server adds it itself once sign-in is on
    const site = headers["/* Content-Security-Policy"].replace(/(connect-src 'self') https:\/\/[a-z0-9]+\.supabase\.co/, "$1");
    assert.equal(site, csp);
    const sent = [...java.matchAll(/response\.setHeader\("([\w-]+)", (?:demo \? [^:]+ : )?(?:"([^"]+)")?/g)].filter(m => m[1] !== "Content-Security-Policy");
    assert.ok(sent.length >= 5);
    for (const [, name, value] of sent) assert.equal(headers[`/* ${name}`], value, name);
});

test("every address the server answers is passed on to it", () => {
    const passed = [...yaml.matchAll(/source: (\S+)\*\n/g)].map(m => m[1]);
    const mapped = readdirSync(new URL("../../../" + JAVA, import.meta.url)).filter(f => f.endsWith(".java"))
        .flatMap(f => [...read(JAVA + f).matchAll(/@(?:Get|Post|Put|Delete|Request)Mapping\((?:value = )?\{?\s*"([^"]+)"/g)].map(m => m[1]));
    assert.ok(mapped.length > 15);
    for (const path of mapped) if (path !== "/" && path !== "/index.html") assert.ok(passed.some(p => path.startsWith(p)), path);
});

test("hashed files are kept a year; every plain name is checked each visit", () => {
    assert.equal(headers["/v/* Cache-Control"], "public, max-age=31536000, immutable");
    assert.equal(headers["/ Cache-Control"], "no-cache");
    for (const e of readdirSync(new URL("../../../web/", import.meta.url), { withFileTypes: true }))
        assert.equal(headers[`/${e.name}${e.isDirectory() ? "/*" : ""} Cache-Control`], "no-cache", e.name);
});

test("no secret is written into render.yaml", () => {
    for (const [, key, next] of yaml.matchAll(/- key: (\S*(?:KEY|PASSWORD|SECRET)\S*)[^\n]*\n\s+(\w+):/g)) assert.equal(next, "sync", key);
});
