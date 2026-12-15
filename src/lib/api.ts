import { CliError, ExitCode } from './exit-codes.js';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ApiClientOptions {
  baseUrl: string;
  token?: string;
  fetch: FetchLike;
  userAgent: string;
  /** Per-request timeout. Defaults to 30 seconds. */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 30_000;

interface ErrorEnvelope {
  error?: { code?: string; message?: string; details?: Record<string, unknown> } | string;
  error_description?: string;
}

export class ApiError extends CliError {
  constructor(
    message: string,
    public readonly status: number,
    code: string,
    public readonly details?: Record<string, unknown>,
    hint?: string,
  ) {
    super(message, status === 401 ? ExitCode.AuthRequired : ExitCode.ApiError, code, hint);
    this.name = 'ApiError';
  }
}

/**
 * Thin client for KBKit's /api/v1. Every non-2xx response becomes an ApiError
 * carrying the server's error code.
 */
export class ApiClient {
  constructor(private readonly options: ApiClientOptions) {}

  get baseUrl(): string {
    return this.options.baseUrl;
  }

  get hasToken(): boolean {
    return Boolean(this.options.token);
  }

  async request<T>(
    method: string,
    path: string,
    body?: unknown,
    init: { auth?: boolean; raw?: boolean; signal?: AbortSignal } = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': this.options.userAgent,
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (init.auth !== false) {
      if (!this.options.token) {
        throw new CliError(
          'You are not logged in.',
          ExitCode.AuthRequired,
          'not_logged_in',
          'Run `kbkit login`, or set KBKIT_TOKEN.',
        );
      }
      headers.Authorization = `Bearer ${this.options.token}`;
    }

    const timeoutMs = this.options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = init.signal ? anySignal([init.signal, timeout]) : timeout;

    let response: Response;
    let text: string;
    try {
      response = await this.options.fetch(`${this.options.baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal,
      });
      if (response.status === 204) {
        return undefined as T;
      }
      text = await response.text();
    } catch (error) {
      const reason =
        timeout.aborted && signal.reason === timeout.reason
          ? `request timed out after ${timeoutMs / 1000}s`
          : signal.aborted
            ? 'request aborted'
            : (error as Error).message;
      throw new CliError(
        `Could not reach ${this.options.baseUrl}: ${reason}`,
        ExitCode.ApiError,
        'network_error',
        'Check your connection, or the API URL with `kbkit doctor`.',
      );
    }

    let payload: unknown = text;
    try {
      payload = text === '' ? undefined : JSON.parse(text);
    } catch {
      // non-JSON body; keep the text
    }

    if (!response.ok && !init.raw) {
      throw toApiError(response.status, payload);
    }
    return payload as T;
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  post<T>(path: string, body: unknown = {}, init: { auth?: boolean; raw?: boolean } = {}): Promise<T> {
    return this.request<T>('POST', path, body, init);
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }
}

/** `AbortSignal.any`, which only arrived in Node 20.3, with a fallback for earlier 20.x. */
function anySignal(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any(signals);
  }
  const controller = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      break;
    }
    signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true });
  }
  return controller.signal;
}

export function toApiError(status: number, payload: unknown): ApiError {
  const envelope = (payload ?? {}) as ErrorEnvelope;
  if (typeof envelope.error === 'object' && envelope.error) {
    const hint =
      typeof envelope.error.details?.hint === 'string' ? envelope.error.details.hint : hintFor(status);
    return new ApiError(
      envelope.error.message ?? `Request failed (${status}).`,
      status,
      envelope.error.code ?? 'api_error',
      envelope.error.details,
      hint,
    );
  }
  if (typeof envelope.error === 'string') {
    return new ApiError(envelope.error_description ?? envelope.error, status, envelope.error);
  }
  return new ApiError(`Request failed with HTTP ${status}.`, status, 'api_error', undefined, hintFor(status));
}

function hintFor(status: number): string | undefined {
  switch (status) {
    case 401:
      return 'Your token is missing, expired or revoked. Run `kbkit login`.';
    case 403:
      return 'Your token or your role does not allow this. Check `kbkit whoami`.';
    case 404:
      return 'Check "organization" and "knowledgeBase" in kbkit.json; tokens only see their own organization.';
    case 429:
      return 'Rate limited. Wait a minute and retry.';
    default:
      return undefined;
  }
}

export function kbPath(organization: string, knowledgeBase: string, suffix = ''): string {
  return `/organizations/${encodeURIComponent(organization)}/knowledge-bases/${encodeURIComponent(knowledgeBase)}${suffix}`;
}

export interface KnowledgeBaseSummary {
  slug: string;
  name: string;
  description: string | null;
  visibility: 'public' | 'private';
  git_backed: boolean;
  urls: { public: string; dashboard: string; mcp: string | null; llms_txt: string };
}

export interface Deployment {
  id: string;
  status: 'queued' | 'running' | 'succeeded' | 'failed';
  finished: boolean;
  trigger: string;
  stats: { created: number; updated: number; deleted: number; sources: number } | null;
  error: string | null;
  created_at: string | null;
  started_at: string | null;
  finished_at: string | null;
}

export interface Me {
  id: string;
  name: string;
  email: string;
  organization: { id: string; slug: string; name: string; role: string | null; dashboard_url: string };
  token: {
    id: string;
    name: string;
    abilities: string[];
    expires_at: string | null;
    created_at: string | null;
  };
}
