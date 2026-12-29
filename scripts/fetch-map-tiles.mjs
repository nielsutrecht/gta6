// Fetch the map tiles of the area map into public/map-tiles/.
//
//   pnpm fetch-map-tiles
//
// The tiles come from https://github.com/rolux/gtadb.org (CC BY 4.0), always
// from the commit pinned in src/lib/map-tiles.mjs. Uses only Node and git, so
// the deploy workflow can run it before installing anything.

import { execFileSync } from 'node:child_process';
import { cpSync, copyFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COMMIT, LEVELS, tileCount } from '../src/lib/map-tiles.mjs';

const REPOSITORY = 'https://github.com/rolux/gtadb.org.git';
const SOURCE = 'maps/tiles/6/day';
const target = join(import.meta.dirname, '..', 'public', 'map-tiles');
const marker = join(target, 'commit.txt');

if (existsSync(marker) && readFileSync(marker, 'utf8').trim() === COMMIT) {
  console.log(`Map tiles of ${COMMIT.slice(0, 7)} are already present.`);
  process.exit(0);
}

const work = mkdtempSync(join(tmpdir(), 'map-tiles-'));
const git = (...args) => execFileSync('git', args, { cwd: work, stdio: 'inherit' });

try {
  // Only the pinned commit, and only the files of the levels in use.
  git('init', '--quiet');
  git('remote', 'add', 'origin', REPOSITORY);
  git('sparse-checkout', 'set', '--no-cone', '/LICENSE-DATA', ...LEVELS.map((_, z) => `/${SOURCE}/${z}/`));
  git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', COMMIT);
  git('-c', 'advice.detachedHead=false', 'checkout', '--quiet', 'FETCH_HEAD');

  LEVELS.forEach((_, z) => {
    const count = readdirSync(join(work, SOURCE, String(z))).filter((name) => name.endsWith('.jpg')).length;
    if (count !== tileCount(z)) throw new Error(`level ${z} has ${count} tiles, expected ${tileCount(z)}`);
  });

  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  LEVELS.forEach((_, z) => cpSync(join(work, SOURCE, String(z)), join(target, String(z)), { recursive: true }));
  copyFileSync(join(work, 'LICENSE-DATA'), join(target, 'LICENSE-DATA.txt'));
  // Last, so an interrupted run is not taken for a complete one.
  writeFileSync(marker, `${COMMIT}\n`);
  console.log(`Fetched ${LEVELS.reduce((sum, _, z) => sum + tileCount(z), 0)} map tiles of ${COMMIT.slice(0, 7)}.`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
