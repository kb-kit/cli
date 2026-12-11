---
title: File trees
slug: file-trees
icon: lucide:folder-tree
---

A file tree turns a nested list into a folder structure that readers can open and close. Highlight the file you're talking about and add a short comment to any entry.

## Basic file tree

:::tree
- src/
  - handlers/
    - **shipments.ts** # the file we change below
    - webhooks.ts
  - index.ts
- tests/ (collapsed)
  - shipments.test.ts
- package.json
- .env.example # copy to .env and fill in your keys
:::

```markdown
:::tree
- src/
  - handlers/
    - **shipments.ts** # the file we change below
    - webhooks.ts
  - index.ts
- tests/ (collapsed)
  - shipments.test.ts
- package.json
- .env.example # copy to .env and fill in your keys
:::
```

## Writing entries

Each list item is one entry. Indent an item under another to put it in that folder.

| Write | Result |
|---|---|
| `- src/` | A folder. A trailing `/`, or items nested under it, make an entry a folder. |
| `- index.ts` | A file, with an icon tinted by its type. |
| `- **index.ts**` | A highlighted entry, for the file the page is about. |
| `- index.ts # entry point` | A comment next to the entry. |
| `- tests/ (collapsed)` | A folder that starts closed. |
| `- src/ (open)` | A folder that starts open when the whole tree is collapsed. |

## Collapsed trees with a title

Add `collapsed` to close every folder, then mark the ones that should stay open with `(open)`. `title` labels the tree for screen readers and shows above it:

:::tree{title="A Node package" collapsed}
- src/ (open)
  - **index.ts**
  - client.ts
- dist/
  - index.js
- package.json
- README.md
:::

```markdown
:::tree{title="A Node package" collapsed}
- src/ (open)
  - **index.ts**
  - client.ts
- dist/
  - index.js
- package.json
- README.md
:::
```

## Props

| Prop | Default | Description |
|---|---|---|
| `title` | "File tree" | A label above the tree, read out by screen readers. |
| `collapsed` | off | Start with every folder closed. |

> [!NOTE]
> Folders open and close with the keyboard too. In `llms-full.txt` and the markdown export, a file tree becomes a plain text tree.
