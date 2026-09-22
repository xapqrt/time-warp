#!/usr/bin/env node
/** Create a zip of dist/ for store submission. */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url)) + "/..";
const dist = path.join(root, "dist");
if (!existsSync(dist)) {
  console.error("run npm run build first");
  process.exit(1);
}
const out = path.join(root, "time-warp.zip");
execFileSync("zip", ["-r", out, "."], { cwd: dist, stdio: "inherit" });
console.log("packed", out);
