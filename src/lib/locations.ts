import { getCollection, type CollectionEntry } from 'astro:content';

export interface Location {
  entry: CollectionEntry<'locations'>;
  category: string;
  slug: string;
  title: string;
}

/** "payday-loans" -> "Payday loans" */
export function categoryLabel(category: string): string {
  const words = category.replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** All locations, sorted by category and then by title. */
export async function getLocations(): Promise<Location[]> {
  const entries = await getCollection('locations');
  return entries
    .map((entry) => {
      const [category, slug] = entry.id.split('/');
      return { entry, category, slug, title: entry.data.title };
    })
    .sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
}

/** Prefix an internal path with the configured base ("/gta6"). */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path}`;
}
