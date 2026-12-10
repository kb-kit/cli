import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { run } from '../src/program.js';

export interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
  json<T = Record<string, unknown>>(): T;
}

export interface RunOptions {
  cwd?: string;
  env?: Record<string, string | undefined>;
  prompt?: (question: string, defaultValue?: string) => Promise<string>;
  openUrl?: (url: string) => Promise<boolean>;
  isTTY?: boolean;
}

export function tempDir(prefix = 'kbkit-test-'): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

/** Isolated environment: own config dir, file credential store, no inherited token. */
export function testEnv(apiUrl?: string, extra: Record<string, string | undefined> = {}): NodeJS.ProcessEnv {
  return {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    KBKIT_CONFIG_DIR: tempDir('kbkit-config-'),
    KBKIT_CREDENTIAL_STORE: 'file',
    KBKIT_API_URL: apiUrl ?? 'http://127.0.0.1:9/api/v1',
    ...extra,
  };
}

export async function runCli(argv: string[], options: RunOptions = {}): Promise<CliResult> {
  let stdout = '';
  let stderr = '';
  const code = await run(argv, {
    cwd: options.cwd ?? tempDir(),
    env: (options.env as NodeJS.ProcessEnv) ?? testEnv(),
    streams: {
      stdout: {
        write: (chunk: string) => {
          stdout += chunk;
          return true;
        },
      },
      stderr: {
        write: (chunk: string) => {
          stderr += chunk;
          return true;
        },
      },
    },
    isTTY: options.isTTY ?? false,
    openUrl: options.openUrl ?? (async () => true),
    sleep: async () => undefined,
    prompt: options.prompt,
  });
  return {
    code,
    stdout,
    stderr,
    json: <T>() => JSON.parse(stdout) as T,
  };
}

/** Write a project from a path → content map. */
export function writeProject(files: Record<string, string>, dir = tempDir('kbkit-project-')): string {
  for (const [path, content] of Object.entries(files)) {
    const full = join(dir, ...path.split('/'));
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

export const LINKED = JSON.stringify({ organization: 'acme', knowledgeBase: 'docs', root: 'docs' });
