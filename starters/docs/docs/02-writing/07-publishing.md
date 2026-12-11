---
title: Publishing
slug: publishing
icon: lucide:globe
---

Your repository is the source of truth. Connect it to a knowledge base once and every push publishes. This page covers git sync, header tabs, URL prefixes for several repositories, and the files KBKit generates for AI tools.

## Connect git sync

:::steps
1. Connect your Git provider
   An owner or admin connects GitHub or GitLab once, under **Settings → Source Control** in the KBKit dashboard.

2. Add the repository as a source
   In your knowledge base, open **Git Sync** and click **Add Source**. Pick the repository and the branch.

3. Set the directory
   Enter `docs/` as the **Directory Path**, so only this folder is published. `kbkit.json`, `README.md` and `.github/` stay out of the knowledge base.

4. Push
   The first sync starts straight away. After that, every push to the branch syncs. New files create pages, changed files update them, and deleted files remove them.
:::

To sync without waiting for a push, for example from CI, run:

```bash
kbkit deploy
```

`kbkit status` shows each source, its last sync and recent deployments.

> [!NOTE] Synced pages are read-only in the web editor
> Pages that come from Git can't be edited directly in the dashboard, so the repository stays the source of truth. Teammates can propose changes from the browser on a branch instead.

## Header tabs

Header tabs split a large knowledge base into top-level sections, each with its own sidebar, for example **Docs**, **Guides** and **Changelog**. Every knowledge base starts with one default tab at the root URL; the tab bar appears once you add a second tab.

- Create tabs under **Settings → Tabs**. Each tab has a name, a slug that becomes its URL prefix, and an optional icon and badge.
- A page in the default tab lives at `/<category>/<slug>`. A page in the **Guides** tab lives at `/guides/<category>/<slug>`.
- Synced categories go to the default tab, or to the tab their repository is mapped to. Moving a category to another tab redirects its old URLs.
- Turning on the API Documentation add-on adds an **API Reference** tab automatically.

## Several repositories in one knowledge base

A knowledge base can sync from more than one repository, for example product docs from one and a CLI's docs from another. This needs the **Multi-Source KB** add-on.

When you add the second source, KBKit suggests a new header tab and a **URL prefix** from the repository name:

| Source | Tab | A page's URL |
|---|---|---|
| `acme/docs` (first source) | default | `/getting-started/quickstart` |
| `acme/cli` | CLI | `/cli/getting-started/quickstart` |

Changing a prefix later moves every page from that source and redirects each old URL. A link to a page in a non-default tab includes the tab's prefix, for example `/cli/getting-started/quickstart`.

## Redirects

When a page's slug, category or tab changes, KBKit redirects the old URL to the new one automatically, so links in search results and chat messages keep working. You can see these redirects, and add your own, under **Settings → Redirects**.

## Docs for AI tools

KBKit builds these from the same markdown, with nothing to configure:

:::tiles{cols=3}
::tile{icon="heroicons:document-text" label="llms.txt" description="An index of every page for language models"}
::tile{icon="heroicons:document-duplicate" label="llms-full.txt" description="The index plus the full markdown of every page"}
::tile{icon="heroicons:academic-cap" label="skill.md" description="An Agent Skill telling AI agents when and how to use your docs"}
::tile{icon="heroicons:server-stack" label="MCP server" description="Lets AI tools search and read your docs"}
::tile{icon="heroicons:code-bracket-square" label="Markdown pages" description="Add .md to any page URL to get its markdown"}
::tile{icon="heroicons:chat-bubble-left-right" label="AI assistant" description="Answers readers' questions from your pages"}
:::

- `llms.txt` lists your pages in sidebar order, using the knowledge base's name and description from its settings.
- `skill.md` and `skill.zip` describe your docs as an [Agent Skill](https://agentskills.io/specification), so coding agents know to read them instead of answering from memory.
- `kbkit llms` previews the `llms.txt` KBKit will generate from your local files.
- `kbkit mcp install` adds the knowledge base's MCP server to Claude Code, Cursor, VS Code or Windsurf.

> [!TIP] Write for people and AI tools at once
> Clear headings, alt text on images and pages that make sense on their own help readers and AI tools alike.

> [!NOTE]
> Private knowledge bases don't serve `llms.txt` or `skill.md`. Their readers connect AI tools through the MCP server with their own access token.
