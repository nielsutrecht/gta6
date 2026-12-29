## Why

The map is a drawing traced from screenshots and covers only Vice City and Vice Beach, so locations elsewhere in Leonida cannot be placed on it. gtadb.org publishes tiles of the whole state under CC BY 4.0, with more detail and in game coordinates. See [issue #2](https://github.com/nielsutrecht/gta6/issues/2).

## What Changes

- The map page shows all of Leonida, from the gtadb.org tiles at zoom levels Z0 to Z5 (at most 1 pixel per metre).
- The map is shown dark only, to match the site: the tiles are darkened in the page, as in the Night mode of gta6-map.
- The tiles are fetched from `rolux/gtadb.org` at a pinned commit, by a script that runs locally and in the deploy workflow. They are not committed.
- **BREAKING**: `map: [x, y]` in a note changes from units of our drawing to game coordinates in metres. The 12 notes that have a position are converted.
- The map page credits gtadb.org and links to the licence.
- The traced drawing, its position file and the `trace-map` script are removed.

Unchanged: marker styles, marker links, the list below the map, the zoom controls, and the map without scripting.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `area-map`: the map is made of tiles of the whole state instead of a traced drawing, positions are game coordinates, zooming loads finer tiles, the map is dark, and the source is credited.
- `site-deployment`: the build also uses map tiles from a pinned commit of another repository.

## Impact

- New: `scripts/fetch-map-tiles.mjs`, a `fetch-map-tiles` script in `package.json`, and an ignored folder `public/map-tiles/`.
- Changed: `src/components/AreaMap.astro`, `src/scripts/map-view.js`, `src/pages/map.astro`, `src/content.config.ts`, `.gitignore`, `.github/workflows/deploy.yml`, and `map` in 12 notes.
- Removed: `maps/leonida.svg`, `maps/leonida.json`, `scripts/trace-map.mjs`, the `trace-map` script.
- The deployed site grows by 7,840 files, 26 MB. A reader downloads only the tiles in view.
- The deploy depends on GitHub serving the pinned commit of `rolux/gtadb.org`.
- No new package dependencies.
