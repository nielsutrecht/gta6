## Why

The site lists banks in tables, which says nothing about where they are or how close they sit to each other. The player plans runs by area, and the game itself presents robberies on a map. A map that looks like the game's, with each location as a marker that opens its page, makes the site usable the way the game is.

## What Changes

- A map page at `/gta6/map/` showing Vice City and Vice Beach, the area that holds all eight big banks. The index links to it.
- The map is our own SVG, traced by colour from captures of the MapGenie Leonida map: water, land, parks, sand, buildings, roads and highways as separate layers in the game's palette. The captures are taken with every layer but the map picture hidden, are input only, and are never committed or published.
- Each location with a map position is drawn as a marker in the game's style (green hexagon with the bank symbol, large for big banks, smaller for small banks). A marker is a link to the location page and shows the location's title.
- A location's position is stored in its note, as `map: [x, y]` in map coordinates.
- The map can be zoomed and panned, because several banks sit close together. Without script it is a static map with working links.
- Banks that have a note are placed from MapGenie's location data, converted to map coordinates.
- Map coordinates are fixed to the first capture's scale and recorded in `maps/leonida.json`, so the map can later grow to the whole of Leonida without moving any stored position.

Placing locations by clicking the map with the pin tool is left to a follow-up change: with positions coming from data, nothing needed placing by hand.

## Capabilities

### New Capabilities
- `area-map`: the map page, how the map drawing is produced, how locations are positioned and shown on it, and how positions are set in dev mode.

### Modified Capabilities
- `site-rendering`: the index and location pages link to the map.

## Impact

- `maps/leonida.svg`: the traced map. `maps/leonida.json`: where it sits in the source map. `maps/img/`: captures, ignored by git.
- `scripts/trace-map.mjs` and a `pnpm trace-map` command: colour-based tracer.
- `src/pages/map.astro`, `src/components/AreaMap.astro`, `src/scripts/map-view.js`: the page, the map with markers, and zoom and pan.
- `src/content.config.ts`: optional `map` on a location.
- `src/pages/index.astro`, `src/pages/[category]/[slug].astro`: links to the map.
- No new dependencies.
