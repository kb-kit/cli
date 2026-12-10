import { Command, CommanderError, Option } from 'commander';
import { login, logout, whoami } from './commands/auth.js';
import { completion } from './commands/completion.js';
import { dev } from './commands/dev.js';
import { init, STARTERS } from './commands/init.js';
import { deploy, open, search, status } from './commands/kb.js';
import { links } from './commands/links.js';
import { llms } from './commands/llms.js';
import { MCP_CLIENTS, mcpInstall } from './commands/mcp.js';
import { rename } from './commands/rename.js';
import { doctor, link, upgrade } from './commands/tools.js';
import { validate } from './commands/validate.js';
import { type Context, type ContextOverrides, createContext, packageVersion } from './lib/context.js';
import { ExitCode } from './lib/exit-codes.js';
import { Output } from './lib/output.js';

interface GlobalOptions {
  json?: boolean;
  apiUrl?: string;
  cwd?: string;
  color?: boolean;
}

/**
 * Builds the CLI. `overrides` lets tests inject env, cwd, fetch and streams.
 * Resolves to the process exit code.
 */
export async function run(argv: string[], overrides: ContextOverrides = {}): Promise<number> {
  const program = new Command();
  let exitCode: number = ExitCode.Ok;
  const streams = overrides.streams ?? process;

  const context = (command: Command): Context => {
    const globals = command.optsWithGlobals<GlobalOptions>();
    return createContext(
      Boolean(globals.json),
      { ...overrides, cwd: globals.cwd ? globals.cwd : overrides.cwd },
      globals.apiUrl,
    );
  };

  const action =
    <A extends unknown[]>(handler: (ctx: Context, ...args: A) => Promise<number>) =>
    async (...args: unknown[]): Promise<void> => {
      const command = args.at(-1) as Command;
      const ctx = context(command);
      try {
        exitCode = await handler(ctx, ...(args.slice(0, -1) as A));
      } catch (error) {
        exitCode = ctx.out.error(error);
      }
    };

  program
    .name('kbkit')
    .description('Scaffold, preview, validate and deploy KBKit knowledge bases.')
    .version(packageVersion(), '-v, --version')
    .option('--json', 'machine-readable JSON output (one document on stdout)')
    .option('--api-url <url>', 'API base URL (default: KBKIT_API_URL or https://kbkit.com/api/v1)')
    .option('--cwd <dir>', 'run as if started in <dir>')
    .option('--no-color', 'disable colors')
    .showSuggestionAfterError()
    .configureOutput({
      writeOut: (text) => streams.stdout.write(text),
      writeErr: (text) => streams.stderr.write(text),
    })
    .exitOverride();

  program
    .command('login')
    .description('log in through your browser (device code)')
    .option('--abilities <list>', 'comma-separated scopes to request: read,validate,deploy,analytics')
    .option('--no-browser', 'print the URL instead of opening a browser')
    .action(action((ctx, options: Parameters<typeof login>[1]) => login(ctx, options)));

  program
    .command('logout')
    .description('revoke the stored token and forget it')
    .action(action((ctx) => logout(ctx)));
  program
    .command('whoami')
    .description('show the logged-in user, organization and token')
    .action(action((ctx) => whoami(ctx)));

  program
    .command('init')
    .alias('new')
    .argument('[directory]', 'where to create the project')
    .description('scaffold a knowledge base from a starter kit')
    .addOption(new Option('-s, --starter <name>', 'starter kit').choices(Object.keys(STARTERS)))
    .option('-n, --name <name>', 'knowledge base name')
    .option('--org <organization>', 'organization slug to link')
    .option('--kb <knowledgeBase>', 'knowledge base slug to link')
    .option('-y, --yes', 'accept defaults without prompting')
    .option('-f, --force', 'add files to a non-empty directory (never overwrites)')
    .option('--no-ci', 'skip the GitHub Actions workflow')
    .action(
      action((ctx, directory: string | undefined, options: Parameters<typeof init>[2]) =>
        init(ctx, directory, options),
      ),
    );

  program
    .command('link')
    .description('link this folder to a knowledge base (writes kbkit.json)')
    .option('--org <organization>', 'organization slug')
    .option('--kb <knowledgeBase>', 'knowledge base slug')
    .option('--root <dir>', 'docs root')
    .action(action((ctx, options: Parameters<typeof link>[1]) => link(ctx, options)));

  program
    .command('dev')
    .description('preview locally with live reload')
    .option('-p, --port <port>', 'port', '4321')
    .option('--host <host>', 'host to bind', '127.0.0.1')
    .option('--root <dir>', 'docs root')
    .option('--no-open', 'do not open a browser')
    .option('--offline', 'never call the API; render components as placeholders')
    .action(action((ctx, options: Parameters<typeof dev>[1]) => dev(ctx, options)));

  program
    .command('validate')
    .alias('check')
    .description('check frontmatter, components, links, images, OpenAPI and accessibility')
    .option('--root <dir>', 'docs root')
    .option('--skip <groups>', 'skip rule groups: frontmatter,components,links,images,openapi,a11y')
    .option('--remote', 'also validate with KBKit’s server-side sync parser')
    .option('--strict', 'treat warnings as errors')
    .action(action((ctx, options: Parameters<typeof validate>[1]) => validate(ctx, options)));

  program
    .command('links')
    .description('report broken internal links and anchors')
    .option('--root <dir>', 'docs root')
    .option('--external', 'also check external URLs')
    .option('--concurrency <n>', 'parallel external requests', '8')
    .option('--timeout <ms>', 'per-request timeout', '10000')
    .action(action((ctx, options: Parameters<typeof links>[1]) => links(ctx, options)));

  program
    .command('rename')
    .alias('mv')
    .argument('<from>', 'page file')
    .argument('<to>', 'new path or folder')
    .description('move a page and update every link to it')
    .option('--root <dir>', 'docs root')
    .option('--dry-run', 'show changes without writing')
    .action(
      action((ctx, from: string, to: string, options: Parameters<typeof rename>[3]) =>
        rename(ctx, from, to, options),
      ),
    );

  const linkedOptions = (command: Command): Command =>
    command
      .option('--org <organization>', 'organization (default: kbkit.json)')
      .option('--kb <knowledgeBase>', 'knowledge base (default: kbkit.json)');

  linkedOptions(
    program.command('deploy').description('sync the linked git-backed knowledge base and stream status'),
  )
    .option('--no-wait', 'return as soon as the deployment is queued')
    .option('--timeout <seconds>', 'give up waiting after', '600')
    .action(action((ctx, options: Parameters<typeof deploy>[1]) => deploy(ctx, options)));

  linkedOptions(program.command('status').description('show git sync state and recent deployments'))
    .option('--limit <n>', 'deployments to show', '5')
    .action(action((ctx, options: Parameters<typeof status>[1]) => status(ctx, options)));

  linkedOptions(
    program
      .command('open')
      .argument('[path]', 'page path, e.g. guides/setup')
      .description('open the knowledge base in your browser'),
  )
    .option('--dashboard', 'open the KBKit dashboard instead')
    .action(
      action((ctx, path: string | undefined, options: Parameters<typeof open>[2]) =>
        open(ctx, path, options),
      ),
    );

  linkedOptions(
    program
      .command('search')
      .argument('<query...>', 'search terms')
      .description('search the deployed knowledge base'),
  )
    .option('--limit <n>', 'results', '10')
    .action(
      action((ctx, query: string[], options: Parameters<typeof search>[2]) =>
        search(ctx, query.join(' '), options),
      ),
    );

  program
    .command('llms')
    .description('preview the llms.txt KBKit generates for AI tools')
    .option('--root <dir>', 'docs root')
    .option('--full', 'include page bodies (llms-full.txt)')
    .option('--remote', 'fetch the deployed file instead')
    .option('--base-url <url>', 'prefix page URLs')
    .action(action((ctx, options: Parameters<typeof llms>[1]) => llms(ctx, options)));

  const mcp = program.command('mcp').description('connect AI clients to your knowledge base’s MCP server');
  linkedOptions(mcp.command('install').description('add the KB’s MCP server to an AI client config'))
    .addOption(
      new Option('-c, --client <client>', 'AI client').choices([...MCP_CLIENTS]).makeOptionMandatory(),
    )
    .option('--url <url>', 'MCP server URL (skips the API lookup)')
    .option('--name <name>', 'server name in the config')
    .option('-g, --global', 'write the user-level config instead of the project one')
    .option('--print', 'print the config snippet without writing')
    .action(action((ctx, options: Parameters<typeof mcpInstall>[1]) => mcpInstall(ctx, options)));

  program
    .command('upgrade')
    .description('check npm for a newer version')
    .action(action((ctx) => upgrade(ctx)));
  program
    .command('doctor')
    .description('check Node, API access, login and project setup')
    .action(action((ctx) => doctor(ctx)));
  program
    .command('completion')
    .argument('<shell>', 'bash, zsh or fish')
    .description('print a shell completion script')
    .action(action((ctx, shell: string) => completion(ctx, shell)));

  try {
    await program.parseAsync(argv, { from: 'user' });
  } catch (error) {
    if (error instanceof CommanderError) {
      if (
        error.code === 'commander.helpDisplayed' ||
        error.code === 'commander.version' ||
        error.code === 'commander.help'
      ) {
        return ExitCode.Ok;
      }
      return ExitCode.UsageError;
    }
    return new Output(argv.includes('--json'), streams).error(error);
  }
  return exitCode;
}
