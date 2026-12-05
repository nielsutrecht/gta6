import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Notes live in /locations/<category>/<slug>.md, exactly one folder deep.
// The entry id is "<category>/<slug>", so neither is repeated in frontmatter.
const locations = defineCollection({
  loader: glob({ pattern: '*/*.md', base: './locations' }),
  schema: z.object({
    title: z.string().min(1),
    // Ordered label -> text pairs, rendered as the summary table.
    summary: z.record(z.string(), z.coerce.string()),
    // Points on the floor plan (locations/<category>/<slug>.svg), in plan coordinates.
    annotations: z
      .array(
        z.object({
          at: z.tuple([z.number(), z.number()]),
          kind: z.enum(['entrance', 'loot', 'security', 'info']),
          label: z.string().min(1),
          note: z.string().optional(),
          status: z.enum(['verified', 'reported']),
        }),
      )
      .optional(),
  }),
});

export const collections = { locations };
