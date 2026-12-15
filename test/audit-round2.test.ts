import { chmodSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { navHtml, tocHtml } from '../src/commands/dev.js';
import { llms } from '../src/commands/llms.js';
import { doctor, upgrade } from '../src/commands/tools.js';
import type { FetchLike } from '../src/lib/api.js';
import { createContext } from '../src/lib/context.js';
import { ExitCode } from '../src/lib/exit-codes.js';
import type { Heading } from '../src/lib/markdown.js';
import { Output } from '../src/lib/output.js';
import type { NavNode, Page } from '../src/lib/project.js';
import { run } from '../src/program.js';
import { LINKED, runCli, testEnv, writeProject } from './helpers.js';

function capture() {
  const text = { stdout: '', stderr: '' };
  return {
    text,
    streams: {
      stdout: {
        write: (chunk: string) => {
          text.stdout += chunk;
          return true;
        },
      },
      stderr: {
        write: (chunk: string) => {
          text.stderr += chunk;
          return true;
        },
      },
    },
  };
}

/** A fetch that never answers, but honours its abort signal like the real one. */
const hangingFetch: FetchLike = (_input, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal!.reason));
  });

/** Make every 10s fetch timeout fire after 20ms, so a hang shows up quickly. */
function fastTimeouts() {
  const real = AbortSignal.timeout.bind(AbortSignal);
  return vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => real(20));
}

describe('fetch timeouts outside the API client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('upgrade gives up on a hanging registry with a network_error', { timeout: 3000 }, async () => {
    const spy = fastTimeouts();
    const out = capture();
    const ctx = createContext(true, { env: testEnv(), streams: out.streams, fetch: hangingFetch });
    const error = await upgrade(ctx).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ code: 'network_error', exitCode: ExitCode.ApiError });
    expect((error as Error).message).toContain('timed out');
    expect(spy).toHaveBeenCalledWith(10_000);
  });

  it('doctor reports a hanging API as a failed check instead of hanging', { timeout: 3000 }, async () => {
    const spy = fastTimeouts();
    const out = capture();
    const ctx = createContext(true, { env: testEnv(), streams: out.streams, fetch: hangingFetch });
    expect(await doctor(ctx)).toBe(ExitCode.IssuesFound);
    const result = JSON.parse(out.text.stdout) as {
      checks: Array<{ name: string; status: string; detail: string }>;
    };
    const api = result.checks.find((check) => check.name === 'API');
    expect(api?.status).toBe('fail');
    expect(api?.detail).toContain('timed out');
    expect(spy).toHaveBeenCalledWith(10_000);
  });

  it('llms --remote gives up on a hanging llms.txt with a network_error', { timeout: 3000 }, async () => {
    fastTimeouts();
    const cwd = writeProject({ 'kbkit.json': LINKED, 'docs/a.md': '# A' });
    const fetch: FetchLike = async (input, init) => {
      if (input.includes('/api/v1/')) {
        return new Response(
          JSON.stringify({
            data: { slug: 'docs', urls: { llms_txt: 'https://acme.kbkit.test/docs/llms.txt' } },
          }),
          { status: 200 },
        );
      }
      return hangingFetch(input, init);
    };
    const out = capture();
    const ctx = createContext(true, {
      cwd,
      env: testEnv('https://kbkit.test/api/v1', { KBKIT_TOKEN: 't' }),
      streams: out.streams,
      fetch,
    });
    const error = await llms(ctx, { remote: true }).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ code: 'network_error', exitCode: ExitCode.ApiError });
    expect((error as Error).message).toContain('timed out');
  });
});

describe('kbkit rename write order', () => {
  const canMakeReadOnly = process.platform !== 'win32' && process.getuid?.() !== 0;

  it.runIf(canMakeReadOnly)(
    'undoes the move and earlier edits when a link edit cannot be written',
    async () => {
      const cwd = writeProject({
        'kbkit.json': '{"root":"docs"}',
        'docs/a.md': '# A\n',
        'docs/b.md': '# B\n\n[a](./a.md)\n',
        'docs/c.md': '# C\n\n[a](./a.md)\n',
      });
      chmodSync(join(cwd, 'docs/c.md'), 0o444);
      try {
        const result = await runCli(['mv', 'docs/a.md', 'docs/z.md', '--json'], { cwd });
        expect(result.code).toBe(ExitCode.UsageError);
        expect(result.json()).toMatchObject({ ok: false, error: { code: 'rename_failed' } });
        expect(result.json<{ error: { message: string } }>().error.message).toContain('c.md');
        expect(existsSync(join(cwd, 'docs/a.md'))).toBe(true);
        expect(existsSync(join(cwd, 'docs/z.md'))).toBe(false);
        expect(readFileSync(join(cwd, 'docs/b.md'), 'utf8')).toBe('# B\n\n[a](./a.md)\n');
      } finally {
        chmodSync(join(cwd, 'docs/c.md'), 0o644);
      }
    },
  );

  it('accepts targets whose names merely start with two dots', async () => {
    const cwd = writeProject({ 'kbkit.json': '{"root":"docs"}', 'docs/a.md': '# A\n' });
    const result = await runCli(['mv', 'docs/a.md', 'docs/..notes.md'], { cwd });
    expect(result.code).toBe(0);
    expect(existsSync(join(cwd, 'docs/..notes.md'))).toBe(true);
  });

  it('still refuses targets outside the docs root', async () => {
    const cwd = writeProject({ 'kbkit.json': '{"root":"docs"}', 'docs/a.md': '# A\n' });
    const result = await runCli(['mv', 'docs/a.md', 'outside.md', '--json'], { cwd });
    expect(result.code).toBe(2);
    expect(result.json()).toMatchObject({ error: { code: 'outside_root' } });
    expect((await runCli(['mv', 'docs/a.md', '..', '--json'], { cwd })).json()).toMatchObject({
      error: { code: 'outside_root' },
    });
  });
});

describe('kbkit dev escapes href attributes', () => {
  it('escapes page URLs in the sidebar', () => {
    const page = { url: '/a"><script>x</script>', title: 'A' } as unknown as Page;
    const html = navHtml({ pages: [page], children: [] } as unknown as NavNode, null);
    expect(html).toContain('href="/a&quot;&gt;&lt;script&gt;x&lt;/script&gt;"');
    expect(html).not.toContain('<script>');
  });

  it('escapes heading ids in the table of contents', () => {
    const headings = [{ level: 2, id: 'x"onmouseover="alert(1)', text: 'X', line: 1 }] as Heading[];
    expect(tocHtml(headings)).toContain('href="#x&quot;onmouseover=&quot;alert(1)"');
  });
});

describe('kbkit links releases response bodies', () => {
  it('cancels every body it does not read', async () => {
    const cwd = writeProject({
      'kbkit.json': '{"root":"docs"}',
      'docs/a.md':
        '# A\n\n[ok](https://ok.example.test/) [fallback](https://head.example.test/) [bad](https://bad.example.test/)\n',
    });
    let created = 0;
    let cancelled = 0;
    const body = () => {
      created++;
      return new ReadableStream({
        cancel() {
          cancelled++;
        },
      });
    };
    const fetch: FetchLike = async (input, init) => {
      if (input.startsWith('https://head.') && init?.method === 'HEAD') {
        return new Response(body(), { status: 405 });
      }
      if (input.startsWith('https://bad.')) {
        return new Response(body(), { status: 410 });
      }
      return new Response(body(), { status: 200 });
    };
    const out = capture();
    const code = await run(['links', '--external', '--json'], {
      cwd,
      env: testEnv(),
      streams: out.streams,
      fetch,
      isTTY: false,
      sleep: async () => undefined,
    });
    expect(code).toBe(ExitCode.IssuesFound);
    expect(created).toBe(4);
    expect(cancelled).toBe(created);
  });
});

describe('unexpected errors', () => {
  const output = () => new Output(true, capture().streams);

  it('exit with InternalError, not UsageError', () => {
    expect(ExitCode.InternalError).toBe(5);
    expect(output().error(new Error('boom'))).toBe(ExitCode.InternalError);
    expect(output().error('a string')).toBe(ExitCode.InternalError);
  });

  it('map raw fetch failures to the API/network code', () => {
    const fetchFailed = new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } });
    expect(output().error(fetchFailed)).toBe(ExitCode.ApiError);
    expect(output().error(new DOMException('The operation timed out.', 'TimeoutError'))).toBe(
      ExitCode.ApiError,
    );
    expect(output().error(new DOMException('aborted', 'AbortError'))).toBe(ExitCode.ApiError);
  });

  it('keeps a machine-readable error code in JSON output', () => {
    const out = capture();
    new Output(true, out.streams).error(new TypeError('fetch failed'));
    expect(JSON.parse(out.text.stdout)).toMatchObject({ ok: false, error: { code: 'network_error' } });
  });
});
