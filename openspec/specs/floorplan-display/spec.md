# floorplan-display Specification

## Purpose
How a location's floor plan and its annotations are stored and shown on the site.
## Requirements
### Requirement: A location's plan is the SVG beside its note
A location at `locations/<category>/<slug>.md` SHALL have its floor plan at `locations/<category>/<slug>.svg`. The plan SHALL be optional. Plan files SHALL be committed to the repository.

#### Scenario: Location with a plan
- **WHEN** `locations/banks/lombank-peacock-bay.svg` exists and the site is built
- **THEN** the Lombank page shows that plan

#### Scenario: Location without a plan
- **WHEN** a location has no SVG beside its note
- **THEN** the build succeeds and its page shows no plan and no empty placeholder

### Requirement: Annotations are declared in the note frontmatter
A note MAY have an `annotations` list in its frontmatter. Each annotation SHALL have `at` (an `[x, y]` position in plan coordinates), `kind` (one of `door`, `atm`, `loot`, `security`, `info`, `candidate`) and `label` (text), and MAY have `note` (text). Every kind except `candidate` SHALL have `status` (`verified` or `reported`); a `candidate` SHALL NOT have one. The build SHALL fail, naming the note, when an annotation is malformed.

#### Scenario: Valid annotations
- **WHEN** a note lists annotations with all required fields
- **THEN** the build succeeds

#### Scenario: Unknown kind
- **WHEN** an annotation has `kind: window`
- **THEN** the build fails with an error that identifies the note

#### Scenario: Removed kind
- **WHEN** an annotation has `kind: entrance`
- **THEN** the build fails with an error that identifies the note

#### Scenario: Missing status
- **WHEN** an annotation of kind `atm` has no `status`
- **THEN** the build fails with an error that identifies the note

#### Scenario: Candidate without status
- **WHEN** an annotation has `kind: candidate`, a position and a label, and no `status`
- **THEN** the build succeeds

### Requirement: Annotations must fit their plan
The build SHALL fail, naming the note, when a note has annotations but no plan file, or when an annotation's position lies outside the plan's `viewBox`.

#### Scenario: Annotations without a plan
- **WHEN** a note has annotations and there is no SVG beside it
- **THEN** the build fails with an error that identifies the note

#### Scenario: Position outside the plan
- **WHEN** a plan has `viewBox="0 0 800 600"` and an annotation has `at: [900, 100]`
- **THEN** the build fails with an error that identifies the note

### Requirement: Markers are drawn on the plan
For each annotation, the page SHALL draw a numbered marker on the plan at the annotation's position. Numbers SHALL follow the order of the list, starting at 1. The marker SHALL be visually distinguishable by kind, a door marker SHALL additionally be distinguishable by its access state, and a candidate marker SHALL look unconfirmed compared with every other kind. Markers SHALL have the same size on screen for every plan and viewport width, independent of the plan's pixel dimensions.

#### Scenario: Marker position
- **WHEN** a plan has `viewBox="0 0 1371 821"` and its first annotation has `at: [760, 695]`
- **THEN** the page shows a marker numbered 1 centred at that point of the plan

#### Scenario: Plan without annotations
- **WHEN** a location has a plan and no annotations
- **THEN** the page shows the plan with no markers and no legend

#### Scenario: Doors with different access
- **WHEN** a plan has one door with `access: snapgun` and one with `access: charge`
- **THEN** the two markers have different colours

#### Scenario: Candidate marker
- **WHEN** a plan has a door and a candidate
- **THEN** the candidate's marker is numbered like the door's and is drawn with a hollow, dashed style that the door's marker does not have

### Requirement: Every marker is also listed as text
Below the plan, the page SHALL list the annotations in order, each with its number, label, note when present, kind, access state for a door, and status. A candidate SHALL be listed as something to verify. The list SHALL carry all information the markers convey, so the plan is not required to understand it.

#### Scenario: Legend matches markers
- **WHEN** a location has three annotations
- **THEN** the legend has three entries numbered 1 to 3, each showing the label of the annotation with that number

#### Scenario: Door access in the legend
- **WHEN** a location has a door with `access: snapgun` and `status: verified`
- **THEN** its legend entry states in words that it is a door, that it needs a snap gun, and that this is verified

#### Scenario: Candidate in the legend
- **WHEN** a location has a candidate
- **THEN** its legend entry states in words that it is a possible door still to be verified

### Requirement: Plans follow the site's presentation
The plan SHALL be rendered inline and styled by the site, using the site's dark palette whatever colour scheme the reader's system prefers. It SHALL scale to the content width, keep its aspect ratio, and not cause horizontal scrolling of the page at 375 px width. It SHALL indicate that north is up.

#### Scenario: Any colour preference
- **WHEN** a location page with a plan is viewed with the system set to light mode or to dark mode
- **THEN** the plan uses the same dark palette and its lot, floor and markers are distinguishable

#### Scenario: Phone viewport
- **WHEN** a location page with a plan is viewed at 375 px width
- **THEN** the whole plan is visible within the viewport width

### Requirement: The existing locations have plans
Each of the five existing locations SHALL have a base plan and annotations for the doors, door candidates, inside ATMs and loot points whose positions are established by its screenshots or note. Bank icons, store icons and ATMs outside the building SHALL NOT be annotated.

#### Scenario: All five pages show a plan
- **WHEN** the site is built from the repository
- **THEN** each of the five location pages shows a plan with at least one marker

#### Scenario: No map icon markers
- **WHEN** the five notes are inspected
- **THEN** none has an annotation for a bank icon, a store icon or an outside ATM

### Requirement: Doors record how they open
An annotation of kind `door` SHALL have `access`, one of `open`, `snapgun`, `charge` or `unknown`. No other kind SHALL have `access`. The build SHALL fail, naming the note, when this is violated.

#### Scenario: Door without access
- **WHEN** an annotation has `kind: door` and no `access`
- **THEN** the build fails with an error that identifies the note

#### Scenario: Unknown access value
- **WHEN** a door has `access: lockpick`
- **THEN** the build fails with an error that identifies the note

#### Scenario: Access on another kind
- **WHEN** an annotation of kind `atm` has `access: open`
- **THEN** the build fails with an error that identifies the note

