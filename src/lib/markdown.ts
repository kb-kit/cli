import YAML from 'yaml';
import { headingSlug } from './slug.js';

export interface FrontmatterResult {
  data: Record<string, unknown>;
  /** Raw YAML text between the fences, or null when there is no frontmatter. */
  raw: string | null;
  error?: { message: string; line: number };
  /** Body after the frontmatter. */
  body: string;
  /** 1-based line where the body starts in the original file. */
  bodyLine: number;
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

export function parseFrontmatter(content: string): FrontmatterResult {
  const match = FRONTMATTER.exec(content);
  if (!match) {
    return { data: {}, raw: null, body: content, bodyLine: 1 };
  }
  const raw = match[1] ?? '';
  const body = content.slice(match[0].length);
  const bodyLine = match[0].split(/\r?\n/).length;
  try {
    const parsed = YAML.parse(raw, { prettyErrors: false }) as unknown;
    if (parsed === null || parsed === undefined) {
      return { data: {}, raw, body, bodyLine };
    }
    if (typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        data: {},
        raw,
        body,
        bodyLine,
        error: { message: 'Frontmatter must be a YAML mapping of key: value pairs.', line: 2 },
      };
    }
    return { data: parsed as Record<string, unknown>, raw, body, bodyLine };
  } catch (error) {
    const yamlError = error as { message: string; linePos?: Array<{ line: number }> };
    const line = (yamlError.linePos?.[0]?.line ?? 0) + 1;
    return {
      data: {},
      raw,
      body,
      bodyLine,
      error: { message: `Frontmatter is not valid YAML: ${yamlError.message.split('\n')[0]}`, line },
    };
  }
}

export interface Heading {
  level: number;
  text: string;
  id: string;
  line: number;
}

export interface LinkRef {
  target: string;
  text: string;
  line: number;
}

export interface ImageRef {
  src: string;
  alt: string | null;
  line: number;
}

export interface ScannedMarkdown {
  headings: Heading[];
  links: LinkRef[];
  images: ImageRef[];
  /** Block directive openings and closings, in order. */
  directives: Array<{ name: string | null; line: number }>;
  inlineDirectives: Array<{ name: string; line: number }>;
}

/** Strip inline markdown so heading text matches what the renderer slugs. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)(.*?)\1/g, '$2')
    .replace(/<[^>]+>/g, '')
    .replace(/\{[^}]*\}\s*$/, '')
    .trim();
}

/**
 * Line-oriented scan of a markdown body (code fences skipped). Line numbers are
 * relative to the whole file when `firstLine` is the body's starting line.
 */
export function scanMarkdown(body: string, firstLine = 1): ScannedMarkdown {
  const result: ScannedMarkdown = {
    headings: [],
    links: [],
    images: [],
    directives: [],
    inlineDirectives: [],
  };
  const seenIds = new Map<string, number>();
  let fence: string | null = null;

  body.split(/\r?\n/).forEach((line, index) => {
    const lineNumber = firstLine + index;
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1]!.charAt(0);
      if (fence === null) {
        fence = marker;
      } else if (fence === marker) {
        fence = null;
      }
      return;
    }
    if (fence !== null) {
      return;
    }

    const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      const text = plainText(heading[2]!);
      const base = headingSlug(text);
      const count = seenIds.get(base) ?? 0;
      seenIds.set(base, count + 1);
      result.headings.push({
        level: heading[1]!.length,
        text,
        id: count === 0 ? base : `${base}-${count}`,
        line: lineNumber,
      });
    }

    const directive = /^\s*:{3,}([a-zA-Z][\w-]*)?/.exec(line);
    if (directive) {
      result.directives.push({ name: directive[1] ?? null, line: lineNumber });
    }

    const withoutCode = line.replace(/`[^`]*`/g, '');

    for (const match of withoutCode.matchAll(/(?<!:)::([a-zA-Z][\w-]*)\{([^}]*)\}/g)) {
      result.inlineDirectives.push({ name: match[1]!, line: lineNumber });
      const src = /src="([^"]+)"/.exec(match[2] ?? '');
      if (match[1] === 'image' && src) {
        // KBKit renders the caption as the image's alt text.
        const alt = /alt="([^"]*)"/.exec(match[2] ?? '') ?? /caption="([^"]*)"/.exec(match[2] ?? '');
        result.images.push({ src: src[1]!, alt: alt ? alt[1]! : null, line: lineNumber });
      }
    }

    for (const match of withoutCode.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
      result.images.push({ src: match[2]!, alt: match[1]!, line: lineNumber });
    }

    for (const match of withoutCode.matchAll(/<img\b[^>]*>/gi)) {
      const src = /src=["']([^"']+)["']/i.exec(match[0]);
      const alt = /alt=["']([^"']*)["']/i.exec(match[0]);
      if (src) {
        result.images.push({ src: src[1]!, alt: alt ? alt[1]! : null, line: lineNumber });
      }
    }

    for (const match of withoutCode.matchAll(/(?<!!)\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
      result.links.push({ text: match[1]!, target: match[2]!, line: lineNumber });
    }
  });

  return result;
}
