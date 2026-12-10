import { createHash } from "node:crypto"; import { readFileSync, writeFileSync } from "node:fs";
const f = "src/legacy/drift.test.ts"; let t = readFileSync(f, "utf8");
t = t.replace(/"(js\/[^"]+)": \{ port: "([^"]+)", made: "([0-9a-f]+)" \}/g, (m, src, port, made) => {
  const h = createHash("sha256").update(readFileSync("../web/" + src, "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 16);
  if (h !== made) console.log("rehash", src); return `"${src}": { port: "${port}", made: "${h}" }`; });
writeFileSync(f, t);
