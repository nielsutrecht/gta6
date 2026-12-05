## Why

The heist location notes in `locations/` are only readable as raw markdown files on one machine. A static site, built and published automatically on every push, makes them readable from anywhere (including a phone next to the console) and gives later work, such as SVG floor plans and skills that add locations, a place to land.

## What Changes

- Add an Astro project in the repo root that renders every note in `locations/<category>/<slug>.md` as a page, plus an index page with a plain list of locations per category.
- Move each note's title and summary table into frontmatter (`title` and an ordered `summary` of label and text pairs). The site renders the heading and the summary table from it.
- Trim the Maps section of each note to text only. Screenshots are capture input and are not published; they are ignored by git from the first commit. SVG floor plans follow in a separate change (`add-svg-floorplans`).
- Add a GitHub Actions workflow that builds the site on every push to `main` and deploys it to GitHub Pages at `https://nielsutrecht.github.io/gta6/`.
- Make the first commit of the repo (notes, site, `.claude/`, `openspec/`) and push it to the public repo `nielsutrecht/gta6`.

## Capabilities

### New Capabilities
- `site-rendering`: How location notes become pages: the content source and frontmatter contract, the index and location pages, the URL structure under the `/gta6` base path, and the rule that screenshots are never part of the repo or the site.
- `site-deployment`: How the site is published: the build on push to `main`, deployment to GitHub Pages, and the behaviour when a build fails.

### Modified Capabilities

None. There are no existing specs.

## Impact

- **New files**: `package.json`, `pnpm-lock.yaml`, `astro.config.mjs`, `tsconfig.json`, `src/` (content config, layout, two routes), `.github/workflows/deploy.yml`, `.gitignore`.
- **Changed files**: all five notes in `locations/` (frontmatter added, `#` heading and summary table removed from the body, Maps section trimmed).
- **Dependencies**: `astro` (7.x) as the only npm dependency. Node 22.23 or newer locally, Node 24 on CI.
- **External systems**: the public GitHub repo `nielsutrecht/gta6`, with its Pages source set to GitHub Actions.
- **Not affected**: the screenshots in `locations/*/img/` stay on disk, untracked.
