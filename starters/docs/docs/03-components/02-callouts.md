---
title: Callouts
slug: callouts
icon: lucide:megaphone
---

Callouts pull something the reader shouldn't miss out of the flow of the text. There are six types, each with its own colour and icon.

## Callout types

> [!NOTE]
> Notes add context the reader should know about.

> [!TIP]
> Tips suggest a shortcut or a better way of doing something.

> [!INFO]
> Info looks the same as a note. Use whichever word reads better.

> [!WARNING]
> Warnings flag a common mistake or a surprising behaviour.

> [!CAUTION]
> Caution asks the reader to check something before they go on.

> [!DANGER]
> Danger marks actions that lose data or can't be undone.

```markdown
> [!NOTE]
> Notes add context the reader should know about.

> [!TIP]
> Tips suggest a shortcut or a better way of doing something.

> [!INFO]
> Info looks the same as a note. Use whichever word reads better.

> [!WARNING]
> Warnings flag a common mistake or a surprising behaviour.

> [!CAUTION]
> Caution asks the reader to check something before they go on.

> [!DANGER]
> Danger marks actions that lose data or can't be undone.
```

## Custom titles

Without a title, a callout is headed by its type ("Note", "Tip" and so on). Write a title after the type to replace it:

> [!TIP] Sync faster with smaller commits
> Git sync only re-renders the files that changed, so small, frequent commits publish quickest.

```markdown
> [!TIP] Sync faster with smaller commits
> Git sync only re-renders the files that changed, so small, frequent commits publish quickest.
```

## Block syntax

Every type also works as a block. Use it when the callout holds several paragraphs, lists or code:

:::warning{title="Deleting a project is permanent"}
Deleting a project removes:

- every page and image synced from it
- its search history and analytics

Export anything you want to keep first.
:::

```markdown
:::warning{title="Deleting a project is permanent"}
Deleting a project removes:

- every page and image synced from it
- its search history and analytics

Export anything you want to keep first.
:::
```

Callouts can hold code blocks too:

:::note{title="Check your Node version"}
The CLI needs Node 20 or newer.

```bash
node --version
```
:::

~~~markdown
:::note{title="Check your Node version"}
The CLI needs Node 20 or newer.

```bash
node --version
```
:::
~~~

## Props

| Syntax | Prop | Description |
|---|---|---|
| `> [!TYPE] Title` | `TYPE` | `NOTE`, `TIP`, `INFO`, `WARNING`, `CAUTION` or `DANGER`. Upper or lower case both work. |
| `> [!TYPE] Title` | `Title` | Optional text after the type. |
| `:::type{title="…"}` | `title` | Optional heading for the block form. |

> [!TIP]
> One or two callouts on a page get noticed. A callout in every section gets skipped. If everything is important, nothing is.
