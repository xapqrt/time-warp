/** Persistent settings via chrome.storage.local (with in-memory fallback). */

const DEFAULTS = {
  /** ms before a snapshot becomes "eligible" — informational only */
  decayHintHours: 24,
  /** Prefer newest snapshot on open */
  openAtNewest: true,
  /** Debounce scrub navigation (ms) */
  scrubDebounceMs: 280,
  /** Max snapshots to load from CDX */
  snapshotLimit: 500,
};

const hasChrome = typeof chrome !== "undefined" && chrome.storage?.local;

export async function getSettings() {
  if (!hasChrome) return { ...DEFAULTS };
  const stored = await chrome.storage.local.get("timeWarpSettings");
  return { ...DEFAULTS, ...(stored.timeWarpSettings || {}) };
}

export async function setSettings(patch) {
  const next = { ...(await getSettings()), ...patch };
  if (hasChrome) await chrome.storage.local.set({ timeWarpSettings: next });
  return next;
}

export { DEFAULTS };
