import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCli, tempDir } from './helpers.js';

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
