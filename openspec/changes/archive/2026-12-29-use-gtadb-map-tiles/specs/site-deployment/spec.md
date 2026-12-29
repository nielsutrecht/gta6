## ADDED Requirements

### Requirement: Map tiles are fetched during deployment
The workflow SHALL fetch the map tiles from the commit of `rolux/gtadb.org` that is pinned in this repository before it builds the site. When the fetch fails or gives an incomplete set, the workflow SHALL fail and SHALL NOT deploy.

#### Scenario: Upstream changes
- **WHEN** gtadb.org publishes new tiles and the site is redeployed without a change to the pinned commit
- **THEN** the deployed tiles are the same as before

#### Scenario: Upstream unavailable
- **WHEN** the pinned commit cannot be fetched
- **THEN** the workflow run is marked failed, and the live site still serves the previous version
