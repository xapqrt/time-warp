import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeUrl,
  buildCdxUrl,
  parseCdxRows,
  timestampToDate,
  archiveReplayUrl,
} from "../src/lib/cdx.js";

test("normalizeUrl strips hash and query by default", () => {
  assert.equal(
    normalizeUrl("https://example.com/path?a=1#frag"),
    "https://example.com/path",
  );
});

test("normalizeUrl can keep query when asked", () => {
  assert.equal(
    normalizeUrl("https://example.com/path?a=1#frag", { includeQuery: true }),
    "https://example.com/path?a=1",
  );
});

test("buildCdxUrl targets web.archive.org/cdx with url param", () => {
  const u = new URL(buildCdxUrl("https://example.com/"));
  assert.equal(u.hostname, "web.archive.org");
  assert.equal(u.pathname, "/cdx/search/cdx");
  assert.equal(u.searchParams.get("url"), "https://example.com/");
  assert.equal(u.searchParams.get("output"), "json");
});

test("parseCdxRows handles empty / header-only", () => {
  assert.deepEqual(parseCdxRows([]), []);
  assert.deepEqual(parseCdxRows([["timestamp", "original"]]), []);
});

test("parseCdxRows maps fields", () => {
  const rows = [
    ["timestamp", "original", "statuscode", "mimetype", "digest", "length"],
    ["20200101120000", "https://example.com/", "200", "text/html", "abc", "123"],
    ["20210101120000", "https://example.com/", "200", "text/html", "def", "456"],
  ];
  const out = parseCdxRows(rows);
  assert.equal(out.length, 2);
  assert.equal(out[0].timestamp, "20200101120000");
  assert.equal(out[1].original, "https://example.com/");
});

test("timestampToDate parses CDX timestamps", () => {
  const d = timestampToDate("20200615143000");
  assert.ok(d instanceof Date);
  assert.equal(d.getUTCFullYear(), 2020);
  assert.equal(d.getUTCMonth(), 5);
  assert.equal(d.getUTCDate(), 15);
});

test("timestampToDate rejects garbage", () => {
  assert.equal(timestampToDate(""), null);
  assert.equal(timestampToDate("abcd"), null);
});

test("archiveReplayUrl builds id_ replay links", () => {
  assert.equal(
    archiveReplayUrl("20200101120000", "https://example.com/"),
    "https://web.archive.org/web/20200101120000id_/https://example.com/",
  );
});
