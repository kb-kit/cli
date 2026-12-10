import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type Fixture, startFixture, TOKEN } from './fixture-server.js';
import { runCli, testEnv } from './helpers.js';

let fixture: Fixture;
beforeEach(async () => {
  fixture = await startFixture();
});
afterEach(() => fixture.close());

describe('kbkit login / whoami / logout', () => {
  it('runs the device flow, honours slow_down and stores the token at 0600', async () => {
    const env = testEnv(fixture.apiUrl);
    const opened: string[] = [];
    const result = await runCli(['login'], {
      env,
      openUrl: async (url) => {
        opened.push(url);
        return true;
      },
    });

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('ABCD-EFGH');
    expect(result.stdout).toContain('Logged in to Acme');
    expect(opened).toEqual([`${fixture.url}/cli/authorize?code=ABCD-EFGH`]);
    expect(fixture.state.devicePolls).toBe(3);

    const file = join(env.KBKIT_CONFIG_DIR!, 'credentials.json');
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ [new URL(fixture.apiUrl).host]: TOKEN });
    if (process.platform !== 'win32') {
      expect(statSync(file).mode & 0o777).toBe(0o600);
    }

    const start = fixture.state.requests.find((request) => request.path === '/api/v1/auth/device')!;
    expect(start.body).toMatchObject({
      client_name: expect.stringContaining('KBKit CLI'),
      hostname: expect.any(String),
      platform: expect.any(String),
    });
  });

  it('sends requested abilities and supports --json', async () => {
    const result = await runCli(['login', '--abilities', 'read,deploy', '--json'], {
      env: testEnv(fixture.apiUrl),
    });
    expect(result.code).toBe(0);
    expect(result.json()).toMatchObject({ ok: true, store: 'file', organization: { slug: 'acme' } });
    expect(fixture.state.requests[0]!.body).toMatchObject({ abilities: ['read', 'deploy'] });
  });

  it.each([
    ['deny', 'access_denied'],
    ['expire', 'expired_token'],
  ] as const)('exits 3 when the login is %s', async (outcome, code) => {
    fixture.state.deviceOutcome = outcome;
    const result = await runCli(['login', '--json'], { env: testEnv(fixture.apiUrl) });
    expect(result.code).toBe(3);
    expect(result.json<{ error: { code: string } }>().error.code).toBe(code);
  });

  it('shows who is logged in, from the store or KBKIT_TOKEN', async () => {
    const env = testEnv(fixture.apiUrl);
    await runCli(['login'], { env });
    const human = await runCli(['whoami'], { env });
    expect(human.code).toBe(0);
    expect(human.stdout).toContain('Ada Lovelace <ada@example.com>');
    expect(human.stdout).toContain('Stored in     file');

    const viaEnv = await runCli(['whoami', '--json'], {
      env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
    });
    expect(viaEnv.json()).toMatchObject({ email: 'ada@example.com', credential_store: 'env' });
  });

  it('exits 3 with a hint when not logged in or the token is rejected', async () => {
    const missing = await runCli(['whoami'], { env: testEnv(fixture.apiUrl) });
    expect(missing.code).toBe(3);
    expect(missing.stderr).toContain('kbkit login');

    const rejected = await runCli(['whoami', '--json'], {
      env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: 'kbk_wrong' }),
    });
    expect(rejected.code).toBe(3);
    expect(rejected.json<{ error: { code: string } }>().error.code).toBe('unauthenticated');
  });

  it('revokes the token on logout and forgets it', async () => {
    const env = testEnv(fixture.apiUrl);
    await runCli(['login'], { env });
    const result = await runCli(['logout', '--json'], { env });
    expect(result.json()).toEqual({ ok: true, revoked: true });
    expect(fixture.state.revoked).toEqual([TOKEN]);
    expect(existsSync(join(env.KBKIT_CONFIG_DIR!, 'credentials.json'))).toBe(false);
    expect((await runCli(['whoami'], { env })).code).toBe(3);
  });

  it('exits 4 when the API is unreachable', async () => {
    const result = await runCli(['login', '--json'], { env: testEnv('http://127.0.0.1:9/api/v1') });
    expect(result.code).toBe(4);
    expect(result.json<{ error: { code: string } }>().error.code).toBe('network_error');
  });
});
