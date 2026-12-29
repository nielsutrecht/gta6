## 1. Tiles

- [x] 1.1 Add `scripts/fetch-map-tiles.mjs` and the `fetch-map-tiles` script: pinned commit, levels 0 to 5 and `LICENSE-DATA` into `public/map-tiles/`, file count check per level, marker file, no work when up to date
- [x] 1.2 Add `public/map-tiles/` to `.gitignore`
- [x] 1.3 Run the script twice; confirm 7,840 tiles, a clean `git status` and no download the second time
- [x] 1.4 Run the script in `.github/workflows/deploy.yml` before the build step

## 2. Positions

- [x] 2.1 Align the old drawing with the tiles at several spread-out road crossings, and settle the conversion and its error
- [x] 2.2 Convert `map` in the 12 notes and update the comment in `src/content.config.ts`

## 3. Map page

- [x] 3.1 Put the tile layout (extent, ranges per level, game coordinates to position) in one module used by the component and the browser script
- [x] 3.2 In `AreaMap.astro`, replace the drawing with the Z1 tiles, place markers from game coordinates, and fail on missing tiles or a position outside the map
- [x] 3.3 Limit the height of the map to the window on desktop
- [x] 3.4 In `map-view.js`, load the tiles in view at the right level, keep the previous level until they are loaded, and derive the zoom limit from the frame width
- [x] 3.5 Darken the tile layers with the CSS filter from the design, without affecting markers or controls, and set a dark water background
- [x] 3.6 Add the credit with the note about the changed colours, and update the text of `src/pages/map.astro` and the alternative text for the whole state

## 4. Clean-up

- [x] 4.1 Remove `maps/leonida.svg`, `maps/leonida.json`, `scripts/trace-map.mjs` and the `trace-map` script, once 2.1 is done
- [x] 4.2 Search for remaining references to the drawing or the tracer outside the archive

## 5. Checks

- [x] 5.1 Run `pnpm build`; confirm it fails without tiles and with a position outside the map
- [x] 5.2 Restart the dev server and check every marker against its building and its note
- [x] 5.3 Pan along all edges at every level; confirm no failed requests and no visible seams, under the `/gta6` base path
- [x] 5.4 Check wheel, pinch, drag, buttons, keyboard focus and marker titles, at desktop width and at 375 px
- [x] 5.5 Check the page with scripting disabled
- [x] 5.6 Check that markers and their titles stand out on the dark map, whole and zoomed in
- [x] 5.7 After the first deploy, check the live map and the duration of the workflow
