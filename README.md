# Countdown — New Tab

A Chrome/Edge extension that replaces your New Tab page with a customizable countdown (to any date) plus a separate focus-timer widget. No accounts, no network calls, everything stored locally.

## Features

- Countdown to any date (defaults to next New Year) with optional label
- Customizable wallpaper (solid color / gradient / uploaded image), font, size, placement
- Optional "Sync browser theme" — recolors the browser toolbar to match your wallpaper
- Focus timer (pomodoro-style) with start / pause / reset, survives tab close via notification
- Settings panel slides in on the New Tab page; also available via `chrome://extensions` options

## Install from source

1. Clone this repo.
2. Open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**.
3. Click **Load unpacked**, select this folder.

## Development

```bash
# run unit tests
node tests/run-tests.mjs

# regenerate icons (Python stdlib only)
python scripts/generate_icons.py

# local preview (ES modules need HTTP, not file://)
python -m http.server 8641 --bind 127.0.0.1
# then open http://127.0.0.1:8641/newtab.html
```

No build step, no bundler, no runtime dependencies.

## Release

Publishing is automated via GitHub Actions. Push a tag:

```bash
git tag v1.0.0
git push origin v1.0.0
```

The workflow packs `dist/countdown-extension-<version>.zip` and uploads it to the Chrome Web Store via the CWS API.

### Required secrets (repo → Settings → Secrets and variables → Actions)

| Secret | Where to get it |
|---|---|
| `CHROME_CLIENT_ID` | Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (type: Chrome Extension, or Web with `https://www.googleapis.com/auth/chromewebstore` scope) |
| `CHROME_CLIENT_SECRET` | Same OAuth client |
| `CHROME_REFRESH_TOKEN` | One-time OAuth consent flow granting `chromewebstore` scope; see [Chrome Web Store API docs](https://developer.chrome.com/docs/webstore/using-webstore-api) |

First release requires manually creating the extension item in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) and uploading one ZIP so the store assigns an item ID; subsequent `v*` tags auto-publish updates.
