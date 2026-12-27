## Context

The site renders one kind of content, location notes. General findings had one home, `docs/payout-levels.md`, which was not published.

## Goals / Non-Goals

**Goals:**
- General notes on the site, in the same style and with the same verified/reported marks as location notes.
- Adding another general page takes one Markdown file.

**Non-Goals:**
- Categories, ordering or navigation between general pages.
- Linking individual location notes to sections of a general page.

## Decisions

### A second content collection over `docs/`
`guides` loads `docs/*.md` with a `title` and an `updated` date. Alternative considered: a single hard-coded page. A collection costs the same and takes more pages without code.

### Pages live under `/guides/`
A fixed prefix cannot collide with a location category, since the static route wins over `[category]/[slug]`.

### One page for now
Payout levels moved into `docs/general.md` so each fact has one place.

## Risks / Trade-offs

- A location category named `guides` would be shadowed → none exists, and the name is unlikely for a location.
- Reported facts come from fan guides that disagree → every line carries its mark, and the page says so in its legend.
