## Why

The site went live without any maps: the screenshots are capture input and are deliberately kept out of the repo. The floor plan is the one thing in those screenshots that the notes do not yet hold, and it is what makes entrances, loot points and alarm panels easy to find. A structured SVG per location, with annotations kept as data, puts the plan on the site and lets later skills add markers without editing drawings.

## What Changes

- Add a local trace tool that turns a floor plan screenshot into a clean, layered SVG (lot outline and floor areas as simplified polygons), in the pixel coordinates of the screenshot.
- Commit one base plan per location as `locations/<category>/<slug>.svg`, beside the note. The plan is optional: a location without one still renders.
- Add an optional `annotations` list to the note frontmatter: points on the plan with a kind, a label, an optional note and a verified or reported status.
- Show the plan on the location page between the summary table and the body, with numbered markers drawn from the annotations and a legend listing them as text. The plan follows the light and dark colour scheme.
- Convert the five existing floor plans and seed each with the annotations already visible in the screenshots or stated in the notes (entrances, safes and similar).
- Screenshots stay where they are, in the ignored `locations/<category>/img/` folders. No change to that rule.

## Capabilities

### New Capabilities
- `floorplan-tracing`: The local tool that converts a floor plan screenshot into a base SVG: its input, the structure and coordinate system of the output, and its behaviour on existing files.
- `floorplan-display`: How a location's plan and annotations appear on the site: the base plan file contract, the annotation data contract and its validation, the markers, the legend, and theming.

### Modified Capabilities
- `site-rendering`: The location page requirement changes: the page shows the floor plan, when the location has one, between the summary table and the body.

## Impact

- **New files**: `scripts/trace-floorplan.mjs`, a floor plan component in `src/components/`, and five `locations/<category>/<slug>.svg` files.
- **Changed files**: `src/content.config.ts` (optional `annotations`), `src/pages/[category]/[slug].astro`, `src/layouts/Base.astro` (plan styles), `package.json` (a `trace` script and `sharp` as a dev dependency), and the frontmatter of the five notes.
- **Dependencies**: `sharp`, already installed as a dependency of Astro, becomes a direct dev dependency. No system tools are required.
- **CI**: unchanged. Tracing runs locally only, because the screenshots do not exist on CI; the workflow builds from the committed SVGs.
- **Not affected**: the index page, the deployment workflow, the summary frontmatter.
