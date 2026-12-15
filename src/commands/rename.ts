import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import pc from 'picocolors';
import type { Context } from '../lib/context.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';
import { isMarkdown, loadProject, type Page, type Project, toPosix } from '../lib/project.js';
import { parseOrderPrefix, strSlug } from '../lib/slug.js';
import { resolveRelative } from '../lib/validate.js';

export interface RenameOptions {
  root?: string;
  dryRun?: boolean;
}

interface Change {
  file: string;
  line: number;
  from: string;
  to: string;
}

export async function rename(
  ctx: Context,
  from: string,
  to: string,
  options: RenameOptions,
): Promise<number> {
  const project = loadProject(ctx.cwd, { root: options.root });
  const fromPath = projectPath(project, ctx.cwd, from);
  let toPath = projectPath(project, ctx.cwd, to);
  if (!isMarkdown(toPath)) {
    toPath =
      toPath.endsWith('/') || !posix.extname(toPath) ? posix.join(toPath, posix.basename(fromPath)) : toPath;
  }

  const page = project.pages.find((candidate) => candidate.path === fromPath);
  if (!page) {
    throw new CliError(`${from} is not a page in this project.`, ExitCode.UsageError, 'page_not_found');
  }
  const absoluteTarget = join(project.rootDir, ...toPath.split('/'));
  if (existsSync(absoluteTarget)) {
    throw new CliError(`${to} already exists.`, ExitCode.UsageError, 'target_exists');
  }

  const oldUrl = page.url;
  const newUrl = predictUrl(page, toPath);
  const edits = new Map<string, string>();
  const changes: Change[] = [];

  for (const source of project.pages) {
    const sourceNewPath = source.path === fromPath ? toPath : source.path;
    let content = edits.get(source.path) ?? source.content;
    for (const link of source.scan.links) {
      const replacement = rewriteTarget(link.target, source, sourceNewPath, fromPath, toPath, oldUrl, newUrl);
      if (replacement !== null && replacement !== link.target) {
        content = replaceLinkTarget(content, link.line, link.target, replacement);
        changes.push({ file: source.path, line: link.line, from: link.target, to: replacement });
      }
    }
    if (content !== source.content) {
      edits.set(source.path, content);
    }
  }

  ctx.out.line(`${pc.bold(fromPath)} → ${pc.bold(toPath)}`);
  ctx.out.line(oldUrl === newUrl ? pc.dim(`URL unchanged: ${oldUrl}`) : `URL ${pc.dim(oldUrl)} → ${newUrl}`);
  for (const change of changes) {
    ctx.out.line(`  ${change.file}:${change.line}  ${pc.red(change.from)} → ${pc.green(change.to)}`);
  }
  if (changes.length === 0) {
    ctx.out.line(pc.dim('  No links needed updating.'));
  }

  if (!options.dryRun) {
    for (const [path, content] of edits) {
      writeFileSync(join(project.rootDir, ...path.split('/')), content);
    }
    mkdirSync(dirname(absoluteTarget), { recursive: true });
    renameSync(page.absolutePath, absoluteTarget);
    ctx.out.success(
      `Moved and updated ${changes.length} link${changes.length === 1 ? '' : 's'} in ${edits.size} file${edits.size === 1 ? '' : 's'}.`,
    );
  } else {
    ctx.out.info('Dry run: nothing was written.');
  }

  ctx.out.result({
    ok: true,
    dry_run: Boolean(options.dryRun),
    from: fromPath,
    to: toPath,
    old_url: oldUrl,
    new_url: newUrl,
    changes,
  });
  return ExitCode.Ok;
}

function projectPath(project: Project, cwd: string, input: string): string {
  const absolute = resolve(cwd, input);
  const rel = toPosix(relative(project.rootDir, absolute));
  if (rel.startsWith('..')) {
    throw new CliError(`${input} is outside the docs root.`, ExitCode.UsageError, 'outside_root');
  }
  return input.endsWith('/') ? `${rel}/` : rel;
}

/** The URL the page will have after the move (title-derived slugs survive file renames). */
function predictUrl(page: Page, toPath: string): string {
  const segments = toPath.split('/');
  segments.pop();
  if (page.locale && segments[0] === page.locale) {
    segments.shift();
  }
  const category = segments.length > 0 ? strSlug(parseOrderPrefix(segments.at(-1)!).name) : null;
  return `/${category ? `${category}/` : ''}${page.slug}`;
}

function rewriteTarget(
  target: string,
  source: Page,
  sourceNewPath: string,
  fromPath: string,
  toPath: string,
  oldUrl: string,
  newUrl: string,
): string | null {
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) {
    return null;
  }
  const hashIndex = target.indexOf('#');
  const path = hashIndex === -1 ? target : target.slice(0, hashIndex);
  const anchor = hashIndex === -1 ? '' : target.slice(hashIndex);

  if (path.startsWith('/')) {
    const normalized = `/${path.replace(/^\/+|\/+$/g, '')}`;
    return normalized === oldUrl ? `${newUrl}${anchor}` : null;
  }
  if (/\.mdx?$/i.test(path)) {
    const resolved = resolveRelative(source.path, path);
    if (resolved === fromPath || (source.path === fromPath && resolved !== fromPath)) {
      const destination = resolved === fromPath ? toPath : resolved;
      let relativeLink = posix.relative(posix.dirname(sourceNewPath), destination);
      if (!relativeLink.startsWith('.')) {
        relativeLink = `./${relativeLink}`;
      }
      return `${relativeLink}${anchor}`;
    }
  }
  return null;
}

/**
 * Replace the link target `](from` on one line only, so identical text elsewhere is untouched.
 * The whole target must match: it has to be followed by `)`, `#` or whitespace (a title), so
 * renaming `./a.md` leaves `](./a.mdx)` alone.
 */
function replaceLinkTarget(content: string, line: number, from: string, to: string): string {
  const lines = content.split('\n');
  const index = line - 1;
  if (lines[index] !== undefined) {
    const pattern = new RegExp(`\\]\\(${escapeRegExp(from)}(?=[)#\\s])`, 'g');
    lines[index] = lines[index]!.replace(pattern, () => `](${to}`);
  }
  return lines.join('\n');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
