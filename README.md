# ⏳ Time Warp

**View any website as it looked on a specific date** — scrub through a site's visual history with a time slider overlay, powered by the [Wayback Machine](https://web.archive.org) CDX API.

> Carnival YSWS bounty project. Chrome extension (Manifest V3).

![Time Warp](docs/screenshot-placeholder.png)

## Features

- 🔍 **CDX-powered history** — queries the Wayback CDX API for the current tab's URL
- 🎚️ **Scrubable timeline** — slider + mouse wheel + keyboard (←/→, Home/End, Esc)
- 🧭 **Seamless navigation** — loads the selected snapshot *in the current tab* (not a new tab)
- 🕳️ **Graceful empty state** — clear message when a URL has never been archived
- 💾 **Session cache** — snapshots cached in the service worker for 5 minutes
- 🌐 **Works on any http(s) site** — including the 20+ popular domains in `docs/compatibility.md`

## Install (unpacked)

```bash
npm run build
```

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select the `dist/` folder

## Usage

1. Visit any website
2. Click the **Time Warp** toolbar icon → **Open time slider**
3. Drag the slider (or scroll on it) to scrub through archived snapshots
4. Press **Esc** to close the overlay

## Development

```bash
npm run build   # → dist/
npm test        # unit tests (CDX parsing, URL helpers)
npm run pack    # → time-warp.zip
```

## Requirements (Carnival bounty)

| Requirement | Status |
|---|---|
| Wayback CDX API integration | ✅ `src/lib/cdx.js` |
| Scrubable timeline overlay | ✅ `src/overlay/` |
| Loads snapshots inline (not new tab) | ✅ `location.replace` in-tab |
| Empty state for unarchived URLs | ✅ `src/overlay/overlay.js` |
| Works across 20+ popular websites | ✅ see `docs/compatibility.md` |

## License

MIT
