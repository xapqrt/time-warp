/** Track recently viewed archive timestamps per origin for quick jumps. */

const KEY = "timeWarpHistory";
const MAX = 40;

function hasChrome() {
  return typeof chrome !== "undefined" && chrome.storage?.local;
}

export async function pushHistory(url, timestamp) {
  if (!hasChrome()) return;
  const data = await chrome.storage.local.get(KEY);
  const list = Array.isArray(data[KEY]) ? data[KEY] : [];
  const entry = { url, timestamp, at: Date.now() };
  const filtered = list.filter((e) => !(e.url === url && e.timestamp === timestamp));
  filtered.unshift(entry);
  await chrome.storage.local.set({ [KEY]: filtered.slice(0, MAX) });
}

export async function getHistory(limit = 10) {
  if (!hasChrome()) return [];
  const data = await chrome.storage.local.get(KEY);
  const list = Array.isArray(data[KEY]) ? data[KEY] : [];
  return list.slice(0, limit);
}
