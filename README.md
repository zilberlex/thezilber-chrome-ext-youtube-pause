# YouTube Pause Timer

A Chrome extension that pauses the current YouTube video after a delay you choose.

## Install locally

1. Run `pnpm install`.
2. Open `chrome://extensions` in Chrome or Chromium.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose this repository directory.
5. Open a YouTube video and select the extension toolbar icon.

The extension opens a timer dialog on YouTube. Your most recently used delay is remembered. The suggested keyboard shortcut is `Ctrl+Shift+P`.

## Development

Run the JavaScript syntax checks with:

```sh
pnpm check
```

Install Playwright's Chromium browser once, then run the visual regression test with:

```sh
pnpm exec playwright install chromium
pnpm test:visual
```

After an intentional visual change, update the committed screenshot baseline with `pnpm test:visual:update`.

Use the extension's **Options** page to customize the timer overlay CSS.

## Package

Create a Chrome Web Store upload ZIP with:

```sh
pnpm package
```

The command writes `dist/youtube-pause-timer-<version>.zip` with only the extension runtime files.

See [PUBLISHING.md](PUBLISHING.md) for the Chrome Web Store submission checklist and dashboard copy.

## Project files

- `manifest.json`: Chrome Manifest V3 extension configuration.
- `service-worker.js`: Opens the timer for the active YouTube tab.
- `overlay.js`, `overlay-base.css`, `overlay.css`: Timer UI and styling injected into YouTube.
- `options.html`, `options.js`, `options.css`: Overlay-theme editor.
