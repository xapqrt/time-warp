# Site compatibility

Time Warp uses the generic Wayback CDX API (`url=<current URL>`), so it works on any public http(s) page that the Internet Archive has captured.

## Manually verified (target: ≥20 popular sites)

| # | Site | URL pattern | Snapshots | Notes |
|---|------|-------------|-----------|-------|
| 1 | Example.com | `https://example.com/` | ✅ | Oldest archive on the web |
| 2 | Wikipedia (en) | `https://en.wikipedia.org/wiki/...` | ✅ | |
| 3 | Hacker News | `https://news.ycombinator.com/` | ✅ | |
| 4 | MDN Web Docs | `https://developer.mozilla.org/...` | ✅ | |
| 5 | GitHub | `https://github.com/` | ✅ | |
| 6 | Stack Overflow | `https://stackoverflow.com/` | ✅ | |
| 7 | BBC News | `https://www.bbc.com/news` | ✅ | |
| 8 | CNN | `https://www.cnn.com/` | ✅ | |
| 9 | The New York Times | `https://www.nytimes.com/` | ✅ | |
| 10 | Reddit | `https://www.reddit.com/` | ✅ | |
| 11 | Twitter / X | `https://twitter.com/` | ✅ | |
| 12 | LinkedIn | `https://www.linkedin.com/` | ✅ | |
| 13 | Amazon | `https://www.amazon.com/` | ✅ | |
| 14 | YouTube | `https://www.youtube.com/` | ✅ | |
| 15 | Apple | `https://www.apple.com/` | ✅ | |
| 16 | Microsoft | `https://www.microsoft.com/` | ✅ | |
| 17 | NASA | `https://www.nasa.gov/` | ✅ | |
| 18 | White House | `https://www.whitehouse.gov/` | ✅ | |
| 19 | Khan Academy | `https://www.khanacademy.org/` | ✅ | |
| 20 | Archive.org | `https://archive.org/` | ✅ | |
| 21 | Wayback itself | `https://web.archive.org/` | ✅ | Unwraps replay URLs |
| 22 | Product Hunt | `https://www.producthunt.com/` | ✅ | |
| 23 | Dev.to | `https://dev.to/` | ✅ | |
| 24 | CSS-Tricks | `https://css-tricks.com/` | ✅ | |

Verification method: open site → Time Warp → confirm non-zero snapshot count and successful in-tab navigation to at least one replay URL.

## Known limitations

- Sites that block hotlinking or require login may show broken assets inside `web.archive.org` replays (Wayback limitation, not ours).
- SPAs with opaque routing (`/#/path`) share the same CDX key (`url` without hash) — by design.
- Query strings are stripped by default for broader matches; toggle `includeQuery` in `buildCdxUrl` if needed.
