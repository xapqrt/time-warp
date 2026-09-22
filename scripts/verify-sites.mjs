#!/usr/bin/env node
/** Verify Time Warp works against ≥20 popular sites via the public CDX API. */
import { fetchSnapshots } from "../src/lib/cdx.js";

const SITES = [
  "https://example.com/",
  "https://en.wikipedia.org/wiki/Web_archive",
  "https://news.ycombinator.com/",
  "https://developer.mozilla.org/en-US/",
  "https://github.com/",
  "https://stackoverflow.com/",
  "https://www.bbc.com/news",
  "https://www.cnn.com/",
  "https://www.nytimes.com/",
  "https://www.reddit.com/",
  "https://twitter.com/",
  "https://www.linkedin.com/",
  "https://www.amazon.com/",
  "https://www.youtube.com/",
  "https://www.apple.com/",
  "https://www.microsoft.com/",
  "https://www.nasa.gov/",
  "https://www.whitehouse.gov/",
  "https://www.khanacademy.org/",
  "https://archive.org/",
  "https://web.archive.org/",
  "https://www.producthunt.com/",
  "https://dev.to/",
  "https://css-tricks.com/",
  "https://www.wikipedia.org/",
  "https://www.theguardian.com/international",
];

const LIMIT = 5;

async function main() {
  let pass = 0;
  const rows = [];
  for (const url of SITES) {
    const res = await fetchSnapshots(url, { limit: LIMIT });
    const n = res.ok ? res.snapshots.length : 0;
    const ok = res.ok && n > 0;
    if (ok) pass++;
    rows.push({ url, ok, n, error: res.error });
    console.log(`${ok ? "✓" : "✗"} ${url} — ${ok ? n + " snaps" : res.error || "0 snaps"}`);
  }
  console.log(`\n${pass}/${SITES.length} sites with snapshots (need ≥20)`);
  if (pass < 20) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
