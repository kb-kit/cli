import type { Context } from '../lib/context.js';
import { CliError, ExitCode } from '../lib/exit-codes.js';

export const COMMANDS = [
  'login',
  'logout',
  'whoami',
  'init',
  'new',
  'link',
  'dev',
  'validate',
  'check',
  'links',
  'rename',
  'mv',
  'deploy',
  'status',
  'open',
  'search',
  'llms',
  'mcp',
  'upgrade',
  'doctor',
  'completion',
  'help',
];
const GLOBAL_FLAGS = ['--json', '--api-url', '--cwd', '--no-color', '--help', '--version'];

export function completionScript(shell: string): string {
  const words = COMMANDS.join(' ');
  const flags = GLOBAL_FLAGS.join(' ');
  switch (shell) {
    case 'bash':
      return `# kbkit bash completion. Add to ~/.bashrc:  eval "$(kbkit completion bash)"
_kbkit() {
  local cur="\${COMP_WORDS[COMP_CWORD]}"
  if [ "$COMP_CWORD" -eq 1 ]; then
    COMPREPLY=( $(compgen -W "${words}" -- "$cur") )
  elif [ "\${COMP_WORDS[1]}" = "mcp" ] && [ "$COMP_CWORD" -eq 2 ]; then
    COMPREPLY=( $(compgen -W "install" -- "$cur") )
  else
    COMPREPLY=( $(compgen -W "${flags}" -- "$cur") $(compgen -f -- "$cur") )
  fi
}
complete -o default -F _kbkit kbkit
`;
    case 'zsh':
      return `#compdef kbkit
# kbkit zsh completion. Add to ~/.zshrc:  eval "$(kbkit completion zsh)"
_kbkit() {
  if (( CURRENT == 2 )); then
    compadd -- ${words}
  elif [[ \${words[2]} == mcp && CURRENT == 3 ]]; then
    compadd -- install
  else
    compadd -- ${flags}
    _files
  fi
}
compdef _kbkit kbkit
`;
    case 'fish':
      return `# kbkit fish completion. Save to ~/.config/fish/completions/kbkit.fish
complete -c kbkit -f -n "__fish_use_subcommand" -a "${words}"
complete -c kbkit -f -n "__fish_seen_subcommand_from mcp" -a "install"
${GLOBAL_FLAGS.map((flag) => `complete -c kbkit -l ${flag.replace(/^--/, '')}`).join('\n')}
`;
    default:
      throw new CliError(
        `Unsupported shell "${shell}". Use bash, zsh or fish.`,
        ExitCode.UsageError,
        'invalid_option',
      );
  }
}

export async function completion(ctx: Context, shell: string): Promise<number> {
  ctx.streams.stdout.write(completionScript(shell));
  return ExitCode.Ok;
}
