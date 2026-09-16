// Fails when he.json and en.json have different keys, or when a component contains hard-coded Hebrew text.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

function flatten(obj, prefix = "", out = new Set()) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object") flatten(value, path, out);
    else out.add(path);
  }
  return out;
}

const he = flatten(JSON.parse(readFileSync(join(root, "messages/he.json"), "utf8")));
const en = flatten(JSON.parse(readFileSync(join(root, "messages/en.json"), "utf8")));
const missingInEn = [...he].filter((k) => !en.has(k));
const missingInHe = [...en].filter((k) => !he.has(k));

const hebrew = /[֐-׿]/;
const offenders = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(tsx|ts)$/.test(name) && hebrew.test(readFileSync(full, "utf8"))) offenders.push(full);
  }
}
walk(join(root, "src"));

let failed = false;
if (missingInEn.length) {
  failed = true;
  console.error("Keys missing in en.json:", missingInEn);
}
if (missingInHe.length) {
  failed = true;
  console.error("Keys missing in he.json:", missingInHe);
}
if (offenders.length) {
  failed = true;
  console.error("Hard-coded Hebrew text in components (use translation keys):", offenders);
}
if (failed) process.exit(1);
console.log(`i18n ok: ${he.size} keys in both languages, no hard-coded Hebrew in src/`);
