# Display Placer (with Brightness Support) — Raycast Extension

A fork of the [Display Placer](https://www.raycast.com/eluce2/displayplacer) Raycast extension that saves and restores **per-display brightness** alongside macOS display arrangements, mirror modes, resolutions, and positions.

## Features

- **Layout + Brightness Presets**: Captures `displayplacer` layout together with brightness (`0–100%`) for every connected display via [BetterDisplay](https://github.com/waydabber/BetterDisplay).
- **True Built-in Screen Off (`0%`)**: When a preset sets `Built-in Display` to `0%` (for example, when mirroring your MacBook to an external monitor), both combined brightness and `hardwareBrightness` are zeroed so the Liquid Retina XDR backlight turns completely off.
- **Edit & Quick-Update**:
  - View a per-display brightness summary right in the **Switch Display Preset** list.
  - Edit individual display brightness percentages (`0–100%`) in the **New / Edit Display Preset** form.
  - Press `⌘U` (**Update from Current Displays & Brightness**) to re-capture your live layout and brightness into an existing preset.
- **Quick-Load Commands**: **Load Display Preset #1–#5** apply both layout and saved brightness.
- **Graceful Fallback**: Skips disconnected monitors without failing the preset switch.

## Requirements

- macOS
- [Raycast](https://www.raycast.com/)
- [`displayplacer`](https://github.com/jakehilborn/displayplacer) (`brew install displayplacer`)
- [BetterDisplay](https://github.com/waydabber/BetterDisplay) running in the background (free version is sufficient)

## Installation (Local Extension)

```bash
git clone https://github.com/henrynvn09/displayplacer-raycast.git
cd displayplacer-raycast
npm install
npm run build
```

Then in Raycast:
1. Run **Import Extension** and select the cloned `displayplacer-raycast` folder (or run `npm run dev` once to register it).
2. *(Optional)* Disable or uninstall the original Store version of **Display Placer** in Raycast Settings → Extensions to avoid duplicate commands.

## Credits

Forked from the MIT-licensed [Display Placer Raycast extension](https://www.raycast.com/eluce2/displayplacer) by `eluce2` and `LBBO`.
