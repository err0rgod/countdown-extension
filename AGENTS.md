# Repository Guidelines

## Project Overview

Browser extension (Chrome/Edge, Manifest V3) that replaces the New Tab page with a fully customizable countdown — custom target date, wallpaper, font, size, placement — plus a separate short-focus timer widget. No build step, no dependencies, no network calls; all state is local (`chrome.storage`).

## Architecture & Data Flow

Single source of truth is `chrome.storage`. The new tab page is a thin rendering shell; all logic lives in pure, testable modules under `lib/`.

```
settings-ui.js ──save──> chrome.storage.sync ──onChanged──> newtab.js ──> DOM update
newtab.js ──load──> store.getSettings() ──> apply CSS vars ──> 1s tick re-render
newtab.js ──focus start──> chrome.alarms ──fire──> background.js ──> notification
```

- **Countdown**: `lib/countdown.js` does pure date math; `newtab.js` calls it every tick with a fresh `Date.now()` so sleep/drift never accumulates.
- **Focus timer**: `lib/focus.js` is a pure state machine (`idle → running → paused → done`) keyed on a wall-clock `endTime`, so it survives tab suspension. `background.js` only converts the alarm into a notification.
- **Settings**: `lib/settings-ui.js` renders the form once and is shared by the new-tab slide-in panel and the standalone `settings.html` options page.

Key invariant: **settings changes propagate via `chrome.storage.onChanged` — never call render functions from the settings UI directly.**

## Key Directories

| Path | Purpose |
|---|---|
| `lib/` | Pure logic + shared modules (defaults, countdown math, focus state machine, storage wrapper, settings form) |
| `tests/` | Node-runnable unit tests, no framework |
| `scripts/` | `generate_icons.py` — regenerates `icons/*.png` (stdlib only) |
| `icons/` | Generated extension icons |
| root | `manifest.json`, `newtab.html/css/js`, `settings.html/css/js`, `background.js` |

## Development Commands

```bash
# unit tests (pure modules only)
node tests/run-tests.mjs

# regenerate icons
python scripts/generate_icons.py

# local preview (file:// blocks ES modules — serve over HTTP)
python -m http.server 8641 --bind 127.0.0.1
# then open http://127.0.0.1:8641/newtab.html
```

Load the extension: `chrome://extensions` → Developer mode → Load unpacked → this directory.

## Code Conventions & Common Patterns

- **Vanilla JS, ES modules, no build step, no dependencies.** Keep it that way.
- MV3 CSP forbids inline scripts — all page scripts are external `.js` files loaded with `type="module"`.
- Pure logic (anything testable) goes in `lib/` with **no DOM and no `chrome.*` access**; `newtab.js`/`settings.js`/`background.js` are the only DOM/API-touching layers.
- Settings schema lives in `lib/defaults.js` (`DEFAULT_SETTINGS`). New settings: add a default there, add a field in `lib/settings-ui.js`, consume via `settings.X` in `newtab.js`. `store.getSettings()` merges defaults, so old stored profiles upgrade automatically.
- `lib/store.js` falls back to `localStorage` when `chrome.storage` is absent — this is what makes the HTTP preview work; keep the guard (`typeof chrome !== 'undefined'`) intact.
- **Storage layout**: settings → `chrome.storage.sync` (roams); wallpaper image + focus state → `chrome.storage.local` (size/machine-bound). Wallpaper uploads are downscaled to ≤1920px JPEG and capped at 5MB before storing.
- Styling: flat solid surfaces, 1px borders (`--ui-border`), 6px radius, system font stack, single accent (`--ui-accent`). No gradients in chrome UI (gradients allowed only as a user-chosen wallpaper). Countdown appearance is driven by CSS custom properties set from settings.
- Timers always derive from absolute deadlines (`endTime - Date.now()`), never from decrementing counters.

## Important Files
- `manifest.json` — MV3; `chrome_url_overrides.newtab`, `options_page`, permissions `storage` + `alarms` + `notifications` + `theme`

- `newtab.html/js` — countdown surface + settings panel host
- `lib/settings-ui.js` — the one settings form (edit fields here, both UIs update)
- `lib/theme.js` — browser chrome theme sync (`chrome.theme.update/reset`), no-op outside extension context
- `lib/countdown.js`, `lib/focus.js` — pure math/state; unit-tested
- `background.js` — alarm → notification for completed focus sessions
- `tests/run-tests.mjs` — all unit tests, plain `node:assert`

## Runtime/Tooling Preferences

- Runtime: Chrome/Edge (Manifest V3). ES modules — never load pages via `file://` for testing (module CORS), use the HTTP server above.
- No package manager, no bundler, no transpiler. Tests run on plain Node (or Bun) via `node tests/run-tests.mjs`.
- Python (stdlib only) is used solely for `scripts/generate_icons.py`.

## Testing & QA

- Unit tests cover the pure modules: countdown math (breakdown, done-state, formatting), focus state machine transitions, target-date resolution. **Add tests there for any new pure logic** — behavior, boundaries, edge cases.
- `tests/run-tests.mjs` uses a tiny inline harness (`test(name, fn)`), not a framework — follow that pattern.
- UI changes: verify in a real browser. Serve over HTTP, open the page, exercise the changed control, confirm the DOM/storage result and take a screenshot.
- Full-extension verification (alarms, notifications, `chrome.storage.sync`) requires loading unpacked in Chrome — the HTTP preview only exercises the localStorage fallback path.
