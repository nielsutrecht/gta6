## Context

`AreaMap.astro` shows `maps/leonida.svg` as one image, with marker links placed over it by percentage. `map-view.js` zooms and pans that layer with a CSS transform. Without scripting the image and links are simply shown whole.

The tiles are in `maps/tiles/6/day` of `rolux/gtadb.org`, named `{z}/{z},{y},{x}.jpg` (y before x), 256 px each. The world is 32,768 m square, game coordinates run from -16384 to +16384 on both axes, and north is up. At level `z` one pixel is `32 / 2^z` metres:

```
px = (gx + 16384) / (32 / 2^z)
py = (16384 - gy) / (32 / 2^z)
```

Each level is a full rectangle of tiles, checked against the file list:

| Level | x | y | Files |
|---|---|---|---|
| 0 | 0-2 | 0-3 | 12 |
| 1 | 1-5 | 1-6 | 30 |
| 2 | 2-10 | 2-12 | 99 |
| 3 | 4-20 | 4-25 | 374 |
| 4 | 8-41 | 8-51 | 1,496 |
| 5 | 17-83 | 17-103 | 5,829 |

## Goals / Non-Goals

**Goals:**
- Any location in Leonida can be placed.
- The map keeps working without scripting.
- The tiles stay out of our repository.

**Non-Goals:**
- Level Z6. It shows the same buildings with sharper edges and would raise the total to 31,022 files, 86 MB. It can be added later without changing positions.
- Code, landmarks or features from gta6-map.
- A switch between a light and a dark map.
- Labels, search, or placing the four locations that have no position yet.

## Decisions

### Extend our own map view instead of adding Leaflet
The current script already handles wheel, pinch, drag, buttons and clicks on markers. It lacks only the choice and loading of tiles, which is a small addition because every level is a plain rectangle. The markers stay server-rendered links. Alternative considered: Leaflet. It is well tested, but it would replace the working controls and create the markers in script, so the version without scripting would have to be built separately.

### The Z1 tiles are the base layer, in the HTML
The page contains the 30 Z1 tiles (160 KB) as images, placed by percentage. That is the whole map without scripting, and the background while finer tiles load. Alternative considered: a generated overview image. It needs an extra build step for the same picture.

### Map extent
The frame covers the Z5 rectangle, the tightest of the six: 17,152 m wide and 22,272 m high, `gx` from -12032 to 5120 and `gy` from 12032 to -10240. Tiles of lower levels that stick out are clipped. Percentages for tiles and markers are relative to this extent.

### Finer tiles in a layer of their own
With scripting, a layer between the base tiles and the markers holds the tiles in view plus a margin of one. The level is the lowest with at least one image pixel per device pixel, up to Z5. The layer places tiles at their natural size and is scaled only by the remaining factor, between levels. Scaling tiny percentage-sized images by a factor of 25 or more risks blur and visible seams. Tiles of the previous level stay until the new ones have loaded.

Zoom is limited to 2 screen pixels per metre, so Z5 is enlarged at most twice. The limit follows from the frame width instead of today's fixed factor of 10.

### Dark by a CSS filter
gtadb.org has only day tiles. The Night mode of gta6-map is a CSS filter over those same tiles, and the map uses that look, always on:

```
filter: brightness(0.76) contrast(1.16) saturate(0.86) hue-rotate(8deg);
```

The filter goes on one element that holds the base tiles and the finer tiles, not on the markers, which keep their colours. The frame background becomes a matching dark water colour. It works without scripting. Alternative considered: darkening the tiles when they are fetched. It means re-encoding 7,840 JPEGs, and fetching again for every change of tone.

### Game coordinates in the notes
`map: [gx, gy]` in metres, with `gy` increasing to the north. These do not depend on tiles, levels or extent, and match the coordinates other GTA VI maps built on gtadb.org use. Alternative considered: keeping our units and converting in the build. It would tie every new position to a drawing that no longer exists.

An old value such as `[778, 661]` is also valid as game coordinates, so the build cannot detect a note that was missed. All notes are therefore converted in the same commit as the new map.

### Converting the 12 positions
The old capture was matched with the Z4 tiles at 93 patches spread over the whole drawing. All of them fit one conversion, with a mean error of 0.09 m and at most 0.7 m:

```
gx = 2 * x - 2912
gy = 2126 - 2 * y
```

A first fit on three banks that are also gtadb.org landmarks was 8 to 13 m off and was dropped. Every converted position was compared with the old one on a crop of both maps.

### Fetch from a pinned commit with git
`scripts/fetch-map-tiles.mjs` does a shallow, blobless, sparse fetch of commit `bc04e5508f52104bdf5a3a741f55aefef20243de` into a temporary folder and copies levels 0 to 5 and `LICENSE-DATA` to `public/map-tiles/`. A trial took 4 seconds and gave 7,840 files, 26 MB. It checks the file count per level, then writes the commit to a marker file. When that file already names the pinned commit, it does nothing.

It uses only Node and git, so the workflow runs it before the install step. At 4 seconds a CI cache is not worth it. Alternatives considered: committing the tiles, which puts 26 MB of binaries in history for good; and loading them from gtadb.org in the reader's browser, which uses their bandwidth and breaks when they change paths.

### A missing tile set fails the build
`AreaMap.astro` checks the marker file and throws with the command to run. Otherwise a build without tiles would publish an empty map.

### Credit
Below the map: "GTA VI Map Tiles (CC BY 4.0)", the wording gtadb.org asks for, with links to map.gtadb.org and the licence, and a note that the colours are darkened: the licence asks to indicate changes. `LICENSE-DATA` is published with the tiles.

## Risks / Trade-offs

- The pinned commit or the repository disappears → the deploy fails and the live site stays up. The tiles can then be taken from a local copy and hosted ourselves.
- The game's map art belongs to Rockstar, whatever licence gtadb.org puts on the tiles → the same situation as with the traced drawing; the site stays non-commercial and credits its source.
- A wrong conversion puts markers on the wrong building → every marker is checked against its location note.
- On the whole state the Vice City markers overlap → zooming separates them, and the list below links to every location.
- The map is taller than wide → on desktop its height is limited to the window, so the page can still be scrolled past it.
- 7,840 extra files slow the upload of the site → measure in the first deploy.

## Migration Plan

One commit holds the new map and the converted notes. Rolling back is reverting that commit. Existing clones have to run `pnpm fetch-map-tiles` once.
