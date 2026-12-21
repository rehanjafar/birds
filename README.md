# Birds

An interactive architectural study of the Borden House in Fall River, Massachusetts, in 1892. Orbit a two-room cutaway, inspect the supporting records, and compare the geometric effect of an open and a closed door from a shared sample position.

**Research boundary.** The [September 2026 case retrospective](https://www.aetv.com/articles/lizzie-borden) describes the murders as unsolved. Lizzie Borden was acquitted. This is a historical visual study. It makes no claim about current police activity, a person's location, or anyone's guilt.

## Run

For the packaged release, open **dist/Birds.html** directly in a recent browser. Fonts, geometry, code and notices are local. Only the user-activated archive links need a network connection. The interactive model uses WebGL 2 with an intentionally simpler Canvas 2D floor plan when WebGL is unavailable.

From source, use Node 24 and npm.

```sh
npm ci
npm run dev
```

Use the URL Vite prints. For a production build and offline file run the following.

```sh
npm test
npm run build
npm run preview
```

The single module triggers Vite's 500 kB chunk advisory. Keeping it together lets the portable build work over file URLs. No backend, account, keys or analytics.

## Explore

- **Scene** selects the door condition and layers. Drag to orbit, shift-drag or right-drag to pan, wheel or pinch to zoom. Select the compass to orient north upward. Drag the coloured point along the sampling line or adjust Viewpoint.
- **Evidence** lists eight records and explains how each is used. Select model surfaces for context. Some external material is graphic. No archival images or personal addresses are distributed.
- **Analysis** plots the two coverage curves with a shared scale. Compare locks both views. Narrow displays switch conditions in place. A and B control the active readout when both rooms are shown.
- **Guided tour** takes 90 seconds. Click a chapter, drag the playhead or press Space. Arrow keys step chapters. Use 1–3 for views, A/B for states, C for captions and R for reset. Focused buttons and sliders retain native keyboard behaviour. Reduced motion skips camera sweeps.
- **Export** saves the rendered scene with a scope note, the parameter and source register as JSON, or 121 paired sample positions as CSV. The PNG omits interface chrome. The JSON describes the analytical model and state, not a complete mesh.

## Evidence and assumptions

| Question | Basis | Interpretation |
| --- | --- | --- |
| Which rooms connect? | [Barbara De Wyz plan, PDF p. 17](https://www.stephenhicks.org/wp-content/uploads/2024/07/WigmoreJH_The-Borden-Case.pdf#page=17) | Simplified first-floor crop. Openings and the bay are approximate. Closets, circulation beyond the two rooms and details of the kitchen boundary are omitted. |
| Where is the sofa? | [Trial vol. I, pp. 114–116](https://lizzieandrewborden.com/wp-content/uploads/2024/06/TrialBorden1.pdf#page=92) | Local proportions and near alignment with the door. These measurements concern a positioned sofa. They cannot independently calibrate the house. |
| Why open and shut? | [Sullivan, PDF p. 72](https://lizzieandrewborden.com/wp-content/uploads/2011/12/Bridget-TrialL.pdf#page=72) and [Russell, p. 398](https://lizzieandrewborden.com/wp-content/uploads/2011/12/Russell-TrialL.pdf#page=21) | Different moments. Both accounts can coexist. Fully open and fully shut are model endpoints. Swing direction, hinge and exact angle are illustrative. |
| What was inferred? | [Source register](src/record.ts) | Colours, woodwork, furniture proxies, wall heights, lighting and sample positions. Sitting-room furnishings rely partly on a secondary transcription. The furniture layer can be hidden. |

The study uses a **horizontal section in relative drawing units**. East is +x, south is +z. The common wall is z = 0. Room width 4.95, depth 3.85, jambs at 0.68 and 1.64 and sample setback 1.81 are model parameters. No physical distance readout is enabled. The sweep spans x = 0.18 to 4.70. The point may intersect furniture because this is a mathematical sweep, not a walkable route.

From x = 0.73 the open aperture covers approximately **40.0%** of the modelled sitting-room rectangle. A perfectly opaque closed door gives zero by construction. For each jamb j and depth z the boundary is j + (j − x) z / setback. Clip the rectangle to both half-planes and divide polygon area by room area. The coloured region in the dining room shows the connection to the aperture and is excluded from that percentage. The chart uses linear sampling, with no probability weighting.

This calculation ignores occlusion by movable objects, eye height, jamb thickness, and indirect views. It says nothing about which state existed at an unknown instant. A calibrated survey, reliable camera geometry and independently timed observations would be needed to test more. The archive did not establish these inputs or ventilation conditions. No source-photo alignment, event probabilities, trajectories, person-location heatmaps or airflow reconstructions are claimed.

## Verify and reproduce

```sh
npx playwright install chromium
npm run check
npm run benchmark
npm run capture -- --stills
FPS=10 npm run capture
```

Run after a production build. Set CHROME_PATH to an installed browser executable if needed. Capture uses FFmpeg with libx264 on PATH. The supplied silent 1080p film uses 10 frames per second. Omit FPS for 24. The deterministic shot clock drives the tour, the film and the six chapter stills. These outputs appear under captures/. The frame rate of the exported file is independent of live browser performance.

- [Analysis](src/analysis.ts) and [tests](tests/geometry.test.mjs) implement clipping, the sweep, shot timing, an independent raster check and regression cases.
- [Geometry](src/model.ts) generates original meshes and textures. [Viewer](src/viewer.ts) manages projection, selection, wall cutaways and responsive rendering.
- [Browser checks](tools/check.mjs) exercise the production build, projection, downloads, responsive comparison, the portable HTML and fallback. [Benchmark](tools/benchmark.mjs) counts animation frames during a 30-second comparison orbit.
- See [STATUS.md](STATUS.md) for local results. Use a repository issue identifying the record and page for corrections. Avoid identifying private individuals.
