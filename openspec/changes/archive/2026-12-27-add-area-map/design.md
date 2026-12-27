## Context

The site has traced floor plans per location and a dev-only pin tool for placing markers on them. There is no overview of where locations are. The player supplied five captures of the MapGenie Leonida map: one overview of Vice City and Vice Beach with the eight big bank icons, and zoomed captures of Downtown/Tequesta and Ocean Beach, each with and without icons. An in-game map screenshot of Ocean Beach shows the look to match: light blue water with a darker deep tone, grey-lilac land, blue-grey buildings, green parks, sand beach, pale roads, cream highways, and green hexagon bank icons.

MapGenie's terms have not been read. The player decided to use it as the source, on the grounds that it shows the in-game map.

## Goals / Non-Goals

**Goals:**
- A map of Vice City and Vice Beach that reads as the game's map at a glance.
- Every big bank reachable by one click on the map.
- Room to grow to the whole of Leonida without redoing positions.

**Non-Goals:**
- The whole of Leonida in this change.
- Place-name labels traced from the source. A few area names are added as our own text.
- Markers that show run status (safe done, vault done). The notes have no structured field for it yet.
- A tile pyramid or a map library.
- Routes, areas or anything drawn on the map besides location markers.
- Setting positions by clicking the map. A follow-up change can put the pin tool on the map page.

## Decisions

### Our own traced SVG, not the source imagery
The published site carries a vector drawing produced by our tracer, not MapGenie's tiles or screenshots. This keeps the existing rule that captures are never published, keeps the page small, and lets the palette follow the game. Alternative considered: using the capture as the background. It is exact, but it republishes someone else's rendering on a public site and conflicts with the screenshot rule.

The trace is still derived from MapGenie's rendering of the game's map. The player accepted that for this site.

### Trace by colour class
The floor-plan tracer splits by brightness, which cannot tell water from parks. The map tracer classifies each pixel by nearest reference colour into water, deep water, land, park, sand, building, road and highway, cleans each class with a small majority filter, and writes one path group per class. Classes are drawn back to front, so small gaps in one class show the class below and not the page.

### Clean input: only the map picture is captured
MapGenie draws the map picture, the labels, the borders and the markers as separate layers. In a tab opened for the capture, every layer but the picture is hidden and the page chrome is removed, so the captures hold nothing to paint out.

### Detail level is set by the capture zoom
Nine captures of 1084 by 794 at MapLibre zoom 13, stepped 1000 by 720, stitch into 3084 by 2234. That resolves buildings. Paths are simplified and regions under 14 square units dropped. Target: the SVG stays under about 600 kB; it came out at 458 kB.

### Map coordinates are fixed, the viewBox grows
A position is `[x, y]` in map units, where one unit is one pixel of the first stitched capture and the origin is its top-left corner. `maps/leonida.json` records the origin and scale in the source map's coordinates, so new captures and source positions convert exactly. Extending the map later changes the SVG's `viewBox` (which may start at negative values) and adds paths; stored positions stay valid.

### Position lives in the note
`map: [x, y]` in the location's frontmatter, optional. A location without it is not on the map. This follows the existing pattern where the note is the only source of truth. One map for now, so no map name in the note; a second map would add one.

### Markers are links
Each marker is an `<a>` positioned by percentage over the SVG, as floor-plan markers are. Big banks get the large hexagon, small banks the small one, other categories a plain round marker. The title shows on hover and focus, and all placed locations are listed under the map, so nothing depends on hovering.

### Zoom and pan in a small script
Two pairs of big banks overlap at page width. A small script adds wheel and pinch zoom, drag to pan, and plus/minus buttons, by transforming the map layer. Without script the map is static and the links still work; the list under the map covers the overlapping pairs.

### Positions come from the source's location data
MapGenie lists every bank with coordinates. Those convert to map units through `maps/leonida.json`, which is exact where reading icon positions off a capture is not. Its two big Lombank branches in Ocean Beach are only numbered; which is the medium and which the high security branch is a guess for the player to confirm.

## Risks / Trade-offs

- MapGenie's terms are unread → the map can be traced from in-game screenshots instead; the tracer works on either.
- The SVG gets too large when the map grows → merge buildings per block, or drop them outside the areas with locations.
- The dev server keeps a stale content cache after a schema change → remove `.astro` and `node_modules/.astro` and restart.

## Open Questions

- Which of the two big Lombank branches in Ocean Beach is which.
- Whether to show small banks that have no note yet.
