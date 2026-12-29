## RENAMED Requirements

- FROM: `### Requirement: Readable on phone and desktop, in light and dark`
- TO: `### Requirement: Readable on phone and desktop, in one dark colour scheme`

## MODIFIED Requirements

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

## ADDED Requirements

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
