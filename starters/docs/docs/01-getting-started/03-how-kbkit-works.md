---
title: How KBKit works
slug: how-kbkit-works
icon: lucide:workflow
---

A KBKit knowledge base is a folder of markdown files. You write pages in your editor, keep them in Git, and KBKit turns every push into a published site with search, an AI assistant, an MCP server, `llms.txt` and an Agent Skill.

## From a push to a live page

```mermaid
flowchart LR
    Write[Write markdown] --> Validate[kbkit validate]
    Validate --> Push[Push to GitHub or GitLab]
    Push --> Sync[KBKit git sync]
    Sync --> Pages[Pages and sidebar]
    Sync --> Api[API reference]
    Pages --> Readers[Readers, search and AI tools]
    Api --> Readers
```

1. **You write** pages as `.md` files with a little YAML frontmatter at the top.
2. **You check** them locally with `kbkit dev` and `kbkit validate`.
3. **You push.** Git sync reads the folder you connected, renders every page with KBKit's markdown pipeline, uploads the images they use and imports any OpenAPI spec it finds.
4. **Readers** get the published pages, full-text search and the AI assistant. AI tools get `llms.txt`, `skill.md` and the MCP server, all built from the same files.

## This project's layout

:::tree{title="Files created by kbkit init"}
- kbkit.json # which knowledge base this folder belongs to
- README.md # for people browsing the repository, never published
- .github/
  - workflows/
    - kbkit.yml # runs kbkit validate on pull requests
- docs/ # the folder git sync publishes
  - 01-getting-started/
    - index.md # category title and position
    - 01-introduction.md
    - 02-quickstart.md
    - **03-how-kbkit-works.md** # this page
  - 02-writing/
  - 03-components/
  - images/
    - overview.svg
:::

The source of the tree above is a plain nested list:

```markdown
:::tree{title="Files created by kbkit init"}
- kbkit.json # which knowledge base this folder belongs to
- docs/ # the folder git sync publishes
  - 01-getting-started/
    - index.md # category title and position
    - **03-how-kbkit-works.md** # this page
  - images/
    - overview.svg
:::
```

## How files become pages

| On disk | In the knowledge base |
|---|---|
| A folder such as `01-getting-started/` | A sidebar category called "Getting Started", in position 1 |
| `index.md` with only frontmatter | The category's title and position |
| A file such as `02-quickstart.md` | A page in position 2, at `/getting-started/quickstart` |
| `README.md` | Skipped |
| Images next to your pages | Optimized and served from KBKit's CDN |
| `openapi.yaml` or `openapi.json` | An interactive API reference (with the API Documentation add-on) |

Read [Folders and ordering](/writing/folders-and-ordering) for the details, and [Frontmatter](/writing/frontmatter) for every key a page can set.

## Previewing offline and online

`kbkit dev` always uses the same sidebar order, URLs and heading anchors as git sync. When you're logged in and the folder is linked, it also renders each page with KBKit's own markdown pipeline, so components look exactly as they will in production. Offline, standard markdown is exact and components appear as labelled boxes.
