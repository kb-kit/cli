import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Fixture, startFixture, TOKEN } from './fixture-server.js';
import { LINKED, runCli, testEnv, writeProject } from './helpers.js';

describe('kbkit rename', () => {
  const files = () => ({
    'kbkit.json': '{"root":"docs"}',
    'docs/01-start/setup.md':
      '---\ntitle: Setup\n---\n# Setup\n\n[Guide](/start/guide#steps) and [file](./guide.md)\n',
    'docs/01-start/guide.md':
      '---\ntitle: Guide\n---\n# Guide\n\n## Steps\n\n[back](/start/setup) [same](#steps) [sibling](./setup.md)\n',
    'docs/02-more/other.md': '# Other\n\nSee [guide](/start/guide).\n',
  });

  it('moves a page to another category and rewrites URL and file links', async () => {
    const cwd = writeProject(files());
    const result = await runCli(['mv', 'docs/01-start/guide.md', 'docs/02-more/', '--json'], { cwd });
    expect(result.code).toBe(0);
    expect(result.json()).toMatchObject({
      old_url: '/start/guide',
      new_url: '/more/guide',
      to: '02-more/guide.md',
    });

    expect(existsSync(join(cwd, 'docs/01-start/guide.md'))).toBe(false);
    expect(readFileSync(join(cwd, 'docs/01-start/setup.md'), 'utf8')).toContain(
      '[Guide](/more/guide#steps) and [file](../02-more/guide.md)',
    );
    expect(readFileSync(join(cwd, 'docs/02-more/other.md'), 'utf8')).toContain('[guide](/more/guide)');
    expect(readFileSync(join(cwd, 'docs/02-more/guide.md'), 'utf8')).toContain(
      '[back](/start/setup) [same](#steps) [sibling](../01-start/setup.md)',
    );
  });

  it('keeps links when only the file name changes (slug comes from the title)', async () => {
    const cwd = writeProject(files());
    const result = await runCli(['rename', 'docs/01-start/guide.md', 'docs/01-start/02-guide.md'], { cwd });
    expect(result.stdout).toContain('URL unchanged: /start/guide');
    expect(readFileSync(join(cwd, 'docs/02-more/other.md'), 'utf8')).toContain('[guide](/start/guide)');
  });

  it('changes nothing on --dry-run', async () => {
    const cwd = writeProject(files());
    const result = await runCli(
      ['mv', 'docs/01-start/guide.md', 'docs/02-more/guide.md', '--dry-run', '--json'],
      { cwd },
    );
    expect(result.json<{ changes: unknown[]; dry_run: boolean }>().changes.length).toBeGreaterThan(0);
    expect(existsSync(join(cwd, 'docs/01-start/guide.md'))).toBe(true);
    expect(readFileSync(join(cwd, 'docs/02-more/other.md'), 'utf8')).toContain('[guide](/start/guide)');
  });

  it('rewrites only exact link targets, not ones that merely share a prefix', async () => {
    const cwd = writeProject({
      'kbkit.json': '{"root":"docs"}',
      'docs/a.md': '# A\n',
      'docs/a.mdx': '# A MDX\n',
      'docs/b.md': '# B\n\n[a](./a.md) [ax](./a.mdx) [titled](./a.md "A page") [deep](./a.md#top)\n',
    });
    const result = await runCli(['mv', 'docs/a.md', 'docs/c.md'], { cwd });
    expect(result.code).toBe(0);
    expect(readFileSync(join(cwd, 'docs/b.md'), 'utf8')).toContain(
      '[a](./c.md) [ax](./a.mdx) [titled](./c.md "A page") [deep](./c.md#top)',
    );
  });

  it('rejects unknown pages and existing targets', async () => {
    const cwd = writeProject(files());
    expect((await runCli(['mv', 'docs/nope.md', 'docs/x.md'], { cwd })).code).toBe(2);
    expect((await runCli(['mv', 'docs/01-start/guide.md', 'docs/01-start/setup.md'], { cwd })).code).toBe(2);
  });
});

describe('kbkit links', () => {
  let fixture: Fixture;
  beforeAll(async () => {
    fixture = await startFixture();
  });
  afterAll(() => fixture.close());

  it('reports internal breakage and checks external URLs with timeouts', async () => {
    const cwd = writeProject({
      'a.md': `# A\n\n[ok](${fixture.url}/external/ok) [missing](${fixture.url}/external/missing) [slow](${fixture.url}/external/slow) [broken](/nope)\n`,
    });
    const internal = await runCli(['links', '--json'], { cwd });
    expect(internal.code).toBe(1);
    expect(internal.json<{ diagnostics: Array<{ rule: string }> }>().diagnostics.map((d) => d.rule)).toEqual([
      'link.broken',
    ]);

    const external = await runCli(
      ['links', '--external', '--timeout', '300', '--concurrency', '2', '--json'],
      { cwd },
    );
    const output = external.json<{
      summary: { external_checked: number };
      diagnostics: Array<{ rule: string; severity: string; message: string }>;
    }>();
    expect(output.summary.external_checked).toBe(3);
    const externalFindings = output.diagnostics.filter((d) => d.rule === 'link.external');
    expect(externalFindings.find((d) => d.message.includes('missing'))).toMatchObject({ severity: 'error' });
    expect(externalFindings.find((d) => d.message.includes('slow'))).toMatchObject({
      severity: 'warning',
      message: expect.stringContaining('timeout'),
    });
    expect(externalFindings.some((d) => d.message.includes('/external/ok'))).toBe(false);
  });
});

describe('kbkit llms', () => {
  it('builds llms.txt from local pages in KBKit format', async () => {
    const cwd = writeProject({
      'kbkit.json': JSON.stringify({
        root: 'docs',
        name: 'Acme Docs',
        description: 'Everything about Acme.',
      }),
      'docs/root-page.md': '# Root',
      'docs/01-start/index.md': '---\ntitle: Start\n---\n',
      'docs/01-start/02-b.md': '---\ntitle: B\nsummary: Second page\n---\nBody B',
      'docs/01-start/01-a.md': '---\ntitle: A\n---\nBody A',
    });
    const result = await runCli(['llms', '--base-url', 'https://acme.kbkit.com/docs/'], { cwd });
    expect(result.stdout).toBe(
      '# Acme Docs\n\n> Everything about Acme.\n\n## Documentation\n\n- [A](https://acme.kbkit.com/docs/start/a)\n- [B](https://acme.kbkit.com/docs/start/b): Second page\n',
    );
    const full = await runCli(['llms', '--full'], { cwd });
    expect(full.stdout).toContain('## A\n\nURL: /start/a\nCategory: Start\n\nBody A\n\n---');
  });

  it('fetches the deployed file with --remote', async () => {
    const fixture = await startFixture();
    try {
      const cwd = writeProject({ 'kbkit.json': LINKED, 'docs/a.md': '# A' });
      const result = await runCli(['llms', '--remote'], {
        cwd,
        env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
      });
      expect(result.stdout).toBe('# Acme Docs\n\n> Docs for Acme\n');
    } finally {
      await fixture.close();
    }
  });
});
