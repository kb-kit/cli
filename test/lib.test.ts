import { describe, expect, it } from 'vitest';
import { compareVersions } from '../src/commands/tools.js';
import { parseFrontmatter, scanMarkdown } from '../src/lib/markdown.js';
import { loadProject, navigationTree } from '../src/lib/project.js';
import { headingSlug, parseOrderPrefix, strSlug, titleFromFilename } from '../src/lib/slug.js';
import { writeProject } from './helpers.js';

describe('slugs (ported from KBKit)', () => {
  it.each([
    ['Getting Started', 'getting-started'],
    ['  API_reference v2 ', 'api-reference-v2'],
    ['Café & Crème', 'cafe-creme'],
    ['email@host', 'email-at-host'],
    ['---', ''],
  ])('Str::slug(%s) = %s', (input, expected) => {
    expect(strSlug(input)).toBe(expected);
  });

  it('matches league/commonmark heading ids', () => {
    expect(headingSlug('Install & configure')).toBe('install--configure');
    expect(headingSlug('Über API')).toBe('über-api');
  });

  it('parses order prefixes like OrderPrefix', () => {
    expect(parseOrderPrefix('01-getting-started')).toEqual({ name: 'getting-started', position: 1 });
    expect(parseOrderPrefix('2_guides')).toEqual({ name: 'guides', position: 2 });
    expect(parseOrderPrefix('2024-notes')).toEqual({ name: 'notes', position: 2024 });
    expect(parseOrderPrefix('guides')).toEqual({ name: 'guides', position: null });
    expect(titleFromFilename('writing-pages')).toBe('Writing Pages');
  });

  it('compares versions', () => {
    expect(compareVersions('1.2.0', '1.10.0')).toBe(-1);
    expect(compareVersions('v2.0.0', '1.9.9')).toBe(1);
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0);
  });
});

describe('markdown scanning', () => {
  it('reads frontmatter and reports YAML errors with a line', () => {
    expect(parseFrontmatter('---\ntitle: Hi\n---\nbody').data).toEqual({ title: 'Hi' });
    expect(parseFrontmatter('no frontmatter').raw).toBeNull();
    expect(parseFrontmatter('---\ntitle: [x\n---\n').error?.message).toContain('not valid YAML');
    expect(parseFrontmatter('---\n- a\n---\n').error?.message).toContain('mapping');
  });

  it('collects headings, links, images and directives outside code fences', () => {
    const scan = scanMarkdown(
      '# A\n## A\n[x](/a/b#c) ![alt](img.png)\n```\n[not](/a)\n:::tabs\n```\n:::note\n::badge{text="New"}\n:::\n<img src="i.svg">',
    );
    expect(scan.headings.map((heading) => heading.id)).toEqual(['a', 'a-1']);
    expect(scan.links).toEqual([{ text: 'x', target: '/a/b#c', line: 3 }]);
    expect(scan.images.map((image) => image.src)).toEqual(['img.png', 'i.svg']);
    expect(scan.directives).toEqual([
      { name: 'note', line: 8 },
      { name: null, line: 10 },
    ]);
    expect(scan.inlineDirectives).toEqual([{ name: 'badge', line: 9 }]);
  });
});

describe('project loading', () => {
  it('derives URLs, ordering and categories the way git sync does', () => {
    const dir = writeProject({
      'kbkit.json': JSON.stringify({ root: 'docs' }),
      'docs/README.md': '# ignored',
      'docs/welcome.md': '# Welcome',
      'docs/02-guides/index.md': '---\ntitle: How-to guides\nposition: 2\n---\n',
      'docs/02-guides/02-b.md': '---\ntitle: Second\n---\n',
      'docs/02-guides/01-a.md': '---\ntitle: First Page\nslug: custom\n---\n',
      'docs/01-start/intro.md': '# Intro',
      'docs/img/x.png': 'png',
    });
    const project = loadProject(dir);
    expect(project.pages.map((page) => page.url).sort()).toEqual([
      '/guides/custom',
      '/guides/second',
      '/start/intro',
      '/welcome',
    ]);
    expect(project.assets).toContain('img/x.png');
    const tree = navigationTree(project);
    expect(tree.children.map((child) => child.title)).toEqual(['Start', 'How-to guides']);
    expect(tree.children[1]!.pages.map((page) => page.title)).toEqual(['First Page', 'Second']);
  });

  it('strips locale folders from URLs', () => {
    const dir = writeProject({ 'en/guides/a.md': '# A', 'fr/guides/a.md': '# A' });
    const project = loadProject(dir);
    expect(project.pages.map((page) => [page.locale, page.url])).toEqual([
      ['en', '/guides/a'],
      ['fr', '/guides/a'],
    ]);
  });
});
