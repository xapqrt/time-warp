/**
 * Wayback Machine CDX API client.
 * Docs: https://archive.org/developers/#cdx-server-api
 */

const CDX_ENDPOINT = "https://web.archive.org/cdx/search/cdx";

/**
 * Normalize a URL for CDX queries (strip hash, optional query).
 * @param {string} url
 * @param {{includeQuery?: boolean}} [opts]
 * @returns {string}
 */
export function normalizeUrl(url, opts = {}) {
  try {
    const u = new URL(url);
    u.hash = "";
    if (!opts.includeQuery) u.search = "";
    // CDX wants no trailing slash differences for root
    return u.href;
  } catch {
    return url;
  }
}

/**
 * Build a CDX query URL for snapshots of `url`.
 * @param {string} url
 * @param {{from?: string, to?: string, limit?: number, collapse?: string, filter?: string}} [opts]
 * @returns {string}
 */
export function buildCdxUrl(url, opts = {}) {
  const {
    from,
    to,
    limit = 500,
    collapse = "digest:6",
    filter = "statuscode:200",
  } = opts;
  const params = new URLSearchParams({
    url: normalizeUrl(url),
    output: "json",
    fl: "timestamp,original,statuscode,mimetype,digest,length",
    limit: String(limit),
    collapse,
    filter,
    from: from || "19960101",
    to: to || String(new Date().getUTCFullYear()),
  });
  return `${CDX_ENDPOINT}?${params.toString()}`;
}

/**
 * Parse CDX JSON rows (first row is header) into snapshot objects.
 * @param {any[][]} rows
 * @returns {Array<{timestamp: string, original: string, statuscode: string, mimetype: string, digest: string, length: string}>}
 */
export function parseCdxRows(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return [];
  const header = rows[0];
  const idx = Object.fromEntries(header.map((h, i) => [h, i]));
  return rows.slice(1).map((r) => ({
    timestamp: r[idx.timestamp] ?? "",
    original: r[idx.original] ?? "",
    statuscode: r[idx.statuscode] ?? "",
    mimetype: r[idx.mimetype] ?? "",
    digest: r[idx.digest] ?? "",
    length: r[idx.length] ?? "",
  }));
}

/**
 * Turn a CDX timestamp (YYYYMMDDhhmmss) into a Date.
 * @param {string} timestamp
 * @returns {Date|null}
 */
export function timestampToDate(timestamp) {
  if (!timestamp || timestamp.length < 8) return null;
  const y = timestamp.slice(0, 4);
  const mo = timestamp.slice(4, 6);
  const d = timestamp.slice(6, 8);
  const h = timestamp.slice(8, 10) || "00";
  const mi = timestamp.slice(10, 12) || "00";
  const s = timestamp.slice(12, 14) || "00";
  const date = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Build a web.archive.org replay URL for a timestamp.
 * @param {string} timestamp
 * @param {string} original
 * @returns {string}
 */
export function archiveReplayUrl(timestamp, original) {
  return `https://web.archive.org/web/${timestamp}id_/${original}`;
}

/**
 * Fetch snapshots for a URL via CDX.
 * @param {string} url
 * @param {Parameters<typeof buildCdxUrl>[1]} [opts]
 * @returns {Promise<{ok: boolean, snapshots: Array, error?: string}>}
 */
export async function fetchSnapshots(url, opts = {}) {
  const cdxUrl = buildCdxUrl(url, opts);
  const RETRY_STATUSES = new Set([429, 503]);
  const MAX_ATTEMPTS = 3;
  let lastError = "";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(cdxUrl, { headers: { Accept: "application/json" } });
      if (RETRY_STATUSES.has(res.status)) {
        lastError = `CDX HTTP ${res.status}`;
        if (attempt < MAX_ATTEMPTS) {
          await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
          continue;
        }
        return { ok: false, snapshots: [], error: lastError };
      }
      if (!res.ok) {
        return { ok: false, snapshots: [], error: `CDX HTTP ${res.status}` };
      }
      const rows = await res.json();
      const snapshots = parseCdxRows(rows)
        .filter((s) => s.timestamp)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      return { ok: true, snapshots };
    } catch (err) {
      return { ok: false, snapshots: [], error: String(err?.message || err) };
    }
  }
  return { ok: false, snapshots: [], error: lastError || "CDX failed" };
}
