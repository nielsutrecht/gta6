## Context

Location notes carry `annotations` in their frontmatter, each with an `at` position in plan coordinates (the viewBox of `locations/<category>/<slug>.svg`). `FloorPlan.astro` draws them as numbered markers, positioned by percentage over the SVG, and lists them below the plan. The site is static (GitHub Pages, base `/gta6`), so nothing in the built site can write files.

The player annotates on the same laptop that runs the Claude session, with the game paused. Claude can read any file in the repo, so a file is the natural hand-off.

## Goals / Non-Goals

**Goals:**
- Point at a spot on the plan with one click, and get a number to refer to in chat.
- Optionally type what the pin is, in the browser.
- Fix the position of any marker by dragging it.
- Leave the note's frontmatter and body to Claude: the browser writes only the sidecar.
- Ship nothing of the tool in the built site.

**Non-Goals:**
- Choosing kind, access or status in the browser. Claude infers those.
- Rooms, routes or other shapes. Points only.
- Phone or tablet use, or annotating on the published site.
- Automatic processing. Claude processes pins when asked.

## Decisions

### Sidecar file, not the note's frontmatter
Pins and moves are stored in `locations/<category>/<slug>.pins.json`:

```json
{
  "pins": [{ "n": 9, "at": [412, 903], "text": "second ATM" }],
  "moves": [{ "n": 5, "label": "Security room, safe code", "at": [351, 330] }],
  "notes": [{ "n": 3, "label": "Possible door, south wall", "text": "front door" }]
}
```

Alternative considered: have the endpoint append to `annotations` in the note. Rejected because editing YAML from code risks reformatting hand-written notes, and because a pin has no kind, access or status yet and would fail the schema.

The file is deleted when it holds no pins and no moves, so a clean location has no sidecar.

### Pin numbers are stored and never reused while pins are pending
A new pin gets `max(annotation count, highest pending n) + 1`. Removing pin 10 leaves 9 and 11 as they are.

Alternative considered: number pins by their position in the list. Rejected because removing one would renumber the rest after the player may already have said "11 is the vault door" in chat.

### Moves are keyed by number and label
A move records the marker's number and its label at the time of the drag. When the note changes so that the annotation at that number has a different label, the move is stale: it is not shown on the plan and is listed as stale. This catches the case where annotations were reordered or removed between the drag and the processing.

### Notes on existing markers use the same key
Clicking an annotation marker opens the popover with a text field (and "Undo move" when the marker was dragged). The text is stored under `notes` with the marker's number and label, and goes stale in the same way as a move. A marker with a note gets a yellow ring. Claude applies the note to the annotation when processing, for example turning a candidate into a verified door.

### Dev-only endpoint through an Astro integration
`src/integrations/pins.mjs` uses the `astro:server:setup` hook to add middleware at `/__pins/<category>/<slug>`:
- `GET` returns the file content, or empty lists when there is no file.
- `PUT` validates and writes the whole document.

The hook only runs for `astro dev`, so the build and the preview server have no such route. Alternative considered: an Astro API route. Rejected because a static build cannot serve `PUT`, and the route file would need to be excluded from the build.

Validation on `PUT`: category and slug match `^[a-z0-9-]+$`, the note `locations/<category>/<slug>.md` exists, the body is JSON of the shape above with finite numbers, and text is at most 500 characters. The path is built from the validated parts only. The dev server listens on localhost by default, which is the intended exposure.

### Client state comes from the endpoint, not from the page render
The page fetches pins on load and after each change sends the whole document back. The server-rendered page does not read the pins file, so the content collection and the build are untouched by it.

### The tool is included only when `import.meta.env.DEV` is true
`FloorPlan.astro` adds one data attribute with the plan's size and annotations, and an inline module script tag pointing at `src/scripts/pin-tool.js`, only in dev. The script builds the pending list itself and imports its own stylesheet, `pin-tool.css`. Because the tag is `is:inline`, Astro does not bundle the script, so the built HTML and `dist/` are the same as before this change.

Alternative considered: styles in `Base.astro`. Rejected because they would ship in the built site.

### The endpoint is not under the base path
The tool calls `/__pins/...`, not `/gta6/__pins/...`. Astro's own dev middleware runs first and, with `trailingSlash: 'always'`, answers 404 for a base-prefixed path without a trailing slash before the integration sees it.

### The plan can be enlarged while pinning
Tall plans are capped at 30rem high, which leaves a plan such as Fleeca Downtown about 170 pixels wide. A dev-only "Enlarge plan" button switches the plan to full width; the choice is kept in `localStorage`.

### Interaction
- A pointer press and release within 4 pixels is a click; further movement is a drag.
- Click on empty plan: add a pin there and open a small popover with a text field. Enter saves the text, Escape closes it. The pin exists either way.
- Click on a pending pin: open the popover with its text and a Remove button.
- Drag a pending pin: update its position.
- Drag an annotation marker: record a move. The marker is drawn at the new position in a "moved" style. Clicking a moved marker offers "Undo move".
- Positions are converted from the pointer position to plan coordinates using the plan frame's bounding box, rounded to whole numbers and clamped to the plan.
- Below the legend, a "Pending" list shows each pin with number, text and position, each move with the marker's number, label and new position, and stale moves marked as such.

Plain DOM and pointer events, no framework and no new dependency.

### Processing is a documented skill
`.claude/skills/process-pins/SKILL.md` describes the procedure, so a later session handles "process the pins" the same way:
1. Read the pins file and the note.
2. For each pin, combine its text with what the player said in chat. Ask when a pin has neither.
3. Add an annotation with kind, access and label inferred, `status: verified` (the player saw it), appended in pin order so the numbers the player used stay valid where possible.
4. Apply non-stale moves to the `at` of the matching annotation.
5. Update the prose that the new facts touch (for example "Getting in", "To check on the next run").
6. Delete the pins file and report what changed, including any renumbering.

## Risks / Trade-offs

- [The dev server may reload the page when a file under `locations/` changes] → State lives in the file, so a reload loses nothing. Check during implementation and exclude `*.pins.json` from the watcher if it is disruptive.
- [A pin dropped while Claude is processing could be lost when the file is deleted] → The skill tells Claude to re-read the file right before deleting and keep pins it has not handled.
- [Appending a new annotation after gaps in pin numbers shifts numbers] → Claude reports the final numbers after processing.
- [Dragging a marker by accident] → Moves are pending and visible in the list, and can be undone with a click before processing.
- [The tool is unavailable under `pnpm preview`] → Documented; `pnpm dev` also removes the need to rebuild after each note edit.
