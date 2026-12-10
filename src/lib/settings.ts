import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { configDir } from './paths.js';

export const DEFAULT_API_URL = 'https://kbkit.com/api/v1';

export interface Settings {
  apiUrl?: string;
  /** Telemetry is OFF unless the user explicitly turns it on. The CLI currently sends none at all. */
  telemetry?: boolean;
  lastUpdateCheck?: number;
}

export function settingsPath(env: NodeJS.ProcessEnv = process.env): string {
  return join(configDir(env), 'config.json');
}

export function readSettings(env: NodeJS.ProcessEnv = process.env): Settings {
  try {
    return JSON.parse(readFileSync(settingsPath(env), 'utf8')) as Settings;
  } catch {
    return {};
  }
}

export function writeSettings(settings: Settings, env: NodeJS.ProcessEnv = process.env): void {
  mkdirSync(configDir(env), { recursive: true });
  writeFileSync(settingsPath(env), `${JSON.stringify(settings, null, 2)}\n`, { mode: 0o600 });
}

export function apiUrl(env: NodeJS.ProcessEnv = process.env): string {
  return (env.KBKIT_API_URL ?? readSettings(env).apiUrl ?? DEFAULT_API_URL).replace(/\/+$/, '');
}
