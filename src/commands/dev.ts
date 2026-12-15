import { existsSync, readFileSync, statSync, watch } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { isIP } from 'node:net';
import { extname, join, normalize, resolve, sep } from 'node:path';
import pc from 'picocolors';
import type { Context } from '../lib/context.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';
import type { Heading } from '../lib/markdown.js';
import { loadProject, type NavNode, navigationTree, type Page, type Project } from '../lib/project.js';
import { PageRenderer, type RenderMode } from '../lib/render.js';
import { resolveRelative } from '../lib/validate.js';

export interface DevOptions {
  root?: string;
  port?: string;
  host?: string;
  open?: boolean;
  offline?: boolean;
}

export interface DevServer {
  url: string;
  mode: RenderMode;
  close(): Promise<void>;
}

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.json': 'application/json',
  '.yaml': 'text/yaml',
  '.yml': 'text/yaml',
};

export async function startDevServer(ctx: Context, options: DevOptions): Promise<DevServer> {
  let project: Project = loadProject(ctx.cwd, { root: options.root });
  const target =
    project.config.organization && project.config.knowledgeBase
      ? { organization: project.config.organization, knowledgeBase: project.config.knowledgeBase }
      : null;
  const renderer = new PageRenderer(target ? ctx.api() : null, target, Boolean(options.offline));
  const clients = new Set<ServerResponse>();

  const reload = debounce(() => {
    try {
      project = loadProject(ctx.cwd, { root: options.root });
    } catch (error) {
      ctx.out.warn(`Reload failed: ${(error as Error).message}`);
      return;
    }
    for (const client of clients) {
      client.write('data: reload\n\n');
    }
  }, 80);

  const watcher = watch(project.rootDir, { recursive: true }, () => reload());

  const server = createServer((request, response) => {
    handle(request, response).catch((error: Error) => {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end(`kbkit dev: ${error.message}`);
    });
  });

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    if (!allowedHost(request.headers.host, host)) {
      response.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('kbkit dev: unexpected Host header. Open the preview at the URL `kbkit dev` printed.');
      return;
    }
    const url = new URL(request.url ?? '/', 'http://localhost');
    const path = decodeURIComponent(url.pathname);

    if (path === '/__kbkit/events') {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      response.write(': connected\n\n');
      clients.add(response);
      request.on('close', () => clients.delete(response));
      return;
    }

    if (path.startsWith('/__file/')) {
      const file = safeJoin(project.rootDir, path.slice('/__file/'.length));
      if (!file || !existsSync(file) || !statSync(file).isFile()) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, {
        'Content-Type': CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      });
      response.end(readFileSync(file));
      return;
    }

    const nav = navigationTree(project, defaultLocale(project));
    const pages = flatten(nav);
    const normalized = path === '/' ? (pages[0]?.url ?? '/') : `/${path.replace(/^\/+|\/+$/g, '')}`;
    const page =
      pages.find((candidate) => candidate.url === normalized) ??
      project.pages.find((candidate) => candidate.url === normalized);

    if (!page) {
      response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(
        shell(
          project,
          nav,
          null,
          `<h1>Page not found</h1><p><code>${escapeHtml(normalized)}</code> does not match any page. KBKit publishes pages at <code>/category/slug</code>.</p>`,
          renderer.mode,
          renderer.fallbackReason,
        ),
      );
      return;
    }

    const rendered = await renderer.render(page);
    const html = rewriteAssetUrls(rendered.html, page);
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(shell(project, nav, page, html, rendered.mode, renderer.fallbackReason));
  }

  const host = options.host ?? '127.0.0.1';
  const port = await listen(server, Number(options.port ?? 4321), host);
  const address = `http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`;

  return {
    url: address,
    mode: renderer.mode,
    async close() {
      watcher.close();
      for (const client of clients) {
        client.end();
      }
      await new Promise<void>((resolveClose) => server.close(() => resolveClose()));
    },
  };
}

export async function dev(ctx: Context, options: DevOptions): Promise<number> {
  if (ctx.out.json) {
    throw new CliError(
      '`kbkit dev` is interactive and has no --json mode.',
      ExitCode.UsageError,
      'invalid_option',
    );
  }
  const server = await startDevServer(ctx, options);
  ctx.out.line(`${pc.green('●')} Previewing at ${pc.bold(pc.cyan(server.url))}`);
  ctx.out.line(
    server.mode === 'remote'
      ? pc.dim(
          '  Pages render through KBKit’s production markdown pipeline. Theme, header and footer are not applied.',
        )
      : pc.yellow(
          '  Offline renderer: KBKit components show as labelled boxes. Run `kbkit login` and `kbkit link` for exact component output.',
        ),
  );
  ctx.out.line(pc.dim('  Watching for changes. Press Ctrl+C to stop.'));
  if (options.open !== false) {
    await ctx.openUrl(server.url);
  }
  await new Promise<void>((resolveStop) => {
    const stop = (): void => {
      void server.close().then(resolveStop);
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  });
  return ExitCode.Ok;
}

function listen(server: Server, port: number, host: string, attempts = 20): Promise<number> {
  return new Promise((resolveListen, rejectListen) => {
    const tryPort = (candidate: number, remaining: number): void => {
      server.once('error', (error: NodeJS.ErrnoException) => {
        if (error.code === 'EADDRINUSE' && remaining > 0) {
          tryPort(candidate + 1, remaining - 1);
        } else {
          rejectListen(
            new CliError(
              `Could not start the preview server: ${error.message}`,
              ExitCode.UsageError,
              'port_unavailable',
            ),
          );
        }
      });
      server.listen(candidate, host, () => {
        const address = server.address();
        resolveListen(typeof address === 'object' && address ? address.port : candidate);
      });
    };
    tryPort(port, attempts);
  });
}

/**
 * DNS rebinding guard: a page on attacker.example can re-point its own name at 127.0.0.1 and then
 * read the preview (including /__file/). The browser still sends `Host: attacker.example`, so only
 * localhost, IP literals (no DNS involved, which keeps `--host 0.0.0.0` usable from other devices)
 * and the configured --host name are served. The port is not checked, so port forwarding works.
 */
export function allowedHost(header: string | undefined, configuredHost: string): boolean {
  if (!header) {
    return false;
  }
  let hostname: string;
  try {
    hostname = new URL(`http://${header}`).hostname.toLowerCase();
  } catch {
    return false;
  }
  const bare = hostname.replace(/^\[|\]$/g, '');
  return (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    isIP(bare) !== 0 ||
    hostname === configuredHost.toLowerCase()
  );
}

function safeJoin(root: string, relativePath: string): string | null {
  const full = normalize(join(root, relativePath));
  const base = resolve(root);
  return full === base || full.startsWith(base + sep) ? full : null;
}

function rewriteAssetUrls(html: string, page: Page): string {
  return html.replace(
    /(<img\b[^>]*?\ssrc=")([^"]+)(")/gi,
    (match, before: string, src: string, after: string) => {
      if (/^([a-z][a-z0-9+.-]*:|\/\/|data:|#)/i.test(src)) {
        return match;
      }
      const resolved = src.startsWith('/') ? src.replace(/^\/+/, '') : resolveRelative(page.path, src);
      return `${before}/__file/${encodeURI(resolved)}${after}`;
    },
  );
}

function defaultLocale(project: Project): string | null {
  const locales = new Set(project.pages.map((page) => page.locale));
  return locales.has(null) ? null : ([...locales][0] ?? null);
}

function flatten(node: NavNode): Page[] {
  return [...node.pages, ...node.children.flatMap(flatten)];
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"]/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character]!,
  );
}

function debounce(fn: () => void, ms: number): () => void {
  let timer: NodeJS.Timeout | undefined;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(fn, ms);
  };
}

export function navHtml(node: NavNode, current: Page | null): string {
  const pages = node.pages
    .map(
      (page) =>
        `<li><a href="${escapeHtml(page.url)}"${page === current ? ' aria-current="page"' : ''}>${escapeHtml(page.title)}</a></li>`,
    )
    .join('');
  const children = node.children
    .map(
      (child) =>
        `<li class="group"><span>${escapeHtml(child.title)}</span><ul>${navHtml(child, current)}</ul></li>`,
    )
    .join('');
  return pages + children;
}

/** Table of contents: h2 and h3 only. */
export function tocHtml(headings: Heading[]): string {
  return headings
    .filter((heading) => heading.level === 2 || heading.level === 3)
    .map(
      (heading) =>
        `<li class="l${heading.level}"><a href="#${escapeHtml(heading.id)}">${escapeHtml(heading.text)}</a></li>`,
    )
    .join('');
}

function shell(
  project: Project,
  nav: NavNode,
  page: Page | null,
  body: string,
  mode: RenderMode,
  reason: string | null,
): string {
  const toc = tocHtml(page?.scan.headings ?? []);
  const banner =
    mode === 'remote'
      ? 'Rendered by KBKit’s production markdown pipeline · your theme, header and footer are not applied locally'
      : `Offline preview: components appear as labelled boxes because ${escapeHtml(reason ?? 'remote rendering is unavailable')}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(page?.title ?? 'Not found')} · ${escapeHtml(project.config.name ?? 'KBKit preview')}</title>
<style>
:root { color-scheme: light dark; --fg:#0f172a; --muted:#64748b; --bg:#fff; --line:#e2e8f0; --accent:#4f46e5; --soft:#f1f5f9; }
@media (prefers-color-scheme: dark) { :root { --fg:#e2e8f0; --muted:#94a3b8; --bg:#0b1120; --line:#1e293b; --accent:#818cf8; --soft:#111827; } }
* { box-sizing: border-box; } body { margin:0; font:16px/1.65 ui-sans-serif, system-ui, sans-serif; color:var(--fg); background:var(--bg); }
.banner { position:sticky; top:0; z-index:2; padding:6px 16px; font-size:12px; background:${mode === 'remote' ? 'var(--soft)' : '#fef3c7'}; color:${mode === 'remote' ? 'var(--muted)' : '#92400e'}; border-bottom:1px solid var(--line); }
.layout { display:grid; grid-template-columns:260px minmax(0,1fr) 220px; max-width:1400px; margin:0 auto; }
nav.sidebar, aside.toc { position:sticky; top:33px; height:calc(100vh - 33px); overflow:auto; padding:24px 16px; font-size:14px; }
nav.sidebar ul, aside.toc ul { list-style:none; margin:0; padding:0; } nav.sidebar ul ul { padding-left:10px; }
nav.sidebar li.group > span { display:block; margin:16px 0 4px; font-weight:600; font-size:12px; text-transform:uppercase; letter-spacing:.04em; color:var(--muted); }
nav.sidebar a, aside.toc a { display:block; padding:3px 8px; border-radius:6px; color:var(--fg); text-decoration:none; }
nav.sidebar a[aria-current] { background:var(--soft); color:var(--accent); font-weight:600; }
aside.toc .l3 { padding-left:12px; } aside.toc a { color:var(--muted); }
main { padding:32px 48px 96px; min-width:0; } main img { max-width:100%; } main pre { overflow:auto; padding:14px; border-radius:8px; background:var(--soft); }
main table { border-collapse:collapse; } main td, main th { border:1px solid var(--line); padding:6px 10px; }
.kbkit-component { margin:16px 0; padding:12px 16px; border:1px dashed var(--accent); border-radius:10px; }
.kbkit-component-label { font:600 11px/1 ui-monospace, monospace; text-transform:uppercase; color:var(--accent); margin-bottom:8px; }
.kbkit-child { font-weight:600; margin-top:8px; } .kbkit-badge { padding:1px 8px; border-radius:999px; background:var(--soft); font-size:12px; }
[data-component="callout"] { margin:16px 0; padding:12px 16px; border-left:3px solid var(--accent); background:var(--soft); border-radius:6px; }
@media (max-width: 1000px) { .layout { grid-template-columns:1fr; } nav.sidebar, aside.toc { display:none; } main { padding:24px; } }
</style>
</head>
<body>
<div class="banner">${banner}</div>
<div class="layout">
<nav class="sidebar"><ul>${navHtml(nav, page)}</ul></nav>
<main>${body}</main>
<aside class="toc">${toc ? `<strong>On this page</strong><ul>${toc}</ul>` : ''}</aside>
</div>
<script>new EventSource('/__kbkit/events').onmessage = () => location.reload();</script>
</body>
</html>`;
}
