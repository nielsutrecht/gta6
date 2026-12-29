# area-map Specification

## Purpose
TBD - created by archiving change add-area-map. Update Purpose after archive.
## Requirements
### Requirement: Map page
The site SHALL serve a map page at `/gta6/map/` that shows the map of the whole state of Leonida with one marker per location that declares a map position. The page SHALL open with the whole state in view. The index SHALL link to the map page.

#### Scenario: Map page lists placed locations
- **WHEN** a reader opens `/gta6/map/` and eight notes declare a map position
- **THEN** the page shows the map with eight markers and a list of the same eight locations below it

#### Scenario: Unplaced locations are left out
- **WHEN** a note declares no map position
- **THEN** the map shows no marker for it and the build succeeds

#### Scenario: Location outside Vice City
- **WHEN** a note for a location near Kalaga Reservoir declares its map position
- **THEN** the map shows its marker there without any change to the map itself

### Requirement: Markers link to locations
Each marker SHALL be a link to its location page and SHALL expose the location's title to hover, keyboard focus and assistive technology. Locations in the "Big banks" group SHALL use the large bank marker, other banks the small bank marker, and other categories a plain marker.

#### Scenario: Clicking a marker
- **WHEN** a reader activates the marker for a location
- **THEN** that location's page loads

### Requirement: Map positions are declared in the note
A note MAY declare `map: [gx, gy]` in frontmatter, in game coordinates: metres, with `gx` increasing to the east and `gy` increasing to the north. The build SHALL fail when the value is not two numbers or lies outside the map. Positions SHALL NOT depend on the zoom levels or the extent of the map.

#### Scenario: Adding a zoom level
- **WHEN** a finer level of tiles is added to the map
- **THEN** every existing marker stays on the same building without a change to any note

#### Scenario: Position outside the map
- **WHEN** a note declares `map: [20000, 0]`
- **THEN** the build fails with a message that names the note and the position

### Requirement: Zoom and pan
The map page SHALL let the reader zoom and pan the map by wheel, pinch, drag and on-screen buttons. Zooming in SHALL load finer tiles, up to 1 image pixel per metre, and only for the part in view and a margin around it. The page SHALL NOT request tiles that do not exist. With scripting unavailable the map SHALL be shown whole and every marker link SHALL still work.

#### Scenario: Overlapping markers
- **WHEN** two markers overlap at the default size and the reader zooms in
- **THEN** the two markers separate and each can be activated

#### Scenario: Zooming in on a district
- **WHEN** a reader zooms in on Downtown until single buildings are visible
- **THEN** the page has loaded finer tiles for the area in view and none for the rest of the state

#### Scenario: Edge of the map
- **WHEN** a reader pans along every edge of the map at each zoom level
- **THEN** no tile request fails

#### Scenario: No scripting
- **WHEN** a reader opens the map page with scripting disabled
- **THEN** the whole state is shown, and activating a marker opens its location page

### Requirement: The map is made of gtadb.org tiles
The map SHALL be made of the day tiles of `rolux/gtadb.org`, levels 0 to 5, fetched from a pinned commit by `pnpm fetch-map-tiles`. The tiles SHALL be ignored by git. The site SHALL serve the tiles itself. The build SHALL fail when the tiles of the pinned commit are not present, with a message that names the command to run.

#### Scenario: Tiles stay out of the repository
- **WHEN** the tiles have been fetched
- **THEN** `git status` lists none of them

#### Scenario: Building without tiles
- **WHEN** the site is built in a fresh clone without fetching the tiles
- **THEN** the build fails and the message names `pnpm fetch-map-tiles`

#### Scenario: Fetching twice
- **WHEN** `pnpm fetch-map-tiles` is run while the tiles of the pinned commit are present
- **THEN** it finishes without downloading anything

### Requirement: The map is dark
The map SHALL be shown in a darkened version of the tiles, whatever colour scheme the reader's system prefers and also without scripting. The darkening SHALL NOT change the colours of the markers, their titles or the zoom controls.

#### Scenario: Any colour preference
- **WHEN** the map page is viewed with the system set to light mode or to dark mode
- **THEN** the same dark map is shown

#### Scenario: Zooming
- **WHEN** a reader zooms in and finer tiles load over the coarse ones
- **THEN** both have the same dark tone

#### Scenario: Markers
- **WHEN** a marker is shown on the dark map
- **THEN** it has its normal colours and stands out from the map around it

### Requirement: The map source is credited
The map page SHALL credit the tiles as "GTA VI Map Tiles (CC BY 4.0)", with a link to `https://map.gtadb.org` a link to the licence, and a note that the colours were changed. The credit SHALL be visible without scripting.

#### Scenario: Credit on the page
- **WHEN** a reader opens the map page
- **THEN** the credit, both links and the note about the colours are shown next to the map

