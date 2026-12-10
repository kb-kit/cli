import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import pc from 'picocolors';
import { type KnowledgeBaseSummary, kbPath } from '../lib/api.js';
import type { Context } from '../lib/context.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';
import { linkedKnowledgeBase } from './kb.js';

export const MCP_CLIENTS = ['claude', 'cursor', 'vscode', 'windsurf'] as const;
export type McpClient = (typeof MCP_CLIENTS)[number];

export interface McpInstallOptions {
  client: string;
  org?: string;
  kb?: string;
  url?: string;
  name?: string;
  global?: boolean;
  print?: boolean;
}

interface ClientTarget {
  file: string;
  /** Top-level key holding the servers map. */
  key: 'mcpServers' | 'servers';
  entry: (url: string) => Record<string, unknown>;
}

export function clientTarget(client: McpClient, cwd: string, global: boolean): ClientTarget {
  switch (client) {
    case 'claude':
      return {
        file: global ? join(homedir(), '.claude.json') : join(cwd, '.mcp.json'),
        key: 'mcpServers',
        entry: (url) => ({ type: 'http', url }),
      };
    case 'cursor':
      return {
        file: global ? join(homedir(), '.cursor', 'mcp.json') : join(cwd, '.cursor', 'mcp.json'),
        key: 'mcpServers',
        entry: (url) => ({ url }),
      };
    case 'vscode':
      if (global) {
        throw new CliError(
          'VS Code user-level MCP config lives in settings; use the workspace file (omit --global).',
          ExitCode.UsageError,
          'unsupported_scope',
        );
      }
      return {
        file: join(cwd, '.vscode', 'mcp.json'),
        key: 'servers',
        entry: (url) => ({ type: 'http', url }),
      };
    case 'windsurf':
      return {
        file: join(homedir(), '.codeium', 'windsurf', 'mcp_config.json'),
        key: 'mcpServers',
        entry: (url) => ({ serverUrl: url }),
      };
  }
}

export async function mcpInstall(ctx: Context, options: McpInstallOptions): Promise<number> {
  if (!MCP_CLIENTS.includes(options.client as McpClient)) {
    throw new CliError(
      `Unknown client "${options.client}". Use one of: ${MCP_CLIENTS.join(', ')}.`,
      ExitCode.UsageError,
      'invalid_option',
    );
  }
  const client = options.client as McpClient;

  let url = options.url;
  let name = options.name;
  let isPrivate = false;
  if (!url) {
    const target = linkedKnowledgeBase(ctx, options);
    const kb = (
      await ctx.api().get<{ data: KnowledgeBaseSummary }>(kbPath(target.organization, target.knowledgeBase))
    ).data;
    if (!kb.urls.mcp) {
      throw new CliError(
        `The MCP server is turned off for ${kb.name}.`,
        ExitCode.UsageError,
        'mcp_disabled',
        'Enable it under Knowledge base → Integrations → MCP.',
      );
    }
    url = kb.urls.mcp;
    name ??= `${target.knowledgeBase}-docs`;
    isPrivate = kb.visibility === 'private';
  }
  name ??= 'kbkit-docs';

  const target = clientTarget(client, ctx.cwd, Boolean(options.global));
  const entry = target.entry(url);

  if (options.print) {
    ctx.out.line(JSON.stringify({ [target.key]: { [name]: entry } }, null, 2));
    ctx.out.result({ ok: true, written: false, client, file: target.file, name, entry });
    return ExitCode.Ok;
  }

  let config: Record<string, unknown> = {};
  if (existsSync(target.file)) {
    try {
      config = JSON.parse(readFileSync(target.file, 'utf8')) as Record<string, unknown>;
    } catch {
      throw new CliError(
        `${target.file} is not valid JSON; fix it or use --print and add the entry by hand.`,
        ExitCode.UsageError,
        'invalid_client_config',
      );
    }
  }
  const servers = (config[target.key] as Record<string, unknown> | undefined) ?? {};
  const replaced = name in servers;
  const next = { ...config, [target.key]: { ...servers, [name]: entry } };
  mkdirSync(dirname(target.file), { recursive: true });
  writeFileSync(target.file, `${JSON.stringify(next, null, 2)}\n`);

  ctx.out.success(`${replaced ? 'Updated' : 'Added'} ${pc.bold(name)} in ${target.file}`);
  ctx.out.line(pc.dim(`  ${url}`));
  if (isPrivate) {
    ctx.out.warn(
      'This knowledge base is private: the client must send an MCP access token. Create one on the KB\'s /_mcp page and add an "Authorization: Bearer kbmcp_…" header.',
    );
  }
  ctx.out.result({
    ok: true,
    written: true,
    replaced,
    client,
    file: target.file,
    name,
    entry,
    private: isPrivate,
  });
  return ExitCode.Ok;
}
