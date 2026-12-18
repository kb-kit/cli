import {
  chmodSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fileStore } from '../src/lib/credentials.js';

describe('file credential store', () => {
  let dir: string;
  let env: NodeJS.ProcessEnv;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'kbkit-cred-'));
    env = { KBKIT_CONFIG_DIR: dir };
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('tightens an existing world-readable file to 0600 and leaves no temp files', () => {
    const file = join(dir, 'credentials.json');
    writeFileSync(file, '{}\n', { mode: 0o644 });
    chmodSync(file, 0o644);

    fileStore(env).set('kbkit.com', 'secret');

    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ 'kbkit.com': 'secret' });
    expect(readdirSync(dir)).toEqual(['credentials.json']);
  });

  it('replaces a symlink at the credentials path instead of writing through it', () => {
    const target = join(dir, 'elsewhere.json');
    writeFileSync(target, 'untouched');
    symlinkSync(target, join(dir, 'credentials.json'));

    fileStore(env).set('kbkit.com', 'secret');

    expect(readFileSync(target, 'utf8')).toBe('untouched');
    expect(lstatSync(join(dir, 'credentials.json')).isSymbolicLink()).toBe(false);
  });
});
