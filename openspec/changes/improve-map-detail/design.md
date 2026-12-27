## Context

`maps/leonida.svg` was traced from nine screenshots at one capture pixel per map unit. The tracer follows pixel edges and simplifies them with a tolerance of about one pixel, which gives staircase remnants, angular coastlines and merged buildings. The source map has more detail at higher zoom.

## Goals / Non-Goals

**Goals:**
- Outlines that look drawn, not traced from pixels, at up to about four times zoom.
- Individual buildings and continuous thin roads.
- No change to map coordinates.

**Non-Goals:**
- Extending the map beyond the current area.
- Labels, or anything new on top of the map.
- A tile pyramid.

## Decisions

### Twice the capture resolution, same map units
Captures are taken at MapLibre zoom 14 instead of 13. The tracer takes the number of capture pixels per map unit and divides coordinates by it, writing one decimal. The viewBox stays `0 0 3084 2234`. Alternative considered: four times. It needs well over a hundred captures and makes a drawing too large to serve.

### Sub-pixel contours instead of pixel edges
For each class the tracer blurs the class mask slightly and contours it at one half with marching squares, interpolating along cell edges. This places outlines between pixels and removes the staircase.

### Edge pixels take the class of the side they resemble
A pixel on the edge between two areas has a mixed colour that can match a third class: land next to water mixes into building blue, which drew a false rim along every shore. A pixel whose colour lies between its two opposite neighbours is reclassified to the neighbour it resembles most. The middle of a thin line is not between its neighbours and is kept. A median filter was tried first and dropped: it removed jetties and thin roads.

### Curves for bends, lines for corners
An outline vertex with a small turning angle is written as the control point of a quadratic curve between the midpoints of its edges; a vertex with a large turn stays a corner. Coastlines and road bends come out smooth and building corners stay square.

### More tones
Buildings and parks each get a light and a dark class, as the game and the source draw them. Water stays at two tones, smoothed more strongly than the land classes.

### The drawing is a separate file
The page references the SVG as an image under the marker layer instead of inlining it. The file is cached, the page stays small, and the markers and links are unaffected. The browser redraws the image sharply when the map is zoomed.

## Risks / Trade-offs

- The drawing is 3.1 MB, 1.1 MB compressed → acceptable as a cached file for now; raise the simplification tolerance or drop the smallest buildings if the map grows.
- Outlines still wobble slightly where building and ground colours are close → the limit of a screenshot source at this resolution.
- Many captures in one go → the capture grid and stitch positions are computed, not placed by hand.
- An image is not styleable from the page → colours are fixed in the file, as they already were.
