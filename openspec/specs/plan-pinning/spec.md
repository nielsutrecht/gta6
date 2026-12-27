# plan-pinning Specification

## Purpose
TBD - created by archiving change add-plan-pin-tool. Update Purpose after archive.
## Requirements
### Requirement: Pin tool is available only under the dev server
The location page SHALL offer the pin tool when the site runs under the dev server and the location has a plan. The built site SHALL contain no markup, script, style hook or route of the pin tool, and the build SHALL succeed whether or not pins files exist.

#### Scenario: Dev server
- **WHEN** a location page with a plan is opened under `pnpm dev`
- **THEN** the plan accepts clicks to add pins

#### Scenario: Built site
- **WHEN** the site is built while a pins file with pending pins exists
- **THEN** the build succeeds and the built page shows only the note's annotations, with no pin tool

### Requirement: Clicking the plan adds a numbered pending pin
A click on the plan that does not hit a marker or pin SHALL add a pending pin at that position, in plan coordinates rounded to whole numbers. The pin SHALL get the number one higher than the larger of the note's annotation count and the highest pending pin number. Pending pins SHALL be visually distinct from annotation markers.

#### Scenario: First pin on a plan with annotations
- **WHEN** a note has 8 annotations and no pending pins, and the player clicks the plan
- **THEN** a pending pin numbered 9 appears where the player clicked

#### Scenario: Numbers are not reused
- **WHEN** pins 9, 10 and 11 are pending, pin 10 is removed, and the player clicks the plan
- **THEN** pins 9 and 11 keep their numbers and the new pin is numbered 12

### Requirement: A pin can carry optional text
The tool SHALL let the player enter and later edit a short text on a pending pin. A pin without text SHALL be valid.

#### Scenario: Text on a new pin
- **WHEN** the player adds a pin, types "second ATM" and confirms
- **THEN** the pin is stored with that text and the pending list shows it

#### Scenario: Pin without text
- **WHEN** the player adds a pin and closes the text field without typing
- **THEN** the pin remains, with no text

### Requirement: A pending pin can be removed
The tool SHALL let the player remove a pending pin.

#### Scenario: Remove a misclick
- **WHEN** the player selects a pending pin and chooses Remove
- **THEN** the pin disappears from the plan, the pending list and the pins file

### Requirement: Pins and markers can be dragged
The player SHALL be able to drag a pending pin to change its position. The player SHALL be able to drag an annotation marker; this SHALL be recorded as a pending move holding the marker's number, its label and the new position, and the marker SHALL be shown at the new position in a distinct "moved" style. The player SHALL be able to undo a pending move. Positions SHALL stay within the plan.

#### Scenario: Drag a pending pin
- **WHEN** the player drags pending pin 9 to another spot
- **THEN** the pin's stored position is the new spot

#### Scenario: Drag an annotation marker
- **WHEN** the player drags marker 5 to another spot
- **THEN** a pending move for marker 5 is stored, the marker is shown at the new spot as moved, and the note file is unchanged

#### Scenario: Undo a move
- **WHEN** the player selects a moved marker and chooses Undo move
- **THEN** the pending move is removed and the marker is shown at the position from the note

#### Scenario: Stale move
- **WHEN** a pending move names marker 5 with a label that no longer matches the note's fifth annotation
- **THEN** the move is not applied on the plan and the pending list marks it as stale

### Requirement: An existing marker can carry a pending note
The player SHALL be able to select an annotation marker and enter, edit or clear a short text about it. The text SHALL be stored as a pending note holding the marker's number, its label and the text, SHALL be listed with the pending items, and SHALL NOT change the note file. A marker with a pending note SHALL be visually marked. A pending note whose label no longer matches the note's annotation at that number SHALL be listed as stale. Processing SHALL apply a non-stale note to its annotation in place.

#### Scenario: Say what a possible door is
- **WHEN** the player selects marker 3, labelled "Possible door, south wall", types "front door" and confirms
- **THEN** a pending note for marker 3 with that text is stored and listed, and the note file is unchanged

#### Scenario: Clear a note
- **WHEN** the player selects a marker with a pending note, empties the text and confirms
- **THEN** the pending note is removed

#### Scenario: Note processed
- **WHEN** a pending note "front door" on a candidate marker is processed
- **THEN** that annotation becomes a verified door in the same position of the list, and the pending note is removed

### Requirement: The plan can be enlarged for pinning
The tool SHALL offer a control that shows the plan at the full content width, and SHALL remember the choice across page loads.

#### Scenario: Enlarge a tall plan
- **WHEN** the player chooses "Enlarge plan" on a tall plan and reloads the page
- **THEN** the plan is shown at full width, and pins and markers stay on the same spots of the plan

### Requirement: Pending items are listed as text
Below the plan's legend, the page SHALL list every pending pin with its number, text when present and position, and every pending move with the marker's number, label and new position.

#### Scenario: Pending list
- **WHEN** pins 9 and 10 and a move of marker 5 are pending
- **THEN** the list shows three entries with those numbers

### Requirement: Pending items are stored in a sidecar file
Pins and moves for a location SHALL be stored in `locations/<category>/<slug>.pins.json`, and SHALL survive a page reload and a restart of the dev server. The tool SHALL NOT modify the note file. The file SHALL be removed when no pins and no moves remain. Pins files SHALL be ignored by git.

#### Scenario: Reload
- **WHEN** the player adds two pins and reloads the page
- **THEN** both pins are shown with the same numbers, positions and text

#### Scenario: Last pin removed
- **WHEN** the only pending pin is removed and no moves are pending
- **THEN** the pins file no longer exists

#### Scenario: Not tracked
- **WHEN** a pins file exists and `git status` is run
- **THEN** the file is not listed as untracked

### Requirement: The pins endpoint rejects invalid requests
The dev endpoint SHALL only read and write pins files for locations whose note exists, and SHALL reject a category or slug that is not lowercase letters, digits and hyphens, and a body that does not have the expected shape.

#### Scenario: Unknown location
- **WHEN** a write is sent for a category and slug with no note
- **THEN** the request is rejected and no file is written

#### Scenario: Path outside locations
- **WHEN** a write is sent with a slug containing a slash or dots
- **THEN** the request is rejected and no file is written

### Requirement: Processing pending pins is documented
The repository SHALL contain a project skill that describes how pending pins are processed: each pin becomes an annotation in the note with kind, access and label inferred from the pin's text and the player's description, with status `verified`; each non-stale move updates the `at` of its annotation; the affected prose in the note is updated; and the pins file is removed afterwards.

#### Scenario: Pins processed
- **WHEN** pin 9 with text "second ATM" is pending and the player asks to process the pins
- **THEN** the note gains a verified ATM annotation at the pin's position, and the pins file is removed

#### Scenario: Pin without a description
- **WHEN** a pending pin has no text and the player has not said what it is
- **THEN** the pin is left pending and the player is asked what it is

