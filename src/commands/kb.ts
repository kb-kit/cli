import pc from 'picocolors';
import { type Deployment, type KnowledgeBaseSummary, kbPath } from '../lib/api.js';
import type { Context } from '../lib/context.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';
import { findProjectBase, readProjectConfig, requireLinkedConfig } from '../lib/project.js';

export interface LinkedOptions {
  org?: string;
  kb?: string;
}

/** `--org/--kb` flags win over kbkit.json, so commands also work outside a project. */
export function linkedKnowledgeBase(
  ctx: Context,
  options: LinkedOptions,
): { organization: string; knowledgeBase: string } {
  if (options.org && options.kb) {
    return { organization: options.org, knowledgeBase: options.kb };
  }
  const base = findProjectBase(ctx.cwd);
  const config = base ? readProjectConfig(base) : {};
  return requireLinkedConfig({
    organization: options.org ?? config.organization,
    knowledgeBase: options.kb ?? config.knowledgeBase,
  });
}

function positiveNumberOption(value: string | undefined, fallback: number, flag: string): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new CliError(`Invalid ${flag}: expected a positive number.`, ExitCode.UsageError, 'invalid_option');
  }
  return parsed;
}

export interface DeployOptions extends LinkedOptions {
  wait?: boolean;
  timeout?: string;
}

const STATUS_ICON: Record<Deployment['status'], string> = {
  queued: pc.dim('○'),
  running: pc.cyan('◐'),
  succeeded: pc.green('✔'),
  failed: pc.red('✖'),
};

export async function deploy(ctx: Context, options: DeployOptions): Promise<number> {
  const timeoutSeconds = positiveNumberOption(options.timeout, 600, '--timeout');
  const target = linkedKnowledgeBase(ctx, options);
  const api = ctx.api();
  const started = await api.post<{ data: Deployment; meta?: { deduplicated?: boolean } }>(
    kbPath(target.organization, target.knowledgeBase, '/deployments'),
  );
  let deployment = started.data;

  ctx.out.line(
    `${STATUS_ICON[deployment.status]} Deployment ${pc.bold(deployment.id)} ${deployment.status}${started.meta?.deduplicated ? pc.dim(' (already in progress)') : ''}`,
  );

  if (options.wait === false) {
    ctx.out.result({ ok: true, deployment });
    return ExitCode.Ok;
  }

  const deadline = Date.now() + timeoutSeconds * 1000;
  let lastStatus = deployment.status;
  while (!deployment.finished) {
    if (Date.now() > deadline) {
      throw new CliError(
        `Deployment ${deployment.id} is still ${deployment.status} after the timeout.`,
        ExitCode.ApiError,
        'deploy_timeout',
        'Check it later with `kbkit status`.',
      );
    }
    await ctx.sleep(2000);
    deployment = (
      await api.get<{ data: Deployment }>(
        kbPath(target.organization, target.knowledgeBase, `/deployments/${deployment.id}`),
      )
    ).data;
    if (deployment.status !== lastStatus) {
      ctx.out.line(`${STATUS_ICON[deployment.status]} ${deployment.status}`);
      lastStatus = deployment.status;
    }
  }

  if (deployment.status === 'failed') {
    ctx.out.line(pc.red(deployment.error ?? 'The deployment failed.'));
    ctx.out.result({ ok: false, deployment });
    return ExitCode.IssuesFound;
  }

  const stats = deployment.stats;
  ctx.out.success(
    stats
      ? `Deployed: ${stats.created} created, ${stats.updated} updated, ${stats.deleted} deleted.`
      : 'Deployed.',
  );
  ctx.out.result({ ok: true, deployment });
  return ExitCode.Ok;
}

export async function status(ctx: Context, options: LinkedOptions & { limit?: string }): Promise<number> {
  const target = linkedKnowledgeBase(ctx, options);
  const api = ctx.api();
  const [kb, deployments] = await Promise.all([
    api.get<{
      data: KnowledgeBaseSummary & {
        config: {
          git_sources: Array<{
            repository: string;
            branch: string;
            last_synced_at: string | null;
            last_sync_status: string | null;
            last_sync_error: string | null;
          }>;
        };
      };
    }>(kbPath(target.organization, target.knowledgeBase)),
    api.get<{ data: Deployment[] }>(
      kbPath(
        target.organization,
        target.knowledgeBase,
        `/deployments?per_page=${positiveNumberOption(options.limit, 5, '--limit')}`,
      ),
    ),
  ]);

  ctx.out.line(`${pc.bold(kb.data.name)} ${pc.dim(kb.data.urls.public)}`);
  for (const source of kb.data.config.git_sources) {
    ctx.out.line(
      `  ${source.repository}@${source.branch} · last sync ${source.last_synced_at ?? 'never'} ${source.last_sync_status ? `(${source.last_sync_status})` : ''}`,
    );
    if (source.last_sync_error) {
      ctx.out.line(`  ${pc.red(source.last_sync_error)}`);
    }
  }
  if (kb.data.config.git_sources.length === 0) {
    ctx.out.line(pc.dim('  Not connected to git: edited in the KBKit editor.'));
  }
  ctx.out.line();
  ctx.out.line(pc.bold('Recent deployments'));
  for (const deployment of deployments.data) {
    ctx.out.line(
      `  ${STATUS_ICON[deployment.status]} ${deployment.id}  ${deployment.status.padEnd(9)} ${pc.dim(deployment.created_at ?? '')}${deployment.error ? `  ${pc.red(deployment.error)}` : ''}`,
    );
  }
  if (deployments.data.length === 0) {
    ctx.out.line(pc.dim('  None yet. Run `kbkit deploy`.'));
  }
  ctx.out.result({ ok: true, knowledge_base: kb.data, deployments: deployments.data });
  return ExitCode.Ok;
}

export async function open(
  ctx: Context,
  path: string | undefined,
  options: LinkedOptions & { dashboard?: boolean },
): Promise<number> {
  const target = linkedKnowledgeBase(ctx, options);
  const kb = (
    await ctx.api().get<{ data: KnowledgeBaseSummary }>(kbPath(target.organization, target.knowledgeBase))
  ).data;
  const url = options.dashboard
    ? kb.urls.dashboard
    : `${kb.urls.public}${path ? `/${path.replace(/^\/+/, '')}` : ''}`;
  const opened = ctx.out.json ? false : await ctx.openUrl(url);
  ctx.out.line(opened ? `Opened ${url}` : url);
  ctx.out.result({ ok: true, url });
  return ExitCode.Ok;
}

interface SearchHit {
  title: string;
  slug: string;
  category: string | null;
  excerpt: string;
  url: string;
}

export async function search(
  ctx: Context,
  query: string,
  options: LinkedOptions & { limit?: string },
): Promise<number> {
  const target = linkedKnowledgeBase(ctx, options);
  const params = new URLSearchParams({ q: query, limit: String(positiveNumberOption(options.limit, 10, '--limit')) });
  const { data } = await ctx
    .api()
    .get<{ data: SearchHit[] }>(kbPath(target.organization, target.knowledgeBase, `/search?${params}`));

  if (data.length === 0) {
    ctx.out.line(pc.dim(`No results for "${query}".`));
  }
  data.forEach((hit, index) => {
    ctx.out.line(
      `${pc.dim(`${index + 1}.`)} ${pc.bold(hit.title)}${hit.category ? pc.dim(` · ${hit.category}`) : ''}`,
    );
    ctx.out.line(`   ${hit.excerpt}`);
    ctx.out.line(`   ${pc.cyan(hit.url)}`);
  });
  ctx.out.result({ ok: true, query, results: data });
  return ExitCode.Ok;
}
