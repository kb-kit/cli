---
title: Columns and bento
slug: columns-and-bento
icon: lucide:columns-3
---

Columns put content side by side. Bento grids arrange feature boxes of different widths, with icons, links and hover effects. Both stack into a single column on phones.

## Columns

:::columns{cols=2}
::column
**Before**

Every team kept its own wiki. Answers were spread across four tools and nobody knew which page was current.

::column
**After**

One knowledge base, synced from the repositories the teams already use. Every page has an owner and a review date.
:::

```markdown
:::columns{cols=2}
::column
**Before**

Every team kept its own wiki. Answers were spread across four tools and nobody knew which page was current.

::column
**After**

One knowledge base, synced from the repositories the teams already use. Every page has an owner and a review date.
:::
```

Each `::column` line starts a new column. Columns can hold lists, code and other components:

:::columns{cols=3}
::column
**Starter**
- 3 seats
- 1 project
- Email support

::column
**Team**
- 25 seats
- 10 projects
- Chat support

::column
**Business**
- Unlimited seats
- Unlimited projects
- Phone support
:::

```markdown
:::columns{cols=3}
::column
**Starter**
- 3 seats
- 1 project
- Email support

::column
**Team**
- 25 seats
- 10 projects
- Chat support

::column
**Business**
- Unlimited seats
- Unlimited projects
- Phone support
:::
```

| Prop | Default | Description |
|---|---|---|
| `cols` | `2` | The number of columns, from 1 to 4. |

## Bento grids

:::bento{cols=3}
::box{span=2 icon="heroicons:rocket-launch" animation="spotlight"}

### Publish on every push

Connect a repository once. Every push to your branch updates the knowledge base within seconds.

::box{icon="heroicons:magnifying-glass"}

### Instant search

Typo-tolerant search across every page.

::box{icon="heroicons:chat-bubble-left-right" animation="float"}

### AI assistant

Answers questions from your pages, with sources.

::box{span=2 icon="heroicons:code-bracket" href="/components/api-fields" animation="glow"}

### API reference

Import an OpenAPI spec and get an interactive reference with code samples.
:::

```markdown
:::bento{cols=3}
::box{span=2 icon="heroicons:rocket-launch" animation="spotlight"}

### Publish on every push

Connect a repository once. Every push to your branch updates the knowledge base within seconds.

::box{icon="heroicons:magnifying-glass"}

### Instant search

Typo-tolerant search across every page.

::box{icon="heroicons:chat-bubble-left-right" animation="float"}

### AI assistant

Answers questions from your pages, with sources.

::box{span=2 icon="heroicons:code-bracket" href="/components/api-fields" animation="glow"}

### API reference

Import an OpenAPI spec and get an interactive reference with code samples.
:::
```

### Box props

| Element | Prop | Default | Description |
|---|---|---|---|
| `bento` | `cols` | `3` | The number of grid columns. |
| `box` | `span` | `1` | How many columns the box spans. |
| `box` | `icon` | none | An [icon](/components/badges-and-icons#icons) name. |
| `box` | `href` | none | Makes the whole box a link, with an arrow. |
| `box` | `animation` | `none` | Hover effect: `spotlight`, `glow`, `shimmer`, `float` or `none`. |
| `box` | `image` | none | An image URL, placed by `imageAlign`. |
| `box` | `imageAlign` | `top` | `top`, `bottom`, `left`, `right` or `background`. |
| `box` | `textMode` | automatic | `light` or `dark` text, for boxes with a background image. |

> [!TIP]
> Make the first box span two columns to give the grid a clear starting point, and keep each box to a heading and one or two sentences.
