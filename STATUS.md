# Technical checkpoint

21 December 2026. The workbench supersedes the two-room viewer. It runs locally, including from a self-contained HTML file. The source archive includes the Blender scene and GLB exports. The branch carries the generator and geometry manifest.

## Verified

- Blender 4.3.2 generated the scene. All 687 GLB element transforms agree with the source within 0.001 mm. This checks serialization precision only.
- Node 24, 13 passing tests. Checks cover room and portal integrity, zero wind equilibrium, 36 weather combinations, pressure balance, vertical strip refinement, route detours, grid sensitivity, deterministic density, two sightline studies, acoustic spreading and baseline-corrected impulse.
- TypeScript and Vite production build passed with a single-bundle size advisory. Offline Chromium 143 exercised both floor studies, a person-linked sample heatmap, paired door states, the CSV fixture, JSON download and restore, CSV download, the exploded site, and 390 × 844 layout.
- Default model routes measure 5.2 m open versus 12.6 m closed. The initial dining eye sees 29 of 55 samples versus zero. These values are conditional on the supplied schematic.
- Paired orbit measured 11.1 frames/s over six seconds using SwiftShader at 1440 × 900. A hardware GPU was unavailable. Times New Roman was absent on the test host. The CSS requests only that face and PNG export requires it. Native font rendering and PNG export remain unverified.

## Open limitations

The site is a single-case demonstrator. No original horizontal registration, detailed cellar or attic survey, historical airflow readings, verified hourly weather, validated room CFD, measured acoustic transfer functions or calibrated impact data were available. Computation is local on the main thread. Scenarios share geometry with fixed ranges and do not infer independent evidence likelihoods. Source selection and windows need historical review. See README for model assumptions.
