## ADDED Requirements

### Requirement: Map links
The index SHALL link to the map page as the first entry under its "General" heading. A location page whose note declares a map position SHALL link to the map page next to its breadcrumb.

#### Scenario: Index links to the map
- **WHEN** a reader opens `/gta6/`
- **THEN** the "General" section starts with a link to `/gta6/map/`

#### Scenario: Location page links to the map
- **WHEN** a reader opens the page of a location that declares a map position
- **THEN** the page shows a link to `/gta6/map/`
