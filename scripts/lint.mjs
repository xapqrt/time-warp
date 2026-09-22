#!/usr/bin/env node
import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = [];
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (e.name.endsWith(".js") || e.name.endsWith(".mjs")) files.push(p);
  }
}
await walk(path.join(root, "src"));
await walk(path.join(root, "tests"));
await walk(path.join(root, "scripts"));

let bad = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, ["--check", f], { encoding: "utf8" });
  if (r.status !== 0) {
    bad++;
    console.error("FAIL", f, r.stderr);
  }
}
console.log(`checked ${files.length} files, ${bad} failed`);
process.exit(bad ? 1 : 0);
