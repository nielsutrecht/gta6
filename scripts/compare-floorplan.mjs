#!/usr/bin/env node
// Draw a base plan's outlines over its source screenshot, to check a trace.
//
//   node scripts/compare-floorplan.mjs <screenshot> <plan.svg> <output.png>
//
// Floor outlines are drawn in red, the lot outline in yellow.

import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const [screenshot, plan, output] = process.argv.slice(2);
if (!screenshot || !plan || !output) {
  console.error('Usage: node scripts/compare-floorplan.mjs <screenshot> <plan.svg> <output.png>');
  process.exit(1);
}

const style = `<style>
  path { fill: none; stroke-width: 1.5; }
  .lot path { stroke: #ffd400; }
  .floor path { stroke: #ff2a2a; }
</style>`;
const overlay = readFileSync(plan, 'utf8').replace(/(<svg[^>]*>)/, `$1${style}`);

await sharp(screenshot)
  .composite([{ input: Buffer.from(overlay) }])
  .png()
  .toFile(output);
console.log(output);
