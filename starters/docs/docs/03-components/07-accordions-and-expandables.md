---
title: Accordions and expandables
slug: accordions-and-expandables
icon: lucide:chevrons-down-up
---

Four components hide detail until the reader asks for it. They keep long pages scannable, but never hide something every reader needs.

| Component | Looks like | Best for |
|---|---|---|
| `accordion` | A bordered panel | FAQs and troubleshooting |
| `accordion-group` | Several accordions joined together | A list of related questions |
| `toggle` | A borderless line with a chevron | Optional detail inside a longer page |
| `expandable` | A native disclosure line, works without JavaScript | Nested detail, such as an API field's child attributes |

## Accordion

:::accordion{title="Which files does git sync publish?"}
Every `.md` and `.mdx` file in the synced folder except `README.md`, the images those pages use, and OpenAPI specs.
:::

```markdown
:::accordion{title="Which files does git sync publish?"}
Every `.md` and `.mdx` file in the synced folder except `README.md`, the images those pages use, and OpenAPI specs.
:::
```

## Accordion groups

Wrap related accordions in an `accordion-group`. The group uses four colons, so its closing `::::` is easy to tell apart from the accordions' `:::`:

::::accordion-group
:::accordion{title="Why doesn't my page appear in the sidebar?"}
Check that the file is inside the folder your git source syncs, that it isn't called `README.md`, and that the last sync succeeded. Run `kbkit status` to see the last sync.
:::
:::accordion{title="Why is my image missing?"}
Image paths are relative to the page. From `docs/02-writing/05-images-and-assets.md`, an image in `docs/images/` is `../images/name.svg`. `kbkit validate` reports images it can't find.
:::
:::accordion{title="How do I change a page's URL without breaking links?"}
Change its `slug` and push. KBKit redirects the old URL to the new one. Run `kbkit mv` to update links inside your own docs.
:::
::::

```markdown
::::accordion-group
:::accordion{title="Why doesn't my page appear in the sidebar?"}
Check that the file is inside the folder your git source syncs, that it isn't called `README.md`, and that the last sync succeeded.
:::
:::accordion{title="Why is my image missing?"}
Image paths are relative to the page. `kbkit validate` reports images it can't find.
:::
::::
```

## Toggle

:::toggle{title="Show the environment variables the CLI reads"}
| Variable | Purpose |
|---|---|
| `KBKIT_TOKEN` | An API token, used instead of `kbkit login` in CI. |
| `NO_COLOR` | Turns off coloured output. |
:::

```markdown
:::toggle{title="Show the environment variables the CLI reads"}
| Variable | Purpose |
|---|---|
| `KBKIT_TOKEN` | An API token, used instead of `kbkit login` in CI. |
| `NO_COLOR` | Turns off coloured output. |
:::
```

## Expandable

:::expandable{title="Show the full kbkit.json"}
```json
{
  "$schema": "https://kbkit.com/schemas/kbkit.json",
  "name": "Acme Docs",
  "root": "docs",
  "organization": "acme",
  "knowledgeBase": "docs"
}
```
:::

~~~markdown
:::expandable{title="Show the full kbkit.json"}
```json
{
  "$schema": "https://kbkit.com/schemas/kbkit.json",
  "name": "Acme Docs",
  "root": "docs",
  "organization": "acme",
  "knowledgeBase": "docs"
}
```
:::
~~~

Add `open` to start expanded:

:::expandable{title="Why is kbkit.json safe to commit?" open}
It holds only the docs folder and which knowledge base the folder belongs to. Your login token is kept in your system's keychain or a file only you can read, never in the project.
:::

```markdown
:::expandable{title="Why is kbkit.json safe to commit?" open}
It holds only the docs folder and which knowledge base the folder belongs to.
:::
```

Expandables nest anywhere, for example inside a callout:

::::note{title="Upgrading the Acme SDK to version 2"}
Most projects upgrade without changes.

:::expandable{title="What changed in version 2?"}
`client.shipments.list()` now returns a page object with `data` and `next_cursor`, instead of a plain array.
:::
::::

```markdown
::::note{title="Upgrading the Acme SDK to version 2"}
Most projects upgrade without changes.

:::expandable{title="What changed in version 2?"}
`client.shipments.list()` now returns a page object with `data` and `next_cursor`, instead of a plain array.
:::
::::
```

## Props

| Component | Prop | Default | Description |
|---|---|---|---|
| `accordion` | `title` | "Details" | The clickable heading. |
| `accordion-group` | none | | Groups accordions. |
| `toggle` | `title` | "Details" | The clickable heading. |
| `expandable` | `title` | "Show details" | The clickable line. |
| `expandable` | `open` | off | Start expanded. |
