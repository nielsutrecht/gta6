## Context

The site renders five location notes and has no images. Each location has a floor plan crop in the ignored folder `locations/<category>/img/<slug>-floorplan.jpg`, between 496 and 1371 px wide. The crops are screenshots of the in-game map: flat colour, north up.

The crops do not share one colour scheme: three are green-tinted, Fleeca is pale grey-green and Richardson is plain grey with no lot. What they share is three brightness bands:

| Band | Brightness (0 to 255) | What it is |
| --- | --- | --- |
| Floor | about 140 to 200 | walkable interior; interior walls show as gaps between floor areas |
| Lot | about 80 to 125 | the plot around and under the building |
| Background | below about 55 | streets, neighbouring blocks, map UI |

Small things sit on top of the plan: door icons, the store icon, the player arrow, the cursor ring, and slightly darker furniture shapes inside rooms. In the Lombank crop part of the lot is a translucent overlay with a gradient, and the top edge of the lot is cut off by the menu bar. The Payday Loans crop has the store icon overlapping the east wall.

No image tooling is installed on the machine (no Python imaging libraries, ImageMagick, potrace or vtracer). `sharp` is present in `node_modules` as a dependency of Astro.

Decisions already made with the owner: screenshots never enter the repo; plans are SVG and easy to annotate; annotations are data, not drawings, because later skills will write them; the site is the reading surface.

## Goals / Non-Goals

**Goals:**
- A base plan per location that is accurate to the screenshot, small, and made of a handful of named polygons.
- Annotations that can be written by looking at the screenshot: a coordinate in the screenshot is a coordinate on the plan.
- Plans and markers visible on the location page, readable in light and dark, with every marker also available as text.
- A repeatable conversion: one command per screenshot, no system installs.

**Non-Goals:**
- Route lines, areas or any annotation that is not a single point. The data shape leaves room for them; they are a later change.
- Furniture and other interior detail.
- Detecting icons in the screenshot and turning them into annotations automatically.
- Interactive plans (hover, zoom, click to jump to a section).
- Skills or workflows for adding a location.
- Moving the screenshots to an `inbox/` folder.
- Running the trace on CI.

## Decisions

### Trace with a small Node script built on sharp
`scripts/trace-floorplan.mjs` reads a crop with `sharp`, classifies every pixel as floor, lot or other by nearest reference colour, cleans the masks, traces their outlines, simplifies them and writes the SVG. It is run as `pnpm trace <screenshot> <output.svg>`.

Pipeline:
1. **Classify** each pixel by brightness into floor, lot or background, using three thresholds. Brightness, not hue, because the map colours differ per crop. The floor band has an upper limit so white icons and bright edge lines are not floor. The lot mask includes the floor mask, so the lot is one solid shape under the building.
2. **Clean**: remove thin lines with a one pixel opening, drop regions below the minimum size, and fill holes in the floor that are map icons. A hole counts as an icon when most of its pixels are not lot-coloured; lot-coloured holes are wall stubs and pillars and are kept.
3. **Trace** the boundary of each remaining region, including real holes such as courtyards.
4. **Simplify** each boundary with Douglas-Peucker at a tolerance of about 1.5 px, so straight walls become two points.
5. **Emit** the SVG.

- *Alternative: a general tracer (vtracer, potrace, imagetracerjs).* Rejected: they output many colour layers with icons and gradients baked in and no meaningful grouping, which is the opposite of easy to annotate.
- *Alternative: redraw by eye from the image.* Rejected as the main route: coordinates read off an image are approximate, and the shapes here have many short wall segments. It remains the fallback for a crop the tool cannot handle.
- *Alternative: Python with OpenCV.* Rejected: it needs a second toolchain and installs; sharp is already here and the contour and simplification code is small.
- The brightness thresholds, minimum region size and simplification tolerance are options with defaults. The defaults traced all five crops.
- Icons that sit on a wall cannot be removed automatically. Two repeatable options handle them: `--paint floor|lot|none:x0,y0,x1,y1` overrides a box of the screenshot before tracing, for an icon inside a room, and `--straighten x0,y0,x1,y1` drops the outline points inside a box, for an icon on a diagonal wall. This replaces hand-editing path data: the correction is part of the command.
- The command is written into the plan as a `<desc>` element, so a plan can be traced again the same way.
- A companion script, `scripts/compare-floorplan.mjs`, draws a plan's outlines over its screenshot to check a trace.

### Base plan format
```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1371 821" class="floorplan">
  <title>Floor plan</title>
  <desc>Traced with: pnpm trace …</desc>
  <g class="lot"><path d="…"/></g>
  <g class="floor"><path d="…"/></g>
</svg>
```
- The `viewBox` is the pixel size of the source crop and all coordinates are source pixels, rounded to whole numbers. This is what lets an annotation be placed by reading a position off the screenshot.
- Two groups, `lot` and `floor`, each holding one `path` per region. Outer outlines run clockwise and holes anticlockwise, so holes show with the default fill rule and no attribute is needed. Interior walls are the gaps between floor regions, showing the lot colour through.
- Classes only, no colours, strokes or inline styles. The site's stylesheet decides how a plan looks, including in dark mode. The file also opens in a browser or Inkscape as plain black shapes, which is acceptable for a source file.
- North is up, as in the game map. The site draws a small north arrow; the file does not contain one.

### Plans live beside the note and are committed
`locations/<category>/<slug>.svg`. The collection glob `*/*.md` does not see them. They are generated once, may be hand-corrected afterwards, and are committed. The trace tool refuses to overwrite an existing file unless `--force` is given, so a hand-corrected plan is not lost by accident.
- *Alternative: generate at build time.* Not possible: the screenshots are not in the repo.
- *Alternative: store plans under `src/` or `public/`.* Rejected: a location is its folder entry in `locations/`; keeping note and plan together is what a later add-location skill will expect.

### Annotations in the note frontmatter
```yaml
annotations:
  - at: [760, 695]
    kind: entrance
    label: Back door
    note: Snap gun needed
    status: verified
```
- `at`: `[x, y]` in plan coordinates. Required.
- `kind`: one of `entrance`, `loot`, `security`, `info`. Required. It sets the marker colour.
- `label`: short text. Required.
- `note`: longer text. Optional.
- `status`: `verified` or `reported`. Required, matching the convention used throughout the notes.

The list is optional and validated by the collection schema. Markers are numbered in list order.
- *Alternative: a separate `<slug>.annotations.yaml`.* Rejected: it needs a second loader and a second file per location for a short list, and a skill then has two files to keep in step. Frontmatter is already validated at build time.
- *Alternative: an `<g id="annotations">` layer in the SVG.* Rejected with the owner: annotations as data give readable diffs and are easy for skills to write.
- A build check fails when a note has annotations but no plan file, or an annotation lies outside the plan's `viewBox`.
- Later shapes (a route as a list of points) can be added as further kinds with a `path` instead of `at` without breaking this format.

### Rendering: inline SVG from a component
A `FloorPlan.astro` component loads the plan with `import.meta.glob('/locations/*/*.svg', { query: '?raw' })`, takes its `viewBox` and shape groups, and emits a frame containing one inline `<svg>` with the base groups, a north indicator, and one numbered marker per annotation. Markers are HTML elements positioned over the plan by percentage (`x / width`, `y / height`), not SVG shapes. Below it, an ordered list repeats each annotation as text: number, label, note and status.
- Inline, not `<img>`, so the stylesheet can colour the plan and it follows the colour scheme.
- Because markers are positioned by percentage and sized in `rem`, they are the same size on every plan and stay readable on a phone, where markers scaled with the drawing would shrink to a few pixels.
- The frame takes the content width and the plan's aspect ratio, capped at 30rem tall, so a tall plan (Payday Loans, 496 by 730) gets narrower instead of filling the screen. A very wide plan (Richardson, 1350 by 441) simply renders shorter.
- The legend list is the accessible form of the markers, which are hidden from assistive technology; the `<svg>` gets `role="img"` and a label naming the location.
- The location page places the component between the summary table and the body. With no plan file, nothing is rendered.

### Seed annotations by hand for the five locations
After tracing, each note gets annotations for what the screenshots and the note already establish: the door icons on the map, the store icon position where the note describes it, and safes or alarm panels whose position the note states. Positions are read from the screenshot. Anything the note only describes loosely is left out, not guessed.

## Risks / Trade-offs

- [The lot overlay in some crops is translucent with a gradient, so the lot mask may come out ragged] → Tune the tolerance per crop; the lot is context, so a hand-tidied or simplified lot outline is acceptable. The floor areas are what matter.
- [Icons that overlap a wall (Payday Loans store icon, door icons on the outline) distort the outline locally] → Hole filling handles icons inside a region; for icons on an edge, correct the few affected points by hand in the SVG and record that in the note.
- [Thin interior walls may vanish or rooms may merge at a low zoom level] → Check each trace against its screenshot before committing; lower the simplification tolerance or fix by hand.
- [A screenshot cut off by the menu bar gives a plan with a false straight edge] → Already noted in the Lombank note; keep that sentence.
- [Hand-corrected SVGs can no longer be regenerated] → Accepted; the `--force` guard prevents accidental loss and git keeps history.
- [Annotation coordinates are tied to one crop; re-tracing from a new screenshot invalidates them] → Accepted for now; a new crop means re-placing a handful of points.
- [The approach as a whole may not give usable plans] → The first task group is a spike on Lombank with an explicit stop: if the result is not clearly usable, pause and revisit this design before building the rest.

## Migration Plan

1. Spike the trace on Lombank and review the result against the screenshot.
2. Build the display component and the annotation schema; view Lombank on the local site.
3. Trace the other four, correct by hand where needed, seed annotations.
4. Commit and push; the existing workflow deploys.

Rollback: remove the component from the location page. The SVG files and annotations are inert without it.

## Open Questions

- Plans keep the full crop as their `viewBox`, so a crop with wide margins (Fleeca) renders small. A `viewBox` trimmed to the lot would fix that without changing coordinates; left for a follow-up.

- Marker appearance (numbers in circles, colour per kind) is a first proposal to be judged on the live page.
