---
name: process-pins
description: Turn pending pins from the floor plan pin tool into annotations in a location note. Use when the user says "process the pins", "process the annotations", or tells you what numbered pins on a plan are ("9 is the vault door").
---

# Process pending pins

The dev-only pin tool on a location page lets the player click the floor plan to drop numbered pins and drag markers. It stores them next to the note, in `locations/<category>/<slug>.pins.json`. The browser never edits the note. You do, with this procedure.

```json
{
  "pins":  [{ "n": 9, "at": [412, 903], "text": "second ATM" }],
  "moves": [{ "n": 5, "label": "Security room, safe code", "at": [351, 330] }],
  "notes": [{ "n": 3, "label": "Possible door, south wall", "text": "front door" }]
}
```

- `pins`: new points. `n` is the number shown on the plan; it continues after the note's annotations. `text` is optional.
- `moves`: an existing annotation (number `n`, counted from 1 in the `annotations` list) dragged to a new position. `label` is the annotation's label at the time of the drag.
- `notes`: the player's text on an existing annotation, keyed by `n` and `label` like a move. Typically it says what a "Possible door" turned out to be, or corrects a marker.

## Steps

1. Find the pins files: `ls locations/*/*.pins.json`. Read each one together with its note.
2. For every pin, combine its `text` with what the player said about that number in the conversation. If a pin has neither, leave it pending and ask what it is. Do not guess.
3. Add one annotation per described pin, in pin order, at the end of `annotations`:
   - `at`: the pin's position, unchanged.
   - `kind`, `access` (doors only) and `label`: inferred from the description. The allowed values are in `src/content.config.ts`.
   - `status: verified`, since the player saw it in game. Use `reported` only when the player says it comes from elsewhere.
   - `note`: one or two plain sentences, in the style of the other annotations.
   - An amount of marked bills from the player is what Yasmani pays for them. Record it as such, not as "before selling".
   - When the pin corrects or confirms an existing annotation (for example a "Possible door" that turns out to be the front door), update that annotation instead of adding a second one.
4. Apply each move whose `label` still matches the annotation at number `n`: set that annotation's `at` to the move's `at`. A move whose label does not match is stale; do not apply it, and tell the player.
5. Apply each note whose `label` still matches the annotation at number `n`. Update that annotation in place, keeping its position in the list so the numbers do not shift:
   - A candidate that is confirmed becomes `kind: door` with `access` and `status: verified`, and a label and note that say what it is. Ask when the text does not tell you how the door opens and nothing else does; use `access: unknown` only when the player does not know either. `breakin` means the door can be forced open without a tool or explosive. `inside` means the door only opens from the inside. A front or main entrance is always `access: open`; do not ask.
   - A candidate that turns out not to be a door (a window, a wall) is removed. This renumbers the markers after it, so report that.
   - Any other text corrects or extends the annotation's label, note, kind or status.
   - A note whose label does not match is stale; do not apply it, and tell the player.
6. Update the prose the new facts touch: "Getting in", "Layout", "To check on the next run", the summary rows and the verdict where relevant. Keep the verified/reported marks consistent with the annotations.
7. Read the pins file again right before removing it. Keep any pin, move or note you have not handled; delete the file when nothing is left.
8. Check with `pnpm build` (it fails on a malformed annotation or one outside the plan).
9. Report what changed. Annotations are numbered by their order in the list, so say which final number each pin got when it differs from the pin's number.
