import { homedir } from 'node:os';
import { join } from 'node:path';

/** Directory for global CLI state. Honours KBKIT_CONFIG_DIR, then XDG, then ~/.config/kbkit. */
export function configDir(env: NodeJS.ProcessEnv = process.env): string {
  if (env.KBKIT_CONFIG_DIR) {
    return env.KBKIT_CONFIG_DIR;
  }
  if (env.XDG_CONFIG_HOME) {
    return join(env.XDG_CONFIG_HOME, 'kbkit');
  }
  if (process.platform === 'win32' && env.APPDATA) {
    return join(env.APPDATA, 'kbkit');
  }
  return join(homedir(), '.config', 'kbkit');
}
