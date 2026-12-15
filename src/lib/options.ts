import { CliError, ExitCode } from './exit-codes.js';

function invalid(flag: string, value: string, expected: string): CliError {
  return new CliError(
    `Invalid ${flag} "${value}": expected ${expected}.`,
    ExitCode.UsageError,
    'invalid_option',
  );
}

/** A finite number above 0 (timeouts). */
export function positiveNumber(flag: string, value: string): number {
  const parsed = value.trim() === '' ? Number.NaN : Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw invalid(flag, value, 'a number above 0');
  }
  return parsed;
}

/** A whole number of at least 1 (limits, concurrency). */
export function positiveInteger(flag: string, value: string): number {
  const parsed = value.trim() === '' ? Number.NaN : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw invalid(flag, value, 'a whole number of at least 1');
  }
  return parsed;
}
