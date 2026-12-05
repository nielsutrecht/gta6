## MODIFIED Requirements

### Requirement: Location page
The site SHALL serve one page per location at `/<category>/<slug>/` under the base path. The page SHALL show, in this order: a link back to the index with the category label, the title as the page heading, the summary as a two-column table with rows in the order written in the frontmatter, the floor plan with its annotations when the location has a plan, and the rendered body of the note. The browser title SHALL contain the location title.

#### Scenario: Viewing a location
- **WHEN** a reader opens `/gta6/banks/lombank-peacock-bay/`
- **THEN** the page shows the heading "Lombank, Peacock Bay", a summary table whose rows match the note's `summary` in the same order, and the note's sections below it

#### Scenario: Body formatting is preserved
- **WHEN** a note's body contains headings, lists, tables and bold text
- **THEN** the page renders them as the corresponding HTML elements

#### Scenario: Location with a floor plan
- **WHEN** a reader opens the page of a location that has a plan
- **THEN** the plan appears after the summary table and before the first section of the note

#### Scenario: Location without a floor plan
- **WHEN** a reader opens the page of a location that has no plan
- **THEN** the note's sections follow the summary table directly
