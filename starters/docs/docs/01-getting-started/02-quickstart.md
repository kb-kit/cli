---
title: Quickstart
slug: quickstart
icon: lucide:zap
---

This page takes you from a fresh `kbkit init` to a published knowledge base. You need Node 20 or newer and a KBKit account.

## Preview and publish

:::steps
1. Install the CLI
   Install `kbkit` globally, or run any command once with `npx @kb-kit/cli`.

   ```bash
   npm install -g @kb-kit/cli
   ```

2. Preview locally
   Start the preview server from the folder that holds `kbkit.json`. It reloads every time you save a file.

   ```bash
   kbkit dev
   ```

3. Make a change
   Open `docs/01-getting-started/01-introduction.md`, edit a sentence and save. The preview updates straight away.

4. Validate
   Check frontmatter, components, links, anchors, images and the OpenAPI spec before you push.

   ```bash
   kbkit validate
   ```

5. Connect a knowledge base
   Log in and link this folder to a knowledge base. This writes the `organization` and `knowledgeBase` keys into `kbkit.json`.

   ```bash
   kbkit login
   kbkit link
   ```

6. Publish with git sync
   Push this repository to GitHub or GitLab, then open **Git Sync** in your knowledge base and add it as a source with `docs/` as the directory. Every push to the branch publishes your changes.
:::

## Everyday commands

| Command | What it does |
|---|---|
| `kbkit dev` | Local preview with sidebar, outline and live reload. |
| `kbkit validate` | Frontmatter, components, links, images, slugs, OpenAPI and accessibility checks. Add `--strict` to fail on warnings. |
| `kbkit links` | Broken internal links and anchors. Add `--external` to check outside URLs too. |
| `kbkit mv <from> <to>` | Move or rename a page and rewrite every link that points to it. |
| `kbkit llms` | Preview the `llms.txt` KBKit will generate from these files. |
| `kbkit deploy` | Sync the connected knowledge base now and wait for the result. |

> [!NOTE]
> The GitHub Actions workflow in `.github/workflows/kbkit.yml` runs `kbkit validate` on every pull request, so problems are caught before they reach readers.

Next, read [How KBKit works](/getting-started/how-kbkit-works) or jump to the [component catalogue](/components/overview).
