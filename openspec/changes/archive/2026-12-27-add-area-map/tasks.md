## 1. Captures and tracer

- [x] 1.1 Decide the source with the player (MapGenie) and collect picture-only captures at one zoom into `maps/img/`
- [x] 1.2 Add `maps/img/` and `maps/*.pins.json` to `.gitignore`
- [x] 1.3 Stitch the captures into one image and record its scale and origin in `maps/leonida.json`
- [x] 1.4 Write `scripts/trace-map.mjs`: classify pixels by reference colour, clean, vectorise per class, simplify, write `maps/leonida.svg`; add `pnpm trace-map`
- [x] 1.5 Remove labels and outlines: not needed, the captures are taken with every layer but the map picture hidden
- [x] 1.6 Compare the trace with the capture by overlay and check the file size

## 2. Positions

- [x] 2.1 Add optional `map: [x, y]` to the location schema
- [x] 2.2 Place the banks that have notes from the MapGenie location data, converted with `maps/leonida.json`

## 3. Map page

- [x] 3.1 `src/components/AreaMap.astro`: the SVG with markers as links, big and small bank markers in the game's style
- [x] 3.2 `src/pages/map.astro`: the map, the list of placed locations, breadcrumb
- [x] 3.3 Link to the map from the index
- [x] 3.4 `src/scripts/map-view.js`: wheel and pinch zoom, drag to pan, plus/minus buttons
- [x] 3.5 Check phone width and that the built page has the marker links without script (dark mode not checked: the map keeps its own colours)

## 4. Specs and verification

- [x] 4.1 Delta spec for `site-rendering`: links to the map
- [x] 4.2 `pnpm build`, restart the dev server, view the map page in a browser, zoom, follow a marker
- [ ] 4.3 Player confirms which big Lombank in Ocean Beach is which
