import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pc from 'picocolors';
import type { Context } from '../lib/context.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';
import { PROJECT_FILE, toPosix } from '../lib/project.js';

export const STARTERS = {
  docs: 'A guided tour: writing guides and a page for every KBKit component',
  api: 'API docs: guides, API fields and an OpenAPI 3.1 spec for the API reference',
  minimal: 'Three pages and one category',
} as const;
export type StarterName = keyof typeof STARTERS;

export interface InitOptions {
  starter?: string;
  name?: string;
  org?: string;
  kb?: string;
  yes?: boolean;
  force?: boolean;
  ci?: boolean;
}

/** starters/ ships inside the npm package, next to dist/. */
export function startersDir(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'starters');
}

/** npm drops dotfiles from packages, so they are stored without the dot. */
const RENAMES: Record<string, string> = { github: '.github', gitignore: '.gitignore' };

function listFiles(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [toPosix(relative(base, full))];
  });
}

function destinationPath(path: string): string {
  return path
    .split('/')
    .map((segment) => RENAMES[segment] ?? segment)
    .join('/');
}

export async function init(
  ctx: Context,
  directory: string | undefined,
  options: InitOptions,
): Promise<number> {
  const interactive = ctx.isTTY && !options.yes && !ctx.out.json;
  const target = resolve(
    ctx.cwd,
    directory ?? (interactive ? await ctx.prompt('Directory', 'docs-site') : '.'),
  );
  const name =
    options.name ??
    (interactive
      ? await ctx.prompt('Knowledge base name', titleCase(basename(target)))
      : titleCase(basename(target)));

  let starter = options.starter;
  if (!starter && interactive) {
    for (const [key, description] of Object.entries(STARTERS)) {
      ctx.out.line(`  ${pc.bold(key.padEnd(8))} ${pc.dim(description)}`);
    }
    starter = await ctx.prompt('Starter', 'docs');
  }
  starter ??= 'docs';
  if (!Object.hasOwn(STARTERS, starter)) {
    throw new CliError(
      `Unknown starter "${starter}". Choose one of: ${Object.keys(STARTERS).join(', ')}.`,
      ExitCode.UsageError,
      'invalid_option',
    );
  }

  if (
    existsSync(target) &&
    readdirSync(target).filter((entry) => entry !== '.git').length > 0 &&
    !options.force
  ) {
    throw new CliError(
      `${target} is not empty.`,
      ExitCode.UsageError,
      'directory_not_empty',
      'Pick an empty directory or pass --force to add files alongside existing ones (existing files are never overwritten).',
    );
  }

  const sources: Array<{ root: string; path: string }> = [
    ...listFiles(join(startersDir(), starter)).map((path) => ({ root: join(startersDir(), starter), path })),
    ...listFiles(join(startersDir(), 'shared'))
      .filter((path) => options.ci !== false || !path.startsWith('github/'))
      .map((path) => ({ root: join(startersDir(), 'shared'), path })),
  ];

  const written: string[] = [];
  const skipped: string[] = [];
  for (const source of sources) {
    const destination = join(target, ...destinationPath(source.path).split('/'));
    if (existsSync(destination)) {
      skipped.push(destinationPath(source.path));
      continue;
    }
    mkdirSync(dirname(destination), { recursive: true });
    const content = readFileSync(join(source.root, ...source.path.split('/')));
    const isText = !/\.(png|jpe?g|gif|webp|avif)$/i.test(source.path);
    writeFileSync(destination, isText ? content.toString('utf8').replaceAll('{{name}}', name) : content);
    written.push(destinationPath(source.path));
  }

  const configPath = join(target, PROJECT_FILE);
  if (!existsSync(configPath)) {
    const config = {
      $schema: 'https://kbkit.com/schemas/kbkit.json',
      name,
      root: 'docs',
      ...(options.org ? { organization: options.org } : {}),
      ...(options.kb ? { knowledgeBase: options.kb } : {}),
    };
    writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
    written.push(PROJECT_FILE);
  }

  const shown = relative(ctx.cwd, target) || '.';
  ctx.out.success(
    `Created ${pc.bold(name)} from the ${pc.bold(starter)} starter in ${shown} (${written.length} files).`,
  );
  if (skipped.length > 0) {
    ctx.out.warn(`Kept ${skipped.length} existing file(s): ${skipped.join(', ')}`);
  }
  ctx.out.line();
  ctx.out.line('Next steps:');
  if (shown !== '.') {
    ctx.out.line(`  cd ${shown}`);
  }
  ctx.out.line('  kbkit dev          preview with live reload');
  ctx.out.line('  kbkit validate     check links, frontmatter, images and components');
  if (!options.org || !options.kb) {
    ctx.out.line('  kbkit link         connect this folder to a knowledge base');
  }
  ctx.out.line('  git push           connect the repo under Knowledge base → Git to publish');
  ctx.out.result({ ok: true, directory: target, starter, name, files: written, skipped });
  return ExitCode.Ok;
}

function titleCase(value: string): string {
  return (
    value
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
      .trim() || 'Docs'
  );
}
