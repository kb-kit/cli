import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type Fixture, startFixture, TOKEN } from './fixture-server.js';
import { LINKED, runCli, testEnv, writeProject } from './helpers.js';

let fixture: Fixture;
let env: NodeJS.ProcessEnv;
let cwd: string;
beforeEach(async () => {
  fixture = await startFixture();
  env = testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN });
  cwd = writeProject({ 'kbkit.json': LINKED, 'docs/a.md': '# A' });
});
afterEach(() => fixture.close());

describe('kbkit deploy', () => {
  it('queues a deployment and streams it to success', async () => {
    const result = await runCli(['deploy'], { cwd, env });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Deployment dep1 queued');
    expect(result.stdout).toContain('running');
    expect(result.stdout).toContain('Deployed: 3 created, 1 updated, 0 deleted.');
  });

  it('exits 1 and shows the error when the deployment fails', async () => {
    fixture.state.deploymentOutcome = 'failed';
    const result = await runCli(['deploy', '--json'], { cwd, env });
    expect(result.code).toBe(1);
    expect(result.json()).toMatchObject({
      ok: false,
      deployment: { status: 'failed', error: 'acme/docs: Repository not found' },
    });
  });

  it('returns immediately with --no-wait', async () => {
    const result = await runCli(['deploy', '--no-wait', '--json'], { cwd, env });
    expect(result.code).toBe(0);
    expect(result.json()).toMatchObject({ deployment: { status: 'queued' } });
    expect(fixture.state.deploymentPolls).toBe(0);
  });

  it('explains editor-backed knowledge bases (exit 4)', async () => {
    fixture.state.gitBacked = false;
    const result = await runCli(['deploy'], { cwd, env });
    expect(result.code).toBe(4);
    expect(result.stderr).toContain('no connected git repository');
    expect(result.stderr).toContain('Connect a repository.');
  });

  it('needs a linked folder or --org/--kb', async () => {
    const unlinked = await runCli(['deploy'], { cwd: writeProject({ 'a.md': '# A' }), env });
    expect(unlinked.code).toBe(2);
    expect(unlinked.stderr).toContain('kbkit link');
    const flags = await runCli(['deploy', '--org', 'acme', '--kb', 'docs', '--no-wait'], {
      cwd: writeProject({}),
      env,
    });
    expect(flags.code).toBe(0);
  });

  it('turns 404s into a scoped hint', async () => {
    const result = await runCli(['deploy', '--org', 'other', '--kb', 'docs'], { cwd, env });
    expect(result.code).toBe(4);
    expect(result.stderr).toContain('tokens only see their own organization');
  });
});

describe('kbkit status / open / search', () => {
  it('shows git state and recent deployments', async () => {
    const result = await runCli(['status'], { cwd, env });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('acme/docs@main');
    expect(result.stdout).toContain('dep1');
    expect((await runCli(['status', '--json'], { cwd, env })).json()).toMatchObject({
      knowledge_base: { slug: 'docs' },
      deployments: [{ id: 'dep1' }],
    });
  });

  it('opens the public site, a page or the dashboard', async () => {
    const opened: string[] = [];
    const openUrl = async (url: string) => {
      opened.push(url);
      return true;
    };
    await runCli(['open'], { cwd, env, openUrl });
    await runCli(['open', 'guides/setup'], { cwd, env, openUrl });
    await runCli(['open', '--dashboard'], { cwd, env, openUrl });
    expect(opened).toEqual([
      `${fixture.url}/kb/docs`,
      `${fixture.url}/kb/docs/guides/setup`,
      `${fixture.url}/organizations/org1/kbs/docs`,
    ]);
    expect((await runCli(['open', '--json'], { cwd, env, openUrl })).json()).toEqual({
      ok: true,
      url: `${fixture.url}/kb/docs`,
    });
  });

  it('searches the deployed knowledge base', async () => {
    const result = await runCli(['search', 'install', 'cli', '--limit', '3'], { cwd, env });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Quickstart');
    const request = fixture.state.requests.find((entry) => entry.path.endsWith('/search'))!;
    expect(request).toBeDefined();
    expect((await runCli(['search', 'x', '--json'], { cwd, env })).json()).toMatchObject({
      query: 'x',
      results: [{ slug: 'quickstart' }],
    });
  });
});
