## 1. Spike: trace Lombank

- [x] 1.1 Add `sharp` as a dev dependency and a `trace` script in `package.json`
- [x] 1.2 Write `scripts/trace-floorplan.mjs`: read the crop, classify pixels into floor, lot and background by brightness, with the lot mask including the floor
- [x] 1.3 Add mask cleaning: fill holes and drop specks below the minimum region size
- [x] 1.4 Add boundary tracing (outer boundaries and real holes) and Douglas-Peucker simplification
- [x] 1.5 Emit the SVG in the base plan format: `viewBox` in source pixels, groups `lot` and `floor`, classes only
- [x] 1.6 Trace the Lombank crop and compare the result with the screenshot (render both and look): rooms, interior walls and the outline must match, with no icon holes
- [x] 1.7 Stop point: if the Lombank plan is not clearly usable after tuning, pause and revisit the design with the owner before continuing

## 2. Trace tool behaviour

- [x] 2.1 Add options for the brightness thresholds, minimum region size and simplification tolerance, with defaults
- [x] 2.2 Refuse to overwrite an existing output without `--force`; fail with a clear error on a missing input
- [x] 2.3 Report the number of lot and floor regions and the output size
- [x] 2.4 Add `--paint` and `--straighten` for icons on walls, record the command in the plan's `<desc>`, and add `scripts/compare-floorplan.mjs`

## 3. Annotation data

- [x] 3.1 Extend the collection schema in `src/content.config.ts` with the optional `annotations` list (`at`, `kind`, `label`, optional `note`, `status`)
- [x] 3.2 Add the build checks: annotations without a plan file, and positions outside the plan's `viewBox`, fail the build naming the note

## 4. Display

- [x] 4.1 Add `src/components/FloorPlan.astro`: load the plan beside the note as raw SVG, emit an inline `<svg>` with the base groups, a north indicator and numbered markers positioned over the plan by percentage
- [x] 4.2 Add the legend list below the plan: number, label, note, kind and status per annotation
- [x] 4.3 Add plan styles to the stylesheet: lot, floor and marker colours per kind for light and dark, responsive width
- [x] 4.4 Place the component on the location page between the summary table and the body; render nothing when there is no plan

## 5. Convert the five locations

- [x] 5.1 Commit the Lombank plan and add its annotations (door icons, safe and other positions the note establishes)
- [x] 5.2 Trace Fleeca Ocean Beach, check against the screenshot, add annotations
- [x] 5.3 Trace ShoreFront Rockridge, check against the screenshot, add annotations
- [x] 5.4 Trace Richardson Jewelry, check against the screenshot, add annotations
- [x] 5.5 Trace Payday Loans Southside, straighten the east wall where the store icon overlaps it, add annotations
- [x] 5.6 For any plan corrected with `--paint` or `--straighten`, say so in the note's Layout section

## 6. Verification

- [x] 6.1 `pnpm build` succeeds; every location page contains an inline plan with at least one marker and a matching legend
- [x] 6.2 Each plan file is under 20 kB and has no `fill`, `stroke`, `style`, `<image>` or `<text>`
- [x] 6.3 Preview: check every plan against its screenshot, and one page at 375 px width and in dark mode
- [x] 6.4 Negative checks: an unknown `kind`, an annotation outside the `viewBox`, and annotations on a note without a plan each fail the build naming the note
- [x] 6.5 `git status` still shows no file from an `img/` folder; `dist/` contains no `.jpg`

## 7. Ship

- [x] 7.1 Commit and push to `main`
- [x] 7.2 Watch the workflow run to success and check one plan on the live site
