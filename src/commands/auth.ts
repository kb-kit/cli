import { arch, hostname, platform } from 'node:os';
import pc from 'picocolors';
import { ApiError, type Me } from '../lib/api.js';
import type { Context } from '../lib/context.js';
import { deleteCredential, loadCredential, resolveStore, saveCredential } from '../lib/credentials.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';

interface DeviceStart {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete: string;
  expires_in: number;
  interval: number;
}

interface DeviceToken {
  access_token: string;
  token_type: string;
  expires_at: string | null;
  abilities: string[];
  organization: { id: string; slug: string; name: string };
}

export interface LoginOptions {
  abilities?: string;
  browser?: boolean;
}

export async function login(ctx: Context, options: LoginOptions): Promise<number> {
  const api = ctx.api();
  const abilities = options.abilities
    ? options.abilities
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
    : undefined;

  const start = await api.post<DeviceStart>(
    '/auth/device',
    {
      client_name: `KBKit CLI ${ctx.version}`,
      hostname: hostname(),
      platform: `${platform()} ${arch()}`,
      abilities,
    },
    { auth: false },
  );

  ctx.out.line(`Your one-time code: ${pc.bold(pc.cyan(start.user_code))}`);
  ctx.out.line(`Approve this login at ${pc.underline(start.verification_uri_complete)}`);

  if (options.browser !== false && !ctx.out.json) {
    const opened = await ctx.openUrl(start.verification_uri_complete);
    ctx.out.info(
      opened
        ? 'Opened your browser. Waiting for approval…'
        : 'Open the URL above in a browser. Waiting for approval…',
    );
  }

  let interval = start.interval;
  const deadline = Date.now() + start.expires_in * 1000;

  while (Date.now() < deadline) {
    await ctx.sleep(interval * 1000);
    const result = await api.post<DeviceToken | { error: string; error_description?: string }>(
      '/auth/device/token',
      { device_code: start.device_code },
      { auth: false, raw: true },
    );

    if ('access_token' in result) {
      const store = saveCredential(api.baseUrl, result.access_token, ctx.env);
      ctx.out.success(`Logged in to ${pc.bold(result.organization.name)} (${result.abilities.join(', ')}).`);
      ctx.out.info(
        `Token stored in ${store === 'file' ? 'the credentials file (0600)' : `the OS ${store}`}.`,
      );
      ctx.out.result({
        ok: true,
        organization: result.organization,
        abilities: result.abilities,
        expires_at: result.expires_at,
        store,
      });
      return ExitCode.Ok;
    }

    switch (result.error) {
      case 'authorization_pending':
        continue;
      case 'slow_down':
        interval += 5;
        continue;
      case 'access_denied':
        throw new CliError('The login was denied in the browser.', ExitCode.AuthRequired, 'access_denied');
      case 'expired_token':
        throw new CliError(
          'The login code expired.',
          ExitCode.AuthRequired,
          'expired_token',
          'Run `kbkit login` again.',
        );
      default:
        throw new CliError(
          result.error_description ?? `Login failed: ${result.error}`,
          ExitCode.AuthRequired,
          result.error,
        );
    }
  }

  throw new CliError(
    'The login code expired before it was approved.',
    ExitCode.AuthRequired,
    'expired_token',
    'Run `kbkit login` again.',
  );
}

export async function logout(ctx: Context): Promise<number> {
  const api = ctx.api();
  let revoked = false;

  if (ctx.env.KBKIT_TOKEN) {
    ctx.out.warn('KBKIT_TOKEN is set in the environment; unset it to stop using that token.');
  }

  if (api.hasToken) {
    try {
      await api.delete('/auth/token');
      revoked = true;
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        ctx.out.warn(`Could not revoke the token on the server: ${(error as Error).message}`);
      }
    }
  }

  deleteCredential(api.baseUrl, ctx.env);
  ctx.out.success(revoked ? 'Logged out and revoked the token.' : 'Logged out.');
  ctx.out.result({ ok: true, revoked });
  return ExitCode.Ok;
}

export async function whoami(ctx: Context): Promise<number> {
  const api = ctx.api();
  const credential = loadCredential(api.baseUrl, ctx.env);
  const { data } = await api.get<{ data: Me }>('/me');

  ctx.out.line(`${pc.bold(data.name)} <${data.email}>`);
  ctx.out.line(
    `Organization  ${data.organization.name} (${data.organization.slug}) · ${data.organization.role ?? 'no role'}`,
  );
  ctx.out.line(`Token         ${data.token.name} · ${data.token.abilities.join(', ')}`);
  ctx.out.line(`Expires       ${data.token.expires_at ?? 'never'}`);
  ctx.out.line(
    `Stored in     ${credential?.store === 'env' ? 'KBKIT_TOKEN' : (credential?.store ?? resolveStore(ctx.env).name)}`,
  );
  ctx.out.line(`API           ${api.baseUrl}`);
  ctx.out.result({ ok: true, ...data, credential_store: credential?.store ?? null, api_url: api.baseUrl });
  return ExitCode.Ok;
}
