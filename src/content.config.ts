import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Notes live in /locations/<category>/<slug>.md, exactly one folder deep.
// The entry id is "<category>/<slug>", so neither is repeated in frontmatter.
// A point on the floor plan (locations/<category>/<slug>.svg), in plan coordinates.
const point = {
  at: z.tuple([z.number(), z.number()]),
  label: z.string().min(1),
  note: z.string().optional(),
};
const status = z.enum(['verified', 'reported']);
const annotation = z.discriminatedUnion('kind', [
  // A door, outer or inner, and how it opens.
  z
    .object({
      ...point,
      kind: z.literal('door'),
      access: z.enum(['open', 'snapgun', 'breakin', 'charge', 'inside', 'unknown']),
      status,
    })
    .strict(),
  // Something on the map that may be a door. Unconfirmed by definition.
  z.object({ ...point, kind: z.literal('candidate') }).strict(),
  z.object({ ...point, kind: z.enum(['atm', 'loot', 'security', 'info']), status }).strict(),
]);

const locations = defineCollection({
  loader: glob({ pattern: '*/*.md', base: './locations' }),
  schema: z.object({
    title: z.string().min(1),
    // The day the note was first written, as YYYY-MM-DD.
    added: z.coerce.date(),
    // Splits a category on the index, e.g. "Big banks" within banks.
    // Notes without one are listed under the category label.
    group: z.string().min(1).optional(),
    // Where the location is on the map, in game coordinates: [gx, gy] in
    // metres, gx to the east and gy to the north.
    // Notes without one are not shown on the map.
    map: z.tuple([z.number(), z.number()]).optional(),
    // Ordered label -> text pairs, rendered as the summary table.
    summary: z.record(z.string(), z.coerce.string()),
    annotations: z.array(annotation).optional(),
  }),
});

// General notes that are not about one location live in /docs/<slug>.md.
const guides = defineCollection({
  loader: glob({ pattern: '*.md', base: './docs' }),
  schema: z.object({
    title: z.string().min(1),
    // The day the page was last changed, as YYYY-MM-DD.
    updated: z.coerce.date(),
  }),
});

export const collections = { locations, guides };
