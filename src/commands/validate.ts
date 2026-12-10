import pc from 'picocolors';
import { kbPath } from '../lib/api.js';
import type { Context } from '../lib/context.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';
import { loadProject, requireLinkedProject } from '../lib/project.js';
import { printDiagnostics } from '../lib/report.js';
import { type Diagnostic, type RuleGroup, summarize, validateProject } from '../lib/validate.js';

export interface ValidateOptions {
  root?: string;
  skip?: string;
  remote?: boolean;
  strict?: boolean;
}

const RULE_GROUPS: RuleGroup[] = ['frontmatter', 'components', 'links', 'images', 'openapi', 'a11y'];

interface RemoteResult {
  data: { valid: boolean; errors: Diagnostic[]; warnings: Diagnostic[] };
}

export async function validate(ctx: Context, options: ValidateOptions): Promise<number> {
  const project = loadProject(ctx.cwd, { root: options.root });
  const skip = parseSkip(options.skip);
  let diagnostics = validateProject(project, { skip });
  let source: 'local' | 'local+remote' = 'local';

  if (options.remote) {
    const linked = requireLinkedProject(project);
    const files = [
      ...project.pages.map((page) => ({ path: page.path, content: page.content })),
      ...project.specs.map((spec) => ({ path: spec.path, content: spec.content })),
    ];
    ctx.out.info(`Validating ${files.length} files with the KBKit sync parser…`);
    const remote = await ctx
      .api()
      .post<RemoteResult>(kbPath(linked.organization, linked.knowledgeBase, '/validate'), {
        files,
        assets: project.assets,
      });
    const seen = new Set(diagnostics.map(key));
    for (const diagnostic of [...remote.data.errors, ...remote.data.warnings]) {
      if (!seen.has(key(diagnostic))) {
        diagnostics.push(diagnostic);
        seen.add(key(diagnostic));
      }
    }
    diagnostics = diagnostics.sort((a, b) => a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0));
    source = 'local+remote';
  }

  const summary = summarize(diagnostics);
  const failed = summary.errors > 0 || (options.strict === true && summary.warnings > 0);

  printDiagnostics(ctx.out, diagnostics);
  ctx.out.line();
  const counts = `${project.pages.length} pages · ${summary.errors} errors · ${summary.warnings} warnings`;
  ctx.out.line(failed ? `${pc.red('✖')} ${counts}` : `${pc.green('✔')} ${counts}`);

  ctx.out.result({
    ok: !failed,
    source,
    summary: { pages: project.pages.length, specs: project.specs.length, ...summary },
    diagnostics,
  });
  return failed ? ExitCode.IssuesFound : ExitCode.Ok;
}

function key(diagnostic: Diagnostic): string {
  return `${diagnostic.rule}|${diagnostic.file}|${diagnostic.line ?? ''}`;
}

export function parseSkip(skip: string | undefined): RuleGroup[] {
  if (!skip) {
    return [];
  }
  const groups = skip
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const unknown = groups.filter((group) => !RULE_GROUPS.includes(group as RuleGroup));
  if (unknown.length > 0) {
    throw new CliError(
      `Unknown rule group: ${unknown.join(', ')}. Use: ${RULE_GROUPS.join(', ')}.`,
      ExitCode.UsageError,
      'invalid_option',
    );
  }
  return groups as RuleGroup[];
}
