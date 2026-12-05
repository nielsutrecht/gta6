## Why

The floor plans went live with markers for whatever the map happened to show: bank and store icons, and "feature markers" whose meaning was unconfirmed. The owner has since clarified what matters. The white feature icon is an ATM inside the building; the green one is a towable ATM outside and is not wanted; bank and store icons are not wanted. What is wanted is doors, with a record of how each one opens, because that decides the route.

## What Changes

- Add an `atm` kind for ATMs inside a building.
- Add a `door` kind with a required `access` state: `open`, `snapgun`, `charge` or `unknown`. It covers outer doors and doors inside the building. The door marker's colour shows the access state. **BREAKING**: `door` replaces the `entrance` kind.
- Add a `candidate` kind for something on the map that may be a door but is not confirmed. Candidates are numbered like every marker and drawn differently, so they can be checked off in game and then turned into a door or removed.
- Teach the trace tool to detect two things in a screenshot and print them as ready-to-paste annotations: white ATM icons, and light blocks that straddle an outer wall (door candidates). Green ATM icons are ignored.
- Update the five notes: remove bank icon, store icon and outside ATM markers; relabel inside ATMs; turn Richardson's two entrances into doors; add the detected light blocks as candidates.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `floorplan-display`: the annotation kinds change (`atm`, `door` with `access`, `candidate`; `entrance` removed), markers and legend show the access state, and the rule for what the existing locations are annotated with changes.
- `floorplan-tracing`: the trace command gains feature detection (inside ATMs and door candidates), reported as suggested annotations.

## Impact

- **Changed files**: `scripts/trace-floorplan.mjs` (detection and a features-only mode), `src/content.config.ts` (annotation schema), `src/components/FloorPlan.astro` and `src/layouts/Base.astro` (markers, legend, colours), and the frontmatter of all five notes.
- **Data**: existing `entrance` annotations (two, both in the Richardson note) are migrated to `door`. Eight `info` annotations are removed or relabelled.
- **Not affected**: the base plan SVGs, the deployment workflow, the index page.
- **No new dependencies.**
