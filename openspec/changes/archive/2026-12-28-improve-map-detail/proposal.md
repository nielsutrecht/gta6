## Why

The first map trace looks rough: outlines follow pixel edges and are then cut into angular polygons, buildings melt into blobs, and thin roads break up. The map should read like the game's map when zoomed in, not only at a glance.

## What Changes

- Captures at twice the resolution: two capture pixels per map unit, so the same area is 6168 by 4468 pixels. Map units, the viewBox and every stored position stay the same.
- The tracer draws smooth outlines: each class is contoured at sub-pixel precision, gentle bends become curves and sharp corners stay sharp.
- More tones: light and dark buildings, and light and dark parks, as in the game.
- The map drawing is served as its own file and no longer inlined in the page, because the more detailed drawing is several times larger.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `area-map`: the drawing's detail, tones and how it is delivered.

## Impact

- `scripts/trace-map.mjs`: capture scale option, sub-pixel contouring, curve output, extra classes.
- `maps/leonida.svg`: regenerated, larger. `maps/leonida.json`: records the capture scale.
- `src/components/AreaMap.astro`: the drawing as an image file under the markers.
- `maps/img/`: new captures, still ignored by git.
- No new dependencies. No change to positions or notes.
