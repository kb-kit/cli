# {{name}}

The source of the **{{name}}** knowledge base, published with [KBKit](https://kbkit.com). Every page is a markdown file in `docs/`. Push to the connected branch and the knowledge base updates.

## Folder layout

```text
.
├── kbkit.json                   # which knowledge base this folder belongs to (no secrets)
├── README.md                    # this file, never published
├── .github/workflows/kbkit.yml  # runs `kbkit validate` on every pull request
└── docs/                        # everything under here is published
    ├── 01-getting-started/      # a folder is a sidebar category
    │   ├── index.md             # the category's title and position (frontmatter only)
    │   └── 01-introduction.md   # a page, published at /getting-started/introduction
    ├── api/
    │   └── openapi.yaml         # an OpenAPI spec becomes the API reference (api starter)
    └── images/                  # images used by the pages
```

- **Folders** become sidebar categories. **Markdown files** become pages.
- **Number prefixes** such as `01-` set the order and are removed from titles and URLs.
- **`index.md`** in a folder sets the category's `title` and `position`. Keep it to frontmatter only.
- **Page URLs** are `/<category>/<slug>`. Set `slug` in each page's frontmatter so URLs don't change when you reword a title.
- **Links** between pages use those URLs, like `[Quickstart](/getting-started/quickstart)`, never `.md` file paths.
- **Images** are referenced relative to the page, like `![The dashboard](../images/dashboard.svg)`.
- **`README.md`** files are never published, anywhere in the tree.

## Preview

Install the CLI (Node 20 or newer), then start the preview from this folder:

```bash
npm install -g @kb-kit/cli
kbkit dev
```

It opens at http://127.0.0.1:4321 and reloads when you save. The sidebar, URLs and heading anchors follow the same rules as KBKit. Log in and link the folder (below) to render pages with KBKit's own markdown pipeline, so components look exactly as they will when published.

## Validate

```bash
kbkit validate
```

This checks frontmatter, components, internal links and anchors, images, duplicate URLs, OpenAPI specs and accessibility, entirely offline. Add `--strict` to fail on warnings too. `kbkit links --external` also checks links to other sites.

The workflow in `.github/workflows/kbkit.yml` runs the same check on every pull request.

## Connect and publish

1. **Log in and link this folder** to a knowledge base. This adds `organization` and `knowledgeBase` to `kbkit.json`:

   ```bash
   kbkit login
   kbkit link
   ```

2. **Push this repository** to GitHub or GitLab.

3. **Connect git sync.** In the KBKit dashboard, open the knowledge base, go to **Git Sync** and click **Add Source**. Pick this repository and branch, and set the **Directory Path** to `docs/`. The first sync starts straight away.

4. **Push to publish.** Every push to that branch syncs. To sync immediately, for example from CI, run:

   ```bash
   kbkit deploy
   ```

`kbkit status` shows the last sync and recent deployments, and `kbkit open` opens the published knowledge base.

## Useful commands

| Command | What it does |
|---|---|
| `kbkit dev` | Preview with live reload. |
| `kbkit validate` | Check everything before you push. |
| `kbkit mv <from> <to>` | Move or rename a page and update every link to it. |
| `kbkit llms` | Preview the `llms.txt` KBKit generates for AI tools. |
| `kbkit deploy` | Sync the knowledge base now and wait for the result. |
| `kbkit mcp install` | Add the knowledge base's MCP server to your AI coding tool. |

Run `kbkit --help` for everything else.
