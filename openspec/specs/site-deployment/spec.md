# site-deployment Specification

## Purpose
How the site is built and published to GitHub Pages from GitHub Actions.
## Requirements
### Requirement: A push to main publishes the site
The repository SHALL have a GitHub Actions workflow that, on every push to `main`, builds the site from the repository contents and deploys it to GitHub Pages at `https://nielsutrecht.github.io/gta6/`. No build output SHALL be committed to the repository.

#### Scenario: Content change goes live
- **WHEN** a commit that changes a location note is pushed to `main`
- **THEN** the workflow runs, and after it succeeds the live site shows the changed note

#### Scenario: Build output is not in git
- **WHEN** the repository is inspected after a deployment
- **THEN** it contains no `dist/` folder and no branch holding built pages

### Requirement: The deployment can be started by hand
The workflow SHALL be runnable manually from GitHub without a new commit.

#### Scenario: Manual run
- **WHEN** the workflow is started with "Run workflow" on `main`
- **THEN** the site is rebuilt and redeployed from the current `main`

### Requirement: A failed build leaves the live site unchanged
When the build fails, the workflow SHALL fail visibly and SHALL NOT deploy. The previously deployed site SHALL remain live.

#### Scenario: Invalid note is pushed
- **WHEN** a commit with a note that fails frontmatter validation is pushed to `main`
- **THEN** the workflow run is marked failed, and the live site still serves the previous version

### Requirement: Builds are reproducible
The CI build SHALL install dependencies from the committed lockfile and SHALL use a pinned major version of Node that satisfies the site's engine requirement.

#### Scenario: Lockfile out of step with package.json
- **WHEN** `package.json` is changed without updating the lockfile and pushed to `main`
- **THEN** the install step fails and nothing is deployed

### Requirement: The workflow has only the permissions it needs
The workflow SHALL declare read-only access to repository contents, plus only the permissions required to deploy to GitHub Pages.

#### Scenario: Permissions declared
- **WHEN** the workflow file is read
- **THEN** its permissions are `contents: read`, `pages: write` and `id-token: write`, and no other write permission is granted

### Requirement: Map tiles are fetched during deployment
The workflow SHALL fetch the map tiles from the commit of `rolux/gtadb.org` that is pinned in this repository before it builds the site. When the fetch fails or gives an incomplete set, the workflow SHALL fail and SHALL NOT deploy.

#### Scenario: Upstream changes
- **WHEN** gtadb.org publishes new tiles and the site is redeployed without a change to the pinned commit
- **THEN** the deployed tiles are the same as before

#### Scenario: Upstream unavailable
- **WHEN** the pinned commit cannot be fetched
- **THEN** the workflow run is marked failed, and the live site still serves the previous version

