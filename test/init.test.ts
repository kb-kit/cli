import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { runCli, tempDir } from './helpers.js';

/** The docs starter's component catalogue: one page per component group. */
const COMPONENT_PAGES: Record<string, string[]> = {
  '01-overview.md': [':::card-group', '::::accordion-group'],
  '02-callouts.md': [
    '> [!NOTE]',
    '> [!TIP]',
    '> [!INFO]',
    '> [!WARNING]',
    '> [!CAUTION]',
    '> [!DANGER]',
    ':::warning{',
  ],
  '03-tabs.md': [':::tabs', '::tab{title='],
  '04-code-groups.md': [':::code-group', '```js [JavaScript]', 'showLineNumbers'],
  '05-steps.md': [':::steps', ':::steps{layout="horizontal"}'],
  '06-cards-and-tiles.md': [':::card-group', ':::card{', ':::tiles', '::tile{'],
  '07-accordions-and-expandables.md': [
    ':::accordion{',
    '::::accordion-group',
    ':::toggle{',
    ':::expandable{',
  ],
  '08-columns-and-bento.md': [':::columns', '::column', ':::bento', '::box{'],
  '09-diagrams.md': ['```mermaid', 'flowchart', 'sequenceDiagram', 'stateDiagram-v2'],
  '10-file-trees.md': [':::tree', ':::tree{title='],
  '11-api-fields.md': [':::param-field{', ':::response-field{', '::::expandable{'],
  '12-badges-and-icons.md': ['::badge{', '::tooltip{', 'heroicons:', 'lucide:', 'feather:'],
  '13-images-and-embeds.md': ['::image{', 'frame="browser"', 'frame="phone"', '::video{'],
  '14-banners-and-updates.md': [':::banner{', ':::timeline', '::entry{', ':::changelog{'],
  '15-charts.md': [
    ':::chart{type="bar"',
    ':::chart{type="line"',
    ':::chart{type="pie"',
    ':::chart{type="donut"',
  ],
  '16-ai-prompts.md': [':::ai-prompt{', '::ai-response'],
};

async function scaffold(starter: string): Promise<string> {
  const cwd = tempDir();
  const result = await runCli(['init', 'site', '--starter', starter, '--name', 'Acme Docs', '--yes'], {
    cwd,
  });
  expect(result.code).toBe(0);
  return join(cwd, 'site');
}

describe('kbkit init', () => {
  it.each(['docs', 'api', 'minimal'])(
    'scaffolds the %s starter, which validates cleanly',
    async (starter) => {
      const cwd = tempDir();
      const result = await runCli(
        ['init', 'site', '--starter', starter, '--name', 'Acme Docs', '--yes', '--json'],
        { cwd },
      );
      expect(result.code).toBe(0);
      const output = result.json<{ files: string[] }>();
      expect(output.files).toContain('kbkit.json');
      expect(output.files).toContain('.github/workflows/kbkit.yml');
      expect(output.files).toContain('.gitignore');

      const config = JSON.parse(readFileSync(join(cwd, 'site', 'kbkit.json'), 'utf8'));
      expect(config).toMatchObject({ name: 'Acme Docs', root: 'docs' });
      expect(readFileSync(join(cwd, 'site', 'README.md'), 'utf8')).toContain('# Acme Docs');

      const validation = await runCli(['validate', '--strict', '--json'], { cwd: join(cwd, 'site') });
      expect(validation.json<{ diagnostics: unknown[] }>().diagnostics).toEqual([]);
      expect(validation.code).toBe(0);
    },
  );

  it('ships a docs starter with a page for every component group', async () => {
    const site = await scaffold('docs');
    for (const [file, snippets] of Object.entries(COMPONENT_PAGES)) {
      const path = join(site, 'docs', '03-components', file);
      expect(existsSync(path), file).toBe(true);
      const content = readFileSync(path, 'utf8');
      for (const snippet of snippets) {
        expect(content, `${file} uses ${snippet}`).toContain(snippet);
      }
    }
    for (const page of [
      '01-getting-started/03-how-kbkit-works.md',
      '02-writing/02-frontmatter.md',
      '02-writing/03-folders-and-ordering.md',
      '02-writing/04-links-and-anchors.md',
      '02-writing/05-images-and-assets.md',
      '02-writing/06-writing-great-docs.md',
      '02-writing/07-publishing.md',
      'images/dashboard.svg',
      'images/mobile.svg',
    ]) {
      expect(existsSync(join(site, 'docs', page)), page).toBe(true);
    }
  });

  it('shows the markdown source next to each rendered component', async () => {
    const site = await scaffold('docs');
    for (const file of Object.keys(COMPONENT_PAGES)) {
      const content = readFileSync(join(site, 'docs', '03-components', file), 'utf8');
      expect(content, file).toMatch(/^(```|~~~)markdown$/m);
    }
  });

  it('fills the starter name into pages and the OpenAPI spec', async () => {
    const site = await scaffold('api');
    const spec = YAML.parse(readFileSync(join(site, 'docs', 'api', 'openapi.yaml'), 'utf8'));
    expect(spec.info.title).toBe('Acme Docs API');
    for (const file of ['docs/01-overview/01-introduction.md', 'docs/02-guides/02-track-with-webhooks.md']) {
      const content = readFileSync(join(site, file), 'utf8');
      expect(content).toContain('Acme Docs API');
      expect(content).not.toContain('{{name}}');
    }
  });

  it('ships an api starter with a realistic OpenAPI 3.1 spec', async () => {
    const site = await scaffold('api');
    const spec = YAML.parse(readFileSync(join(site, 'docs', 'api', 'openapi.yaml'), 'utf8'));
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.components.securitySchemes.bearerAuth).toMatchObject({ type: 'http', scheme: 'bearer' });
    expect(spec.components.parameters).toHaveProperty('Cursor');
    expect(spec.components.schemas.Error.properties.error.properties.type.enum).toContain('invalid_request');
    expect(spec.components.schemas.ShipmentStatus.enum).toEqual([
      'pending',
      'in_transit',
      'delivered',
      'returned',
      'cancelled',
    ]);
    const upload = spec.paths['/shipments/{shipment_id}/documents'].post;
    expect(upload.requestBody.content['multipart/form-data'].schema.properties.file).toMatchObject({
      type: 'string',
      format: 'binary',
    });

    const operations = Object.values(
      spec.paths as Record<string, Record<string, Record<string, unknown>>>,
    ).flatMap((methods) => Object.values(methods));
    expect(operations.length).toBeGreaterThanOrEqual(10);
    for (const operation of operations) {
      expect(operation.operationId).toBeTypeOf('string');
      expect(operation.summary).toBeTypeOf('string');
      expect(operation.tags).toBeInstanceOf(Array);
    }

    const operationIds = new Set(operations.map((operation) => operation.operationId));
    for (const guide of [
      '01-overview/01-introduction.md',
      '01-overview/04-pagination.md',
      '02-guides/01-create-a-shipment.md',
      '02-guides/02-track-with-webhooks.md',
      '02-guides/03-upload-customs-documents.md',
    ]) {
      const content = readFileSync(join(site, 'docs', guide), 'utf8');
      const related = YAML.parse(content.split('---')[1]!).related_endpoints as string[];
      expect(related.length, guide).toBeGreaterThan(0);
      for (const id of related) {
        expect(operationIds, `${guide} → ${id}`).toContain(id);
      }
    }
  });

  it('uses the API field components and links into the API reference', async () => {
    const site = await scaffold('api');
    const read = (file: string): string => readFileSync(join(site, 'docs', file), 'utf8');
    expect(read('01-overview/04-pagination.md')).toContain(':::param-field{');
    expect(read('01-overview/03-errors.md')).toContain(':::response-field{');
    expect(read('02-guides/01-create-a-shipment.md')).toContain('](/_api)');
    expect(read('03-reference/01-api-reference.md')).toContain('](/_api)');
  });

  it('keeps the minimal starter small and points to the component catalogue', async () => {
    const site = await scaffold('minimal');
    const page = readFileSync(join(site, 'docs', '01-basics', 'components.md'), 'utf8');
    expect(page).toContain('kbkit init components-tour --starter docs');
    expect(readFileSync(join(site, 'docs', 'welcome.md'), 'utf8')).toContain('](/basics/components)');
  });

  it('links the project when --org and --kb are given and can skip CI', async () => {
    const cwd = tempDir();
    await runCli(
      ['new', 'site', '--starter', 'minimal', '--org', 'acme', '--kb', 'docs', '--no-ci', '--yes'],
      { cwd },
    );
    expect(JSON.parse(readFileSync(join(cwd, 'site', 'kbkit.json'), 'utf8'))).toMatchObject({
      organization: 'acme',
      knowledgeBase: 'docs',
    });
    expect(existsSync(join(cwd, 'site', '.github'))).toBe(false);
  });

  it('refuses a non-empty directory unless --force, and never overwrites', async () => {
    const cwd = tempDir();
    writeFileSync(join(cwd, 'README.md'), 'mine');
    const refused = await runCli(['init', '.', '--yes'], { cwd });
    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('not empty');

    const forced = await runCli(['init', '.', '--yes', '--force', '--json'], { cwd });
    expect(forced.code).toBe(0);
    expect(forced.json<{ skipped: string[] }>().skipped).toEqual(['README.md']);
    expect(readFileSync(join(cwd, 'README.md'), 'utf8')).toBe('mine');
  });

  it('prompts for missing values in a terminal', async () => {
    const cwd = tempDir();
    const answers: Record<string, string> = {
      Directory: 'handbook',
      'Knowledge base name': 'Team Handbook',
      Starter: 'minimal',
    };
    const result = await runCli(['init'], {
      cwd,
      isTTY: true,
      prompt: async (question) => answers[question] ?? '',
    });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Created Team Handbook from the minimal starter');
    expect(existsSync(join(cwd, 'handbook', 'docs', 'welcome.md'))).toBe(true);
  });

  it('rejects unknown starters', async () => {
    const result = await runCli(['init', 'x', '--starter', 'nope', '--yes']);
    expect(result.code).toBe(2);
  });
});
