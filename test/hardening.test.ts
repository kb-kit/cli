import { EventEmitter } from 'node:events';
import { existsSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type DevServer, startDevServer } from '../src/commands/dev.js';
import { ApiClient, type FetchLike } from '../src/lib/api.js';
import { createContext, openInBrowser } from '../src/lib/context.js';
import { CliError } from '../src/lib/exit-codes.js';
import { type Fixture, startFixture, TOKEN } from './fixture-server.js';
import { cleanupTempDirs, LINKED, runCli, tempDir, testEnv, writeProject } from './helpers.js';

const silent = { stdout: { write: () => true }, stderr: { write: () => true } };

describe('openInBrowser', () => {
  function fakeSpawn() {
    const calls: Array<{ command: string; args: string[]; options: Record<string, unknown> }> = [];
    const spawn = (command: string, args: string[], options: Record<string, unknown>) => {
      calls.push({ command, args, options });
      return Object.assign(new EventEmitter(), { unref: () => undefined });
    };
    return { calls, spawn };
  }

  it.each(['javascript:alert(1)', 'file:///etc/passwd', 'ms-settings:privacy', 'not a url'])(
    'refuses %s without spawning anything',
    async (url) => {
      const { calls, spawn } = fakeSpawn();
      expect(await openInBrowser(url, { platform: 'linux', spawn })).toBe(false);
      expect(calls).toEqual([]);
    },
  );

  it('opens http(s) URLs on Windows without a shell that re-parses & | ^', async () => {
    const { calls, spawn } = fakeSpawn();
    const url = 'https://kbkit.test/device?code=AB&x=1|calc^';
    expect(await openInBrowser(url, { platform: 'win32', spawn })).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.command).toBe('rundll32');
    expect(calls[0]!.args).toEqual(['url.dll,FileProtocolHandler', new URL(url).href]);
    expect(calls[0]!.options.shell).toBeFalsy();
  });

  it('uses open on macOS and xdg-open elsewhere', async () => {
    const mac = fakeSpawn();
    await openInBrowser('http://localhost:4321/', { platform: 'darwin', spawn: mac.spawn });
    expect(mac.calls[0]).toMatchObject({ command: 'open', args: ['http://localhost:4321/'] });
    const linux = fakeSpawn();
    await openInBrowser('https://kbkit.test/a', { platform: 'linux', spawn: linux.spawn });
    expect(linux.calls[0]).toMatchObject({ command: 'xdg-open', args: ['https://kbkit.test/a'] });
  });
});

describe('kbkit dev Host header check', () => {
  let server: DevServer | undefined;
  afterEach(async () => {
    await server?.close();
    server = undefined;
  });

  const project = () =>
    writeProject({
      'kbkit.json': JSON.stringify({ root: 'docs', name: 'Acme' }),
      'docs/01-start/01-intro.md': '# Intro\n',
      'docs/secret.yaml': 'token: hunter2',
    });

  function get(url: string, host: string): Promise<number> {
    return new Promise((resolve, reject) => {
      const req = httpRequest(url, { headers: { Host: host } }, (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      });
      req.on('error', reject);
      req.end();
    });
  }

  it('rejects requests for other host names (DNS rebinding) with 403', async () => {
    const cwd = project();
    server = await startDevServer(createContext(false, { cwd, env: testEnv(), streams: silent }), {
      port: '0',
      offline: true,
    });
    const port = new URL(server.url).port;
    expect(await get(server.url, `evil.example:${port}`)).toBe(403);
    expect(await get(`${server.url}/__file/secret.yaml`, `evil.example:${port}`)).toBe(403);
    expect(await get(`${server.url}/__kbkit/events`, 'evil.example')).toBe(403);

    expect(await get(server.url, `localhost:${port}`)).toBe(200);
    expect(await get(server.url, `127.0.0.1:${port}`)).toBe(200);
    expect(await get(`${server.url}/__file/secret.yaml`, `127.0.0.1:${port}`)).toBe(200);
  });

  it('keeps --host 0.0.0.0 usable from other devices by IP', async () => {
    const cwd = project();
    server = await startDevServer(createContext(false, { cwd, env: testEnv(), streams: silent }), {
      port: '0',
      host: '0.0.0.0',
      offline: true,
    });
    const port = new URL(server.url).port;
    const url = `http://127.0.0.1:${port}/`;
    expect(await get(url, `192.168.1.20:${port}`)).toBe(200);
    expect(await get(url, `[::1]:${port}`)).toBe(200);
    expect(await get(url, `attacker.example:${port}`)).toBe(403);
  });
});

describe('kbkit init starter prompt', () => {
  // `--starter` is already limited by commander's .choices(); the prompt answer is not.
  it.each(['toString', 'constructor', '__proto__'])('rejects inherited key %s', async (starter) => {
    const cwd = tempDir();
    const result = await runCli(['init', 'site'], {
      cwd,
      isTTY: true,
      prompt: async (question, defaultValue = '') => (question === 'Starter' ? starter : defaultValue),
    });
    expect(result.code).toBe(2);
    expect(result.stderr).toContain(`Unknown starter "${starter}"`);
    expect(existsSync(`${cwd}/site/kbkit.json`)).toBe(false);
  });
});

describe('numeric option validation', () => {
  let fixture: Fixture;
  let env: NodeJS.ProcessEnv;
  let cwd: string;
  beforeEach(async () => {
    fixture = await startFixture();
    env = testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN });
    cwd = writeProject({ 'kbkit.json': LINKED, 'docs/a.md': '# A' });
  });
  afterEach(() => fixture.close());

  const cases: Array<[string, string[]]> = [
    ['deploy --timeout abc', ['deploy', '--timeout', 'abc']],
    ['deploy --timeout=0', ['deploy', '--timeout=0']],
    ['deploy --timeout=-5', ['deploy', '--timeout=-5']],
    ['deploy --timeout Infinity', ['deploy', '--timeout', 'Infinity']],
    ['status --limit 0', ['status', '--limit', '0']],
    ['status --limit 2.5', ['status', '--limit', '2.5']],
    ['status --limit abc', ['status', '--limit', 'abc']],
    ['search --limit=-1', ['search', 'install', '--limit=-1']],
    ['links --concurrency 0', ['links', '--external', '--concurrency', '0']],
    ['links --concurrency abc', ['links', '--external', '--concurrency', 'abc']],
    ['links --concurrency 1.5', ['links', '--external', '--concurrency', '1.5']],
    ['links --timeout abc', ['links', '--external', '--timeout', 'abc']],
    ['links --timeout 0', ['links', '--external', '--timeout', '0']],
  ];

  it.each(cases)('%s is a usage error', async (_label, argv) => {
    const result = await runCli([...argv, '--json'], { cwd, env });
    expect(result.code).toBe(2);
    expect(result.json()).toMatchObject({ ok: false, error: { code: 'invalid_option' } });
  });

  it('does not start a deployment when --timeout is invalid', async () => {
    await runCli(['deploy', '--timeout', 'abc'], { cwd, env });
    expect(fixture.state.requests.some((r) => r.path.endsWith('/deployments'))).toBe(false);
  });

  it('still accepts valid values', async () => {
    expect((await runCli(['deploy', '--timeout', '30'], { cwd, env })).code).toBe(0);
    expect((await runCli(['status', '--limit', '3'], { cwd, env })).code).toBe(0);
    expect(
      (await runCli(['links', '--external', '--concurrency', '4', '--timeout', '500'], { cwd })).code,
    ).toBe(0);
  });
});

describe('ApiClient timeout', () => {
  /** A fetch that never answers, but honours its abort signal like the real one. */
  const hangingFetch: FetchLike = (_input, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal!.reason));
    });

  it('gives up after the timeout with a network_error', async () => {
    const client = new ApiClient({
      baseUrl: 'https://api.kbkit.test',
      token: 't',
      fetch: hangingFetch,
      userAgent: 'test',
      timeoutMs: 20,
    });
    const error = await client.get('/me').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(CliError);
    expect(error).toMatchObject({ code: 'network_error', exitCode: 4 });
    expect((error as Error).message).toContain('timed out');
  });

  it('defaults to a 30 second timeout signal on every request', async () => {
    let signal: AbortSignal | undefined;
    const client = new ApiClient({
      baseUrl: 'https://api.kbkit.test',
      token: 't',
      fetch: async (_input, init) => {
        signal = init?.signal ?? undefined;
        return new Response('{}', { status: 200 });
      },
      userAgent: 'test',
    });
    await client.get('/me');
    expect(signal).toBeInstanceOf(AbortSignal);
  });

  it('also honours a caller signal', async () => {
    const controller = new AbortController();
    const client = new ApiClient({
      baseUrl: 'https://api.kbkit.test',
      token: 't',
      fetch: hangingFetch,
      userAgent: 'test',
    });
    const pending = client.request('GET', '/me', undefined, { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: 'network_error' });
  });
});

describe('test helpers', () => {
  it('records temp folders and removes them on cleanup', () => {
    const dir = tempDir();
    const project = writeProject({ 'a.md': '# A' });
    expect(existsSync(dir) && existsSync(project)).toBe(true);
    cleanupTempDirs();
    expect(existsSync(dir)).toBe(false);
    expect(existsSync(project)).toBe(false);
  });
});
