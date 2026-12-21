# Birds | Borden House

A local, single-case reconstruction workbench for the events of 4 August 1892 in Fall River. Lizzie Borden was acquitted. This historical study makes no assignment of responsibility.

Open **Birds-Suite.html** from the release archive in a WebGL 2 browser. Install Times New Roman locally before viewing. This is the only requested font. The build does not redistribute it. Browsers may substitute a system font if unavailable. The in-app PNG command checks for the named face.

## Two-minute walkthrough

1. In Movement select Compare. The open route goes directly through the dining doorway. The closed route detours through the kitchen. At the default 1.1 m/s and 14 s, compare the areas at seven seconds. Scrub elapsed percentage or choose sample density and mean dwell.
2. Select Bridget Sullivan. Click an account window and inspect the cited source. Use Test a route to turn the reported room sequence into a synthetic movement experiment. The named routes use assumed endpoints and a separate elapsed clock. The historical slider navigates account excerpts. Its bins do not report continuous occupancy.
3. Select Sightlines. Sweep the front stair from tread 7 to 12. Inspect the centre ray and change the clearance. Switch to Ground floor and compare both door states. Drag to orbit, shift-drag to pan, scroll to zoom. Move the cut plane to reveal the furniture. The ruler uses projected floor points.
4. In Airflow compare the dining opening and change outdoor temperature, wind and window opening. Inspect the residual and the signed flows. The exterior is the second endpoint for all window paths.
5. In Acoustics use Plan and click a receiver on the floor. Change the source preset, band and background. In Mechanics inspect either discovery location. Change the synthetic impulse or import **case/fixture.csv** with a 500 N sensor limit and 1 N s reference. The integrated impulse is 1 N s. The file is a triangular test pulse.
6. Choose House & site and Explode. Wireframes mark incomplete envelopes. Export the scenario as JSON, then change a variable and restore. The JSON restores scenario inputs, excluding transient camera and ruler state and private CSV samples. CSV contains synthetic probe results. PNG captures the scene and legend without the surrounding interface.

## Reproduce

Use Node 24, Python 3 and Blender 4.3.2. The tracked case/house.json suffices for a web build.

```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run check
npm run benchmark
npm run dev
```

Set CHROME_PATH to use an installed Chromium. The portable artifact is dist/Birds.html. Build the site **before** Blender because Vite clears dist. The Blender script starts from an empty file. Run it in background mode.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/build_house.py
python tools/verify_export.py
```

The builder authors the Blender objects, exports house.glb and a reduced collision.glb, and regenerates the identical primitive manifest used for instanced rendering and simulation. The browser reads this manifest directly. Editing the .blend in isolation does not update the site. Export verification writes registration.csv and zones.json. Coordinates use metres, x from the drawing left, y from the front and z upward. glTF transforms them to x, z, −y. The origin is the front left plan corner. North remains unregistered.

Run npm run capture -- --stills for screenshots. With FFmpeg and the licensed typeface installed, npm run capture assembles a silent slideshow of the checks. Historical study sources are linked in Evidence. Older drawing-unit fixtures in src/analysis.ts and src/record.ts are isolated regression tests.

## Evidence and limits

- [De Wyz plates and Wigmore account](https://www.stephenhicks.org/wp-content/uploads/2024/07/WigmoreJH_The-Borden-Case.pdf#page=17) supply the plan relationships and account leads. [Trial survey](https://lizzieandrewborden.com/wp-content/uploads/2024/06/TrialBorden1.pdf#page=76) supplies storey heights. [Stair experiment and sofa dimensions](https://lizzieandrewborden.com/wp-content/uploads/2024/06/TrialBorden1.pdf#page=89) support local controls. The 79-inch bed and 34-inch gap describe the experiment. Its furniture arrangement at the time of discovery is unconfirmed.
- The footprint, room dimensions, stairs, wall thicknesses, roof space, cellar and site boundaries are approximations. No historic plan registration error could be measured. Smaller closets and service spaces are simplified. The 18 zones cover the ground and upper plans. Attic, yard and cellar have no interior simulation. No passage links the two halves of the upper floor. See src/evidence.ts for the editable source register and windows. The open and shut accounts are from different times.
- Movement uses orthogonal shortest paths on a 10 cm grid with conservative rectangular clearance. A sample picks a walkable waypoint uniformly, follows shortest paths via that point at the speed cap, and waits at the start and finish. Each dwell sample uses 100 time bins. Reachability is the intersection of two distance budgets. Density divides by accepted draws among 512 attempts. The model tests ground-floor routes only. It cannot supply a historical person probability or infer guilt.
- Sight uses ray-box intersections against the uncut primitives. The stair eye follows an assumed straight stair. Floor-edge rejection and sparse rays simplify visibility. Output is sampled visibility of the proxy target.
- Air uses a damped pressure solve with 12 vertical strips per aperture, Cd 0.62, fixed indoor density 1.19 kg/m³ and 24 °C. Exterior pressure uses a cosine wind coefficient and ideal gas density scaling for hydrostatic differences. Stair links are equivalent apertures. Openings, leakage and weather are assumed. ACH is gross outdoor inflow divided by box volume. This is a network estimate. It supplies no local CFD velocities or observed historical airflow.
- Acoustic maps use spreading beyond 1 m, projected ground partitions, a selected insertion loss and a fixed 20 dB allowance upstairs. The octave choices are assumed loss presets. No impulse response, calibrated hearing assessment or actual event sound levels are available.
- Test-surrogate CSV uses ms,N headers, at least two baseline samples at negative times, contact beginning at zero, and strict time order. Use calibrated force and an appropriate full-scale limit. The integration is independent of the case. No weapon identification or historical force estimate is supported.
