/**
 * Stable, documented exit codes. Scripts and CI can branch on these.
 */
export const ExitCode = {
  Ok: 0,
  /** The command ran and found problems (validation errors, broken links, failed deploy). */
  IssuesFound: 1,
  /** Bad usage, missing project, unreadable files: the command could not run. */
  UsageError: 2,
  /** Not logged in, or the token was rejected. */
  AuthRequired: 3,
  /** The API was unreachable or returned an unexpected error. */
  ApiError: 4,
  /** An unexpected internal error: a bug in kbkit. */
  InternalError: 5,
} as const;

export type ExitCodeValue = (typeof ExitCode)[keyof typeof ExitCode];

export class CliError extends Error {
  constructor(
    message: string,
    public readonly exitCode: ExitCodeValue = ExitCode.UsageError,
    public readonly code = 'cli_error',
    public readonly hint?: string,
  ) {
    super(message);
    this.name = 'CliError';
  }
}
