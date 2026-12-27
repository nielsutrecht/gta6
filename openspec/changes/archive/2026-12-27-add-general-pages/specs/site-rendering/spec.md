## ADDED Requirements

### Requirement: General pages
The site SHALL render every Markdown file directly in `docs/` as a general page at `/gta6/guides/<slug>/`, where the slug is the filename. Each file SHALL declare a `title` and an `updated` date (YYYY-MM-DD) in frontmatter, and the build SHALL fail when either is missing. The page SHALL show the title, the `updated` date and the rendered body, with the same "(verified)" and "(reported)" marks as location pages. The index SHALL list general pages by title under a "General" heading above the locations.

#### Scenario: General page is listed and rendered
- **WHEN** `docs/general.md` exists with a title and an `updated` date
- **THEN** the index links to `/gta6/guides/general/` under "General", and that page shows the title, the date and the body

#### Scenario: Missing date
- **WHEN** a file in `docs/` has no `updated` date
- **THEN** the build fails
