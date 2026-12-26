import { getCollection, type CollectionEntry } from 'astro:content';

export interface Location {
  entry: CollectionEntry<'locations'>;
  category: string;
  slug: string;
  title: string;
  /** The index heading this location is listed under: its group, or else its category label. */
  section: string;
}

/** The summary row the index shows as a location's take. */
export const TAKE_LABEL = 'Take value (map card)';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** 2026-12-25 -> "25 Dec 2026" */
export function formatDate(date: Date): string {
  return dateFormat.format(date);
}

/** "payday-loans" -> "Payday loans" */
export function categoryLabel(category: string): string {
  const words = category.replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** All locations, sorted by category, then by section, then by title. */
export async function getLocations(): Promise<Location[]> {
  const entries = await getCollection('locations');
  return entries
    .map((entry) => {
      const [category, slug] = entry.id.split('/');
      const section = entry.data.group ?? categoryLabel(category);
      return { entry, category, slug, title: entry.data.title, section };
    })
    .sort(
      (a, b) =>
        a.category.localeCompare(b.category) ||
        a.section.localeCompare(b.section) ||
        a.title.localeCompare(b.title),
    );
}

/** Prefix an internal path with the configured base ("/gta6"). */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path}`;
}
