import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { CliError, ExitCode } from './exit-codes.js';
import { type FrontmatterResult, parseFrontmatter, type ScannedMarkdown, scanMarkdown } from './markdown.js';
import { parseOrderPrefix, strSlug, titleFromFilename } from './slug.js';

export const PROJECT_FILE = 'kbkit.json';
export const MARKDOWN_EXTENSIONS = ['.md', '.mdx'];
export const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.avif'];
export const SPEC_EXTENSIONS = ['.yaml', '.yml', '.json'];
const IGNORED_DIRECTORIES = new Set(['node_modules', '.git', '.github', 'dist', '.kbkit']);
const LOCALE_FOLDER = /^[a-z]{2}(-[A-Z]{2})?$/;

export interface ProjectConfig {
  $schema?: string;
  /** Organization slug (its subdomain) or hash id. */
  organization?: string;
  /** Knowledge base slug. */
  knowledgeBase?: string;
  /** Docs root, relative to kbkit.json. Mirrors the git source's directory setting. */
  root?: string;
  /** Overrides for local tooling only. Sync ignores this file. */
  name?: string;
  description?: string;
}

export interface Page {
  /** Path relative to the docs root, POSIX separators. */
  path: string;
  absolutePath: string;
  content: string;
  frontmatter: FrontmatterResult;
  scan: ScannedMarkdown;
  title: string;
  slug: string;
  /** KB-relative URL KBKit publishes the page at: `/{category}/{slug}` or `/{slug}`. */
  url: string;
  locale: string | null;
  categoryPath: string[];
  position: number;
  isCategoryIndex: boolean;
}

export interface Project {
  /** Directory containing kbkit.json (or the cwd when there is none). */
  baseDir: string;
  rootDir: string;
  config: ProjectConfig;
  hasConfigFile: boolean;
  pages: Page[];
  /** Every non-markdown file under the root, relative POSIX paths. */
  assets: string[];
  specs: Array<{ path: string; content: string }>;
  categories: Map<string, { title: string; position: number | null }>;
}

/** Walk up from `cwd` to find kbkit.json. */
export function findProjectBase(cwd: string): string | null {
  let current = resolve(cwd);
  for (;;) {
    if (existsSync(join(current, PROJECT_FILE))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) {
      return null;
    }
    current = parent;
  }
}

export function readProjectConfig(baseDir: string): ProjectConfig {
  const file = join(baseDir, PROJECT_FILE);
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as ProjectConfig;
  } catch (error) {
    throw new CliError(
      `Could not read ${file}: ${(error as Error).message}`,
      ExitCode.UsageError,
      'invalid_project_file',
    );
  }
}

export function toPosix(path: string): string {
  return path.split(sep).join(posix.sep);
}

function walk(dir: string, rootDir: string, files: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.') {
      continue;
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRECTORIES.has(entry.name)) {
        walk(full, rootDir, files);
      }
    } else if (entry.isFile()) {
      files.push(toPosix(relative(rootDir, full)));
    }
  }
}

function extensionOf(path: string): string {
  const index = path.lastIndexOf('.');
  return index === -1 ? '' : path.slice(index).toLowerCase();
}

function basenameWithoutExtension(path: string): string {
  const base = posix.basename(path);
  const index = base.lastIndexOf('.');
  return index <= 0 ? base : base.slice(0, index);
}

export function isMarkdown(path: string): boolean {
  return MARKDOWN_EXTENSIONS.includes(extensionOf(path));
}

export function isImage(path: string): boolean {
  return IMAGE_EXTENSIONS.includes(extensionOf(path));
}

/**
 * Loads a project the way KBKit git sync sees it. `options.root` overrides kbkit.json.
 */
export function loadProject(cwd: string, options: { root?: string } = {}): Project {
  const located = findProjectBase(cwd);
  const baseDir = located ?? resolve(cwd);
  const config = located ? readProjectConfig(located) : {};
  const rootDir = resolve(baseDir, options.root ?? config.root ?? '.');

  if (!existsSync(rootDir) || !statSync(rootDir).isDirectory()) {
    throw new CliError(`Docs root ${rootDir} does not exist.`, ExitCode.UsageError, 'missing_root');
  }

  const files: string[] = [];
  walk(rootDir, rootDir, files);
  files.sort();

  const topLevel = new Set(files.filter((file) => file.includes('/')).map((file) => file.split('/')[0]!));
  const localeMode = [...topLevel].some((entry) => LOCALE_FOLDER.test(entry));

  const pages: Page[] = [];
  const assets: string[] = [];
  const specs: Array<{ path: string; content: string }> = [];
  const categories = new Map<string, { title: string; position: number | null }>();

  for (const path of files) {
    const absolutePath = join(rootDir, ...path.split('/'));
    if (!isMarkdown(path)) {
      assets.push(path);
      if (SPEC_EXTENSIONS.includes(extensionOf(path))) {
        specs.push({ path, content: readFileSync(absolutePath, 'utf8') });
      }
      continue;
    }
    if (basenameWithoutExtension(path).toLowerCase() === 'readme') {
      continue;
    }

    const content = readFileSync(absolutePath, 'utf8');
    const frontmatter = parseFrontmatter(content);
    const segments = path.split('/');
    const file = segments.pop()!;
    const locale =
      localeMode && segments.length > 0 && LOCALE_FOLDER.test(segments[0]!) ? segments.shift()! : null;
    const categoryPath = segments.map((segment) => parseOrderPrefix(segment).name);
    const { name: fileName, position: prefixPosition } = parseOrderPrefix(basenameWithoutExtension(file));
    const isCategoryIndex = fileName.toLowerCase() === 'index' && segments.length > 0;

    if (isCategoryIndex) {
      const key = categoryPath.join('/');
      const title =
        typeof frontmatter.data.title === 'string'
          ? frontmatter.data.title
          : titleFromFilename(categoryPath.at(-1)!);
      const position = typeof frontmatter.data.position === 'number' ? frontmatter.data.position : null;
      categories.set(key, { title, position });
    }

    const scan = scanMarkdown(frontmatter.body, frontmatter.bodyLine);
    const firstH1 = scan.headings.find((heading) => heading.level === 1)?.text;
    const title =
      typeof frontmatter.data.title === 'string' && frontmatter.data.title.trim() !== ''
        ? frontmatter.data.title
        : (firstH1 ?? titleFromFilename(fileName));
    const slug = strSlug(typeof frontmatter.data.slug === 'string' ? frontmatter.data.slug : title);
    const category = categoryPath.length > 0 ? strSlug(categoryPath.at(-1)!) : null;
    const order = typeof frontmatter.data.order === 'number' ? frontmatter.data.order : (prefixPosition ?? 0);

    const isEmptyIndex = isCategoryIndex && frontmatter.body.trim() === '';
    if (isEmptyIndex) {
      continue;
    }

    pages.push({
      path,
      absolutePath,
      content,
      frontmatter,
      scan,
      title,
      slug,
      url: `/${category ? `${category}/` : ''}${slug}`,
      locale,
      categoryPath,
      position: order,
      isCategoryIndex,
    });
  }

  for (const page of pages) {
    for (let depth = 1; depth <= page.categoryPath.length; depth++) {
      const key = page.categoryPath.slice(0, depth).join('/');
      if (!categories.has(key)) {
        const folder = page.path.split('/')[depth - 1 + (page.locale ? 1 : 0)] ?? '';
        categories.set(key, {
          title: titleFromFilename(page.categoryPath[depth - 1]!),
          position: parseOrderPrefix(folder).position,
        });
      }
    }
  }

  return { baseDir, rootDir, config, hasConfigFile: located !== null, pages, assets, specs, categories };
}

export interface NavNode {
  key: string;
  title: string;
  position: number;
  pages: Page[];
  children: NavNode[];
}

/** Sidebar tree in the order KBKit renders it (position, then title). */
export function navigationTree(project: Project, locale: string | null = null): NavNode {
  const root: NavNode = { key: '', title: '', position: 0, pages: [], children: [] };
  const byKey = new Map<string, NavNode>([['', root]]);

  const ensure = (path: string[]): NavNode => {
    const key = path.join('/');
    const existing = byKey.get(key);
    if (existing) {
      return existing;
    }
    const parent = ensure(path.slice(0, -1));
    const meta = project.categories.get(key);
    const node: NavNode = {
      key,
      title: meta?.title ?? titleFromFilename(path.at(-1)!),
      position: meta?.position ?? 0,
      pages: [],
      children: [],
    };
    parent.children.push(node);
    byKey.set(key, node);
    return node;
  };

  for (const page of project.pages.filter((candidate) => candidate.locale === locale || locale === null)) {
    ensure(page.categoryPath).pages.push(page);
  }

  const sort = (node: NavNode): void => {
    node.pages.sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));
    node.children.sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));
    node.children.forEach(sort);
  };
  sort(root);
  return root;
}

export function requireLinkedProject(project: Project): { organization: string; knowledgeBase: string } {
  return requireLinkedConfig(project.config);
}

export function requireLinkedConfig(config: ProjectConfig): { organization: string; knowledgeBase: string } {
  if (!config.organization || !config.knowledgeBase) {
    throw new CliError(
      'This folder is not linked to a knowledge base.',
      ExitCode.UsageError,
      'project_not_linked',
      'Run `kbkit link` or add "organization" and "knowledgeBase" to kbkit.json.',
    );
  }
  return { organization: config.organization, knowledgeBase: config.knowledgeBase };
}
