import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { completionScript } from '../src/commands/completion.js';
import { type Fixture, startFixture, TOKEN } from './fixture-server.js';
import { LINKED, runCli, testEnv, writeProject } from './helpers.js';

let fixture: Fixture;
beforeEach(async () => {
  fixture = await startFixture();
});
afterEach(() => fixture.close());

describe('kbkit mcp install', () => {
  it.each([
    ['cursor', '.cursor/mcp.json', 'mcpServers', { url: expect.stringContaining('/_mcp/server') }],
    ['vscode', '.vscode/mcp.json', 'servers', { type: 'http', url: expect.stringContaining('/_mcp/server') }],
    ['claude', '.mcp.json', 'mcpServers', { type: 'http', url: expect.stringContaining('/_mcp/server') }],
  ])('writes the KB MCP server for %s and keeps other servers', async (client, file, key, entry) => {
    const cwd = writeProject({
      'kbkit.json': LINKED,
      [file]: JSON.stringify({ [key]: { other: { url: 'x' } } }),
    });
    const result = await runCli(['mcp', 'install', '--client', client], {
      cwd,
      env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
    });
    expect(result.code).toBe(0);
    const config = JSON.parse(readFileSync(join(cwd, file), 'utf8'));
    expect(config[key].other).toEqual({ url: 'x' });
    expect(config[key]['docs-docs']).toEqual(entry);
  });

  it('prints without writing, and works offline with --url', async () => {
    const cwd = writeProject({});
    const result = await runCli(
      [
        'mcp',
        'install',
        '-c',
        'cursor',
        '--url',
        'https://x.test/_mcp/server',
        '--name',
        'x',
        '--print',
        '--json',
      ],
      { cwd },
    );
    expect(result.json()).toMatchObject({ written: false, entry: { url: 'https://x.test/_mcp/server' } });
  });

  it('fails clearly when MCP is disabled or the client is unknown', async () => {
    fixture.state.mcpEnabled = false;
    const cwd = writeProject({ 'kbkit.json': LINKED });
    const disabled = await runCli(['mcp', 'install', '-c', 'cursor'], {
      cwd,
      env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
    });
    expect(disabled.code).toBe(2);
    expect(disabled.stderr).toContain('turned off');
    expect((await runCli(['mcp', 'install', '-c', 'emacs'], { cwd })).code).toBe(2);
  });
});

describe('kbkit upgrade', () => {
  it('reports a newer version without installing anything', async () => {
    const env = testEnv(fixture.apiUrl, { npm_config_registry: `${fixture.url}/registry` });
    const result = await runCli(['upgrade', '--json'], { env });
    expect(result.json()).toMatchObject({
      update_available: true,
      latest: '9.9.9',
      command: 'npm install -g @kb-kit/cli@latest',
    });
    fixture.state.latestVersion = '0.0.1';
    expect((await runCli(['upgrade'], { env })).stdout).toContain('latest version');
  });
});

describe('kbkit doctor', () => {
  it('passes with a valid token and linked project', async () => {
    const cwd = writeProject({ 'kbkit.json': LINKED, 'docs/a.md': '# A' });
    const result = await runCli(['doctor', '--json'], {
      cwd,
      env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
    });
    expect(result.code).toBe(0);
    const checks = result.json<{ checks: Array<{ name: string; status: string }> }>().checks;
    expect(checks.map((check) => check.status)).not.toContain('fail');
    expect(checks.find((check) => check.name === 'Project')?.status).toBe('ok');
  });

  it('fails when the API is unreachable and warns when logged out', async () => {
    const result = await runCli(['doctor', '--json'], { env: testEnv('http://127.0.0.1:9/api/v1') });
    expect(result.code).toBe(1);
    const checks = result.json<{ checks: Array<{ name: string; status: string }> }>().checks;
    expect(checks.find((check) => check.name === 'API')?.status).toBe('fail');
    expect(checks.find((check) => check.name === 'Authentication')?.status).toBe('warn');
  });
});

describe('kbkit link', () => {
  it('writes kbkit.json after picking a knowledge base', async () => {
    const cwd = writeProject({ 'kbkit.json': '{"root":"docs","name":"Mine"}' });
    const result = await runCli(['link'], {
      cwd,
      env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
      prompt: async () => '1',
    });
    expect(result.code).toBe(0);
    expect(JSON.parse(readFileSync(join(cwd, 'kbkit.json'), 'utf8'))).toMatchObject({
      root: 'docs',
      name: 'Mine',
      organization: 'acme',
      knowledgeBase: 'docs',
    });
  });

  it('verifies the knowledge base exists', async () => {
    const result = await runCli(['link', '--kb', 'missing'], {
      cwd: writeProject({}),
      env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
    });
    expect(result.code).toBe(4);
  });
});

describe('kbkit completion', () => {
  it.each(['bash', 'zsh', 'fish'])('prints a %s script that lists commands', async (shell) => {
    const result = await runCli(['completion', shell]);
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('deploy');
    expect(result.stdout).toBe(completionScript(shell));
  });

  it('rejects other shells', async () => {
    expect((await runCli(['completion', 'tcsh'])).code).toBe(2);
  });
});

describe('global behaviour', () => {
  it('prints help and version with exit 0 and unknown commands with exit 2', async () => {
    expect((await runCli(['--version'])).stdout).toMatch(/^\d+\.\d+\.\d+/);
    expect((await runCli(['--help'])).stdout).toContain('Usage: kbkit');
    const unknown = await runCli(['deplyo']);
    expect(unknown.code).toBe(2);
    expect(unknown.stderr).toContain('Did you mean deploy?');
  });

  it('honours --cwd', async () => {
    const cwd = writeProject({ 'a.md': '# A\n[x](/nope)\n' });
    expect((await runCli(['validate', '--cwd', cwd])).code).toBe(1);
  });

  it('uses --api-url over the environment', async () => {
    const result = await runCli(['whoami', '--json', '--api-url', fixture.apiUrl], {
      env: testEnv('http://127.0.0.1:9/api/v1', { KBKIT_TOKEN: TOKEN }),
    });
    expect(result.code).toBe(0);
  });

  it('ignores the credential file of a different API host', async () => {
    const env = testEnv(fixture.apiUrl);
    mkdirSync(env.KBKIT_CONFIG_DIR!, { recursive: true });
    writeFileSync(
      join(env.KBKIT_CONFIG_DIR!, 'credentials.json'),
      JSON.stringify({ 'other.example': TOKEN }),
    );
    expect((await runCli(['whoami'], { env })).code).toBe(3);
  });
});
