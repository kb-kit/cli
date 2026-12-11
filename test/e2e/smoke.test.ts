import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Fixture, startFixture, TOKEN } from '../fixture-server.js';
import { tempDir, testEnv } from '../helpers.js';

const bin = resolve(import.meta.dirname, '../../dist/bin.js');

function kbkit(
  args: string[],
  options: { cwd?: string; env?: NodeJS.ProcessEnv } = {},
): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [bin, ...args], {
      cwd: options.cwd ?? tempDir(),
      env: { ...process.env, NO_COLOR: '1', ...options.env },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => resolvePromise({ code, stdout, stderr }));
  });
}

describe('built kbkit binary', () => {
  let fixture: Fixture;
  beforeAll(async () => {
    fixture = await startFixture();
  });
  afterAll(() => fixture.close());

  it('prints its version and help', async () => {
    expect((await kbkit(['--version'])).stdout.trim()).toMatch(/^\d+\.\d+\.\d+$/);
    const help = await kbkit(['--help']);
    expect(help.code).toBe(0);
    for (const command of ['login', 'init', 'dev', 'validate', 'links', 'deploy', 'mcp', 'llms', 'doctor']) {
      expect(help.stdout).toContain(command);
    }
  });

  it.each(['docs', 'api', 'minimal'])(
    'scaffolds the %s starter and validates it strictly as JSON',
    async (starter) => {
      const cwd = tempDir();
      expect((await kbkit(['init', 'site', '--starter', starter, '--yes'], { cwd })).code).toBe(0);
      const result = await kbkit(['validate', '--strict', '--json'], { cwd: join(cwd, 'site') });
      expect(result.code).toBe(0);
      expect(JSON.parse(result.stdout)).toMatchObject({ ok: true, summary: { errors: 0, warnings: 0 } });
    },
  );

  it('authenticates with KBKIT_TOKEN against the API', async () => {
    const result = await kbkit(['whoami', '--json'], {
      env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
    });
    expect(result.code).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ email: 'ada@example.com', credential_store: 'env' });
  });

  it('exits 3 when not logged in and 2 on usage errors', async () => {
    expect((await kbkit(['whoami'], { env: testEnv(fixture.apiUrl) })).code).toBe(3);
    expect((await kbkit(['validate', '--skip', 'nonsense'])).code).toBe(2);
  });
});
