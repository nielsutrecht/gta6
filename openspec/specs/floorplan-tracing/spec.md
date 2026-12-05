# floorplan-tracing Specification

## Purpose
The local tool that turns a floor plan screenshot of the in-game map into a base plan SVG.

## Requirements
### Requirement: A screenshot can be traced into a base plan with one command
The project SHALL provide a local command that takes the path of a floor plan screenshot and an output path, and writes a base plan SVG. The command SHALL need no tools beyond the project's installed npm dependencies.

#### Scenario: Tracing a screenshot
- **WHEN** `pnpm trace locations/banks/img/lombank-peacock-bay-floorplan.jpg locations/banks/lombank-peacock-bay.svg` is run and the output file does not exist
- **THEN** the output file is written and the command reports how many lot and floor regions it found

#### Scenario: Missing input
- **WHEN** the command is run with a screenshot path that does not exist
- **THEN** it exits with an error naming the path and writes nothing

### Requirement: Base plan structure
A base plan SHALL be an SVG whose `viewBox` is `0 0 <width> <height>` of the source screenshot in pixels, with all coordinates in source pixels. It SHALL contain exactly two shape groups, one with class `lot` and one with class `floor`, holding closed paths, and a description recording the command that produced it. It SHALL NOT contain raster data, colours, inline styles, text elements or annotations.

#### Scenario: Coordinates match the screenshot
- **WHEN** a screenshot of 1371 by 821 px is traced
- **THEN** the plan's `viewBox` is `0 0 1371 821`, and a corner of a room at pixel (x, y) in the screenshot lies within 3 units of a path point or segment in the plan

#### Scenario: No presentation in the file
- **WHEN** a traced plan is inspected
- **THEN** it has no `fill`, `stroke` or `style` attributes, no `<image>` element and no `<text>` element

### Requirement: Plans are simplified and free of map icons
The trace SHALL represent straight walls as straight segments, not pixel steps, and SHALL NOT include shapes for icons, the cursor or furniture that lie inside a floor or lot region.

#### Scenario: Icon inside a room
- **WHEN** the screenshot shows the player arrow or a store icon inside a room
- **THEN** the floor region in the plan has no hole at that position

#### Scenario: Plan stays small
- **WHEN** any of the five existing floor plan screenshots is traced
- **THEN** the resulting file is smaller than 20 kB

### Requirement: Map icons on a wall can be corrected with options
The command SHALL accept repeatable options to treat a box of the screenshot as floor, lot or background before tracing, and to drop outline points inside a box so the wall runs straight through it. The recorded command SHALL include these options, so the same plan can be produced again.

#### Scenario: Icon on a diagonal wall
- **WHEN** a store icon overlaps a wall and the command is run with a straighten box around the icon
- **THEN** the wall in the plan is a single straight segment through that box

#### Scenario: Corrections are recorded
- **WHEN** a plan is traced with correction options
- **THEN** the plan's description contains the full command including those options

### Requirement: Existing plans are not overwritten by accident
The command SHALL refuse to write when the output file exists, unless a force option is given.

#### Scenario: Output exists
- **WHEN** the command is run with an output path that already exists and without the force option
- **THEN** it exits with an error and the existing file is unchanged

#### Scenario: Forced overwrite
- **WHEN** the command is run with the force option on an existing output path
- **THEN** the file is replaced with the new trace

### Requirement: Trace parameters can be adjusted per screenshot
The command SHALL accept options for the brightness thresholds that separate background, lot and floor, the minimum region size and the simplification tolerance, each with a default that works for a typical floor plan crop. Classification SHALL be by brightness, not hue, so that plans drawn in different map colours trace with the same defaults.

#### Scenario: Plans in different map colours
- **WHEN** a green-tinted crop and a grey crop are traced with the default options
- **THEN** both produce a floor region that matches the rooms in the screenshot

#### Scenario: Tighter simplification
- **WHEN** the command is run with a lower simplification tolerance than the default
- **THEN** the resulting paths have at least as many points as with the default

