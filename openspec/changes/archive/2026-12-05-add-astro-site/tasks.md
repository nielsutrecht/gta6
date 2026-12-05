## 1. Repo hygiene

- [x] 1.1 Add `.gitignore` with `node_modules/`, `dist/`, `.astro/`, `.DS_Store`, `.claude/settings.local.json` and `locations/**/img/`
- [x] 1.2 Confirm with `git status` that no file under `locations/*/img/` is listed

## 2. Astro project

- [x] 2.1 Add `package.json` (private, `type: module`, pnpm as package manager, Node engine `>=22.23.4`, scripts `dev`, `build`, `preview`)
- [x] 2.2 Install `astro@^7` with pnpm and keep `pnpm-lock.yaml`
- [x] 2.3 Add `astro.config.mjs` with `site`, `base: '/gta6'` and `trailingSlash: 'always'`
- [x] 2.4 Add `tsconfig.json` extending `astro/tsconfigs/strict`

## 3. Content model

- [x] 3.1 Add `src/content.config.ts`: collection `locations`, glob loader `*/*.md` on `./locations`, schema with required `title` (string) and `summary` (record of string to string, values coerced to strings)
- [x] 3.2 Add `src/lib/locations.ts`: load and sort locations with category and slug from the entry id, `categoryLabel()`, and an `href()` helper that prefixes the base path

## 4. Migrate the notes

- [x] 4.1 For each of the five notes: add frontmatter with `title` and `summary` (rows in their current order, values quoted where YAML needs it), and remove the `#` heading and the summary table from the body
- [x] 4.2 For each note: remove the image embed and the screenshot file list from the Maps section; keep any sentence that records information (move it to Layout if the section would otherwise be empty) and remove the section if nothing is left
- [x] 4.3 Check that no note references `img/` any more (`grep -rn 'img/' locations --include='*.md'` returns nothing)

## 5. Pages and layout

- [x] 5.1 Add `src/layouts/Base.astro`: page shell, site name linking to the index, global CSS with light and dark colours, table, heading and marker styles
- [x] 5.2 Add `src/pages/index.astro`: one section per category, each a list of links by title, sorted as specified
- [x] 5.3 Add `src/pages/[category]/[slug].astro`: breadcrumb, `h1` from `title`, summary table from `summary`, rendered body, and the small script that classes "(verified …)" and "(reported …)" markers

## 6. Local verification

- [x] 6.1 `pnpm build` succeeds and produces the index plus five location pages
- [x] 6.2 `dist/` contains no `.jpg` file
- [x] 6.3 `pnpm preview`: open the index and every location page under `/gta6/`, follow every link, and check the summary rows and their order against each note
- [x] 6.4 Check one location page at 375 px width and in dark mode
- [x] 6.5 Negative check: temporarily remove `title` from one note, confirm the build fails naming the file, then restore it

## 7. Deployment

- [x] 7.1 Add `.github/workflows/deploy.yml`: triggers on push to `main` and `workflow_dispatch`; `build` job with `actions/checkout` and `withastro/action@v6` on Node 24; `deploy` job with `actions/deploy-pages@v5`; permissions and concurrency as in the design
- [x] 7.2 Set the Pages source of `nielsutrecht/gta6` to GitHub Actions with `gh api`
- [x] 7.3 Make the first commit (notes, site, workflow, `.claude/`, `openspec/`) and push `main` to `origin`
- [x] 7.4 Watch the workflow run to success; if Pages was not yet enabled when it ran, enable it and re-run
- [x] 7.5 Open `https://nielsutrecht.github.io/gta6/` and check the index and at least one location page live
