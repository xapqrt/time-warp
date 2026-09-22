/**
 * Content-script injector.
 * Injects the Time Warp overlay iframe into the current page (once).
 * Does not interfere with page functionality when closed.
 */

(() => {
  const FRAME_ID = "time-warp-overlay-frame";
  const HOST_ID = "time-warp-overlay-host";

  if (document.getElementById(FRAME_ID) || document.getElementById(HOST_ID)) {
    // Already present — toggle visibility instead of double-inject
    const host = document.getElementById(HOST_ID);
    if (host) {
      const hidden = host.style.display === "none";
      host.style.display = hidden ? "" : "none";
      host.setAttribute("data-tw-visible", hidden ? "1" : "0");
    }
    return;
  }

  const host = document.createElement("div");
  host.id = HOST_ID;
  host.setAttribute("data-tw-visible", "1");
  host.style.cssText = [
    "position:fixed",
    "left:0",
    "right:0",
    "bottom:0",
    "z-index:2147483646",
    "pointer-events:none",
    "font-family:system-ui,-apple-system,sans-serif",
  ].join(";");

  const frame = document.createElement("iframe");
  frame.id = FRAME_ID;
  frame.src = chrome.runtime.getURL("overlay/overlay.html");
  frame.title = "Time Warp — website history slider";
  frame.allow = "clipboard-write";
  frame.style.cssText = [
    "width:100%",
    "height:0",
    "border:0",
    "display:block",
    "pointer-events:none",
    "transition:height 180ms ease",
    "background:transparent",
  ].join(";");

  host.appendChild(frame);
  (document.documentElement || document.body).appendChild(host);

  // Expand when overlay signals ready
  window.addEventListener("message", (event) => {
    if (event.source !== frame.contentWindow) return;
    const data = event.data;
    if (data?.type === "TIME_WARP_READY") {
      frame.style.height = "140px";
      frame.style.pointerEvents = "auto";
      host.style.pointerEvents = "none";
      // Pass current page URL + title into the frame
      frame.contentWindow.postMessage(
        {
          type: "TIME_WARP_PAGE",
          url: location.href,
          title: document.title,
          href: location.href,
        },
        "*",
      );
    }
    if (data?.type === "TIME_WARP_CLOSE") {
      frame.style.height = "0";
      frame.style.pointerEvents = "none";
    }
    if (data?.type === "TIME_WARP_RESIZE" && typeof data.height === "number") {
      frame.style.height = `${Math.max(80, Math.min(400, data.height))}px`;
      frame.style.pointerEvents = "auto";
    }
  });

  // Ask overlay to boot
  frame.addEventListener("load", () => {
    frame.contentWindow?.postMessage({ type: "TIME_WARP_INIT" }, "*");
  });
})();
