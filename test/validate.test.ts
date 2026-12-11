import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Fixture, startFixture, TOKEN } from './fixture-server.js';
import { LINKED, runCli, testEnv, writeProject } from './helpers.js';

const BROKEN = {
  'kbkit.json': JSON.stringify({ root: 'docs' }),
  'docs/guides/one.md': [
    '---',
    'title: One',
    'badge: Hot',
    'order: first',
    '---',
    '# One',
    '#### Deep',
    '[gone](/guides/missing) [anchor](/guides/two#nope) [file](./two.md) [click here](/guides/two)',
    '![](../img/missing.png)',
    ':::sparkles',
    ':::',
    ':::steps',
  ].join('\n'),
  'docs/guides/two.md': '# Two\n\n## Setup\n',
  'docs/guides/2-two.md': '---\ntitle: Two\n---\n',
  'docs/api/openapi.yaml': 'openapi: 3.1.0\ninfo: [oops\n',
};

describe('kbkit validate', () => {
  it('passes a clean starter project', async () => {
    const dir = writeProject({
      'kbkit.json': '{"root":"docs"}',
      'docs/a/index.md': '---\ntitle: A\n---\n',
      'docs/a/page.md': '# Page\n\n## Part\n\n[self](/a/page#part)\n',
    });
    const result = await runCli(['validate'], { cwd: dir });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('0 errors');
  });

  it('reports every rule group and exits 1', async () => {
    const result = await runCli(['validate', '--json'], { cwd: writeProject(BROKEN) });
    expect(result.code).toBe(1);
    const output = result.json<{
      ok: boolean;
      diagnostics: Array<{ rule: string; line: number | null }>;
      summary: { errors: number };
    }>();
    const rules = new Set(output.diagnostics.map((diagnostic) => diagnostic.rule));
    for (const rule of [
      'frontmatter.badge',
      'frontmatter.type',
      'a11y.heading_order',
      'link.broken',
      'link.anchor_missing',
      'link.relative_markdown',
      'a11y.link_text',
      'image.missing',
      'a11y.image_alt',
      'component.unknown',
      'component.unclosed',
      'slug.duplicate',
      'openapi.invalid',
    ]) {
      expect(rules, rule).toContain(rule);
    }
    expect(output.ok).toBe(false);
    expect(result.stderr).toBe('');
  });

  it('prints human output with file headers and line numbers', async () => {
    const result = await runCli(['check'], { cwd: writeProject(BROKEN) });
    expect(result.stdout).toContain('guides/one.md');
    expect(result.stdout).toMatch(/\s8\s+error\s+Link `\/guides\/missing`/);
  });

  it('can skip rule groups and treat warnings as errors', async () => {
    const dir = writeProject({ 'a.md': '# A\n\n![](x.svg)\n', 'x.svg': '<svg/>' });
    expect((await runCli(['validate'], { cwd: dir })).code).toBe(0);
    expect((await runCli(['validate', '--strict'], { cwd: dir })).code).toBe(1);
    expect((await runCli(['validate', '--strict', '--skip', 'a11y'], { cwd: dir })).code).toBe(0);
    const bad = await runCli(['validate', '--skip', 'nope'], { cwd: dir });
    expect(bad.code).toBe(2);
    expect(bad.stderr).toContain('Unknown rule group');
  });

  it('knows every component KBKit renders, captions as alt text and built-in routes', async () => {
    const dir = writeProject({
      'kbkit.json': '{"root":"docs"}',
      'docs/a/page.md': [
        '# Page',
        '',
        ':::tree{title="Files"}',
        '- src/',
        '  - **index.ts** # entry point',
        ':::',
        '',
        ':::::response-field{name="data" type="object[]" required}',
        '::::expandable{title="Show child attributes"}',
        ':::param-field{name="id" type="string" location="path" required}',
        'The ID.',
        ':::',
        '::::',
        ':::::',
        '',
        '::image{src="../img/shot.svg" caption="The dashboard" frame="browser"}',
        '',
        '[Reference](/_api) [Explorer](/_api/acme/explorer) [Code](/_code) [MCP](/_mcp) [Index](/llms.txt)',
        '[Full](/llms-full.txt) [Skill](/skill.md)',
      ].join('\n'),
      'docs/img/shot.svg': '<svg/>',
    });
    const result = await runCli(['validate', '--strict', '--json'], { cwd: dir });
    expect(result.json<{ diagnostics: unknown[] }>().diagnostics).toEqual([]);
    expect(result.code).toBe(0);
  });

  it('still reports images without alt text or caption, and pages missing under built-in names', async () => {
    const dir = writeProject({
      'kbkit.json': '{"root":"docs"}',
      'docs/a/page.md':
        '# Page\n\n::image{src="../img/shot.svg"}\n\n[Gone](/api-docs/intro) [Also gone](/_apix)\n',
      'docs/img/shot.svg': '<svg/>',
    });
    const result = await runCli(['validate', '--json'], { cwd: dir });
    const rules = result.json<{ diagnostics: Array<{ rule: string }> }>().diagnostics.map((d) => d.rule);
    expect(rules).toEqual(['a11y.image_alt', 'link.broken', 'link.broken']);
  });

  it('exits 2 when the docs root does not exist', async () => {
    const result = await runCli(['validate', '--json'], {
      cwd: writeProject({ 'kbkit.json': '{"root":"nope"}' }),
    });
    expect(result.code).toBe(2);
    expect(result.json<{ error: { code: string } }>().error.code).toBe('missing_root');
  });

  describe('--remote', () => {
    let fixture: Fixture;
    beforeAll(async () => {
      fixture = await startFixture();
    });
    afterAll(() => fixture.close());

    it('merges server-side diagnostics and sends the bundle', async () => {
      const dir = writeProject({
        'kbkit.json': LINKED,
        'docs/a.md': '# A',
        'docs/api/openapi.yaml': 'openapi: 3.1.0\ninfo: {title: X, version: 1}\npaths: {}\n',
      });
      const result = await runCli(['validate', '--remote', '--json'], {
        cwd: dir,
        env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
      });
      expect(result.code).toBe(1);
      expect(
        result
          .json<{ source: string; diagnostics: Array<{ message: string }> }>()
          .diagnostics.map((d) => d.message),
      ).toContain('Server-only finding.');
      const sent = fixture.state.requests.find((request) => request.path.endsWith('/validate'))!.body as {
        files: Array<{ path: string }>;
      };
      expect(sent.files.map((file) => file.path).sort()).toEqual(['a.md', 'api/openapi.yaml']);
    });

    it('requires a linked project', async () => {
      const result = await runCli(['validate', '--remote'], {
        cwd: writeProject({ 'a.md': '# A' }),
        env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }),
      });
      expect(result.code).toBe(2);
      expect(result.stderr).toContain('not linked');
    });
  });
});
