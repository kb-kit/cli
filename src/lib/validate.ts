import { posix } from 'node:path';
import YAML from 'yaml';
import { isImage, type Page, type Project } from './project.js';
import { strSlug } from './slug.js';

export type Severity = 'error' | 'warning';

/** Same shape as the server validator (`POST …/validate`). */
export interface Diagnostic {
  severity: Severity;
  rule: string;
  file: string;
  line: number | null;
  message: string;
}

export const BLOCK_COMPONENTS = new Set([
  'tabs',
  'code-group',
  'accordion',
  'accordion-group',
  'toggle',
  'steps',
  'timeline',
  'changelog',
  'columns',
  'bento',
  'card',
  'card-group',
  'tiles',
  'banner',
  'ai-prompt',
  'chart',
  'tree',
  'expandable',
  'param-field',
  'response-field',
  'note',
  'tip',
  'warning',
  'danger',
  'info',
  'caution',
]);
export const INLINE_COMPONENTS = new Set(['badge', 'image', 'video', 'tooltip']);
export const CHILD_SEPARATORS = new Set(['tab', 'column', 'card', 'box', 'tile', 'entry', 'ai-response']);
export const BADGES = ['new', 'beta', 'updated', 'coming_soon', 'deprecated'];
const NON_DESCRIPTIVE_LINK_TEXT = new Set(['click here', 'here', 'this', 'link', 'read more', 'more']);

export type RuleGroup = 'frontmatter' | 'components' | 'links' | 'images' | 'openapi' | 'a11y';

export interface ValidateOptions {
  /** Rule groups to skip. */
  skip?: RuleGroup[];
}

const isExternal = (target: string): boolean => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(target);

/**
 * Routes every knowledge base serves besides its pages: the API reference, Code Explorer,
 * MCP install page, search and the files generated for AI tools. Links to them are valid
 * even though no markdown file produces them.
 */
const BUILT_IN_ROUTE =
  /^\/(_api|_code|_mcp|search)(\/|$)|^\/(llms\.txt|llms-full\.txt|skill\.md|skill\.zip)$/;

export function resolveRelative(fromFile: string, target: string): string {
  return posix.normalize(posix.join(posix.dirname(fromFile), target)).replace(/^(\.\/)+/, '');
}

export function validateProject(project: Project, options: ValidateOptions = {}): Diagnostic[] {
  const skip = new Set(options.skip ?? []);
  const diagnostics: Diagnostic[] = [];
  const push = (
    severity: Severity,
    rule: string,
    file: string,
    message: string,
    line: number | null = null,
  ): void => {
    diagnostics.push({ severity, rule, file, line, message });
  };
  const known = new Set([...project.assets, ...project.pages.map((page) => page.path)]);

  for (const page of project.pages) {
    if (!skip.has('frontmatter')) {
      checkFrontmatter(page, push);
    }
    if (page.slug === '') {
      push(
        'error',
        'slug.empty',
        page.path,
        'The page title produces an empty URL slug. Add a `slug` to the frontmatter.',
      );
    }
    if (!skip.has('components')) {
      checkComponents(page, push);
    }
    if (!skip.has('images')) {
      checkImages(page, known, push);
    }
    if (!skip.has('a11y')) {
      checkAccessibility(page, push);
    }
  }

  const byUrl = new Map<string, Page>();
  for (const page of project.pages) {
    const key = `${page.locale ?? ''}|${page.url}`;
    const existing = byUrl.get(key);
    if (existing) {
      push(
        'error',
        'slug.duplicate',
        page.path,
        `Publishes to \`${page.url}\`, the same URL as \`${existing.path}\`; one page would overwrite the other.`,
      );
    } else {
      byUrl.set(key, page);
    }
  }

  if (!skip.has('links')) {
    diagnostics.push(...checkInternalLinks(project));
  }
  if (!skip.has('openapi')) {
    for (const spec of project.specs) {
      checkSpec(spec.path, spec.content, push);
    }
  }

  return diagnostics.sort((a, b) => a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0));
}

type Push = (severity: Severity, rule: string, file: string, message: string, line?: number | null) => void;

function checkFrontmatter(page: Page, push: Push): void {
  const { data, error } = page.frontmatter;
  if (error) {
    push(
      'error',
      error.message.startsWith('Frontmatter must') ? 'frontmatter.not_mapping' : 'frontmatter.invalid_yaml',
      page.path,
      error.message,
      error.line,
    );
    return;
  }
  for (const key of ['title', 'slug', 'icon', 'badge']) {
    if (data[key] !== undefined && typeof data[key] !== 'string') {
      push('error', 'frontmatter.type', page.path, `\`${key}\` must be a string.`);
    }
  }
  for (const key of ['order', 'position']) {
    if (data[key] !== undefined && !Number.isInteger(data[key])) {
      push('error', 'frontmatter.type', page.path, `\`${key}\` must be an integer.`);
    }
  }
  if (
    typeof data.badge === 'string' &&
    !BADGES.includes(data.badge.trim().toLowerCase().replace(/ /g, '_'))
  ) {
    push(
      'error',
      'frontmatter.badge',
      page.path,
      `\`badge\` must be one of: New, Beta, Updated, Coming Soon, Deprecated (got "${data.badge}").`,
    );
  }
  if (typeof data.slug === 'string' && strSlug(data.slug) !== data.slug) {
    push(
      'warning',
      'frontmatter.slug_normalized',
      page.path,
      `\`slug\` "${data.slug}" will be published as "${strSlug(data.slug)}".`,
    );
  }
  if (typeof data.icon === 'string' && !/^((heroicons|lucide|feather):)?[a-z0-9-]+$/.test(data.icon)) {
    push(
      'warning',
      'frontmatter.icon',
      page.path,
      `\`icon\` "${data.icon}" is not a heroicons, lucide or feather icon name (e.g. "lucide:rocket").`,
    );
  }
}

function checkComponents(page: Page, push: Push): void {
  const open: Array<{ name: string; line: number }> = [];
  for (const directive of page.scan.directives) {
    if (directive.name === null) {
      if (!open.pop()) {
        push(
          'error',
          'component.unexpected_close',
          page.path,
          'Closing `:::` without an open component.',
          directive.line,
        );
      }
      continue;
    }
    open.push({ name: directive.name, line: directive.line });
    if (!BLOCK_COMPONENTS.has(directive.name)) {
      push(
        'warning',
        'component.unknown',
        page.path,
        `Unknown component \`${directive.name}\`: it will render as a plain container.`,
        directive.line,
      );
    }
  }
  for (const unclosed of open) {
    push(
      'error',
      'component.unclosed',
      page.path,
      `Component \`${unclosed.name}\` is never closed with \`:::\`.`,
      unclosed.line,
    );
  }
  for (const inline of page.scan.inlineDirectives) {
    if (!INLINE_COMPONENTS.has(inline.name) && !CHILD_SEPARATORS.has(inline.name)) {
      push(
        'warning',
        'component.unknown',
        page.path,
        `Unknown inline component \`::${inline.name}\`.`,
        inline.line,
      );
    }
  }
}

function checkImages(page: Page, known: Set<string>, push: Push): void {
  for (const image of page.scan.images) {
    if (isExternal(image.src) || image.src.startsWith('data:') || image.src.startsWith('#')) {
      continue;
    }
    const clean = image.src.split('#')[0]!.split('?')[0]!;
    if (!isImage(clean)) {
      continue;
    }
    const candidate = clean.startsWith('/') ? clean.replace(/^\/+/, '') : resolveRelative(page.path, clean);
    if (!known.has(candidate)) {
      push(
        'error',
        'image.missing',
        page.path,
        `Image \`${image.src}\` was not found in the project.`,
        image.line,
      );
    }
  }
}

function checkAccessibility(page: Page, push: Push): void {
  for (const image of page.scan.images) {
    if (image.alt === null || image.alt.trim() === '') {
      push('warning', 'a11y.image_alt', page.path, 'Image has no alt text.', image.line);
    }
  }
  let previous = 0;
  let h1Count = 0;
  for (const heading of page.scan.headings) {
    if (heading.level === 1) {
      h1Count++;
    }
    if (previous > 0 && heading.level > previous + 1) {
      push(
        'warning',
        'a11y.heading_order',
        page.path,
        `Heading level jumps from h${previous} to h${heading.level}.`,
        heading.line,
      );
    }
    previous = heading.level;
  }
  if (h1Count > 1) {
    push('warning', 'a11y.multiple_h1', page.path, 'Page has more than one top-level heading.');
  }
  for (const link of page.scan.links) {
    const text = link.text.trim().toLowerCase();
    if (text === '') {
      push('warning', 'a11y.link_text', page.path, `Link to \`${link.target}\` has no text.`, link.line);
    } else if (NON_DESCRIPTIVE_LINK_TEXT.has(text)) {
      push(
        'warning',
        'a11y.link_text',
        page.path,
        `Link text "${link.text}" does not describe its destination.`,
        link.line,
      );
    }
  }
}

/** Broken internal links, missing anchors and `.md` file links. */
export function checkInternalLinks(project: Project): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const byUrl = new Map(project.pages.map((page) => [`${page.locale ?? ''}|${page.url}`, page]));

  for (const page of project.pages) {
    for (const link of page.scan.links) {
      const { target } = link;
      if (isExternal(target)) {
        continue;
      }
      const [rawPath = '', anchor] = target.split('#', 2);
      const path = rawPath.split('?')[0]!;
      const fail = (severity: Severity, rule: string, message: string): void => {
        diagnostics.push({ severity, rule, file: page.path, line: link.line, message });
      };

      if (BUILT_IN_ROUTE.test(path)) {
        continue;
      }
      if (path === '') {
        if (anchor && !page.scan.headings.some((heading) => heading.id === anchor)) {
          fail('warning', 'link.anchor_missing', `Anchor \`#${anchor}\` does not exist on this page.`);
        }
        continue;
      }
      if (/\.mdx?$/i.test(path)) {
        const resolved = resolveRelative(page.path, path);
        const destination = project.pages.find((candidate) => candidate.path === resolved);
        const hint = destination ? ` Use \`${destination.url}${anchor ? `#${anchor}` : ''}\`.` : '';
        fail(
          'error',
          'link.relative_markdown',
          `Link \`${target}\` points at a markdown file. KBKit does not rewrite file links.${hint}`,
        );
        continue;
      }
      if (!path.startsWith('/')) {
        continue;
      }
      const normalized = `/${path.replace(/^\/+|\/+$/g, '')}`;
      const destination = byUrl.get(`${page.locale ?? ''}|${normalized}`) ?? byUrl.get(`|${normalized}`);
      if (!destination) {
        fail('error', 'link.broken', `Link \`${target}\` does not match any page in this project.`);
      } else if (anchor && !destination.scan.headings.some((heading) => heading.id === anchor)) {
        fail('warning', 'link.anchor_missing', `Anchor \`#${anchor}\` does not exist on \`${normalized}\`.`);
      }
    }
  }
  return diagnostics;
}

function checkSpec(path: string, content: string, push: Push): void {
  let document: unknown;
  try {
    document = path.endsWith('.json') ? JSON.parse(content) : YAML.parse(content);
  } catch (error) {
    if (/^\s*["']?(openapi|swagger)["']?\s*:/m.test(content)) {
      push(
        'error',
        'openapi.invalid',
        path,
        `OpenAPI spec could not be parsed: ${(error as Error).message.split('\n')[0]}`,
      );
    }
    return;
  }
  if (!document || typeof document !== 'object') {
    return;
  }
  const spec = document as Record<string, unknown>;
  if (!('openapi' in spec) && !('swagger' in spec)) {
    return;
  }
  const version = String(spec.openapi ?? spec.swagger);
  if (!/^(2\.0|3\.0\.\d+|3\.1\.\d+)$/.test(version)) {
    push(
      'error',
      'openapi.version',
      path,
      `Unsupported spec version "${version}". KBKit reads Swagger 2.0, OpenAPI 3.0 and 3.1.`,
    );
  }
  const info = spec.info as Record<string, unknown> | undefined;
  if (!info || typeof info.title !== 'string' || info.version === undefined) {
    push('error', 'openapi.invalid', path, '`info.title` and `info.version` are required.');
  }
  if (!spec.paths || typeof spec.paths !== 'object') {
    push('warning', 'openapi.no_paths', path, 'Spec has no `paths`, so no endpoint pages will be generated.');
    return;
  }
  for (const [route, operations] of Object.entries(spec.paths as Record<string, unknown>)) {
    if (!route.startsWith('/')) {
      push('error', 'openapi.invalid', path, `Path \`${route}\` must start with "/".`);
    }
    if (operations && typeof operations === 'object') {
      for (const [method, operation] of Object.entries(operations as Record<string, unknown>)) {
        if (
          ['get', 'put', 'post', 'delete', 'patch', 'options', 'head', 'trace'].includes(method) &&
          operation &&
          typeof operation === 'object'
        ) {
          const op = operation as Record<string, unknown>;
          if (!op.summary && !op.operationId) {
            push(
              'warning',
              'openapi.summary',
              path,
              `\`${method.toUpperCase()} ${route}\` has no summary; its page title falls back to the path.`,
            );
          }
        }
      }
    }
  }
}

export function summarize(diagnostics: Diagnostic[]): { errors: number; warnings: number } {
  return {
    errors: diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length,
    warnings: diagnostics.filter((diagnostic) => diagnostic.severity === 'warning').length,
  };
}
