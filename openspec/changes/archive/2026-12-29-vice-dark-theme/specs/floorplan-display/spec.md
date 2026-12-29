## MODIFIED Requirements

### Requirement: Plans follow the site's presentation
The plan SHALL be rendered inline and styled by the site, using the site's dark palette whatever colour scheme the reader's system prefers. It SHALL scale to the content width, keep its aspect ratio, and not cause horizontal scrolling of the page at 375 px width. It SHALL indicate that north is up.

#### Scenario: Any colour preference
- **WHEN** a location page with a plan is viewed with the system set to light mode or to dark mode
- **THEN** the plan uses the same dark palette and its lot, floor and markers are distinguishable

#### Scenario: Phone viewport
- **WHEN** a location page with a plan is viewed at 375 px width
- **THEN** the whole plan is visible within the viewport width
