// Trace a map capture into an SVG drawing, by colour.
//
//   pnpm trace-map <capture.png> <out.svg> [--scale 2] [--tolerance 0.8] [--min-area 24]
//
// The capture is a stitched screenshot of the map without icons or labels,
// taken at --scale capture pixels per map unit. Every pixel is put into one
// class, each class is contoured between the pixels, and the outlines are
// written in map units: bends as curves, corners as corners. The capture's
// top-left corner is the origin of the map: see maps/leonida.json.

import { statSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    scale: { type: 'string', default: '1' },
    tolerance: { type: 'string', default: '0.8' },
    'min-area': { type: 'string', default: '24' },
  },
});
const [input, output] = positionals;
if (!input || !output) {
  console.error('usage: pnpm trace-map <capture.png> <out.svg> [--scale 2] [--tolerance 0.8] [--min-area 24]');
  process.exit(1);
}
const scale = Number(values.scale);
const tolerance = Number(values.tolerance);
const minArea = Number(values['min-area']);

// Classes of a capture pixel.
const DEEP = 0;
const SHALLOW = 1;
const LAND = 2;
const SAND = 3;
const PARK = 4;
const PARK_DARK = 5;
const ROAD = 6;
const BUILDING = 7;
const BUILDING_LIGHT = 8;
const HIGHWAY = 9;

/** The class of one capture pixel, from the capture's own colours. */
function classify(r, g, b) {
  if (r < 112 && b > 140 && b - r > 60) return g < 153 ? DEEP : SHALLOW;
  if (g - r >= 12 && g - b >= 4) return g < 146 && r < 100 ? PARK_DARK : PARK;
  if (r - b >= 12) return r >= 208 ? HIGHWAY : SAND;
  if (b - r >= 26) return g >= 181 ? BUILDING_LIGHT : BUILDING;
  if (Math.min(r, g, b) >= 190) return ROAD;
  return LAND;
}

const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
const cls = new Uint8Array(w * h);
for (let i = 0; i < w * h; i++) cls[i] = classify(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);

// A pixel on the edge between two areas has a mixed colour, which can look
// like a third class: land next to water mixes into building blue. Such a
// pixel lies between its two opposite neighbours in colour. It takes the
// class of the neighbour it resembles most, so no false rim is drawn. The
// middle of a thin line is not between its neighbours and is left alone.
{
  const diff = (i, j) =>
    Math.abs(data[i * 3] - data[j * 3]) +
    Math.abs(data[i * 3 + 1] - data[j * 3 + 1]) +
    Math.abs(data[i * 3 + 2] - data[j * 3 + 2]);
  const UNSET = 255;
  const mixed = new Uint8Array(w * h);
  const pairs = [1, w, w + 1, w - 1];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      for (const step of pairs) {
        const a = i - step;
        const b = i + step;
        if (cls[a] === cls[b]) continue;
        const ab = diff(a, b);
        if (ab < 30) continue;
        const pa = diff(i, a);
        const pb = diff(i, b);
        if (pa > 9 && pb > 9 && pa + pb < ab * 1.25) {
          mixed[i] = 1;
          break;
        }
      }
    }
  }
  const settled = cls.slice();
  for (let i = 0; i < settled.length; i++) if (mixed[i]) settled[i] = UNSET;
  const around = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
  for (let pass = 0; pass < 4; pass++) {
    const before = settled.slice();
    let left = 0;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (before[i] !== UNSET) continue;
        let best = -1;
        let bestDiff = Infinity;
        for (const step of around) {
          const j = i + step;
          if (before[j] === UNSET) continue;
          const d = diff(i, j);
          if (d < bestDiff) (bestDiff = d), (best = j);
        }
        if (best >= 0) settled[i] = before[best];
        else left++;
      }
    }
    if (!left) break;
  }
  for (let i = 0; i < cls.length; i++) if (settled[i] !== UNSET) cls[i] = settled[i];
}

// ---------------------------------------------------------------- contours

// The field is the blurred class mask with a one pixel empty border, so
// outlines close at the edge of the capture. Nodes are pixel centres.
const pw = w + 2;
const ph = h + 2;
const next = new Int32Array(2 * pw * ph);
const LEVEL = 127.5;

async function field(test, sigma) {
  const mask = Buffer.alloc(w * h);
  for (let i = 0; i < mask.length; i++) if (test(cls[i])) mask[i] = 255;
  return sharp(mask, { raw: { width: w, height: h, channels: 1 } })
    .blur(sigma)
    .extend({ top: 1, bottom: 1, left: 1, right: 1, background: { r: 0, g: 0, b: 0 } })
    .extractChannel(0)
    .raw()
    .toBuffer();
}

/**
 * Marching squares. Returns closed loops of points in capture pixels, with
 * the inside on the left, so holes wind the other way and nonzero fill works.
 */
function contours(f) {
  next.fill(-1);
  const V = pw * ph; // vertical edges are numbered after the horizontal ones
  for (let j = 0; j < ph - 1; j++) {
    for (let i = 0; i < pw - 1; i++) {
      const at = j * pw + i;
      const tl = f[at] > LEVEL;
      const tr = f[at + 1] > LEVEL;
      const bl = f[at + pw] > LEVEL;
      const br = f[at + pw + 1] > LEVEL;
      if (tl === tr && tr === br && br === bl) continue;
      const top = at;
      const bottom = at + pw;
      const left = V + at;
      const right = V + at + 1;
      // Walking the corners clockwise, a segment runs from an edge that goes
      // outside-to-inside to one that goes inside-to-outside.
      const ins = [];
      const outs = [];
      if (tl !== tr) (tl ? outs : ins).push(top);
      if (tr !== br) (tr ? outs : ins).push(right);
      if (br !== bl) (br ? outs : ins).push(bottom);
      if (bl !== tl) (bl ? outs : ins).push(left);
      if (ins.length === 1) next[ins[0]] = outs[0];
      else {
        // Two opposite corners inside: the centre decides whether they join.
        const joined = (f[at] + f[at + 1] + f[at + pw] + f[at + pw + 1]) / 4 > LEVEL;
        // ins and outs are in clockwise edge order; each `in` edge is followed
        // clockwise by an `out` edge around an inside corner.
        const pair = (edge) => {
          const order = [top, right, bottom, left];
          const k = order.indexOf(edge);
          return joined ? order[(k + 3) % 4] : order[(k + 1) % 4];
        };
        for (const edge of ins) next[edge] = pair(edge);
      }
    }
  }
  const point = (edge) => {
    const vertical = edge >= V;
    const at = vertical ? edge - V : edge;
    const i = at % pw;
    const j = (at - i) / pw;
    const a = f[at];
    const b = f[vertical ? at + pw : at + 1];
    const t = (LEVEL - a) / (b - a);
    // Node (i, j) of the field is the centre of capture pixel (i - 1, j - 1).
    const x = (vertical ? i : i + t) - 0.5;
    const y = (vertical ? j + t : j) - 0.5;
    return [Math.min(w, Math.max(0, x)), Math.min(h, Math.max(0, y))];
  };
  const loops = [];
  for (let start = 0; start < next.length; start++) {
    if (next[start] < 0) continue;
    const loop = [];
    let edge = start;
    while (edge >= 0 && next[edge] >= 0) {
      loop.push(point(edge));
      const to = next[edge];
      next[edge] = -1;
      edge = to;
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}

function distanceToSegment(p, s, e) {
  const dx = e[0] - s[0];
  const dy = e[1] - s[1];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((p[0] - s[0]) * dx + (p[1] - s[1]) * dy) / length)) : 0;
  return Math.hypot(p[0] - (s[0] + t * dx), p[1] - (s[1] + t * dy));
}

/** Douglas-Peucker on an open chain; returns the kept points without the last. */
function simplifyChain(points, from, to, out, limit) {
  const stack = [[from, to]];
  const keep = new Uint8Array(to - from + 1);
  keep[0] = keep[to - from] = 1;
  while (stack.length) {
    const [s, e] = stack.pop();
    let worst = -1;
    let worstDistance = limit;
    for (let i = s + 1; i < e; i++) {
      const d = distanceToSegment(points[i], points[s], points[e]);
      if (d > worstDistance) (worst = i), (worstDistance = d);
    }
    if (worst >= 0) {
      keep[worst - from] = 1;
      stack.push([s, worst], [worst, e]);
    }
  }
  for (let i = from; i < to; i++) if (keep[i - from]) out.push(points[i]);
}

/** Simplify a closed loop by splitting it at two far-apart points. */
function simplifyLoop(loop, limit) {
  if (loop.length < 5) return loop;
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

// A vertex that turns less than this is a bend and becomes a curve.
const BEND = Math.cos((33 * Math.PI) / 180);

/** Path data for one loop, in map units, relative, with one decimal. */
function loopPath(loop) {
  const n = loop.length;
  const smooth = loop.map((p, i) => {
    const a = loop[(i + n - 1) % n];
    const b = loop[(i + 1) % n];
    const ux = p[0] - a[0];
    const uy = p[1] - a[1];
    const vx = b[0] - p[0];
    const vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy);
    const lv = Math.hypot(vx, vy);
    return lu > 0 && lv > 0 && (ux * vx + uy * vy) / (lu * lv) > BEND;
  });
  const unit = (v) => Math.round((v / scale) * 10);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let cx = 0;
  let cy = 0;
  // Relative numbers are taken from rounded absolute positions, so rounding never adds up.
  const rel = (p) => {
    const x = unit(p[0]);
    const y = unit(p[1]);
    const dx = (x - cx) / 10;
    const dy = (y - cy) / 10;
    return [dx, dy, x, y];
  };
  const num = (v, first) => {
    const text = String(v).replace(/^(-?)0\./, '$1.');
    return (first || v < 0 ? '' : ' ') + text;
  };
  const start = smooth[0] ? mid(loop[n - 1], loop[0]) : loop[0];
  cx = unit(start[0]);
  cy = unit(start[1]);
  let d = `M${cx / 10} ${cy / 10}`;
  let command = '';
  const emit = (letter, points) => {
    let text = letter === command ? '' : letter;
    let first = letter !== command;
    for (const p of points) {
      const [dx, dy] = rel(p);
      text += num(dx, first) + num(dy, false);
      first = false;
    }
    const last = points[points.length - 1];
    cx = unit(last[0]);
    cy = unit(last[1]);
    command = letter;
    d += text;
  };
  for (let i = 0; i < n; i++) {
    const p = loop[i];
    if (smooth[i]) {
      const before = mid(loop[(i + n - 1) % n], p);
      if (i > 0 && !smooth[i - 1]) emit('l', [before]);
      // A curve needs relative control and end points from the same origin.
      const ox = cx;
      const oy = cy;
      const [c1x, c1y] = [unit(p[0]), unit(p[1])];
      const end = mid(p, loop[(i + 1) % n]);
      const [ex, ey] = [unit(end[0]), unit(end[1])];
      const letter = 'q';
      let text = letter === command ? '' : letter;
      const first = letter !== command;
      text += num((c1x - ox) / 10, first) + num((c1y - oy) / 10, false);
      text += num((ex - ox) / 10, false) + num((ey - oy) / 10, false);
      d += text;
      command = letter;
      cx = ex;
      cy = ey;
    } else if (i > 0) emit('l', [p]);
  }
  return `${d}z`;
}

/** One path for everything `test` selects. */
async function layer(name, fill, test, sigma, limit = tolerance) {
  const loops = contours(await field(test, sigma));
  let d = '';
  let count = 0;
  for (const raw of loops) {
    if (area(raw) < minArea) continue;
    const loop = simplifyLoop(raw, limit);
    if (loop.length < 3) continue;
    count++;
    d += loopPath(loop);
  }
  console.log(`  ${name}: ${count} outlines, ${(d.length / 1024).toFixed(0)} kB`);
  return d ? `  <path class="${name}" fill="${fill}" d="${d}"/>` : '';
}

// Back to front, in the game's palette. Deep water is the background. Land is
// everything that is not water, so a gap in any class above it shows land and
// never the page. A light or dark tone is drawn on top of its whole class.
const parts = [
  await layer('shallow', '#62c1e6', (c) => c === SHALLOW, 2.2 * scale, tolerance * 1.6),
  await layer('land', '#c9ccd8', (c) => c > SHALLOW, 0.7),
  await layer('sand', '#e6d08f', (c) => c === SAND, 0.8),
  await layer('park', '#74b88c', (c) => c === PARK || c === PARK_DARK, 0.7),
  await layer('park-dark', '#58a577', (c) => c === PARK_DARK, 1.6 * scale, tolerance * 1.6),
  await layer('road', '#eceef5', (c) => c === ROAD, 0.6),
  await layer('building', '#8ea5d4', (c) => c === BUILDING || c === BUILDING_LIGHT, 0.6),
  await layer('building-light', '#b4c5e6', (c) => c === BUILDING_LIGHT, 0.6),
  await layer('highway', '#f3ecc4', (c) => c === HIGHWAY, 0.6),
];

const width = Math.round(w / scale);
const height = Math.round(h / scale);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
  <rect class="deep" width="${width}" height="${height}" fill="#3fa9d6"/>
${parts.filter(Boolean).join('\n')}
</svg>
`;
writeFileSync(output, svg);
console.log(`${output}: ${width}x${height} map units, ${(statSync(output).size / 1024).toFixed(0)} kB`);
