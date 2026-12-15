import pc from 'picocolors';
import { CliError, ExitCode } from './exit-codes.js';

export interface OutputStreams {
  stdout: { write(chunk: string): unknown };
  stderr: { write(chunk: string): unknown };
}

/**
 * Every command writes through an Output so `--json` works everywhere:
 * in JSON mode exactly one JSON document goes to stdout, and nothing else does.
 */
export class Output {
  constructor(
    public readonly json: boolean,
    private readonly streams: OutputStreams = process,
  ) {}

  /** Human line to stdout (suppressed in JSON mode). */
  line(text = ''): void {
    if (!this.json) {
      this.streams.stdout.write(`${text}\n`);
    }
  }

  /** Progress / diagnostics to stderr (suppressed in JSON mode so CI logs stay parseable). */
  info(text: string): void {
    if (!this.json) {
      this.streams.stderr.write(`${pc.dim(text)}\n`);
    }
  }

  success(text: string): void {
    this.line(`${pc.green('✔')} ${text}`);
  }

  warn(text: string): void {
    if (!this.json) {
      this.streams.stderr.write(`${pc.yellow('!')} ${text}\n`);
    }
  }

  /** The command's machine-readable result. Printed only in JSON mode. */
  result(data: unknown): void {
    if (this.json) {
      this.streams.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
    }
  }

  error(error: unknown): number {
    const normalized = normalizeError(error);
    if (this.json) {
      this.streams.stdout.write(
        `${JSON.stringify({ ok: false, error: { code: normalized.code, message: normalized.message, hint: normalized.hint } }, null, 2)}\n`,
      );
    } else {
      this.streams.stderr.write(`${pc.red('✖')} ${normalized.message}\n`);
      if (normalized.hint) {
        this.streams.stderr.write(`  ${pc.dim(normalized.hint)}\n`);
      }
    }
    return normalized.exitCode;
  }
}

function normalizeError(error: unknown): CliError {
  if (error instanceof CliError) {
    return error;
  }
  if (isNetworkFailure(error)) {
    return new CliError(
      `Network request failed: ${networkReason(error)}`,
      ExitCode.ApiError,
      'network_error',
      'Check your connection, or the API URL with `kbkit doctor`.',
    );
  }
  const hint = 'This is a bug in kbkit. Please report it at https://github.com/kb-kit/cli/issues.';
  if (error instanceof Error) {
    return new CliError(error.message, ExitCode.InternalError, 'unexpected_error', hint);
  }
  return new CliError(String(error), ExitCode.InternalError, 'unexpected_error', hint);
}

/** A `fetch()` rejection that no command wrapped: undici's "fetch failed", or an abort or timeout. */
function isNetworkFailure(error: unknown): error is Error {
  if (!(error instanceof Error)) {
    return false;
  }
  if (error.name === 'AbortError' || error.name === 'TimeoutError') {
    return true;
  }
  return error instanceof TypeError && error.message === 'fetch failed';
}

function networkReason(error: Error): string {
  if (error.name === 'TimeoutError') {
    return 'request timed out';
  }
  if (error.name === 'AbortError') {
    return 'request aborted';
  }
  const cause = (error as Error & { cause?: { code?: unknown; message?: unknown } }).cause;
  if (typeof cause?.code === 'string') {
    return cause.code;
  }
  return typeof cause?.message === 'string' ? cause.message : error.message;
}
