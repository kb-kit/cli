import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { type DevServer, startDevServer } from '../src/commands/dev.js';
import { createContext } from '../src/lib/context.js';
import { renderLocally } from '../src/lib/render.js';
import { type Fixture, startFixture, TOKEN } from './fixture-server.js';
import { LINKED, testEnv, writeProject } from './helpers.js';

const silent = { stdout: { write: () => true }, stderr: { write: () => true } };
let server: DevServer | undefined;
let fixture: Fixture | undefined;

afterEach(async () => {
  await server?.close();
  await fixture?.close();
  server = undefined;
  fixture = undefined;
});

const project = () =>
  writeProject({
    'kbkit.json': JSON.stringify({ root: 'docs', name: 'Acme' }),
    'docs/01-start/01-intro.md':
      '---\ntitle: Intro\n---\n# Intro\n\n## Install\n\n:::note\nHi\n:::\n\n![Logo](../img/logo.svg)\n',
    'docs/01-start/02-next.md': '# Next\n',
    'docs/img/logo.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
  });

describe('kbkit dev', () => {
  it('serves pages offline with sidebar, TOC, assets and an honest banner', async () => {
    const cwd = project();
    server = await startDevServer(createContext(false, { cwd, env: testEnv(), streams: silent }), {
      port: '0',
      offline: true,
    });
    expect(server.mode).toBe('local');

    const home = await (await fetch(server.url)).text();
    expect(home).toContain('<a href="/start/intro" aria-current="page">Intro</a>');
    expect(home).toContain('href="#install"');
    expect(home).toContain('data-component="note"');
    expect(home).toContain('src="/__file/img/logo.svg"');
    expect(home).toContain('Offline preview');

    const image = await fetch(`${server.url}/__file/img/logo.svg`);
    expect(image.headers.get('content-type')).toBe('image/svg+xml');
    expect((await fetch(`${server.url}/__file/../kbkit.json`)).status).toBe(404);
    expect((await fetch(`${server.url}/__file/%2e%2e/kbkit.json`)).status).toBe(404);

    const missing = await fetch(`${server.url}/nope`);
    expect(missing.status).toBe(404);
    expect(await missing.text()).toContain('does not match any page');
  });

  it('pushes a reload event when a file changes', async () => {
    const cwd = project();
    server = await startDevServer(createContext(false, { cwd, env: testEnv(), streams: silent }), {
      port: '0',
      offline: true,
    });
    const controller = new AbortController();
    const response = await fetch(`${server.url}/__kbkit/events`, { signal: controller.signal });
    const reader = response.body!.getReader();
    await reader.read();
    writeFileSync(join(cwd, 'docs/01-start/02-next.md'), '# Next, edited\n');
    let received = '';
    const deadline = Date.now() + 5000;
    while (!received.includes('reload') && Date.now() < deadline) {
      const chunk = await Promise.race([
        reader.read(),
        new Promise<{ value?: Uint8Array }>((resolve) => setTimeout(() => resolve({}), 500)),
      ]);
      if (chunk.value) {
        received += new TextDecoder().decode(chunk.value);
      }
    }
    controller.abort();
    expect(received).toContain('data: reload');
  });

  it('renders through the preview API when linked and logged in', async () => {
    fixture = await startFixture();
    const cwd = writeProject({ 'kbkit.json': LINKED, 'docs/a.md': '# A\n' });
    server = await startDevServer(
      createContext(false, { cwd, env: testEnv(fixture.apiUrl, { KBKIT_TOKEN: TOKEN }), streams: silent }),
      { port: '0' },
    );
    expect(server.mode).toBe('remote');
    const html = await (await fetch(server.url)).text();
    expect(html).toContain('data-server-rendered');
    expect(html).toContain('production markdown pipeline');
    await fetch(server.url);
    expect(fixture.state.requests.filter((request) => request.path.endsWith('/preview'))).toHaveLength(1);
  });

  it('falls back to the local renderer when the API fails', async () => {
    const cwd = writeProject({ 'kbkit.json': LINKED, 'docs/a.md': '# A\n' });
    server = await startDevServer(
      createContext(false, {
        cwd,
        env: testEnv('http://127.0.0.1:9/api/v1', { KBKIT_TOKEN: TOKEN }),
        streams: silent,
      }),
      { port: '0' },
    );
    const html = await (await fetch(server.url)).text();
    expect(html).toContain('Offline preview');
    expect(html).toContain('unreachable');
  });
});

describe('local renderer', () => {
  it('renders markdown with heading ids and component placeholders', () => {
    const html = renderLocally(
      '# Title\n## Title\n:::tabs\n::tab{title="npm"}\nnpm i\n:::\nUse ::badge{text="Beta"}\n```\n:::not-a-component\n```',
    );
    expect(html).toContain('<h1 id="title">');
    expect(html).toContain('<h2 id="title-1">');
    expect(html).toContain('data-component="tabs"');
    expect(html).toContain('<div class="kbkit-child">npm</div>');
    expect(html).toContain('<span class="kbkit-badge">Beta</span>');
    expect(html).toContain(':::not-a-component');
  });
});
