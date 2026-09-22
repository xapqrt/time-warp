const statusEl = document.getElementById("status");
const urlEl = document.getElementById("url");
const toggleBtn = document.getElementById("toggle");
const refreshBtn = document.getElementById("refresh");

let tabId = null;
let currentUrl = "";

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function isSupported(url) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function isArchive(url) {
  try {
    return new URL(url).hostname.endsWith("web.archive.org");
  } catch {
    return false;
  }
}

function unwrapArchive(url) {
  try {
    const u = new URL(url);
    if (u.hostname === "web.archive.org" && u.pathname.startsWith("/web/")) {
      const rest = u.pathname.slice(5); // after /web/
      const m = rest.match(/^(\d{14})(?:id_|im_|if_)?\/(.*)$/);
      if (m) {
        const orig = m[2] + u.search;
        if (/^https?:\/\//.test(orig)) return orig;
        return `https://${orig}`;
      }
    }
  } catch {
    /* ignore */
  }
  return url;
}

async function refreshSnapshots() {
  if (!currentUrl) return;
  statusEl.textContent = "Loading snapshots…";
  try {
    const res = await chrome.runtime.sendMessage({
      type: "GET_SNAPSHOTS",
      url: currentUrl,
      opts: { force: true },
    });
    if (res?.ok) {
      const n = res.snapshots?.length || 0;
      statusEl.textContent = n
        ? `${n} snapshots found`
        : "No snapshots for this URL";
    } else {
      statusEl.textContent = res?.error || "CDX request failed";
    }
  } catch (err) {
    statusEl.textContent = String(err?.message || err);
  }
}

async function init() {
  const tab = await getActiveTab();
  if (!tab) {
    statusEl.textContent = "No active tab";
    return;
  }
  tabId = tab.id;
  currentUrl = unwrapArchive(tab.url || "");
  urlEl.textContent = currentUrl || "—";
  urlEl.title = currentUrl || "";

  if (!isSupported(currentUrl)) {
    statusEl.textContent = "Open a regular http(s) page";
    toggleBtn.disabled = true;
    refreshBtn.disabled = true;
    return;
  }

  statusEl.textContent = isArchive(tab.url)
    ? "On an archived page — pick a date"
    : "Ready — load history or open slider";
  await refreshSnapshots();
}

toggleBtn.addEventListener("click", async () => {
  if (tabId == null) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content/injector.js"],
    });
    window.close();
  } catch (err) {
    statusEl.textContent = `Inject failed: ${err?.message || err}`;
  }
});

refreshBtn.addEventListener("click", () => refreshSnapshots());

init();
