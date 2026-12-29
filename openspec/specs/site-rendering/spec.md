# site-rendering Specification

## Purpose
How the location notes in `locations/` become pages on the site: the content source, the frontmatter contract, the index and location pages, and the rule that screenshots are never tracked or published.
## Requirements
### Requirement: Location notes are the content source
The site SHALL treat every markdown file at `locations/<category>/<slug>.md` as one location. The category and the slug SHALL be taken from the file path. Adding, renaming or removing a location SHALL require no change outside `locations/`.

#### Scenario: A new note becomes a location
- **WHEN** a valid note is added at `locations/banks/new-bank.md` and the site is built
- **THEN** the site contains a page for it at `/gta6/banks/new-bank/` and the index lists it under "Banks"

#### Scenario: A note in a new category folder
- **WHEN** a valid note is added at `locations/pawn-shops/ernestos.md` and the site is built
- **THEN** the index shows a "Pawn shops" section containing that location

#### Scenario: Files that are not locations are ignored
- **WHEN** `locations/` contains a markdown file directly in `locations/` or more than one folder deep
- **THEN** the site does not create a page for it and the build succeeds

### Requirement: Notes declare a title and a summary in frontmatter
Each location note SHALL have frontmatter with a `title` (text), an `added` date (`YYYY-MM-DD`, the day the note was first written) and a `summary` (an ordered mapping of label to text), and MAY have a `group` (text) that splits its category on the index. The build SHALL fail, naming the file, when a note lacks any of these fields or has a field of the wrong shape. Summary labels SHALL NOT be restricted to a fixed set.

#### Scenario: Valid note
- **WHEN** a note has a `title`, an `added` date and a `summary` with any number of label and text pairs
- **THEN** the build succeeds and the note is rendered

#### Scenario: Missing title
- **WHEN** a note has no `title` in its frontmatter
- **THEN** the build fails with an error that identifies the note

#### Scenario: One-off summary label
- **WHEN** a note's `summary` contains a label no other note uses, such as "Safe code"
- **THEN** the build succeeds and the row is shown on that location's page

### Requirement: Location page
The site SHALL serve one page per location at `/<category>/<slug>/` under the base path. The page SHALL show, in this order: a link back to the index with the location's section heading, the title as the page heading, the summary as a two-column table with rows in the order written in the frontmatter, the floor plan with its annotations when the location has a plan, and the rendered body of the note. The browser title SHALL contain the location title.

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

### Requirement: Index page
The site SHALL serve an index at the base path that lists every location exactly once, in sections. A location's section SHALL be its `group` when the note has one, and otherwise its category label. Each section SHALL be a table with the columns "Location", "Take" and "Date added". Each row SHALL show the location's title, linking to its page, the text of its "Take value (map card)" summary row, or a dash when the note has none, and its `added` date. Sections SHALL be ordered alphabetically by category and then by section heading, and locations alphabetically by title within a section. The category label SHALL be the folder name with hyphens replaced by spaces and the first letter capitalised.

#### Scenario: Index lists all locations
- **WHEN** a reader opens `/gta6/` with the five current notes
- **THEN** the page shows the sections "Banks", "Jewelry stores" and "Payday loans", with three, one and one links respectively, each showing the location's title

#### Scenario: Index links resolve
- **WHEN** a reader follows any link on the index
- **THEN** the corresponding location page loads

### Requirement: The site works under the `/gta6` base path
All pages, internal links and assets SHALL resolve when the site is served from `https://nielsutrecht.github.io/gta6/`.

#### Scenario: Navigation under the base path
- **WHEN** a reader navigates from the index to a location and back using the links on the pages
- **THEN** every request stays under `/gta6/` and none returns a 404

### Requirement: Screenshots are never tracked or published
Files under any `locations/<category>/img/` folder SHALL be ignored by git, and the built site SHALL NOT contain them. Location notes SHALL NOT embed or link to them.

#### Scenario: Screenshots stay untracked
- **WHEN** screenshots exist in `locations/banks/img/` and `git status` is run
- **THEN** they are not listed as untracked or staged files

#### Scenario: Built site has no screenshots
- **WHEN** the site is built
- **THEN** the output contains no file from an `img/` folder under `locations/`

#### Scenario: A note that embeds a screenshot
- **WHEN** a note embeds an image from its `img/` folder and the site is built on CI
- **THEN** the build fails

### Requirement: General pages
The site SHALL render every Markdown file directly in `docs/` as a general page at `/gta6/guides/<slug>/`, where the slug is the filename. Each file SHALL declare a `title` and an `updated` date (YYYY-MM-DD) in frontmatter, and the build SHALL fail when either is missing. The page SHALL show the title, the `updated` date and the rendered body, with the same "(verified)" and "(reported)" marks as location pages. The index SHALL list general pages by title under a "General" heading above the locations.

#### Scenario: General page is listed and rendered
- **WHEN** `docs/general.md` exists with a title and an `updated` date
- **THEN** the index links to `/gta6/guides/general/` under "General", and that page shows the title, the date and the body

#### Scenario: Missing date
- **WHEN** a file in `docs/` has no `updated` date
- **THEN** the build fails

### Requirement: Map links
The index SHALL link to the map page as the first entry under its "General" heading. A location page whose note declares a map position SHALL link to the map page next to its breadcrumb.

#### Scenario: Index links to the map
- **WHEN** a reader opens `/gta6/`
- **THEN** the "General" section starts with a link to `/gta6/map/`

#### Scenario: Location page links to the map
- **WHEN** a reader opens the page of a location that declares a map position
- **THEN** the page shows a link to `/gta6/map/`

### Requirement: Readable on phone and desktop, in one dark colour scheme
Pages SHALL be readable without horizontal scrolling of the page on a 375 px wide viewport and on desktop widths. Pages SHALL use one dark colour scheme, whatever colour scheme the reader's system prefers. Body text, headings, secondary text, links and the verified and reported marks SHALL have a contrast of at least 4.5:1 with the page background.

#### Scenario: Phone viewport
- **WHEN** a location page is viewed at 375 px width
- **THEN** the text and the summary table fit the viewport width

#### Scenario: Light preference
- **WHEN** the reader's system is set to light mode
- **THEN** pages use the same dark background and light text as for a reader in dark mode

#### Scenario: Text contrast
- **WHEN** the colours of body text, headings, secondary text, links and marks are measured against the page background
- **THEN** each has a contrast of at least 4.5:1

### Requirement: Header line
Every page SHALL show a thin gradient line in sunset colours, from yellow through red to purple, under the site name.

#### Scenario: Line on every page
- **WHEN** a reader opens the index, a location page, a general page or the map page
- **THEN** the gradient line is shown between the site name and the page content

### Requirement: Link underlines
Links in the location tables on the index SHALL show an underline only on hover and on keyboard focus. Links elsewhere in the page content SHALL be underlined at all times.

#### Scenario: Index table at rest
- **WHEN** a reader views the index without pointing at a link
- **THEN** the location links are shown in the link colour without an underline

#### Scenario: Pointing at or focusing an index link
- **WHEN** a reader hovers over a location link on the index or reaches it with the keyboard
- **THEN** that link is underlined

#### Scenario: Link in a note
- **WHEN** a location note contains a link in its text
- **THEN** the link is underlined

