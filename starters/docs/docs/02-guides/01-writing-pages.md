---
title: Writing pages
---

# Writing pages

## Frontmatter

| Key | Purpose |
| --- | --- |
| `title` | Page title and URL slug |
| `slug` | Override the URL slug |
| `order` | Position in the sidebar |
| `icon` | Sidebar icon, e.g. `lucide:book` |
| `badge` | `New`, `Beta`, `Updated`, `Coming Soon` or `Deprecated` |

## Components

:::tabs
::tab{title="npm"}
```bash
npm install -g @kb-kit/cli
```
::tab{title="pnpm"}
```bash
pnpm add -g @kb-kit/cli
```
:::

:::note
Folders become categories and numeric prefixes like `01-` set the order without appearing in URLs.
:::

## Links

Link to pages by URL, for example [Quickstart](/getting-started/quickstart). Don't link to `.md` files: KBKit publishes pages at URLs, not file paths.
