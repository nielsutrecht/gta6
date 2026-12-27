## Why

Some of what we learn holds for every bank: which list a bank is on, how doors and safes behave, what fences pay, how heat works. Location notes are the wrong place for it, and a loose file in the repository is not on the site.

## What Changes

- Every Markdown file directly in `docs/` becomes a general page at `/gta6/guides/<slug>/`, with a title and an "updated" date in frontmatter.
- The index lists general pages under a "General" heading above the locations.
- A first page, `docs/general.md`, collects the general findings from our runs and from web guides, marked verified or reported. The earlier `docs/payout-levels.md` is merged into it.

Written after the fact: the page was built on 27 Dec 2026 before this change was proposed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `site-rendering`: general pages as a second kind of content, and their listing on the index.

## Impact

- `src/content.config.ts`: a `guides` collection over `docs/*.md`.
- `src/pages/guides/[slug].astro`: the page.
- `src/pages/index.astro`: the "General" section.
- `docs/general.md` added, `docs/payout-levels.md` removed.
- No new dependencies.
