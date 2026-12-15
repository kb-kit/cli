# KBKit CLI

Write, preview, check and ship [KBKit](https://kbkit.com) knowledge bases from your terminal and CI.

```bash
npm install -g @kb-kit/cli
kbkit init my-docs && cd my-docs
kbkit dev
```

Requires Node 22 or newer. The command is `kbkit`.

## Quick start

```bash
kbkit login              # device-code login in your browser; no token pasting
kbkit init docs          # scaffold from a starter (docs, api or minimal)
kbkit link               # point this folder at a knowledge base (writes kbkit.json)
kbkit dev                # local preview with live reload
kbkit validate           # frontmatter, components, links, images, OpenAPI, accessibility
kbkit deploy             # sync the git-backed KB now and stream the result
```

## Starters

`kbkit init` scaffolds a knowledge base you can read to learn KBKit. Every starter passes `kbkit validate --strict` as generated.

| Starter   | What you get                                                                                                                                                                                                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs`    | A guided tour in 26 pages. Getting started explains how KBKit turns a folder into a site. Writing covers markdown, frontmatter, folders and ordering, links and anchors, images, writing great docs and publishing. Components has one page per component group, each showing the rendered result followed by its source. |
| `api`     | API docs for a sample shipping API: an overview (authentication, errors, pagination), guides that link into the reference and use the API field components, a changelog, and an OpenAPI 3.1 spec with auth, cursor pagination, a shared error schema, enums, nested objects, a multipart upload and examples throughout.  |
| `minimal` | Three pages and one category, plus a pointer to the component tour in the `docs` starter.                                                                                                                                                                                                                                 |

Each starter includes a README covering the folder layout, previewing with `kbkit dev`, validating, deploying and connecting git sync.

## Commands

| Command                           | What it does                                                                                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `login` / `logout` / `whoami`     | Browser device-code login. Tokens are stored in the macOS Keychain or Linux Secret Service, otherwise in a `0600` file. `logout` revokes the token server-side.                                                          |
| `init [dir]` (alias `new`)        | Scaffold from a starter: `docs`, `api` (with an OpenAPI spec) or `minimal`. Adds a GitHub Actions workflow unless `--no-ci`. Never overwrites files.                                                                     |
| `link`                            | Write `kbkit.json` linking the folder to an organization and knowledge base.                                                                                                                                             |
| `dev`                             | Local preview with sidebar, table of contents and live reload. See [Preview fidelity](#preview-fidelity).                                                                                                                |
| `validate` (alias `check`)        | Frontmatter, unknown/unclosed `:::` components, broken links and anchors, missing images, duplicate slugs, OpenAPI specs and accessibility. `--remote` also runs KBKit's real sync parser. `--strict` fails on warnings. |
| `links`                           | Broken internal links and anchors. `--external` checks outside URLs with `--concurrency` and `--timeout`.                                                                                                                |
| `rename <from> <to>` (alias `mv`) | Move a page and rewrite every link to it, both URL links and `.md` file links. `--dry-run` shows the diff.                                                                                                               |
| `deploy`                          | Trigger a sync of the linked git-backed knowledge base and stream status until it finishes. `--no-wait` to fire and forget.                                                                                              |
| `status`                          | Git sources, last sync and recent deployments.                                                                                                                                                                           |
| `open [path]`                     | Open the live knowledge base (or `--dashboard`).                                                                                                                                                                         |
| `search <query>`                  | Search the deployed knowledge base.                                                                                                                                                                                      |
| `llms`                            | Preview the `llms.txt` (or `--full`) KBKit will generate, from your local files. `--remote` fetches the live one.                                                                                                        |
| `mcp install`                     | Add the knowledge base's MCP server to Claude Code, Cursor, VS Code or Windsurf, merging into existing config.                                                                                                           |
| `doctor`                          | Check Node, API reachability, login and project setup.                                                                                                                                                                   |
| `upgrade`                         | Check npm for a newer version.                                                                                                                                                                                           |
| `completion <shell>`              | bash, zsh or fish completions, e.g. `kbkit completion zsh > ~/.zfunc/_kbkit`.                                                                                                                                            |

Global options: `--json`, `--api-url <url>`, `--cwd <dir>`, `--no-color`. Run `kbkit <command> --help` for every option.

## Scripting

Every command accepts `--json` and prints exactly one JSON document on stdout. Errors look like `{"ok": false, "error": {"code", "message", "hint"}}`.

| Exit code | Meaning                                                           |
| --------- | ----------------------------------------------------------------- |
| 0         | Success                                                           |
| 1         | Issues found (validation errors, broken links, failed deployment) |
| 2         | Usage error (bad flag, unknown page, missing `kbkit.json`)        |
| 3         | Not logged in, or the token was rejected                          |
| 4         | API or network error                                              |
| 5         | Internal error (a bug in kbkit; please report it)                 |

Environment variables:

| Variable                      | Purpose                                                                |
| ----------------------------- | ---------------------------------------------------------------------- |
| `KBKIT_TOKEN`                 | A personal access token; wins over stored credentials. Use this in CI. |
| `KBKIT_API_URL`               | API base URL (default `https://kbkit.com/api/v1`).                     |
| `KBKIT_CONFIG_DIR`            | Where settings and the fallback credential file live.                  |
| `KBKIT_CREDENTIAL_STORE=file` | Skip the OS keychain.                                                  |
| `NO_COLOR`                    | Disable colors.                                                        |

Create tokens under **Settings → API tokens** in KBKit. Tokens belong to one organization and carry scopes: `read`, `validate`, `deploy`, `analytics`.

## GitHub Action

```yaml
- uses: actions/checkout@v4
- uses: kb-kit/cli@v0
  with:
    command: validate
    args: --strict
```

Deploy on merge to `main`:

```yaml
- uses: kb-kit/cli@v0
  with:
    command: deploy
    token: ${{ secrets.KBKIT_TOKEN }}
```

Inputs: `command`, `args`, `working-directory`, `token`, `api-url`, `version`. Output: `exit-code`.

## Preview fidelity

`kbkit dev` is honest about what it shows:

- **Logged in and linked:** pages are rendered by KBKit's own markdown pipeline through the API, so components, callouts and code blocks match production. Your theme, header and navigation chrome are approximated locally.
- **Offline (`--offline`, or no login):** pages are rendered locally. Standard markdown is exact; KBKit components appear as labelled placeholders so you can still see structure. A banner says which mode you're in.

Either way, the sidebar order, URLs and heading anchors are computed with the same rules KBKit uses on sync.

## Highlights

- **`--json` output** on every command, and documented exit codes for scripting and CI.
- **No telemetry.**
- **Login** with a browser device code; tokens are stored in the OS keychain.
- **Validation** of frontmatter, components, links, anchors, images, OpenAPI specs and accessibility, plus KBKit's server-side parser with `--remote`.
- **Link-safe renames** that update URL and `.md` links.
- **External link checking** with concurrency and timeouts.
- **Official GitHub Action.**
- **MCP install** for Claude Code, Cursor, VS Code and Windsurf.
- **`llms.txt` preview.**
- **Deploy from the CLI** with live status.
- **Preview runtime shipped in the package**, so there's nothing extra to download on first run.

## Privacy

The CLI sends no telemetry. It only contacts the KBKit API you point it at, the npm registry (for `kbkit upgrade`), and URLs you ask it to check (`kbkit links --external`).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). MIT licensed.
