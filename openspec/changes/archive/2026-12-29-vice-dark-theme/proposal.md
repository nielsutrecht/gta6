## Why

The site's colours are generic, and its light mode was a default from the first proposal that nobody asked for. Rockstar's GTA VI site has a recognisable look, near-black navy with pastel text, that suits these notes and stays readable.

## What Changes

- The site gets one dark colour scheme based on rockstargames.com/VI: navy background, pale lavender body text, white headings, lavender secondary text and pink links.
- **BREAKING**: light mode is removed. Readers whose system is set to light get the dark site too.
- A thin sunset gradient line replaces the grey line under the site header.
- Floor plans get an indigo floor with lot and wall colours to match. Marker colours stay as they are.
- Links in the index tables show their underline only on hover and keyboard focus.

Unchanged: the colours of the verified and reported marks, and the area map, which keeps the game's own map colours.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `site-rendering`: one dark colour scheme instead of following the reader's preference, a contrast minimum, the header line, and the underline of index table links.
- `floorplan-display`: plans use the site's dark palette instead of a light or dark one.

## Impact

- `src/layouts/Base.astro`: colour variables, header line, heading colour, index link style, floor plan colours.
- `src/scripts/pin-tool.css`: a comment that mentions both colour schemes. The dev-only pin tool takes its colours from the same variables.
- No changes to notes, floor plan files or the map. No new dependencies.
