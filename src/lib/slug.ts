/**
 * Port of Laravel's `Str::slug()` (English), which KBKit uses for article and category slugs.
 */
export function strSlug(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/_+/g, '-')
    .replace(/@/g, '-at-')
    .toLowerCase()
    .replace(/[^-a-z0-9\s]+/g, '')
    .replace(/[-\s]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Port of league/commonmark's SlugNormalizer, which produces heading anchor ids.
 */
export function headingSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/gu, '-')
    .replace(/[^\p{L}\p{Nd}\p{Nl}\p{M}-]+/gu, '');
}

/** Port of KBKit's OrderPrefix: `01-intro` → { name: 'intro', position: 1 }. */
export function parseOrderPrefix(name: string): { name: string; position: number | null } {
  const match = /^(\d+)[-_\s]+(?=\S)/.exec(name);
  if (!match) {
    return { name, position: null };
  }
  return { name: name.slice(match[0].length), position: Number(match[1]) };
}

/** Laravel `Str::title(str_replace(['-', '_'], ' ', $name))`. */
export function titleFromFilename(name: string): string {
  return name
    .replace(/[-_]/g, ' ')
    .replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}
