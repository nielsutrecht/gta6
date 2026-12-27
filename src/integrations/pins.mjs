// Dev-only endpoint for the pin tool: reads and writes
// locations/<category>/<slug>.pins.json. The hook below only runs for
// `astro dev`, so the built site and the preview server have no such route.
//
//   GET /__pins/<category>/<slug>   -> { pins, moves, notes }
//   PUT /__pins/<category>/<slug>   <- { pins, moves, notes }

import { existsSync, renameSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROUTE = /\/__pins\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/;
const MAX_BODY = 100_000;
const MAX_ITEMS = 500;
const MAX_TEXT = 500;

const isPoint = (at) =>
  Array.isArray(at) && at.length === 2 && at.every((v) => Number.isFinite(v) && v >= 0);
const isNumber = (n) => Number.isInteger(n) && n > 0;

/** Returns the cleaned document, or null when the shape is wrong. */
export function parsePins(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { pins, moves, notes = [] } = value;
  if (![pins, moves, notes].every((list) => Array.isArray(list) && list.length <= MAX_ITEMS)) {
    return null;
  }

  const cleanPins = [];
  for (const pin of pins) {
    if (!pin || !isNumber(pin.n) || !isPoint(pin.at)) return null;
    const text = pin.text ?? '';
    if (typeof text !== 'string' || text.length > MAX_TEXT) return null;
    cleanPins.push({ n: pin.n, at: pin.at, ...(text.trim() && { text: text.trim() }) });
  }
  if (new Set(cleanPins.map((p) => p.n)).size !== cleanPins.length) return null;

  const cleanMoves = [];
  for (const move of moves) {
    if (!move || !isNumber(move.n) || !isPoint(move.at)) return null;
    if (typeof move.label !== 'string' || move.label.length > MAX_TEXT) return null;
    cleanMoves.push({ n: move.n, label: move.label, at: move.at });
  }
  if (new Set(cleanMoves.map((m) => m.n)).size !== cleanMoves.length) return null;

  // A note is the player's text on an existing annotation, keyed like a move.
  const cleanNotes = [];
  for (const note of notes) {
    if (!note || !isNumber(note.n)) return null;
    if (typeof note.label !== 'string' || note.label.length > MAX_TEXT) return null;
    if (typeof note.text !== 'string' || note.text.length > MAX_TEXT) return null;
    if (note.text.trim()) cleanNotes.push({ n: note.n, label: note.label, text: note.text.trim() });
  }
  if (new Set(cleanNotes.map((n) => n.n)).size !== cleanNotes.length) return null;

  return { pins: cleanPins, moves: cleanMoves, notes: cleanNotes };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > MAX_BODY) reject(new Error('body too large'));
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

export default function pins() {
  return {
    name: 'pins',
    hooks: {
      'astro:server:setup': ({ server }) => {
        const locations = join(fileURLToPath(new URL('../../', import.meta.url)), 'locations');

        server.middlewares.use(async (req, res, next) => {
          const path = (req.url ?? '').split('?')[0];
          if (!path.includes('/__pins/')) return next();

          const send = (status, value) => {
            res.statusCode = status;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(value));
          };

          const match = path.match(ROUTE);
          if (!match) return send(400, { error: 'expected /__pins/<category>/<slug>' });
          const [, category, slug] = match;
          if (!existsSync(join(locations, category, `${slug}.md`))) {
            return send(404, { error: `no note at locations/${category}/${slug}.md` });
          }
          const file = join(locations, category, `${slug}.pins.json`);

          if (req.method === 'GET') {
            const stored = existsSync(file) ? parsePins(JSON.parse(readFileSync(file, 'utf8'))) : null;
            return send(200, stored ?? { pins: [], moves: [], notes: [] });
          }

          if (req.method === 'PUT') {
            // A JSON content type keeps other sites from writing here with a plain form post.
            if (!(req.headers['content-type'] ?? '').startsWith('application/json')) {
              return send(415, { error: 'expected application/json' });
            }
            let document;
            try {
              document = parsePins(JSON.parse(await readBody(req)));
            } catch {
              document = null;
            }
            if (!document) return send(400, { error: 'expected { pins: [...], moves: [...], notes: [...] }' });

            if (!document.pins.length && !document.moves.length && !document.notes.length) {
              rmSync(file, { force: true });
            } else {
              const temp = `${file}.tmp`;
              writeFileSync(temp, `${JSON.stringify(document, null, 2)}\n`);
              renameSync(temp, file);
            }
            return send(200, document);
          }

          return send(405, { error: 'use GET or PUT' });
        });
      },
    },
  };
}
