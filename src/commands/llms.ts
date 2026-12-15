import pc from 'picocolors';
import { fetchText, type KnowledgeBaseSummary, kbPath } from '../lib/api.js';
import type { Context } from '../lib/context.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';
import { loadProject, type NavNode, navigationTree, type Page } from '../lib/project.js';
import { linkedKnowledgeBase } from './kb.js';

export interface LlmsOptions {
  root?: string;
  full?: boolean;
  remote?: boolean;
  baseUrl?: string;
}

/**
 * Builds llms.txt from local files in the format KBKit's LlmsTxtBuilder serves,
 * so authors can see what AI tools will read before deploying.
 */
export async function llms(ctx: Context, options: LlmsOptions): Promise<number> {
  if (options.remote) {
    const target = linkedKnowledgeBase(ctx, {});
    const kb = (
      await ctx.api().get<{ data: KnowledgeBaseSummary }>(kbPath(target.organization, target.knowledgeBase))
    ).data;
    const url = options.full ? kb.urls.llms_txt.replace(/llms\.txt$/, 'llms-full.txt') : kb.urls.llms_txt;
    const response = await fetchText(ctx.fetch, url, { headers: { Accept: 'text/plain' } });
    if (!response.ok) {
      throw new CliError(
        `Fetching ${url} returned HTTP ${response.status}.`,
        ExitCode.ApiError,
        'llms_unavailable',
      );
    }
    const text = response.text;
    ctx.out.line(text.trimEnd());
    ctx.out.result({ ok: true, source: 'remote', url, content: text });
    return ExitCode.Ok;
  }

  const project = loadProject(ctx.cwd, { root: options.root });
  const baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '');
  const name = project.config.name ?? 'Documentation';
  const description = project.config.description ?? `Documentation for ${name}.`;
  const ordered = flatten(navigationTree(project, defaultLocale(project))).filter(
    (page) => page.categoryPath.length > 0,
  );

  const sections = [`# ${name}\n\n> ${description}`];
  if (ordered.length > 0) {
    sections.push(
      [
        '## Documentation',
        '',
        ...ordered.map((page) => {
          const summary =
            typeof page.frontmatter.data.summary === 'string' ? page.frontmatter.data.summary.trim() : '';
          return summary
            ? `- [${page.title}](${baseUrl}${page.url}): ${summary}`
            : `- [${page.title}](${baseUrl}${page.url})`;
        }),
      ].join('\n'),
    );
  }
  let output = sections.join('\n\n');
  if (options.full && ordered.length > 0) {
    output += `\n\n${ordered
      .map(
        (page) =>
          `## ${page.title}\n\nURL: ${baseUrl}${page.url}\nCategory: ${project.categories.get(page.categoryPath.join('/'))?.title ?? ''}\n\n${page.frontmatter.body.trim()}\n\n---`,
      )
      .join('\n\n')}`;
  }
  output += '\n';

  if (!baseUrl) {
    ctx.out.info(
      pc.dim(
        'URLs are KB-relative. Pass --base-url https://acme.kbkit.com/docs for absolute links, or --remote for the deployed file.',
      ),
    );
  }
  ctx.out.line(output.trimEnd());
  ctx.out.result({ ok: true, source: 'local', pages: ordered.length, content: output });
  return ExitCode.Ok;
}

function defaultLocale(project: ReturnType<typeof loadProject>): string | null {
  const locales = new Set(project.pages.map((page) => page.locale));
  return locales.has(null) ? null : ([...locales][0] ?? null);
}

function flatten(node: NavNode): Page[] {
  return [...node.pages, ...node.children.flatMap(flatten)];
}
