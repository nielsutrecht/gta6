#!/usr/bin/env node
// Trace a floor plan screenshot of the in-game map into a base plan SVG.
//
//   pnpm trace <screenshot> <output.svg> [options]
//
// The map draws three brightness bands: a dark background, a mid-tone lot and
// a light floor. Interior walls are lot-coloured gaps between floor areas.
// The output has two groups, "lot" and "floor", in screenshot pixel coordinates.

import { existsSync, statSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const USAGE = `Usage: pnpm trace <screenshot> <output.svg> [options]

Options:
  --force             overwrite an existing output file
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
if (args.positionals.length !== 2) fail(`expected a screenshot and an output path\n\n${USAGE}`);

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
if (existsSync(output) && !args.values.force) {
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
function simplifyChain(points, from, to, out) {
  const stack = [[from, to]];
  const keep = new Set([from, to]);
  while (stack.length) {
    const [a, b] = stack.pop();
    let worst = -1;
    let worstDistance = tolerance;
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
function simplifyLoop(loop) {
  if (loop.length < 4) return loop;
  let far = 0;
  let farDistance = -1;
  for (let i = 1; i < loop.length; i++) {
    const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]);
    if (d > farDistance) (far = i), (farDistance = d);
  }
  const closed = [...loop, loop[0]];
  const out = [];
  simplifyChain(closed, 0, far, out);
  simplifyChain(closed, far, closed.length - 1, out);
  return out;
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
        .map(simplifyLoop)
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
