## Why

Adding a marker to a floor plan needs a position in plan coordinates, which today only Claude can produce by reading a screenshot. The player knows where things are ("that is the vault door") but has no way to point at the plan. Corrections such as "3 is the front door" already work well in chat, so the missing piece is only the pointing.

## What Changes

- A pin tool on the location page, available only under the dev server (`pnpm dev`) on the laptop where the Claude session runs.
- Clicking the plan drops a numbered pending pin. Numbers continue after the note's annotations, so one numbering covers markers and pins.
- A pin can carry an optional short text, typed in the browser. Without text, the player tells Claude in chat what the pin is.
- Clicking an existing marker lets the player attach a note to it, for example to say what a "Possible door" turned out to be.
- Pending pins and existing markers can be dragged to fix their position. A dragged marker is recorded as a pending move; the browser never rewrites the note.
- Pins and moves are stored in a sidecar file next to the note, `locations/<category>/<slug>.pins.json`, which is ignored by git and never part of the built site.
- A project skill documents how Claude processes pending pins: turn pins into annotations, apply moves, update the prose, clear the file.

The existing flow for a new location stays as it is: the player supplies screenshots, Claude traces the plan and writes the note with the basic information.

## Capabilities

### New Capabilities
- `plan-pinning`: dropping, describing, moving and removing pending pins on a floor plan in dev mode, how they are stored, and how they are processed into annotations.

### Modified Capabilities

None. The annotation contract, the plan display and the built site are unchanged.

## Impact

- `src/components/FloorPlan.astro`: a dev-only data attribute and script tag for the pin tool.
- `src/scripts/pin-tool.js` and `pin-tool.css`: the tool and its styles, served by the dev server only.
- `astro.config.mjs` plus a new `src/integrations/pins.mjs`: dev-server-only endpoint that reads and writes pins files.
- `.gitignore`: ignore `locations/**/*.pins.json`.
- `.claude/skills/process-pins/SKILL.md`: the processing procedure.
- Workflow: annotating happens under `pnpm dev`, not `pnpm preview`.
- No new dependencies. No change to the published site.
