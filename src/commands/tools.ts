import { accessSync, constants, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import pc from 'picocolors';
import { ApiError, fetchText, type KnowledgeBaseSummary, kbPath, type Me } from '../lib/api.js';
import type { Context } from '../lib/context.js';
import { loadCredential, resolveStore } from '../lib/credentials.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';
import { configDir } from '../lib/paths.js';
import { findProjectBase, loadProject, PROJECT_FILE, readProjectConfig } from '../lib/project.js';

export const PACKAGE_NAME = '@kb-kit/cli';

export function compareVersions(a: string, b: string): number {
  const parse = (version: string): number[] =>
    version
      .replace(/^v/, '')
      .split('-')[0]!
      .split('.')
      .map((part) => Number(part) || 0);
  const [left, right] = [parse(a), parse(b)];
  for (let index = 0; index < 3; index++) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) {
      return Math.sign(difference);
    }
  }
  return 0;
}

/** Checks npm for a newer release. Never modifies the installation. */
export async function upgrade(ctx: Context): Promise<number> {
  const registry = (ctx.env.npm_config_registry ?? 'https://registry.npmjs.org').replace(/\/+$/, '');
  const response = await fetchText(ctx.fetch, `${registry}/${PACKAGE_NAME.replace('/', '%2F')}/latest`, {
    headers: { Accept: 'application/json' },
  });
  let latest: unknown;
  try {
    latest = response.ok ? (JSON.parse(response.text) as { version?: unknown }).version : undefined;
  } catch {
    latest = undefined;
  }
  if (typeof latest !== 'string') {
    throw new CliError(
      `Could not check the npm registry for updates (HTTP ${response.status}).`,
      ExitCode.ApiError,
      'registry_unreachable',
    );
  }
  const outdated = compareVersions(latest, ctx.version) > 0;
  const command = `npm install -g ${PACKAGE_NAME}@latest`;

  if (outdated) {
    ctx.out.line(`A new version is available: ${pc.dim(ctx.version)} → ${pc.green(latest)}`);
    ctx.out.line(`Run: ${pc.bold(command)}`);
  } else {
    ctx.out.success(`You are on the latest version (${ctx.version}).`);
  }
  ctx.out.result({
    ok: true,
    current: ctx.version,
    latest,
    update_available: outdated,
    command: outdated ? command : null,
  });
  return ExitCode.Ok;
}

type CheckStatus = 'ok' | 'warn' | 'fail';
interface Check {
  name: string;
  status: CheckStatus;
  detail: string;
}

export async function doctor(ctx: Context): Promise<number> {
  const checks: Check[] = [];
  const add = (name: string, status: CheckStatus, detail: string): void => {
    checks.push({ name, status, detail });
  };

  const major = Number(process.versions.node.split('.')[0]);
  add(
    'Node.js',
    major >= 22 ? 'ok' : 'fail',
    `v${process.versions.node}${major >= 22 ? '' : ' (KBKit CLI needs Node 22 or newer)'}`,
  );

  const dir = configDir(ctx.env);
  try {
    mkdirSync(dir, { recursive: true });
    accessSync(dir, constants.W_OK);
    add('Config directory', 'ok', dir);
  } catch {
    add('Config directory', 'fail', `${dir} is not writable`);
  }

  const api = ctx.api();
  const credential = loadCredential(api.baseUrl, ctx.env);
  add(
    'Credential store',
    'ok',
    credential?.store === 'env' ? 'KBKIT_TOKEN (environment)' : resolveStore(ctx.env).name,
  );

  if (credential) {
    try {
      const me = (await api.get<{ data: Me }>('/me')).data;
      add('API', 'ok', `${api.baseUrl} reachable`);
      add('Authentication', 'ok', `${me.email} · ${me.organization.slug} · ${me.token.abilities.join(', ')}`);
    } catch (error) {
      const auth = error instanceof ApiError && error.status === 401;
      add('API', auth ? 'ok' : 'fail', auth ? `${api.baseUrl} reachable` : (error as Error).message);
      add('Authentication', 'fail', auth ? 'Token rejected; run `kbkit login`' : 'Could not verify');
    }
  } else {
    try {
      const response = await fetchText(ctx.fetch, `${api.baseUrl}/me`, {
        headers: { Accept: 'application/json' },
      });
      add(
        'API',
        response.status === 401 || response.ok ? 'ok' : 'fail',
        `${api.baseUrl} answered HTTP ${response.status}`,
      );
    } catch (error) {
      add('API', 'fail', (error as Error).message);
    }
    add('Authentication', 'warn', 'Not logged in; run `kbkit login`');
  }

  const base = findProjectBase(ctx.cwd);
  if (base) {
    try {
      const project = loadProject(ctx.cwd);
      const linked = project.config.organization && project.config.knowledgeBase;
      add(
        'Project',
        linked ? 'ok' : 'warn',
        `${join(base, PROJECT_FILE)} · ${project.pages.length} pages${linked ? ` · ${project.config.organization}/${project.config.knowledgeBase}` : ' · not linked (run `kbkit link`)'}`,
      );
    } catch (error) {
      add('Project', 'fail', (error as Error).message);
    }
  } else {
    add('Project', 'warn', `No ${PROJECT_FILE} found here or in parent folders`);
  }

  const icon: Record<CheckStatus, string> = { ok: pc.green('✔'), warn: pc.yellow('!'), fail: pc.red('✖') };
  for (const check of checks) {
    ctx.out.line(`${icon[check.status]} ${check.name.padEnd(17)} ${pc.dim(check.detail)}`);
  }
  const failed = checks.some((check) => check.status === 'fail');
  ctx.out.result({ ok: !failed, checks });
  return failed ? ExitCode.IssuesFound : ExitCode.Ok;
}

export async function link(
  ctx: Context,
  options: { org?: string; kb?: string; root?: string },
): Promise<number> {
  const api = ctx.api();
  const me = (await api.get<{ data: Me }>('/me')).data;
  const organization = options.org ?? me.organization.slug;
  let knowledgeBase = options.kb;

  if (!knowledgeBase) {
    const list = (
      await api.get<{ data: KnowledgeBaseSummary[] }>(
        `/organizations/${encodeURIComponent(organization)}/knowledge-bases?per_page=100`,
      )
    ).data;
    if (list.length === 0) {
      throw new CliError(
        `${organization} has no knowledge bases yet.`,
        ExitCode.UsageError,
        'no_knowledge_bases',
        'Create one in the KBKit dashboard first.',
      );
    }
    for (const [index, kb] of list.entries()) {
      ctx.out.line(`  ${index + 1}. ${kb.name} ${pc.dim(`(${kb.slug}${kb.git_backed ? ', git' : ''})`)}`);
    }
    const answer = await ctx.prompt('Which knowledge base?', list[0]!.slug);
    knowledgeBase = list[Number(answer) - 1]?.slug ?? answer;
  }

  await api.get(kbPath(organization, knowledgeBase));

  const base = findProjectBase(ctx.cwd) ?? ctx.cwd;
  const existing = existsSync(join(base, PROJECT_FILE)) ? readProjectConfig(base) : {};
  const config = {
    $schema: 'https://kbkit.com/schemas/kbkit.json',
    ...existing,
    organization,
    knowledgeBase,
    ...(options.root ? { root: options.root } : {}),
  };
  writeFileSync(join(base, PROJECT_FILE), `${JSON.stringify(config, null, 2)}\n`);
  ctx.out.success(`Linked ${join(base, PROJECT_FILE)} to ${organization}/${knowledgeBase}.`);
  ctx.out.result({ ok: true, file: join(base, PROJECT_FILE), organization, knowledgeBase });
  return ExitCode.Ok;
}
