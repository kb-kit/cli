---
title: Introduction
slug: introduction
icon: lucide:rocket
badge: New
---

Welcome to **{{name}}**. This knowledge base was created with `kbkit init` and is published with [KBKit](https://kbkit.com). Every page in it is a working example: read the rendered page in `kbkit dev`, then open the markdown file next to it to see how it was written.

![A markdown file in an editor on the left and the published KBKit page on the right](../images/overview.svg)

## What's in this starter

:::card-group{cols=3}
::card{title="Quickstart" icon="rocket-launch" href="/getting-started/quickstart"}
Preview, validate and publish your first change.
::card{title="How KBKit works" icon="arrow-path" href="/getting-started/how-kbkit-works"}
From a folder of markdown to a live knowledge base.
::card{title="Writing content" icon="pencil-square" href="/writing/markdown-basics"}
Markdown, frontmatter, folders, links and images.
::card{title="Components" icon="squares-2x2" href="/components/overview"}
Every KBKit component, rendered, with the markdown to copy.
::card{title="Writing great docs" icon="light-bulb" href="/writing/writing-great-docs"}
Habits that make documentation easy to read and to trust.
::card{title="Publishing" icon="globe-alt" href="/writing/publishing"}
Git sync, header tabs, URL prefixes, llms.txt and skill.md.
:::

## How to use it

1. Run `kbkit dev` in this folder and open the preview.
2. Click through the sidebar. Each section is a folder under `docs/`, and each page is one `.md` file.
3. When you see something you want, copy its markdown from the code block under it.
4. Delete the pages you don't need. Run `kbkit validate` to check that nothing links to them any more.

> [!TIP] Keep the components section while you write
> The [component catalogue](/components/overview) is a handy reference while you build your own pages. Delete the `03-components` folder when you no longer need it.
