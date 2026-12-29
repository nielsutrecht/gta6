## 1. Captures

- [x] 1.1 Capture the area at MapLibre zoom 14 with only the map picture visible
- [x] 1.2 Stitch the captures into `maps/img/leonida-capture-2x.png` and record the capture scale in `maps/leonida.json`

## 2. Tracer

- [x] 2.1 Add the capture scale option; write coordinates in map units
- [x] 2.2 Reclassify mixed edge pixels, and add light and dark classes for buildings and parks
- [x] 2.3 Contour each class at sub-pixel precision with marching squares
- [x] 2.4 Write bends as curves and keep corners sharp
- [x] 2.5 Regenerate `maps/leonida.svg` and compare it with the capture, whole and zoomed in

## 3. Page

- [x] 3.1 Load the drawing as a file under the markers in `AreaMap.astro`
- [x] 3.2 Check that the map stays sharp when zoomed and that markers still sit on their banks

## 4. Verification

- [x] 4.1 `pnpm build`, restart the dev server, view the map page in a browser at several zoom levels
