#!/usr/bin/env node
/** Pack src/ + assets into dist/ ready for Chrome "Load unpacked". */
import { cp, mkdir, rm, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url)) + "/..";
const src = path.join(root, "src");
const dist = path.join(root, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

// copy entire src tree (manifest, background, content, overlay, popup, lib, assets)
await cp(src, dist, { recursive: true });

// ensure icons at dist/assets/icons (manifest path)
const iconsSrc = path.join(root, "assets/icons");
if (existsSync(iconsSrc)) {
  await cp(iconsSrc, path.join(dist, "assets/icons"), { recursive: true });
}

const manifest = JSON.parse(await readFile(path.join(dist, "manifest.json"), "utf8"));
console.log(`built Time Warp v${manifest.version} → dist/ (${manifest.name})`);
