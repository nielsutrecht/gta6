## Context

All page colours are seven CSS variables in `src/layouts/Base.astro`, and the floor plan has thirteen more. Both sets exist twice, for light and for dark, switched by `prefers-color-scheme`.

The palette comes from the stylesheets and computed colours of rockstargames.com/VI, read on 29 Dec 2026. That page is dark only. A throwaway preview of the index, a bank page and the map was shown to the user and approved. The softer body text and the index link style were described then, but were not in the preview.

## Goals / Non-Goals

**Goals:**
- The mood of the GTA VI site, with notes that stay easy to read during play.
- One set of colours to maintain.

**Non-Goals:**
- Rockstar's logo, artwork or fonts.
- A theme switch.
- Gradient headings, panels or glows.
- New colours for the area map, its markers or the plan markers.

## Decisions

### Dark only
Both `prefers-color-scheme` blocks go, and `color-scheme` becomes `dark` so scrollbars and form controls match. Alternative considered: keeping light mode with a palette of our own. The user does not want it, and it doubles every colour decision.

### Page colours

| Variable | Value | Origin | Contrast on `--bg` |
|---|---|---|---|
| `--bg` | `#0c0d1b` | Rockstar background | |
| `--fg` | `#e5ddff` | Rockstar pale lavender text | 14.8 |
| `--heading` (new) | `#ffffff` | Rockstar headings | 19.3 |
| `--muted` | `#ccc2f5` | Rockstar secondary text | 11.6 |
| `--accent` | `#ffb2c6` | Rockstar button pink | 11.4 |
| `--line` | `#2f2e52` | Rockstar panel indigo | decorative |
| `--ok` | `#7fce9d` | unchanged | 10.3 |
| `--warn` | `#e5b565` | unchanged | 10.2 |

Body text is lavender instead of pure white, because white on near-black is harsh in long notes. White is kept for `h1`, `h2`, `h3` and the site name.

### Sunset line under the header
A 3 px bottom border on the header with `linear-gradient(90deg, #ffd687, #fc5243 50%, #9d2f6a)`, the colours of Rockstar's sunset gradient. It is as wide as the text column, as in the preview. Alternative considered: the full window width. The column width was what the user approved.

### Floor plan colours
Lot `#17172b`, floor `#2f2e52`, wall `#a59fd0`. The marker colours are those of today's dark palette: they carry meaning and must stay distinct. They have more contrast on the indigo floor (3.3 to 4.9) than on today's dark floor (2.1 to 3.1).

### Underline on hover for index table links only
In the "Location" column every row is a link, so the column and the colour already say so. Links in running text keep their underline, since colour alone would not be enough there.

## Risks / Trade-offs

- The bright map stands out against navy → accepted; it matches the map in the game.
- Reading outdoors is harder on a dark site → accepted with the choice for dark only; contrast is well above the minimum.
- The lot is only slightly lighter than the page → intended, since it is background; the walls and the floor carry the plan.
- Body text and index links differ from the preview → checked with the user before the change is called done.
