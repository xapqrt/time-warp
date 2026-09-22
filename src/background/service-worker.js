/**
 * Time Warp background service worker.
 * Responsibilities:
 * - Handle popup/overlay messages (fetch snapshots, open overlay)
 * - Cache recent CDX results per-tab
 * - Keep service worker alive lightly via alarms when needed
 */

import { fetchSnapshots, normalizeUrl } from "../lib/cdx.js";

/** @type {Map<string, {ok: boolean, snapshots: any[], error?: string, fetchedAt: number, url: string}>} */
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE = 50;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handle(message, sender)
    .then(sendResponse)
    .catch((err) => sendResponse({ ok: false, error: String(err?.message || err) }));
  return true; // async response
});

async function handle(message, sender) {
  switch (message?.type) {
    case "GET_SNAPSHOTS": {
      return getSnapshots(message.url, message.opts);
    }
    case "PING": {
      return { ok: true, pong: true, ts: Date.now() };
    }
    case "GET_TAB_URL": {
      const tabId = message.tabId ?? sender?.tab?.id;
      if (tabId == null) return { ok: false, error: "no tabId" };
      const tab = await chrome.tabs.get(tabId);
      return { ok: true, url: tab.url };
    }
    case "OPEN_OVERLAY": {
      const tabId = message.tabId ?? sender?.tab?.id;
      if (tabId == null) return { ok: false, error: "no tabId" };
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["content/injector.js"],
      });
      return { ok: true };
    }
    default:
      return { ok: false, error: `unknown message: ${message?.type}` };
  }
}

async function getSnapshots(rawUrl, opts = {}) {
  const key = normalizeUrl(rawUrl || "");
  const hit = cache.get(key);
  const fresh = hit && Date.now() - hit.fetchedAt < CACHE_TTL_MS;
  if (fresh && !opts.force) return hit;

  const result = await fetchSnapshots(rawUrl, opts);
  const entry = { ...result, fetchedAt: Date.now(), url: rawUrl };
  cache.set(key, entry);
  if (cache.size > MAX_CACHE) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
  return entry;
}

// Lightweight keepalive for long scrub sessions (optional)
chrome.alarms.onaddListener.addListener((alarm) => {
  if (alarm.name === "time-warp-keepalive") {
    // no-op: presence of listener + alarm keeps SW from idle-killing mid-session
  }
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("time-warp-keepalive", { periodInMinutes: 0.5 });
});
