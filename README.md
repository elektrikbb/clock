# Orbit

A customizable 24-hour schedule clock with editable rings, a color legend, daylight forecasts and prayer times. Settings are saved in the browser.

Open the [live clock](https://elektrikbb.github.io/clock/) or download [Orbit.html](Orbit.html) for standalone use.

Prayer times default to the Moroccan Habous method through mihrab-methods. Forecast & prayer settings also offers Adhan calculation methods with standard or Hanafi Asr. They may differ from the official live timetable. SunCalc supplies solar and lunar positions and MoonCalc supplies the moon phase.

## Repository layout

- `src/` contains the HTML entry point, app logic, browser storage and styles.
- `scripts/bundle.mjs` embeds the compiled JavaScript, CSS and fonts in both standalone files.
- `tests/` contains the Playwright browser tests and IndexedDB test helper.
- `dist/` holds temporary Vite output and is ignored by Git.

## Development

Use Node.js 22 or newer. Run `npm ci` and then `npm run dev` from the repository root. Edit `src/index.html` for layout changes.

Run `npm run build` followed by `npm test` to check the generated app. The tests expect Chromium at `/usr/bin/chromium` and do not require a running dev server.

GitHub Pages serves the generated `index.html` from the root of `main`. Commit both root HTML files when the build changes them so the published site and the standalone download stay in sync.

## Whiteboard

Double-click the canvas or choose **+ Note** to write. Paste an image or use **Image** to add a picture with an optional caption. Drag a note by its top strip. Drag empty space or middle-drag to pan. Scroll to zoom around the pointer or use the zoom buttons. **Fit** frames the shaded region containing all notes.

The whiteboard is shared across schedules in the same browser profile. Notes and images are stored locally in IndexedDB.
