## Context

The repo holds five markdown notes in `locations/<category>/<slug>.md` across three categories (`banks`, `jewelry-stores`, `payday-loans`), with 15 screenshots in `img/` folders beside them. There is no code, no `package.json` and no commit yet. Git is initialised on `main` with `origin` set to `git@github.com:nielsutrecht/gta6.git`, which exists and is empty.

Each note starts with a `#` title, then a two-column summary table with an empty header row, a legend line, and free-form `##` sections. The summary rows vary per note: seven labels appear in all five notes, and `Status`, `Our take`, `Street` and `Safe code` appear in some. Values are free text. Each note has a Maps section that embeds one floor plan screenshot and lists the other screenshot files. There are no links between notes.

Decisions already made with the owner: host on GitHub Pages from a public repo named `gta6`; a plain list per category on the index; frontmatter now; screenshots are input only and never enter the repo; SVG floor plans and annotation data are a separate, later change; skills for adding locations come after that.

## Goals / Non-Goals

**Goals:**
- Every note in `locations/` is a page on a public site, rebuilt on every push to `main`.
- Adding a location is adding one markdown file: no registration step and no code change.
- Notes carry their title and summary as structured frontmatter, so later skills can write them and later pages can read them.
- No screenshot is ever committed or published.

**Non-Goals:**
- SVG floor plans, annotations, or any image on the site (change `add-svg-floorplans`).
- Status, take or verdict on the index; filtering, search or tags.
- Typed summary fields (enums, numbers).
- Skills or workflows for adding locations.
- A custom domain, analytics, or pull request previews.

## Decisions

### Astro project in the repo root, pnpm, one dependency
The site lives at the root (`astro.config.mjs`, `src/`) and the notes stay in `locations/`. `astro` 7.x is the only dependency.
- *Alternative: a `site/` subfolder.* Rejected: the repo exists for the notes and their site, so a subfolder only adds path prefixes to the workflow and the content loader.
- *Alternative: the `create astro` template.* Rejected: it brings sample content and config that would be deleted straight away.

### Notes stay in `locations/`, loaded with a glob loader
`src/content.config.ts` defines one collection, `locations`, with `glob({ pattern: '*/*.md', base: './locations' })`. The entry id is `<category>/<slug>`, so the category and the slug come from the path and are not repeated in frontmatter.
- *Alternative: move notes to `src/content/`.* Rejected: the notes are the primary content of the repo and later skills will write there; a path under `src/` would bury them.
- The pattern `*/*.md` is exactly one folder deep on purpose. A markdown file placed deeper, or directly in `locations/`, is not a location.

### Frontmatter: `title` plus an ordered `summary` of text pairs
```yaml
---
title: Lombank, Peacock Bay
summary:
  Type: Small bank (bank job)
  Street: SW 5th Ave
  Verdict: Worth it for a small bank
---
```
The schema is `title: string` and `summary: record of string to string`, both required, with summary values coerced to strings. The page renders `title` as the `h1` and `summary` as a two-column table in the order written.
- *Alternative: typed fields (`security: enum`, `takeMin: number`).* Rejected for now: values are prose ("Done once, clean getaway"), the label set varies per note, and nothing on the site reads individual fields yet. A field is promoted to a typed one when a page needs it.
- *Alternative: keep the table in the body and parse it.* Rejected: parsing rendered markdown for data is fragile, and the owner chose frontmatter.
- Values that contain `: ` or start with a YAML special character are quoted. The schema validation at build time catches a note where this was missed.
- Summary values render as plain text. Markers such as "(reported)" inside a value stay as written.

### Routes and base path
- `/` is the index: one section per category, each a list of links by title. Categories and titles are sorted alphabetically. The category label is the folder name with hyphens replaced by spaces and the first letter capitalised (`payday-loans` becomes "Payday loans").
- `/<category>/<slug>/` is the location page: breadcrumb, `h1`, summary table, then the rendered body.
- `astro.config.mjs` sets `site: 'https://nielsutrecht.github.io'`, `base: '/gta6'` and `trailingSlash: 'always'`. All internal links go through one helper that prefixes the base, so a later move to a custom domain is a one-line config change.

### One layout, plain CSS, no client framework
A single `Base.astro` layout holds the page shell and a global stylesheet with light and dark colours from `prefers-color-scheme`. The only script is a few lines on the location page that add a class to bold "(verified …)" and "(reported …)" markers so they can be coloured.
- *Alternative: a remark plugin to tag the markers at build time.* Rejected for now: more machinery than five lines of script, and the page reads fine without the colouring if the script does not run.

### Screenshots are ignored by git and removed from the notes
`.gitignore` contains `locations/**/img/`. The files stay on disk where they are. Each note's Maps section loses its image embed and its list of screenshot files; any sentence there that records information (for example "the store icon overlaps the east wall") is kept or moved to Layout. If nothing is left, the section is removed. Change `add-svg-floorplans` reintroduces a map.
- Because nothing has been committed yet, the screenshots never enter history.
- Astro fails the build on a markdown image whose file is missing, so a leftover embed is caught locally and on CI.
- Whether the screenshots later move to an `inbox/` folder is decided in `add-svg-floorplans`, which defines the input workflow.

### Deployment: `withastro/action` and `actions/deploy-pages`
`.github/workflows/deploy.yml` runs on push to `main` and on `workflow_dispatch`. A `build` job checks out the repo and runs `withastro/action@v6` (installs with pnpm from the lockfile, builds, uploads the Pages artifact) on Node 24. A `deploy` job runs `actions/deploy-pages@v5` in the `github-pages` environment. Permissions are `contents: read`, `pages: write`, `id-token: write`. Concurrency group `pages` without cancelling a running deploy.
- *Alternative: build to a `gh-pages` branch.* Rejected: it puts build output in git history and needs a write token; the artifact route is the current GitHub default.
- The Pages source is set to "GitHub Actions" once, with `gh api`, as part of this change.
- Node 24 on CI because it is the active LTS; local Node 25 also satisfies Astro's `>=22.23.4`.

### One first commit containing everything
The first commit holds the migrated notes, the site, the workflow, `.claude/` and `openspec/`. `.claude/settings.local.json` is ignored.

## Risks / Trade-offs

- [Notes are less readable raw on GitHub: the title and table become a frontmatter block] → Accepted by the owner; the site is the reading surface.
- [A note with missing or malformed frontmatter breaks the whole build] → Intended: the build fails with the file name, the previous deployment stays live, and the future add-location skill will write valid frontmatter.
- [The site goes live with no maps at all] → Accepted; `add-svg-floorplans` follows, and the site gives a place to judge those plans.
- [The repo and site are public, including `.claude/` and `openspec/`] → Reviewed: they contain OpenSpec commands, skills and specs, nothing sensitive. Local settings are ignored.
- [Astro 7 is recent and its APIs may differ in detail from what this design assumes] → The design relies only on content collections with the glob loader, `getStaticPaths` and `render`; check the Astro docs at implementation time if the build disagrees.
- [Enabling Pages through the API can fail on a repo with no workflow run yet] → Set the source before the first push; if the API refuses, push first and set it then, and re-run the workflow.

## Migration Plan

1. Migrate the five notes to frontmatter and trim their Maps sections.
2. Build and preview locally; check every page.
3. Set the Pages source to GitHub Actions, commit, push to `main`.
4. Watch the workflow run and check the live URL.

Rollback: the site has no state. Reverting a commit and pushing redeploys the previous version; disabling Pages in the repo settings takes the site down.

## Open Questions

None for this change. The location of the raw screenshots (`img/` beside the notes or a top-level `inbox/`) is left to `add-svg-floorplans`.
