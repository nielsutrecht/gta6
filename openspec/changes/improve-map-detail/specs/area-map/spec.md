## MODIFIED Requirements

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
