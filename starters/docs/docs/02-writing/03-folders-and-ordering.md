---
title: Folders and ordering
slug: folders-and-ordering
icon: lucide:folder-tree
---

Git sync maps your folder tree straight onto the sidebar. Folders become categories, markdown files become pages, and number prefixes set the order.

## Folders become categories

:::tree{title="docs/"}
- 01-getting-started/ # category "Getting Started", position 1
  - index.md # title and position of the category
  - 01-introduction.md # /getting-started/introduction
  - 02-quickstart.md # /getting-started/quickstart
- 02-guides/ # category "Guides", position 2
  - 01-deploying/ # sub-category "Deploying"
    - 01-docker.md # /deploying/docker
  - 02-backups.md # /guides/backups
- images/ # images only, so no category
  - overview.svg
- README.md # skipped
:::

- **Folder names** become category titles in title case: `getting-started` becomes "Getting Started". An `index.md` can override the title.
- **Sub-folders** become sub-categories, nested under their parent in the sidebar.
- **Files** (`.md` or `.mdx`) become pages. Every file under the synced folder is published, except `README.md`.
- **URLs** use the page's own category and its slug: `/<category>/<slug>`. A page in a sub-category uses the sub-category's slug, as in `/deploying/docker` above. A page at the top level is published at `/<slug>`.

## Number prefixes set the order

Put a number and a dash in front of a folder or file name. The prefix sets the position and is removed from the title and the URL:

| File | Title | Position | URL |
|---|---|---|---|
| `01-getting-started/` | Getting Started | 1 | `/getting-started/…` |
| `01-getting-started/02-quickstart.md` | from frontmatter | 2 | `/getting-started/quickstart` |
| `02-guides/10-faq.md` | from frontmatter | 10 | `/guides/faq` |

> [!TIP] Leave gaps
> Number in tens (`10-`, `20-`, `30-`) if you expect to insert pages later. Then a new page between the first two is simply `15-`.

Frontmatter wins over prefixes: `order` on a page and `position` in a category's `index.md` take precedence. Items with the same position are sorted by title.

## Category index files

An `index.md` inside a folder configures that category. This starter's components folder has:

```yaml
---
title: Components
position: 3
---
```

Keep `index.md` to frontmatter only. With body content, it is also published as a page in the category.

## Renaming and moving pages

Moving or renaming a file moves the page on the next sync, and KBKit redirects the old URL to the new one. Links inside your own docs still need updating; `kbkit mv` moves a file and rewrites every link that points to it:

```bash
kbkit mv docs/02-guides/02-backups.md docs/02-guides/30-backups-and-restores.md
```

## Things to know

- There is no ignore file. Keep drafts outside the synced folder, or on a branch.
- Folders that start with `_` or `.` are not skipped automatically.
- Top-level folders named like language codes (`es`, `fr`, `de`, `ja`, `pt-BR` and so on) are read as translations. Avoid those names for ordinary categories.
- Keep the tree shallow. Two levels, category and page, are the easiest to browse. Split a large knowledge base with [header tabs](/writing/publishing#header-tabs) instead of deep nesting.
