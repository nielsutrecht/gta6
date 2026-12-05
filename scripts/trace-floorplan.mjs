#!/usr/bin/env node
// Trace a floor plan screenshot of the in-game map into a base plan SVG.
//
//   pnpm trace <screenshot> <output.svg> [options]
//   pnpm trace <screenshot> --features
//
// The map draws three brightness bands: a dark background, a mid-tone lot and
// a light floor. Interior walls are lot-coloured gaps between floor areas.
// The output has two groups, "lot" and "floor", in screenshot pixel coordinates.

import { existsSync, statSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const USAGE = `Usage: pnpm trace <screenshot> <output.svg> [options]
       pnpm trace <screenshot> --features

After tracing, suggested annotations are printed for ATMs inside the building
and for light blocks on an outer wall that may be doors.

Options:
  --force             overwrite an existing output file
  --features          only print the suggested annotations; write no plan
  --door-length <r>   min,max length of a door candidate, in pixels   [35,90]
  --door-depth <r>    min,max depth of a door candidate, in pixels    [8,24]
  --floor-min <n>     lowest brightness (0-255) counted as floor      [131]
  --floor-max <n>     highest brightness counted as floor             [205]
  --lot-min <n>       lowest brightness counted as lot                [66]
  --min-region <n>    smallest floor region to keep, in pixels        [300]
  --simplify <n>      simplification tolerance, in pixels             [1.5]
  --straighten <box>  x0,y0,x1,y1: drop outline points inside this box, so the
                      wall runs straight through it. Use it where a map icon
                      sits on a wall. Repeatable.
  --paint <area>      floor:x0,y0,x1,y1, lot:... or none:...: treat this box as
                      floor, lot or background before tracing. Use it to cover
                      a map icon that lies inside a room. Repeatable.`;

function fail(message) {
  console.error(`trace: ${message}`);
  process.exit(1);
}

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      force: { type: 'boolean', default: false },
      features: { type: 'boolean', default: false },
      'door-length': { type: 'string', default: '35,90' },
      'door-depth': { type: 'string', default: '8,24' },
      help: { type: 'boolean', default: false },
      'floor-min': { type: 'string', default: '131' },
      'floor-max': { type: 'string', default: '205' },
      'lot-min': { type: 'string', default: '66' },
      'min-region': { type: 'string', default: '300' },
      simplify: { type: 'string', default: '1.5' },
      straighten: { type: 'string', multiple: true, default: [] },
      paint: { type: 'string', multiple: true, default: [] },
    },
  });
} catch (error) {
  fail(`${error.message}\n\n${USAGE}`);
}

if (args.values.help) {
  console.log(USAGE);
  process.exit(0);
}
const featuresOnly = args.values.features;
if (featuresOnly ? args.positionals.length < 1 : args.positionals.length !== 2) {
  fail(`expected a screenshot${featuresOnly ? '' : ' and an output path'}\n\n${USAGE}`);
}

const [input, output] = args.positionals;
const number = (name) => {
  const value = Number(args.values[name]);
  if (!Number.isFinite(value) || value < 0) fail(`--${name} must be a non-negative number`);
  return value;
};
const floorMin = number('floor-min');
const floorMax = number('floor-max');
const lotMin = number('lot-min');
const minRegion = number('min-region');
const tolerance = number('simplify');
const range = (name) => {
  const values = args.values[name].split(',').map(Number);
  if (values.length !== 2 || values.some((v) => !Number.isFinite(v))) fail(`--${name} expects min,max`);
  return values;
};
const doorLength = range('door-length');
const doorDepth = range('door-depth');
const parseBox = (text, option) => {
  const box = text.split(',').map(Number);
  if (box.length !== 4 || box.some((v) => !Number.isFinite(v))) {
    fail(`--${option} expects x0,y0,x1,y1, got "${text}"`);
  }
  return box;
};
const boxes = args.values.straighten.map((text) => parseBox(text, 'straighten'));
// Brightness that stands for each band when painting over part of the screenshot.
const bandLuma = { floor: (floorMin + floorMax) / 2, lot: (lotMin + floorMin) / 2, none: 0 };
const paints = args.values.paint.map((text) => {
  const [band, box] = text.split(':');
  if (!(band in bandLuma) || !box) fail(`--paint expects floor:x0,y0,x1,y1, lot:... or none:..., got "${text}"`);
  return { value: bandLuma[band], box: parseBox(box, 'paint') };
});

if (!existsSync(input)) fail(`screenshot not found: ${input}`);
if (!featuresOnly && existsSync(output) && !args.values.force) {
  fail(`${output} already exists; pass --force to overwrite it`);
}

// ---------------------------------------------------------------- pixels

const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const size = w * h;

const luma = new Float32Array(size);
for (let i = 0; i < size; i++) {
  luma[i] = 0.299 * data[i * 3] + 0.587 * data[i * 3 + 1] + 0.114 * data[i * 3 + 2];
}
// Features are detected on the screenshot as it is, before any painting.
const rawLuma = luma.slice();

for (const { value, box } of paints) {
  const [x0, y0, x1, y1] = box;
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) luma[y * w + x] = value;
  }
}

// ---------------------------------------------------------------- masks

/** Label 4-connected regions of pixels where mask equals `value`. */
function label(mask, value) {
  const labels = new Int32Array(size);
  const regions = [null];
  const stack = new Int32Array(size);
  for (let start = 0; start < size; start++) {
    if (mask[start] !== value || labels[start]) continue;
    const id = regions.length;
    const region = { id, area: 0, touchesEdge: false };
    let top = 0;
    stack[top++] = start;
    labels[start] = id;
    while (top) {
      const i = stack[--top];
      const x = i % w;
      const y = (i - x) / w;
      region.area++;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) region.touchesEdge = true;
      if (x > 0 && mask[i - 1] === value && !labels[i - 1]) (labels[i - 1] = id), (stack[top++] = i - 1);
      if (x < w - 1 && mask[i + 1] === value && !labels[i + 1]) (labels[i + 1] = id), (stack[top++] = i + 1);
      if (y > 0 && mask[i - w] === value && !labels[i - w]) (labels[i - w] = id), (stack[top++] = i - w);
      if (y < h - 1 && mask[i + w] === value && !labels[i + w]) (labels[i + w] = id), (stack[top++] = i + w);
    }
    regions.push(region);
  }
  return { labels, regions };
}

/** 3x3 erosion (keep = 1) or dilation (keep = 0) of a binary mask. */
function morph(mask, erode) {
  const out = new Uint8Array(size);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let hit = erode ? 1 : 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          const v = xx < 0 || yy < 0 || xx >= w || yy >= h ? 0 : mask[yy * w + xx];
          if (erode ? !v : v) hit = erode ? 0 : 1;
        }
      }
      out[y * w + x] = hit;
    }
  }
  return out;
}

/** Remove regions of set pixels smaller than `minArea`. */
function dropSmall(mask, minArea) {
  const { labels, regions } = label(mask, 1);
  for (let i = 0; i < size; i++) {
    if (labels[i] && regions[labels[i]].area < minArea) mask[i] = 0;
  }
}

/** Fill enclosed holes for which `shouldFill(hole)` is true. */
function fillHoles(mask, shouldFill, measure) {
  const { labels, regions } = label(mask, 0);
  if (measure) {
    for (let i = 0; i < size; i++) if (labels[i]) measure(regions[labels[i]], i);
  }
  for (let i = 0; i < size; i++) {
    const hole = regions[labels[i]];
    if (hole && !hole.touchesEdge && shouldFill(hole)) mask[i] = 1;
  }
}

// Floor: the light band. Opening removes thin bright lines along lot edges.
let floor = new Uint8Array(size);
for (let i = 0; i < size; i++) floor[i] = luma[i] >= floorMin && luma[i] <= floorMax ? 1 : 0;
floor = morph(morph(floor, true), false);
dropSmall(floor, minRegion);
// Holes in the floor are either map icons (very dark or very bright) or real
// wall stubs and pillars (lot-coloured). Fill the icons, keep the walls.
fillHoles(
  floor,
  (hole) => hole.area < 30 || (hole.area < 8000 && hole.wall / hole.area < 0.5),
  (hole, i) => {
    hole.wall = (hole.wall ?? 0) + (luma[i] >= lotMin && luma[i] < floorMin ? 1 : 0);
  },
);
dropSmall(floor, minRegion);

// Lot: everything that is not background, with the floor on top of it.
const lot = new Uint8Array(size);
for (let i = 0; i < size; i++) lot[i] = floor[i] || luma[i] >= lotMin ? 1 : 0;
dropSmall(lot, Math.max(minRegion * 5, 1500));
fillHoles(lot, (hole) => hole.area < 3000);

// ---------------------------------------------------------------- features

/** Size, bounding box, centre and oriented length and depth of each region. */
function measure(mask) {
  const { labels, regions } = label(mask, 1);
  for (const r of regions) {
    if (r) Object.assign(r, { x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0, sxx: 0, syy: 0, sxy: 0 });
  }
  for (let i = 0; i < size; i++) {
    const r = regions[labels[i]];
    if (!r) continue;
    const x = i % w;
    const y = (i - x) / w;
    r.x0 = Math.min(r.x0, x);
    r.x1 = Math.max(r.x1, x);
    r.y0 = Math.min(r.y0, y);
    r.y1 = Math.max(r.y1, y);
    r.sx += x;
    r.sy += y;
    r.sxx += x * x;
    r.syy += y * y;
    r.sxy += x * y;
  }
  for (const r of regions) {
    if (!r) continue;
    r.cx = r.sx / r.area;
    r.cy = r.sy / r.area;
    // A filled rectangle of length L has variance L^2 / 12 along its axis.
    const vxx = r.sxx / r.area - r.cx * r.cx;
    const vyy = r.syy / r.area - r.cy * r.cy;
    const vxy = r.sxy / r.area - r.cx * r.cy;
    const mean = (vxx + vyy) / 2;
    const spread = Math.hypot((vxx - vyy) / 2, vxy);
    r.length = Math.sqrt(12 * (mean + spread));
    r.depth = Math.sqrt(12 * Math.max(mean - spread, 0));
  }
  return regions.slice(1);
}

const features = [];
const floorBox = measure(floor).reduce(
  (box, r) => ({
    x0: Math.min(box.x0, r.x0),
    y0: Math.min(box.y0, r.y0),
    x1: Math.max(box.x1, r.x1),
    y1: Math.max(box.y1, r.y1),
  }),
  { x0: w, y0: h, x1: 0, y1: 0 },
);

// ATMs inside the building. The white ATM icon is always the same size and
// shows up as two bright regions: a tall one, and a wider one below and to
// the right of it. The green icon of a towable ATM outside is not bright
// enough to match, and is meant to be ignored.
{
  const bright = new Uint8Array(size);
  for (let i = 0; i < size; i++) bright[i] = rawLuma[i] > floorMax ? 1 : 0;
  const blobs = measure(bright).map((r) => ({ ...r, bw: r.x1 - r.x0 + 1, bh: r.y1 - r.y0 + 1 }));
  const between = (v, min, max) => v >= min && v <= max;
  for (const a of blobs) {
    if (!between(a.bw, 4, 9) || !between(a.bh, 13, 19)) continue;
    for (const b of blobs) {
      if (!between(b.bw, 8, 13) || !between(b.bh, 10, 15)) continue;
      if (!between(b.x0 - a.x0, 1, 6) || !between(b.y0 - a.y0, 8, 13)) continue;
      const x = Math.round((a.x0 + b.x1) / 2);
      const y = Math.round((a.y0 + b.y1) / 2);
      // Inside means on the floor: look for floor right around the icon.
      let onFloor = false;
      for (let yy = Math.max(0, y - 16); yy <= Math.min(h - 1, y + 16) && !onFloor; yy++) {
        for (let xx = Math.max(0, x - 14); xx <= Math.min(w - 1, x + 14); xx++) {
          if (floor[yy * w + xx]) onFloor = true;
        }
      }
      if (onFloor) features.push({ at: [x, y], kind: 'atm', label: 'ATM', status: 'verified' });
    }
  }
}

// Door candidates. The map draws some doors as a plain block set into an
// outer wall, in a different shade from the floor. In the outline such a
// block is a rectangular bump: out, along, and back in. A block that does
// not touch a room shows up as a small region of its own next to the floor.
{
  // Same cleaning as the floor, but keeping small regions.
  let detect = new Uint8Array(size);
  for (let i = 0; i < size; i++) detect[i] = luma[i] >= floorMin && luma[i] <= floorMax ? 1 : 0;
  detect = morph(morph(detect, true), false);
  dropSmall(detect, 150);
  fillHoles(
    detect,
    (hole) => hole.area < 30 || (hole.area < 8000 && hole.wall / hole.area < 0.5),
    (hole, i) => {
      hole.wall = (hole.wall ?? 0) + (luma[i] >= lotMin && luma[i] < floorMin ? 1 : 0);
    },
  );

  // Typical floor brightness, to tell a block from an ordinary bit of room.
  const histogram = new Uint32Array(256);
  let floorPixels = 0;
  for (let i = 0; i < size; i++) {
    if (floor[i]) (histogram[Math.round(rawLuma[i])]++, floorPixels++);
  }
  let floorLuma = 0;
  for (let seen = 0; floorLuma < 255 && seen + histogram[floorLuma] < floorPixels / 2; floorLuma++) {
    seen += histogram[floorLuma];
  }
  const differs = (value) => Math.abs(value - floorLuma) >= 8;
  const lumaAt = (x, y) => rawLuma[Math.min(h - 1, Math.max(0, Math.round(y))) * w + Math.min(w - 1, Math.max(0, Math.round(x)))];

  const cx = (floorBox.x0 + floorBox.x1) / 2;
  const cy = (floorBox.y0 + floorBox.y1) / 2;
  // (dx, dy) points from the building outwards through the block.
  const candidate = (x, y, dx, dy) => {
    const ns = dy < 0 ? 'north' : 'south';
    const ew = dx < 0 ? 'west' : 'east';
    const side =
      Math.abs(dx) > 2 * Math.abs(dy) ? `${ew} wall` : Math.abs(dy) > 2 * Math.abs(dx) ? `${ns} wall` : `${ns}${ew} side`;
    features.push({ at: [Math.round(x), Math.round(y)], kind: 'candidate', label: `Possible door, ${side}` });
  };
  const inRange = (value, [min, max]) => value >= min && value <= max;

  // Blocks standing on their own, right next to the floor.
  for (const r of measure(detect)) {
    if (r.area >= minRegion * 5 || !inRange(r.length, doorLength) || !inRange(r.depth, doorDepth)) continue;
    if (r.area / (r.length * r.depth) < 0.75) continue;
    let sum = 0;
    let count = 0;
    let touchesFloor = false;
    for (let y = Math.max(0, r.y0 - 12); y <= Math.min(h - 1, r.y1 + 12); y++) {
      for (let x = Math.max(0, r.x0 - 12); x <= Math.min(w - 1, r.x1 + 12); x++) {
        const inside = x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
        if (inside && detect[y * w + x]) (sum += rawLuma[y * w + x]), count++;
        if (!inside && floor[y * w + x]) touchesFloor = true;
      }
    }
    if (touchesFloor && !floor[Math.round(r.cy) * w + Math.round(r.cx)] && differs(sum / count)) {
      candidate(r.cx, r.cy, r.cx - cx, r.cy - cy);
    }
  }

  // Bumps on the outline of the floor.
  for (const loops of trace(floor)) {
    // A coarser outline than the plan's, so a chamfered corner is one corner.
    for (const loop of loops.map((points) => simplifyLoop(points, 3))) {
      const n = loop.length;
      if (n < 6) continue;
      let signed = 0;
      for (let i = 0; i < n; i++) signed += loop[i][0] * loop[(i + 1) % n][1] - loop[(i + 1) % n][0] * loop[i][1];
      if (signed <= 0) continue; // a hole, not an outer wall
      for (let i = 0; i < n; i++) {
        const [a, b, c, d] = [0, 1, 2, 3].map((k) => loop[(i + k) % n]);
        const side1 = [b[0] - a[0], b[1] - a[1]];
        const face = [c[0] - b[0], c[1] - b[1]];
        const side2 = [d[0] - c[0], d[1] - c[1]];
        const length = Math.hypot(...face);
        const depth1 = Math.hypot(...side1);
        const depth2 = Math.hypot(...side2);
        if (!inRange(length, doorLength)) continue;
        if (!inRange(depth1, doorDepth) || !inRange(depth2, doorDepth)) continue;
        // Both corners of the face turn the same way (outward), near a right angle.
        const turn1 = (side1[0] * face[1] - side1[1] * face[0]) / (depth1 * length);
        const turn2 = (face[0] * side2[1] - face[1] * side2[0]) / (length * depth2);
        if (turn1 < 0.9 || turn2 < 0.9) continue;
        // Average brightness inside the bump.
        let sum = 0;
        let count = 0;
        for (let s = 0.2; s <= 0.8; s += 0.1) {
          for (let u = 0.3; u <= 0.7; u += 0.2) {
            sum += lumaAt(b[0] + s * face[0] - u * side1[0], b[1] + s * face[1] - u * side1[1]);
            count++;
          }
        }
        if (!differs(sum / count)) continue;
        candidate(b[0] + 0.5 * face[0] - 0.5 * side1[0], b[1] + 0.5 * face[1] - 0.5 * side1[1], side1[0], side1[1]);
      }
    }
  }
}

function printFeatures() {
  if (!features.length) {
    console.log('No ATMs or door candidates found.');
    return;
  }
  console.log('Suggested annotations:');
  for (const f of features) {
    console.log(`  - at: [${f.at[0]}, ${f.at[1]}]`);
    console.log(`    kind: ${f.kind}`);
    console.log(`    label: "${f.label}"`);
    if (f.status) console.log(`    status: ${f.status}`);
  }
}

if (featuresOnly) {
  printFeatures();
  process.exit(0);
}

// ---------------------------------------------------------------- outlines

/**
 * Trace the outlines of every region in a mask along pixel edges.
 * Returns one array of closed loops per region. Outer loops run clockwise
 * and holes anticlockwise, so the default nonzero fill rule shows holes.
 */
function trace(mask) {
  const { labels, regions } = label(mask, 1);
  const vw = w + 1;
  const edges = regions.map(() => new Map());
  const add = (id, x0, y0, x1, y1) => {
    const from = y0 * vw + x0;
    const list = edges[id].get(from);
    const edge = { to: y1 * vw + x1, dx: x1 - x0, dy: y1 - y0, used: false };
    if (list) list.push(edge);
    else edges[id].set(from, [edge]);
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const id = labels[i];
      if (!id) continue;
      if (y === 0 || !mask[i - w]) add(id, x, y, x + 1, y);
      if (x === w - 1 || !mask[i + 1]) add(id, x + 1, y, x + 1, y + 1);
      if (y === h - 1 || !mask[i + w]) add(id, x + 1, y + 1, x, y + 1);
      if (x === 0 || !mask[i - 1]) add(id, x, y + 1, x, y);
    }
  }
  const result = [];
  for (let id = 1; id < regions.length; id++) {
    const loops = [];
    for (const [start, list] of edges[id]) {
      for (const first of list) {
        if (first.used) continue;
        const loop = [];
        let at = start;
        let edge = first;
        while (!edge.used) {
          edge.used = true;
          loop.push([at % vw, Math.floor(at / vw)]);
          at = edge.to;
          const next = edges[id].get(at).filter((e) => !e.used);
          if (!next.length) break;
          // Where two pixels touch only at a corner, turn right to stay on
          // the same pixel, so the outline never crosses itself.
          edge = next.find((e) => e.dx === -edge.dy && e.dy === edge.dx) ?? next[0];
        }
        loops.push(loop);
      }
    }
    result.push(loops);
  }
  return result;
}

function distanceToSegment(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** Douglas-Peucker on an open chain; returns the kept points without the last. */
function simplifyChain(points, from, to, out, limit) {
  const stack = [[from, to]];
  const keep = new Set([from, to]);
  while (stack.length) {
    const [a, b] = stack.pop();
    let worst = -1;
    let worstDistance = limit;
    for (let i = a + 1; i < b; i++) {
      const d = distanceToSegment(points[i], points[a], points[b]);
      if (d > worstDistance) (worst = i), (worstDistance = d);
    }
    if (worst >= 0) {
      keep.add(worst);
      stack.push([a, worst], [worst, b]);
    }
  }
  for (let i = from; i < to; i++) if (keep.has(i)) out.push(points[i]);
}

/** Simplify a closed loop by splitting it at two far-apart points. */
function simplifyLoop(loop, limit = tolerance) {
  if (loop.length < 4) return loop;
  let far = 0;
  let farDistance = -1;
  for (let i = 1; i < loop.length; i++) {
    const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]);
    if (d > farDistance) (far = i), (farDistance = d);
  }
  const closed = [...loop, loop[0]];
  const out = [];
  simplifyChain(closed, 0, far, out, limit);
  simplifyChain(closed, far, closed.length - 1, out, limit);
  // The two points the loop was split at are always kept; drop either one
  // if it turns out to lie on a straight wall.
  return out.filter((point, i) => {
    const before = out[(i + out.length - 1) % out.length];
    const after = out[(i + 1) % out.length];
    return distanceToSegment(point, before, after) > limit;
  });
}

function area(loop) {
  let sum = 0;
  for (let i = 0; i < loop.length; i++) {
    const [x0, y0] = loop[i];
    const [x1, y1] = loop[(i + 1) % loop.length];
    sum += x0 * y1 - x1 * y0;
  }
  return Math.abs(sum) / 2;
}

function toPaths(mask) {
  return trace(mask)
    .map((loops) =>
      loops
        .map((loop) => simplifyLoop(loop))
        .map((loop) => loop.filter(([x, y]) => !boxes.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)))
        .filter((loop) => loop.length >= 3 && area(loop) >= 20)
        .map((loop) => `M${loop.map(([x, y]) => `${x} ${y}`).join('L')}Z`)
        .join(''),
    )
    .filter(Boolean);
}

// ---------------------------------------------------------------- output

const lotPaths = toPaths(lot);
const floorPaths = toPaths(floor);
if (!floorPaths.length) fail('no floor area found; try lowering --floor-min');

const group = (name, paths) =>
  `  <g class="${name}">\n${paths.map((d) => `    <path d="${d}"/>`).join('\n')}\n  </g>`;
// Record how the plan was made, so it can be traced again the same way.
const command = ['pnpm trace', input, output, ...process.argv.slice(4).filter((a) => a !== '--force')];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="floorplan">
  <title>Floor plan</title>
  <desc>Traced with: ${command.join(' ')}</desc>
${group('lot', lotPaths)}
${group('floor', floorPaths)}
</svg>
`;

writeFileSync(output, svg);
const kb = (statSync(output).size / 1024).toFixed(1);
console.log(
  `${output}: ${w}x${h}, ${lotPaths.length} lot region(s), ${floorPaths.length} floor region(s), ${kb} kB`,
);
printFeatures();
