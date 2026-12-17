const SW_TIMEOUT_MS = 4000;
// Generation counter: only the newest loadFor may write shared overlay state
let loadSeq = 0;
/**
 * Time Warp overlay controller.
 * Runs inside a sandboxed iframe injected by content/injector.js.
 * Talks to the parent page via postMessage and to the extension via chrome.runtime.
 */

import {
  fetchSnapshots,
  timestampToDate,
  archiveReplayUrl,
} from "../lib/cdx.js";

const els = {
  root: document.getElementById("root"),
  date: document.getElementById("tw-date"),
  count: document.getElementById("tw-count"),
  slider: document.getElementById("tw-slider"),
  ticks: document.getElementById("tw-ticks"),
  prev: document.getElementById("tw-prev"),
  next: document.getElementById("tw-next"),
  open: document.getElementById("tw-open"),
  close: document.getElementById("tw-close"),
  loading: document.getElementById("tw-loading"),
  empty: document.getElementById("tw-empty"),
  error: document.getElementById("tw-error"),
};

/** @type {Array<{timestamp: string, original: string}>} */
let snapshots = [];
let index = 0;
let pageUrl = "";
let pageTitle = "";
let lastNavAt = 0;
let scrubTimer = 0;
const NAV_DEBOUNCE_MS = 280;

function setLoading(on) {
  els.loading.hidden = !on;
  if (on) {
    els.empty.hidden = true;
    els.error.hidden = true;
    els.error.textContent = "";
  }
}

function setEmpty(on) {
  els.empty.hidden = !on;
  if (on) {
    els.error.hidden = true;
    els.error.textContent = "";
  }
}

function setError(msg) {
  if (!msg) {
    els.error.hidden = true;
    els.error.textContent = "";
    return;
  }
  els.error.hidden = false;
  els.error.textContent = msg;
  els.empty.hidden = true;
}

function formatDate(d) {
  if (!d) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatWhen(d) {
  if (!d) return "";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderTicks() {
  if (snapshots.length < 2) {
    els.ticks.innerHTML = "";
    return;
  }
  const frag = document.createDocumentFragment();
  // Cap tick DOM nodes for very large histories
  const maxTicks = 40;
  const step = Math.max(1, Math.ceil(snapshots.length / maxTicks));
  for (let i = 0; i < snapshots.length; i += step) {
    const t = document.createElement("span");
    t.className = "tw-tick" + (i === index ? " is-active" : "");
    t.style.left = `${(i / Math.max(1, snapshots.length - 1)) * 100}%`;
    frag.appendChild(t);
  }
  // always mark current
  if (step > 1) {
    const t = document.createElement("span");
    t.className = "tw-tick is-active";
    t.style.left = `${(index / Math.max(1, snapshots.length - 1)) * 100}%`;
    frag.appendChild(t);
  }
  els.ticks.replaceChildren(frag);
}

function render() {
  const snap = snapshots[index];
  if (snap) {
    const d = timestampToDate(snap.timestamp);
    els.date.textContent = formatWhen(d) || snap.timestamp;
    els.count.textContent = `${index + 1} / ${snapshots.length} snapshots`;
    els.open.href = archiveReplayUrl(snap.timestamp, snap.original || pageUrl);
    els.open.hidden = false;
  } else {
    els.date.textContent = "—";
    els.count.textContent = "";
    els.open.href = "#";
    els.open.hidden = true;
  }
  els.prev.disabled = index <= 0;
  els.next.disabled = index >= snapshots.length - 1;
  els.slider.max = String(Math.max(0, snapshots.length - 1));
  els.slider.value = String(index);
  renderTicks();
}

function parentPost(msg) {
  try {
    window.parent.postMessage(msg, "*");
  } catch {
    /* ignore */
  }
}

async function loadFor(url) {
  if (!url || url.startsWith("chrome://") || url.startsWith("about:") || url.startsWith("chrome-extension://")) {
    setEmpty(true);
    setLoading(false);
    return;
  }

  const seq = ++loadSeq;
  pageUrl = url;
  setLoading(true);
  setEmpty(false);
  setError("");

  let result;
  try {
    // Prefer extension background (caches + has host perms); fall back to in-page fetch
    if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
      // Background can hang (e.g. headless/service-worker cold start): race a
      // timeout and fall back to the in-page fetch so the panel never stalls.
      result = await Promise.race([
        chrome.runtime.sendMessage({ type: "GET_SNAPSHOTS", url, opts: {} }),
        new Promise((_, rej) =>
          setTimeout(() => rej(new Error("background timeout")), SW_TIMEOUT_MS),
        ),
      ]).catch(() => fetchSnapshots(url));
    } else {
      result = await fetchSnapshots(url);
    }
  } catch (err) {
    if (seq !== loadSeq) return;
    setError(`Failed to reach the Wayback Machine: ${err?.message || err}`);
    setLoading(false);
    return;
  }

  if (seq !== loadSeq) return; // a newer loadFor took over
  setLoading(false);

  if (!result?.ok) {
    setError(result?.error || "Unknown CDX error");
    return;
  }

  snapshots = result.snapshots || [];
  if (!snapshots.length) {
    setEmpty(true);
    render();
    return;
  }

  // Default to the newest snapshot (rightmost = "now")
  index = snapshots.length - 1;
  render();
  navigateToCurrent(true);
}

function navigateToCurrent(force = false) {
  const snap = snapshots[index];
  if (!snap || !pageUrl) return;
  const now = Date.now();
  if (!force && now - lastNavAt < NAV_DEBOUNCE_MS) {
    clearTimeout(scrubTimer);
    scrubTimer = window.setTimeout(
      () => navigateToCurrent(true),
      NAV_DEBOUNCE_MS,
    );
    return;
  }
  lastNavAt = now;

  const target = archiveReplayUrl(snap.timestamp, snap.original || pageUrl);
  // Seamless: replace top frame location (same tab, not a new tab)
  if (window.top === window) {
    location.replace(target);
  } else {
    parentPost({ type: "TIME_WARP_NAVIGATE", url: target, timestamp: snap.timestamp });
    // Parent page will set location; as fallback also try via parent
    try {
      if (window.parent && window.parent !== window) {
        window.parent.location.replace(target);
      }
    } catch {
      /* cross-origin — parent handles TIME_WARP_NAVIGATE */
    }
  }
}

function step(delta) {
  const next = Math.max(0, Math.min(snapshots.length - 1, index + delta));
  if (next === index) return;
  index = next;
  render();
  navigateToCurrent();
}

// Events
els.slider.addEventListener("input", () => {
  index = Number(els.slider.value) || 0;
  render();
  navigateToCurrent();
});

// Open must reflect the CURRENT slider position, not a stale render
els.open.addEventListener("click", () => {
  const i = Math.max(0, Math.min(snapshots.length - 1, Number(els.slider.value) || 0));
  const s = snapshots[i];
  if (s) els.open.href = archiveReplayUrl(s.timestamp, s.original || pageUrl);
});

els.prev.addEventListener("click", () => step(-1));
els.next.addEventListener("click", () => step(1));

els.close.addEventListener("click", () => {
  parentPost({ type: "TIME_WARP_CLOSE" });
  els.root.hidden = true;
});

// Wheel scrubbing on slider wrap
document.querySelector(".tw-slider-wrap")?.addEventListener(
  "wheel",
  (e) => {
    if (!snapshots.length) return;
    e.preventDefault();
    const dir = e.deltaY > 0 || e.deltaX > 0 ? 1 : -1;
    step(dir);
  },
  { passive: false },
);

// Keyboard
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    parentPost({ type: "TIME_WARP_CLOSE" });
    els.root.hidden = true;
  } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
    e.preventDefault();
    step(-1);
  } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
    e.preventDefault();
    step(1);
  } else if (e.key === "Home") {
    index = 0;
    render();
    navigateToCurrent();
  } else if (e.key === "End") {
    index = Math.max(0, snapshots.length - 1);
    render();
    navigateToCurrent();
  }
});

// Messages from parent injector
window.addEventListener("message", async (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;

  if (data.type === "TIME_WARP_INIT") {
    // Ask parent for page URL
    parentPost({ type: "TIME_WARP_REQUEST_PAGE" });
    els.root.hidden = false;
    els.root.classList.add("is-ready");
    parentPost({ type: "TIME_WARP_READY" });
  }

  if (data.type === "TIME_WARP_PAGE") {
    const url = data.url || data.href || "";
    const title = data.title || "";
    if (url && url !== pageUrl) {
      pageUrl = url;
      pageTitle = title;
      // If already inside an archive replay, unwrap to original for CDX
      const unwrapped = unwrapArchiveUrl(url);
      await loadFor(unwrapped);
    }
    els.root.hidden = false;
    els.root.classList.add("is-ready");
    parentPost({ type: "TIME_WARP_READY" });
  }

  if (data.type === "TIME_WARP_REFRESH") {
    await loadFor(unwrapArchiveUrl(pageUrl || data.url || ""));
  }
});

/** If we're on web.archive.org/web/TS/original, return the original URL. */
function unwrapArchiveUrl(url) {
  try {
    const u = new URL(url);
    if (u.hostname === "web.archive.org" && u.pathname.startsWith("/web/")) {
      const rest = u.pathname.slice("/web/".length);
      const m = rest.match(/^(\d{14})(?:id_|im_|if_|oe_|js_|cs_)?\/(.*)$/);
      if (m) {
        const orig = m[2] + u.search + u.hash;
        if (/^https?:\/\//.test(orig)) return orig;
        return `https://${orig}`;
      }
      // no specific capture — use * / + original path unknown
      if (u.searchParams.get("url")) return u.searchParams.get("url");
    }
  } catch {
    /* ignore */
  }
  return url;
}

// Boot: signal ready and request page context
els.root.hidden = false;
parentPost({ type: "TIME_WARP_READY" });
parentPost({ type: "TIME_WARP_REQUEST_PAGE" });
