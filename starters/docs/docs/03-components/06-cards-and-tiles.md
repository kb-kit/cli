---
title: Cards and tiles
slug: cards-and-tiles
icon: lucide:layout-dashboard
---

Cards and tiles link readers onward. Cards carry a title, an icon and a sentence; tiles are smaller, for lists of things such as integrations or supported platforms.

## Card groups

:::card-group{cols=2}
::card{title="Quickstart" icon="rocket-launch" href="/getting-started/quickstart"}
Publish your first change in five minutes.
::card{title="Frontmatter" icon="document-text" href="/writing/frontmatter"}
Every key a page can set, with examples.
::card{title="Folders and ordering" icon="folder" href="/writing/folders-and-ordering"}
How folders and file names become the sidebar.
::card{title="Writing great docs" icon="light-bulb" href="/writing/writing-great-docs"}
Habits that make documentation easy to use.
:::

```markdown
:::card-group{cols=2}
::card{title="Quickstart" icon="rocket-launch" href="/getting-started/quickstart"}
Publish your first change in five minutes.
::card{title="Frontmatter" icon="document-text" href="/writing/frontmatter"}
Every key a page can set, with examples.
::card{title="Folders and ordering" icon="folder" href="/writing/folders-and-ordering"}
How folders and file names become the sidebar.
::card{title="Writing great docs" icon="light-bulb" href="/writing/writing-great-docs"}
Habits that make documentation easy to use.
:::
```

Each `::card` line starts a new card, and the text under it is the card's description.

## A single card

:::card{title="Have a question? Browse the FAQ" icon="lifebuoy" href="/components/accordions-and-expandables#accordion-groups"}
Answers to the questions we hear most often.
:::

```markdown
:::card{title="Have a question? Browse the FAQ" icon="lifebuoy" href="/components/accordions-and-expandables#accordion-groups"}
Answers to the questions we hear most often.
:::
```

### Card props

| Element | Prop | Default | Description |
|---|---|---|---|
| `card-group` | `cols` | `3` | The number of columns. |
| `card` | `title` | none | The card's heading. |
| `card` | `icon` | none | An [icon](/components/badges-and-icons#icons) name. |
| `card` | `href` | none | Where the card links to: a page path or a full URL. |

## Tiles

:::tiles{cols=4}
::tile{icon="lucide:git-branch" label="GitHub" description="Sync on every push"}
::tile{icon="lucide:git-merge" label="GitLab" description="Cloud or self-managed"}
::tile{icon="heroicons:server-stack" label="MCP server" description="For AI coding tools"}
::tile{icon="heroicons:document-text" label="llms.txt" description="For language models"}
:::

```markdown
:::tiles{cols=4}
::tile{icon="lucide:git-branch" label="GitHub" description="Sync on every push"}
::tile{icon="lucide:git-merge" label="GitLab" description="Cloud or self-managed"}
::tile{icon="heroicons:server-stack" label="MCP server" description="For AI coding tools"}
::tile{icon="heroicons:document-text" label="llms.txt" description="For language models"}
:::
```

### Linked tiles

Give a tile an `href` and it becomes a link with an arrow:

:::tiles{cols=3}
::tile{icon="feather:terminal" label="CLI" description="Preview and validate locally" href="/getting-started/quickstart"}
::tile{icon="heroicons:book-open" label="Writing guide" description="Write pages readers trust" href="/writing/writing-great-docs"}
::tile{icon="lucide:shapes" label="Components" description="The full catalogue" href="/components/overview"}
:::

```markdown
:::tiles{cols=3}
::tile{icon="feather:terminal" label="CLI" description="Preview and validate locally" href="/getting-started/quickstart"}
::tile{icon="heroicons:book-open" label="Writing guide" description="Write pages readers trust" href="/writing/writing-great-docs"}
::tile{icon="lucide:shapes" label="Components" description="The full catalogue" href="/components/overview"}
:::
```

### Tile props

| Element | Prop | Default | Description |
|---|---|---|---|
| `tiles` | `cols` | `4` | The number of columns. |
| `tile` | `label` | none | The tile's title. |
| `tile` | `description` | none | A short line under the label. |
| `tile` | `icon` | none | An [icon](/components/badges-and-icons#icons) name. |
| `tile` | `image` | none | A path or URL to a small logo (shown at 32 × 32 pixels), instead of an icon. |
| `tile` | `href` | none | Where the tile links to. |
