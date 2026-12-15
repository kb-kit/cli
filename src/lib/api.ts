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
    const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;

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
      throw networkError(
        this.options.baseUrl,
        failureReason(error, signal, timeout, timeoutMs),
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

/** Timeout for one-off requests outside the API client (npm registry, llms.txt, doctor probes). */
export const FETCH_TIMEOUT_MS = 10_000;

export interface TextResponse {
  ok: boolean;
  status: number;
  text: string;
}

/**
 * Fetch a URL and read its body as text, giving up after `timeoutMs`. Any failure to connect,
 * a timeout or an abort becomes the same `network_error` CliError the API client throws.
 */
export async function fetchText(
  fetch: FetchLike,
  url: string,
  init: RequestInit = {},
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<TextResponse> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  try {
    const response = await fetch(url, { ...init, signal });
    return { ok: response.ok, status: response.status, text: await response.text() };
  } catch (error) {
    throw networkError(
      originOf(url),
      failureReason(error, signal, timeout, timeoutMs),
      'Check your connection and try again.',
    );
  }
}

function originOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
}

function failureReason(error: unknown, signal: AbortSignal, timeout: AbortSignal, timeoutMs: number): string {
  if (timeout.aborted && signal.reason === timeout.reason) {
    return `request timed out after ${timeoutMs / 1000}s`;
  }
  return signal.aborted ? 'request aborted' : (error as Error).message;
}

function networkError(target: string, reason: string, hint: string | undefined): CliError {
  return new CliError(`Could not reach ${target}: ${reason}`, ExitCode.ApiError, 'network_error', hint);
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
