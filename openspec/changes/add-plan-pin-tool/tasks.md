## 1. Storage and endpoint

- [x] 1.1 Add `locations/**/*.pins.json` to `.gitignore`
- [x] 1.2 Create `src/integrations/pins.mjs` with an `astro:server:setup` hook that serves `GET` and `PUT` on `/__pins/<category>/<slug>`
- [x] 1.3 Validate category, slug, note existence and body shape; reject anything else with a 4xx status
- [x] 1.4 Write the file atomically, and delete it when pins and moves are both empty
- [x] 1.5 Register the integration in `astro.config.mjs`
- [x] 1.6 Check with curl: read with no file, write, read back, unknown location, slug with dots

## 2. Pin tool on the plan

- [x] 2.1 In `FloorPlan.astro`, add a dev-only data attribute (location id, plan size, annotation positions and labels) and the script tag
- [x] 2.2 Add the dev-only client script: load pins from the endpoint and draw pending pins and applied moves
- [x] 2.3 Click on empty plan adds a pin with the next number and opens the text popover
- [x] 2.4 Click on a pending pin opens the popover with its text and a Remove button
- [x] 2.5 Drag a pending pin to change its position, with a 4 pixel click threshold and clamping to the plan
- [x] 2.6 Drag an annotation marker to record a move; click a moved marker to undo it
- [x] 2.7 Detect stale moves by label and list them without applying them
- [x] 2.8 Render the pending list below the legend
- [x] 2.9 Add styles in `src/scripts/pin-tool.css` for pending pins, moved markers, the popover and the pending list
- [x] 2.10 Add the "Enlarge plan" toggle, remembered across page loads

- [x] 2.11 Click an annotation marker to add, edit or clear a pending note on it, stored under `notes` and marked on the plan

## 3. Processing skill

- [x] 3.1 Write `.claude/skills/process-pins/SKILL.md` with the procedure from the design

## 4. Verification

- [x] 4.1 Under `pnpm dev`, add, describe, drag and remove pins on a real plan and confirm the file content after each step
- [x] 4.2 Drag a marker, undo it, drag it again, then edit the note's label by hand and confirm the move shows as stale
- [x] 4.3 Confirm whether writing the pins file reloads the page, and exclude it from the watcher if it gets in the way
- [x] 4.4 Run `pnpm build` with a pins file present and confirm the built HTML and `dist/` contain no trace of the pin tool
- [x] 4.5 Process a set of real pins with the skill and confirm the note, the plan and the removed pins file
