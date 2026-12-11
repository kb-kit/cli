---
title: Links and anchors
slug: links-and-anchors
icon: lucide:link
---

Link to other pages by the URL KBKit publishes them at, not by their file path. `kbkit validate` checks every internal link and every `#anchor` before you push.

## Link to another page

Use the page's path inside the knowledge base: `/<category>/<slug>`.

- [Quickstart](/getting-started/quickstart)
- [Frontmatter](/writing/frontmatter)
- [The tabs component](/components/tabs)

```markdown
- [Quickstart](/getting-started/quickstart)
- [Frontmatter](/writing/frontmatter)
```

> [!WARNING] Don't link to markdown files
> A link such as `../02-writing/02-frontmatter.md` is not rewritten when the page is published, so it breaks. `kbkit validate` reports it as an error and tells you the URL to use instead.

## Link to a heading

Every heading gets an anchor made from its text: lowercase, spaces become dashes, punctuation is dropped. `## Link to a heading` becomes `#link-to-a-heading`.

| Link | Goes to |
|---|---|
| `[See below](#external-links)` | A heading on this page |
| `[Category keys](/writing/frontmatter#category-keys)` | A heading on another page |

Try them: jump to [external links](#external-links) on this page, or to [category keys](/writing/frontmatter#category-keys) on the frontmatter page.

When two headings on a page have the same text, the second gets `-1` added, the third `-2`, and so on.

> [!TIP]
> Hover over any heading in the preview and click the `#` next to it to copy its link.

## External links

Write the full URL. External links open as usual and are never rewritten.

```markdown
Read the [CommonMark spec](https://spec.commonmark.org) for the details.
```

`kbkit links --external` also checks that outside URLs still respond.

## Write descriptive link text

Readers scanning a page, and screen readers listing its links, see only the link text. Say where the link goes.

:::columns{cols=2}
::column
**Do**

- Read the [Quickstart](/getting-started/quickstart) first.
- See [how files become pages](/getting-started/how-kbkit-works#how-files-become-pages).

::column
**Avoid**

- To get started, click here.
- More information is available on this page.
:::

`kbkit validate` warns about links whose text is only "click here", "here", "this", "link", "read more" or "more".

## Keeping links working

- **Set a `slug`** on every page, so rewording a title doesn't change its URL.
- **Move pages with `kbkit mv`**, which rewrites every link that points to the page.
- **Rely on automatic redirects** for links from outside your docs: when a page's slug or category changes, KBKit redirects the old URL to the new one.
