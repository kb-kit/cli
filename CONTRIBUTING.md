# Contributing to the KBKit CLI

Thanks for helping. Issues and pull requests are welcome.

## Setup

```bash
git clone https://github.com/kb-kit/cli.git
cd cli
npm install
npm run build
node dist/bin.js --help
```

Node 22 or newer is required.

## Checks

Every pull request runs these on Node 22 and 26 across Linux, macOS and Windows:

```bash
npm run lint        # Biome
npm run typecheck   # tsc --noEmit
npm test            # vitest, against a local fixture API server
npm run test:e2e    # builds, then runs the real binary
```

`npm run format` fixes formatting.

## Ground rules

- **Every command gets tests.** Tests run the CLI in-process through `test/helpers.ts` (`runCli`) against `test/fixture-server.ts`, a small stateful HTTP server that mimics the KBKit API. Add fixture routes there rather than mocking `fetch`.
- **`--json` is a contract.** Every command prints exactly one JSON document on stdout with `--json`, and nothing else. Human output goes to stdout; progress and hints go to stderr.
- **Exit codes are a contract:** 0 ok, 1 issues found, 2 usage error, 3 authentication, 4 API or network, 5 internal error (a bug). Unexpected non-`CliError` errors exit 5; raw `fetch` failures exit 4. Throw `CliError` with the right code rather than calling `process.exit`.
- **Keep dependencies few.** Runtime dependencies are `commander`, `picocolors`, `yaml` and `marked`. Open an issue before adding another.
- **No telemetry.** The CLI only talks to the KBKit API you point it at, the npm registry (`kbkit upgrade`) and URLs you ask it to check (`kbkit links --external`).
- **Validation rules mirror the server.** When KBKit's sync parser changes (slugs, directives, frontmatter), update `src/lib/validate.ts` and `src/lib/slug.ts` so local results match `kbkit validate --remote`.

## Releasing

Maintainers bump `version` in `package.json`, tag `vX.Y.Z`, move the `v0` tag for the GitHub Action, and publish to npm.
