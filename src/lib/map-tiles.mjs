// The tiles of the area map: where they come from and how they are laid out.
// Shared by scripts/fetch-map-tiles.mjs, AreaMap.astro and map-view.js.
//
// Positions are game coordinates in metres: gx to the east, gy to the north.

/** The commit of rolux/gtadb.org the tiles are taken from. */
export const COMMIT = 'bc04e5508f52104bdf5a3a741f55aefef20243de';

export const TILE_SIZE = 256;

/** The first and last tile of each level. Every tile in between exists. */
export const LEVELS = [
  { x0: 0, x1: 2, y0: 0, y1: 3 },
  { x0: 1, x1: 5, y0: 1, y1: 6 },
  { x0: 2, x1: 10, y0: 2, y1: 12 },
  { x0: 4, x1: 20, y0: 4, y1: 25 },
  { x0: 8, x1: 41, y0: 8, y1: 51 },
  { x0: 17, x1: 83, y0: 17, y1: 103 },
];
export const MAX_LEVEL = LEVELS.length - 1;

/** The game coordinate of the west and north edge of tile 0,0. */
const ORIGIN = 16384;

/** Metres per tile pixel at a level. */
export const metresPerPixel = (z) => 32 / 2 ** z;

/** Metres along one side of a tile. */
export const tileSpan = (z) => TILE_SIZE * metresPerPixel(z);

export const tileCount = (z) => {
  const { x0, x1, y0, y1 } = LEVELS[z];
  return (x1 - x0 + 1) * (y1 - y0 + 1);
};

/** The path of a tile below map-tiles/. The row comes before the column. */
export const tilePath = (z, x, y) => `${z}/${z},${y},${x}.jpg`;

// The map shows the area of the finest level, which is the smallest.
const finest = LEVELS[MAX_LEVEL];
const west = finest.x0 * tileSpan(MAX_LEVEL);
const north = finest.y0 * tileSpan(MAX_LEVEL);

/** Size of the map in metres. */
export const WIDTH = (finest.x1 + 1) * tileSpan(MAX_LEVEL) - west;
export const HEIGHT = (finest.y1 + 1) * tileSpan(MAX_LEVEL) - north;

/** Game coordinates to metres from the top left corner of the map. */
export const toMap = (gx, gy) => [gx + ORIGIN - west, ORIGIN - gy - north];

/** The top left corner of a tile, in metres from the top left corner of the map. */
export const tileCorner = (z, x, y) => [x * tileSpan(z) - west, y * tileSpan(z) - north];
