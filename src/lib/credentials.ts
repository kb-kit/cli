import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { configDir } from './paths.js';

const SERVICE = 'kbkit-cli';

export interface StoredCredential {
  token: string;
  /** Where it is kept, for `kbkit whoami` / `kbkit doctor`. */
  store: CredentialStoreName;
}

export type CredentialStoreName = 'env' | 'keychain' | 'secret-service' | 'file';

export interface CredentialStore {
  readonly name: Exclude<CredentialStoreName, 'env'>;
  available(env?: NodeJS.ProcessEnv): boolean;
  get(account: string): string | undefined;
  set(account: string, token: string): void;
  delete(account: string): void;
}

/** macOS Keychain via the system `security` tool. */
export const macKeychain: CredentialStore = {
  name: 'keychain',
  available: () => process.platform === 'darwin' && commandExists('security'),
  get(account) {
    const result = spawnSync('security', ['find-generic-password', '-s', SERVICE, '-a', account, '-w'], {
      encoding: 'utf8',
    });
    return result.status === 0 ? result.stdout.trim() || undefined : undefined;
  },
  set(account, token) {
    // -U updates an existing item. The token is passed as an argument; `security` offers no stdin mode
    // that also supports -U, and the argument is only visible to the same user for the process lifetime.
    const result = spawnSync('security', [
      'add-generic-password',
      '-U',
      '-s',
      SERVICE,
      '-a',
      account,
      '-w',
      token,
    ]);
    if (result.status !== 0) {
      throw new Error('Could not write to the macOS Keychain.');
    }
  },
  delete(account) {
    spawnSync('security', ['delete-generic-password', '-s', SERVICE, '-a', account]);
  },
};

/** Linux Secret Service (GNOME Keyring, KWallet) via `secret-tool`. */
export const secretService: CredentialStore = {
  name: 'secret-service',
  available: (env: NodeJS.ProcessEnv = process.env) =>
    process.platform === 'linux' && commandExists('secret-tool') && Boolean(env.DBUS_SESSION_BUS_ADDRESS),
  get(account) {
    const result = spawnSync('secret-tool', ['lookup', 'service', SERVICE, 'account', account], {
      encoding: 'utf8',
    });
    return result.status === 0 ? result.stdout.trim() || undefined : undefined;
  },
  set(account, token) {
    const result = spawnSync(
      'secret-tool',
      ['store', '--label', 'KBKit CLI', 'service', SERVICE, 'account', account],
      {
        input: token,
      },
    );
    if (result.status !== 0) {
      throw new Error('Could not write to the Secret Service keyring.');
    }
  },
  delete(account) {
    spawnSync('secret-tool', ['clear', 'service', SERVICE, 'account', account]);
  },
};

/** Fallback: ~/.config/kbkit/credentials.json, mode 0600. */
export function fileStore(env: NodeJS.ProcessEnv = process.env): CredentialStore {
  const path = join(configDir(env), 'credentials.json');
  const read = (): Record<string, string> => {
    try {
      return JSON.parse(readFileSync(path, 'utf8')) as Record<string, string>;
    } catch {
      return {};
    }
  };
  const write = (data: Record<string, string>): void => {
    mkdirSync(configDir(env), { recursive: true });
    // Write a private temp file, then rename over the target: the token is never readable by others,
    // a crash cannot leave a half-written file, and a symlink at `path` is replaced rather than followed.
    const temp = `${path}.${process.pid}.tmp`;
    try {
      writeFileSync(temp, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600, flag: 'wx' });
      chmodSync(temp, 0o600);
      renameSync(temp, path);
    } catch (error) {
      rmSync(temp, { force: true });
      throw error;
    }
  };

  return {
    name: 'file',
    available: () => true,
    get: (account) => read()[account],
    set(account, token) {
      write({ ...read(), [account]: token });
    },
    delete(account) {
      const current = read();
      if (!(account in current)) {
        return;
      }
      const { [account]: _removed, ...rest } = current;
      if (Object.keys(rest).length === 0) {
        rmSync(path, { force: true });
        return;
      }
      write(rest);
    },
  };
}

/**
 * Picks the most secure store available. KBKIT_CREDENTIAL_STORE=file forces the file store
 * (useful in containers and in this package's own tests).
 */
export function resolveStore(env: NodeJS.ProcessEnv = process.env): CredentialStore {
  if (env.KBKIT_CREDENTIAL_STORE === 'file') {
    return fileStore(env);
  }
  for (const store of [macKeychain, secretService]) {
    if (store.available(env)) {
      return store;
    }
  }
  return fileStore(env);
}

/** Credentials are keyed by API host so a staging login never shadows production. */
export function accountFor(apiUrl: string): string {
  try {
    return new URL(apiUrl).host;
  } catch {
    return apiUrl;
  }
}

export function loadCredential(
  apiUrl: string,
  env: NodeJS.ProcessEnv = process.env,
): StoredCredential | undefined {
  if (env.KBKIT_TOKEN) {
    return { token: env.KBKIT_TOKEN, store: 'env' };
  }
  const store = resolveStore(env);
  const token = store.get(accountFor(apiUrl));
  return token ? { token, store: store.name } : undefined;
}

export function saveCredential(
  apiUrl: string,
  token: string,
  env: NodeJS.ProcessEnv = process.env,
): CredentialStoreName {
  const store = resolveStore(env);
  try {
    store.set(accountFor(apiUrl), token);
    return store.name;
  } catch {
    const fallback = fileStore(env);
    fallback.set(accountFor(apiUrl), token);
    return fallback.name;
  }
}

export function deleteCredential(apiUrl: string, env: NodeJS.ProcessEnv = process.env): void {
  const account = accountFor(apiUrl);
  resolveStore(env).delete(account);
  fileStore(env).delete(account);
}

function commandExists(command: string): boolean {
  const probe = process.platform === 'win32' ? 'where' : 'which';
  return spawnSync(probe, [command], { stdio: 'ignore' }).status === 0;
}
