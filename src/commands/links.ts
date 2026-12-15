import pc from 'picocolors';
import type { Context } from '../lib/context.js';
import { ExitCode } from '../lib/exit-codes.js';
import { loadProject } from '../lib/project.js';
import { printDiagnostics } from '../lib/report.js';
import { checkInternalLinks, type Diagnostic, summarize } from '../lib/validate.js';

export interface LinksOptions {
  root?: string;
  external?: boolean;
  concurrency?: string;
  timeout?: string;
}

export async function links(ctx: Context, options: LinksOptions): Promise<number> {
  const project = loadProject(ctx.cwd, { root: options.root });
  const diagnostics: Diagnostic[] = checkInternalLinks(project);
  let externalChecked = 0;

  if (options.external) {
    const concurrency = parsePositiveInt(options.concurrency, 8, 'concurrency');
    const timeoutMs = Math.max(100, parsePositiveInt(options.timeout, 10000, 'timeout'));
    const occurrences = new Map<string, Array<{ file: string; line: number }>>();
    for (const page of project.pages) {
      for (const link of page.scan.links) {
        if (/^https?:\/\//i.test(link.target)) {
          const list = occurrences.get(link.target) ?? [];
          list.push({ file: page.path, line: link.line });
          occurrences.set(link.target, list);
        }
      }
    }
    ctx.out.info(
      `Checking ${occurrences.size} external URLs (concurrency ${concurrency}, timeout ${timeoutMs}ms)…`,
    );
    const results = await mapLimit([...occurrences.keys()], concurrency, (url) =>
      checkUrl(ctx, url, timeoutMs),
    );
    externalChecked = results.length;
    results.forEach((result, index) => {
      if (result.ok) {
        return;
      }
      const url = [...occurrences.keys()][index]!;
      for (const where of occurrences.get(url)!) {
        diagnostics.push({
          severity:
            result.status === undefined || result.status >= 500 || result.status === 429
              ? 'warning'
              : 'error',
          rule: 'link.external',
          file: where.file,
          line: where.line,
          message: `${url} → ${result.status ?? result.reason}`,
        });
      }
    });
  }

  diagnostics.sort((a, b) => a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0));
  const summary = summarize(diagnostics);
  printDiagnostics(ctx.out, diagnostics);
  ctx.out.line();
  const totalLinks = project.pages.reduce((count, page) => count + page.scan.links.length, 0);
  const text = `${totalLinks} links in ${project.pages.length} pages · ${summary.errors} broken · ${summary.warnings} warnings`;
  ctx.out.line(summary.errors > 0 ? `${pc.red('✖')} ${text}` : `${pc.green('✔')} ${text}`);
  ctx.out.result({
    ok: summary.errors === 0,
    summary: { links: totalLinks, external_checked: externalChecked, ...summary },
    diagnostics,
  });
  return summary.errors > 0 ? ExitCode.IssuesFound : ExitCode.Ok;
}

function parsePositiveInt(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined) {
    return fallback;
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`Invalid --${name} value "${value}": expected a positive integer`);
  }
  return n;
}

async function checkUrl(
  ctx: Context,
  url: string,
  timeoutMs: number,
): Promise<{ ok: boolean; status?: number; reason?: string }> {
  for (const method of ['HEAD', 'GET']) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await ctx.fetch(url, {
        method,
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': `kbkit-cli/${ctx.version} (link checker)` },
      });
      if (response.ok) {
        return { ok: true, status: response.status };
      }
      if (method === 'HEAD' && [403, 404, 405, 501].includes(response.status)) {
        continue;
      }
      return { ok: false, status: response.status };
    } catch (error) {
      if (method === 'GET') {
        return {
          ok: false,
          reason: (error as Error).name === 'AbortError' ? 'timeout' : (error as Error).message,
        };
      }
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, reason: 'unreachable' };
}

export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index]!);
    }
  });
  await Promise.all(runners);
  return results;
}
