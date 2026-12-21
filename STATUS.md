# Release checkpoint · 21 December 2026

Local prototype complete ahead of the three-day delivery target (December 24, contingency December 25). The GitHub branch contains source and reproduction scripts. The downloadable archive adds the production build, six 1080p chapter stills, one workspace screenshot and the silent film.

## Decisions

Selected the Borden case because one drawing and two witness accounts support an explicit, reproducible comparison. Unresolved status is historical, based on the September 2026 retrospective linked in README. No police confirmation of present activity. The model uses relative dimensions. No measured historical airflow, camera matching, probability inference or trajectory recovery is represented.

## Verification log

- Node 24.24.0. npm test passed 6 tests including seven 800 × 800 raster comparisons within 0.01 percentage points.
- npm run build passed. Vite reported the single JS chunk size advisory. The self-contained file is under 1 MB.
- npm run check passed in Chromium using software WebGL. Checked 1440 × 900 and 1280 × 800 chapter frames, a 390 × 844 viewport, synchronized comparison, point dragging, camera projection round-trips, keyboard controls, tour seeking, evidence, layers, all three exports, network-disabled file loading and the 2D fallback. Phone testing was emulated.
- npm run benchmark returned 461 frames in 30.039 s (15.35 fps, 1440 × 900, linked comparison, ANGLE SwiftShader). The 30 fps target was missed. Live orbit resolution drops during slow rotations and returns to full quality at rest. No hardware GPU benchmark.
- FPS=10 npm run capture produced a 90 s H.264 film, 1920 × 1080, 900 frames. Checked six stills and decoded start, comparison and ending frames. Film rendered before the final browser performance adjustments, which exclude film mode. The shot clock and evidence are unchanged.

For a next pass, verify on a hardware GPU. Require independent room calibration before enabling real-world distances. No external site deployment or forensic sign-off.
