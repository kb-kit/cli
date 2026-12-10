import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

export interface FixtureState {
  devicePolls: number;
  deviceOutcome: 'approve' | 'deny' | 'expire';
  deploymentPolls: number;
  deploymentOutcome: 'succeeded' | 'failed';
  gitBacked: boolean;
  mcpEnabled: boolean;
  latestVersion: string;
  revoked: string[];
  requests: Array<{ method: string; path: string; auth: string | undefined; body: unknown }>;
  validTokens: Set<string>;
}

export interface Fixture {
  url: string;
  apiUrl: string;
  state: FixtureState;
  close(): Promise<void>;
}

export const TOKEN = 'kbk_test_token_123';

const ME = {
  id: 'u1',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  organization: {
    id: 'org1',
    slug: 'acme',
    name: 'Acme',
    role: 'owner',
    dashboard_url: 'http://kbkit.test/organizations/org1/kbs',
  },
  token: {
    id: 't1',
    name: 'KBKit CLI on laptop',
    abilities: ['read', 'validate', 'deploy', 'analytics'],
    expires_at: '2027-03-10T00:00:00+00:00',
    created_at: null,
  },
};

function kb(state: FixtureState, base: string) {
  return {
    slug: 'docs',
    name: 'Acme Docs',
    description: 'Docs for Acme',
    visibility: 'public',
    default_locale: 'en',
    git_backed: state.gitBacked,
    urls: {
      public: `${base}/kb/docs`,
      dashboard: `${base}/organizations/org1/kbs/docs`,
      mcp: state.mcpEnabled ? `${base}/kb/docs/_mcp/server` : null,
      llms_txt: `${base}/kb/docs/llms.txt`,
    },
    updated_at: null,
  };
}

function deployment(status: string, extra: Record<string, unknown> = {}) {
  return {
    id: 'dep1',
    status,
    finished: status === 'succeeded' || status === 'failed',
    trigger: 'api',
    stats: status === 'succeeded' ? { created: 3, updated: 1, deleted: 0, sources: 1 } : null,
    error: status === 'failed' ? 'acme/docs: Repository not found' : null,
    created_at: '2026-12-10T10:00:00+00:00',
    started_at: null,
    finished_at: null,
    ...extra,
  };
}

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(chunk as Buffer);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  try {
    return text ? JSON.parse(text) : undefined;
  } catch {
    return text;
  }
}

function send(response: ServerResponse, status: number, body?: unknown, type = 'application/json'): void {
  response.writeHead(status, { 'Content-Type': type });
  response.end(body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body));
}

export async function startFixture(overrides: Partial<FixtureState> = {}): Promise<Fixture> {
  const state: FixtureState = {
    devicePolls: 0,
    deviceOutcome: 'approve',
    deploymentPolls: 0,
    deploymentOutcome: 'succeeded',
    gitBacked: true,
    mcpEnabled: true,
    latestVersion: '9.9.9',
    revoked: [],
    requests: [],
    validTokens: new Set([TOKEN]),
    ...overrides,
  };
  let base = '';

  const server: Server = createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://fixture');
    const path = url.pathname;
    const method = request.method ?? 'GET';
    const body = await readBody(request);
    const auth = request.headers.authorization;
    state.requests.push({ method, path, auth, body });

    if (path === '/registry/@kb-kit%2Fcli/latest') {
      return send(response, 200, { version: state.latestVersion });
    }
    if (path === '/kb/docs/llms.txt') {
      return send(response, 200, '# Acme Docs\n\n> Docs for Acme\n', 'text/plain');
    }
    if (path === '/external/ok') {
      return send(response, 200, 'ok', 'text/plain');
    }
    if (path === '/external/missing') {
      return send(response, 404, 'nope', 'text/plain');
    }
    if (path === '/external/slow') {
      setTimeout(() => send(response, 200, 'late', 'text/plain'), 2000);
      return;
    }
    if (!path.startsWith('/api/v1')) {
      return send(response, 404, { error: { code: 'not_found', message: 'Resource not found.' } });
    }

    const route = path.slice('/api/v1'.length);

    if (route === '/auth/device' && method === 'POST') {
      return send(response, 200, {
        device_code: 'device-123',
        user_code: 'ABCD-EFGH',
        verification_uri: `${base}/cli/authorize`,
        verification_uri_complete: `${base}/cli/authorize?code=ABCD-EFGH`,
        expires_in: 600,
        interval: 1,
      });
    }
    if (route === '/auth/device/token' && method === 'POST') {
      state.devicePolls++;
      if (state.devicePolls === 1) {
        return send(response, 400, { error: 'authorization_pending', error_description: 'Waiting.' });
      }
      if (state.devicePolls === 2) {
        return send(response, 400, { error: 'slow_down', error_description: 'Slow down.' });
      }
      if (state.deviceOutcome === 'deny') {
        return send(response, 400, { error: 'access_denied', error_description: 'Denied.' });
      }
      if (state.deviceOutcome === 'expire') {
        return send(response, 400, { error: 'expired_token', error_description: 'Expired.' });
      }
      return send(response, 200, {
        access_token: TOKEN,
        token_type: 'Bearer',
        expires_at: '2027-03-10T00:00:00+00:00',
        abilities: ['read', 'validate', 'deploy', 'analytics'],
        organization: { id: 'org1', slug: 'acme', name: 'Acme' },
      });
    }

    const token = auth?.replace(/^Bearer /, '');
    if (!token || !state.validTokens.has(token) || state.revoked.includes(token)) {
      return send(response, 401, {
        error: { code: 'unauthenticated', message: 'The API token is missing, invalid, expired or revoked.' },
      });
    }

    if (route === '/auth/token' && method === 'DELETE') {
      state.revoked.push(token);
      response.writeHead(204).end();
      return;
    }
    if (route === '/me') {
      return send(response, 200, { data: ME });
    }
    if (route === '/organizations/acme/knowledge-bases') {
      return send(response, 200, { data: [kb(state, base)], meta: { total: 1 } });
    }

    const kbPrefix = '/organizations/acme/knowledge-bases/docs';
    if (route.startsWith('/organizations/') && !route.startsWith(kbPrefix)) {
      return send(response, 404, { error: { code: 'not_found', message: 'Resource not found.' } });
    }
    const kbRoute = route.slice(kbPrefix.length);

    if (kbRoute === '' && method === 'GET') {
      return send(response, 200, {
        data: {
          ...kb(state, base),
          config: {
            git_sources: state.gitBacked
              ? [
                  {
                    provider: 'github',
                    repository: 'acme/docs',
                    branch: 'main',
                    directory: 'docs',
                    prefix: null,
                    last_synced_at: '2026-12-10T09:00:00+00:00',
                    last_sync_status: 'success',
                    last_sync_error: null,
                  },
                ]
              : [],
          },
        },
      });
    }
    if (kbRoute === '/deployments' && method === 'POST') {
      if (!state.gitBacked) {
        return send(response, 409, {
          error: {
            code: 'not_git_backed',
            message: 'This knowledge base has no connected git repository, so there is nothing to deploy.',
            details: { hint: 'Connect a repository.' },
          },
        });
      }
      return send(response, 202, { data: deployment('queued') });
    }
    if (kbRoute.startsWith('/deployments/dep1')) {
      state.deploymentPolls++;
      return send(response, 200, {
        data: deployment(state.deploymentPolls < 2 ? 'running' : state.deploymentOutcome),
      });
    }
    if (kbRoute.startsWith('/deployments')) {
      return send(response, 200, { data: [deployment('succeeded')], meta: { total: 1 } });
    }
    if (kbRoute === '/search') {
      return send(response, 200, {
        data: [
          {
            title: 'Quickstart',
            slug: 'quickstart',
            category: 'Getting started',
            locale: 'en',
            excerpt: 'Install the CLI…',
            url: `${base}/kb/docs/getting-started/quickstart`,
          },
        ],
        meta: { query: url.searchParams.get('q'), count: 1 },
      });
    }
    if (kbRoute === '/preview' && method === 'POST') {
      const markdown = (body as { markdown: string }).markdown;
      return send(response, 200, {
        data: {
          title: 'T',
          slug: 't',
          html: `<div data-component="callout" data-server-rendered>${markdown.length} chars</div>`,
          frontmatter: {},
        },
      });
    }
    if (kbRoute === '/validate' && method === 'POST') {
      return send(response, 200, {
        data: {
          valid: false,
          summary: { files: 1, errors: 1, warnings: 0 },
          errors: [
            {
              severity: 'error',
              rule: 'openapi.invalid',
              file: 'api/openapi.yaml',
              line: null,
              message: 'Server-only finding.',
            },
          ],
          warnings: [],
        },
      });
    }
    return send(response, 404, { error: { code: 'not_found', message: 'Resource not found.' } });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  base = `http://127.0.0.1:${port}`;

  return {
    url: base,
    apiUrl: `${base}/api/v1`,
    state,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
