---
title: Components
slug: components
order: 1
icon: lucide:layout-grid
---

# Components

KBKit adds components to plain markdown: callouts, tabs, steps, cards, diagrams, API fields and more. Here are three of them.

> [!TIP]
> This is a callout. Start a quote with `[!NOTE]`, `[!TIP]`, `[!WARNING]` or `[!DANGER]`.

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

:::steps
1. Write a page
   Add a `.md` file under `docs/`.

2. Check it
   Run `kbkit validate`.

3. Publish it
   Push to the branch your knowledge base syncs.
:::

## See every component

The `docs` starter has a page for every component, each showing the rendered result and the markdown to copy. Scaffold it into a separate folder and browse it with `kbkit dev`:

```bash
kbkit init components-tour --starter docs
cd components-tour
kbkit dev
```

Its **Components** section covers callouts, tabs, code groups, steps, cards and tiles, accordions and expandables, columns and bento grids, diagrams, file trees, API fields, badges, tooltips and icons, images and embeds, banners, timelines and changelogs, charts, and AI prompts.
