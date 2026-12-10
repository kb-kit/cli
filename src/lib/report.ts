import pc from 'picocolors';
import type { Output } from './output.js';
import type { Diagnostic } from './validate.js';

/** Human-readable diagnostics grouped by file, eslint-style. */
export function printDiagnostics(out: Output, diagnostics: Diagnostic[]): void {
  let currentFile = '';
  for (const diagnostic of diagnostics) {
    if (diagnostic.file !== currentFile) {
      currentFile = diagnostic.file;
      out.line();
      out.line(pc.underline(diagnostic.file));
    }
    const location = diagnostic.line ? `${diagnostic.line}`.padStart(4) : '   -';
    const severity = diagnostic.severity === 'error' ? pc.red('error  ') : pc.yellow('warning');
    out.line(`  ${pc.dim(location)}  ${severity}  ${diagnostic.message}  ${pc.dim(diagnostic.rule)}`);
  }
}
