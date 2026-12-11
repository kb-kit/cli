---
title: Component catalogue
slug: overview
icon: lucide:layout-grid
---

KBKit components turn plain markdown into tabs, steps, cards, diagrams and more. Each page in this section shows a component rendered, followed by the markdown that produced it, ready to copy.

## Every component

:::card-group{cols=3}
::card{title="Callouts" icon="megaphone" href="/components/callouts"}
Note, tip, info, warning, caution and danger boxes.
::card{title="Tabs" icon="rectangle-stack" href="/components/tabs"}
Switchable panels for platforms and alternatives.
::card{title="Code groups" icon="code-bracket" href="/components/code-groups"}
One example in several languages.
::card{title="Steps" icon="list-bullet" href="/components/steps"}
Numbered instructions with a connecting line.
::card{title="Cards and tiles" icon="square-3-stack-3d" href="/components/cards-and-tiles"}
Linked cards, card groups and compact tiles.
::card{title="Accordions and expandables" icon="chevron-down" href="/components/accordions-and-expandables"}
Accordions, accordion groups, toggles and expandables.
::card{title="Columns and bento" icon="view-columns" href="/components/columns-and-bento"}
Side-by-side layouts and feature grids.
::card{title="Diagrams" icon="share" href="/components/diagrams"}
Mermaid flowcharts, sequences and more.
::card{title="File trees" icon="folder-open" href="/components/file-trees"}
A project's layout from a nested list.
::card{title="API fields" icon="variable" href="/components/api-fields"}
Request parameters and response fields.
::card{title="Badges, tooltips and icons" icon="tag" href="/components/badges-and-icons"}
Inline labels, definitions and three icon sets.
::card{title="Images and embeds" icon="photo" href="/components/images-and-embeds"}
Captions, browser and phone frames, and videos.
::card{title="Banners, timelines and changelogs" icon="flag" href="/components/banners-and-updates"}
Announcements, milestones and release notes.
::card{title="Charts" icon="chart-bar" href="/components/charts"}
Bar, line, pie and donut charts from simple data.
::card{title="AI prompts" icon="sparkles" href="/components/ai-prompts"}
A prompt and its answer, with buttons to try it.
:::

## Three ways to write a component

### Callout blockquotes

Only callouts use this form. It's the same syntax GitHub uses, so the file also reads well on GitHub.

```markdown
> [!NOTE] Optional title
> Your content here.
```

### Block components

Most components are blocks. They open with three colons and the component name, take props in curly braces, and close with three colons on their own line:

```markdown
:::banner{type="info"}
Content inside the component.
:::
```

Components with several parts split them with **child separators**: a line starting with two colons, such as `::tab{title="…"}`, `::card{…}` or `::column`.

```markdown
:::tabs
::tab{title="macOS"}
Content for macOS.
::tab{title="Windows"}
Content for Windows.
:::
```

### Inline components

Badges, tooltips, images and videos sit inside a paragraph and start with two colons:

```markdown
This endpoint is ::badge{text="Beta" color="amber"} and may change.
```

## Props

Props go inside the curly braces as `key="value"` pairs, separated by spaces.

| Form | Example | Value |
|---|---|---|
| Quoted text | `title="Getting started"` | The text, which may contain spaces |
| Number | `cols=3` | The number 3 |
| Flag | `required` | On |

## Nesting components

Components can go inside other components. When you nest blocks, give the **outer** block more colons than the inner one, so it's clear which closing line belongs to which block:

::::accordion-group
:::accordion{title="Can I put a callout inside a tab?"}
Yes. Any markdown, and almost any component, works inside tabs, steps, columns, accordions and callouts.
:::
:::accordion{title="How deep can I nest?"}
As deep as you like, but two levels is usually the limit of what reads well.
:::
::::

```markdown
::::accordion-group
:::accordion{title="Can I put a callout inside a tab?"}
Yes. Any markdown, and almost any component, works inside tabs.
:::
:::accordion{title="How deep can I nest?"}
As deep as you like.
:::
::::
```

> [!TIP] Let the validator check your blocks
> `kbkit validate` reports unknown components, blocks that are never closed and stray `:::` lines, with their line numbers.

## In the web editor

Type `/` in KBKit's web editor to insert a component without typing its syntax.
