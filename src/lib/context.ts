import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { ApiClient, type FetchLike } from './api.js';
import { loadCredential } from './credentials.js';
import { Output, type OutputStreams } from './output.js';
import { apiUrl } from './settings.js';

export interface Context {
  cwd: string;
  env: NodeJS.ProcessEnv;
  out: Output;
  streams: OutputStreams;
  fetch: FetchLike;
  version: string;
  isTTY: boolean;
  openUrl(url: string): Promise<boolean>;
  sleep(ms: number): Promise<void>;
  /** Interactive prompt; resolves to the default when stdin is not a TTY. */
  prompt(question: string, defaultValue?: string): Promise<string>;
  api(): ApiClient;
}

export interface ContextOverrides {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  streams?: OutputStreams;
  fetch?: FetchLike;
  isTTY?: boolean;
  openUrl?: (url: string) => Promise<boolean>;
  sleep?: (ms: number) => Promise<void>;
  prompt?: (question: string, defaultValue?: string) => Promise<string>;
}

export function packageVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
      version: string;
    };
    return pkg.version;
  } catch {
    return '0.0.0';
  }
}

export function openInBrowser(url: string): Promise<boolean> {
  const [command, args] =
    process.platform === 'darwin'
      ? ['open', [url]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '""', url]]
        : ['xdg-open', [url]];
  return new Promise((resolve) => {
    try {
      const child = spawn(command, args as string[], { stdio: 'ignore', detached: true });
      child.on('error', () => resolve(false));
      child.unref();
      setTimeout(() => resolve(true), 50);
    } catch {
      resolve(false);
    }
  });
}

async function readlinePrompt(question: string, defaultValue = ''): Promise<string> {
  const { createInterface } = await import('node:readline/promises');
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  try {
    const answer = await rl.question(defaultValue ? `${question} (${defaultValue}) ` : `${question} `);
    return answer.trim() || defaultValue;
  } finally {
    rl.close();
  }
}

export function createContext(
  json: boolean,
  overrides: ContextOverrides = {},
  apiUrlOverride?: string,
): Context {
  const env = overrides.env ?? process.env;
  const streams = overrides.streams ?? process;
  const fetchImpl = overrides.fetch ?? ((input: string, init?: RequestInit) => fetch(input, init));
  const isTTY = overrides.isTTY ?? Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const version = packageVersion();
  const baseUrl = (apiUrlOverride ?? apiUrl(env)).replace(/\/+$/, '');

  return {
    cwd: overrides.cwd ?? process.cwd(),
    env,
    out: new Output(json, streams),
    streams,
    fetch: fetchImpl,
    version,
    isTTY,
    openUrl: overrides.openUrl ?? openInBrowser,
    sleep: overrides.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms))),
    prompt:
      overrides.prompt ?? (isTTY ? readlinePrompt : async (_question, defaultValue = '') => defaultValue),
    api: () =>
      new ApiClient({
        baseUrl,
        token: loadCredential(baseUrl, env)?.token,
        fetch: fetchImpl,
        userAgent: `kbkit-cli/${version} node/${process.versions.node} ${process.platform}`,
      }),
  };
}
