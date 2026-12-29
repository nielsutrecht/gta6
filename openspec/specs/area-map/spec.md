# area-map Specification

## Purpose
TBD - created by archiving change add-area-map. Update Purpose after archive.
## Requirements
### Requirement: Map page
The site SHALL serve a map page at `/gta6/map/` that shows the map drawing with one marker per location that declares a map position. The index SHALL link to the map page.

#### Scenario: Map page lists placed locations
- **WHEN** a reader opens `/gta6/map/` and eight notes declare a map position
- **THEN** the page shows the map with eight markers and a list of the same eight locations below it

#### Scenario: Unplaced locations are left out
- **WHEN** a note declares no map position
- **THEN** the map shows no marker for it and the build succeeds

### Requirement: The map is a traced drawing
The map SHALL be an SVG stored at `maps/leonida.svg`, produced by `pnpm trace-map` from captures. `maps/leonida.json` SHALL record where the drawing sits in the source map and how many capture pixels make one map unit. It SHALL draw water, land, parks, sand, buildings, roads and highways as separate classes in the game's palette, with a light and a dark tone for water, parks and buildings. Outlines SHALL be placed at sub-pixel precision, with bends drawn as curves and corners kept sharp. The page SHALL load the drawing as a separate file. Captures SHALL live in `maps/img/`, SHALL be ignored by git and SHALL NOT appear in the built site.

#### Scenario: Captures stay out of the repository and the site
- **WHEN** captures exist in `maps/img/` and the site is built
- **THEN** `git status` lists none of them and the built site contains none of them

#### Scenario: A finer capture keeps positions
- **WHEN** the drawing is traced again from captures at twice the resolution
- **THEN** the viewBox is unchanged and every marker stays on the same spot of the drawing

#### Scenario: The drawing is not inlined
- **WHEN** the site is built
- **THEN** the map page references the drawing as a file and does not contain its paths

### Requirement: Markers link to locations
Each marker SHALL be a link to its location page and SHALL expose the location's title to hover, keyboard focus and assistive technology. Locations in the "Big banks" group SHALL use the large bank marker, other banks the small bank marker, and other categories a plain marker.

#### Scenario: Clicking a marker
- **WHEN** a reader activates the marker for a location
- **THEN** that location's page loads

### Requirement: Map positions are declared in the note
A note MAY declare `map: [x, y]` in frontmatter, in map coordinates. The build SHALL fail when the value is not two numbers. Map coordinates SHALL keep their meaning when the map drawing is extended.

#### Scenario: Extending the map
- **WHEN** the map drawing is extended to cover more of Leonida
- **THEN** every existing marker stays on the same spot of the drawing without a change to any note

### Requirement: Zoom and pan
The map page SHALL let the reader zoom and pan the map by wheel, pinch, drag and on-screen buttons. With scripting unavailable the map SHALL be shown whole and every marker link SHALL still work.

#### Scenario: Overlapping markers
- **WHEN** two markers overlap at the default size and the reader zooms in
- **THEN** the two markers separate and each can be activated

