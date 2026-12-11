---
title: Markdown basics
slug: markdown-basics
icon: lucide:file-text
---

KBKit renders CommonMark with GitHub Flavored Markdown: tables, task lists, strikethrough and autolinks all work. On top of that come KBKit's [components](/components/overview). The same markdown works in your repository and in KBKit's web editor.

## Headings

Start each page's sections at `##`. The page title comes from the frontmatter, so you don't need a `#` heading.

```markdown
## A section
### A sub-section
```

Every heading gets a permalink anchor, and the two highest levels a page uses appear in the numbered **On this page** outline. Don't skip levels: going from `##` straight to `####` confuses screen readers, and `kbkit validate` warns about it.

## Text

You can write **bold**, *italic*, ~~strikethrough~~ and `inline code`, and URLs such as https://kbkit.com become links on their own.

```markdown
You can write **bold**, *italic*, ~~strikethrough~~ and `inline code`.
```

## Lists

- Unordered lists use `-`.
- Keep each item short.
  - Indent two spaces to nest.

1. Ordered lists use `1.`, `2.`, `3.`
2. Use them when order matters.

- [x] Task lists use `- [x]`
- [ ] and `- [ ]`

```markdown
- Unordered lists use `-`.
  - Indent two spaces to nest.

1. Ordered lists use `1.`, `2.`, `3.`

- [x] Task lists use `- [x]`
- [ ] and `- [ ]`
```

## Tables

| Plan | Seats | Support |
|---|:---:|---:|
| Starter | 3 | Email |
| Team | 25 | Chat |
| Business | Unlimited | Phone |

```markdown
| Plan | Seats | Support |
|---|:---:|---:|
| Starter | 3 | Email |
| Team | 25 | Chat |
```

The colons in the second row align a column to the left, centre or right.

## Code blocks

Fence code with three backticks and a language. Readers get syntax highlighting, a language label and a **Copy** button.

```ts
export function greet(name: string): string {
  return `Hello, ${name}!`;
}
```

### Line numbers and highlighted lines

Write options after the language, separated by spaces:

| Option | Effect |
|---|---|
| `showLineNumbers` | Show line numbers on this block. |
| `showLineNumbers=40` | Start numbering at 40, handy for an excerpt of a longer file. |
| `noLineNumbers` | Hide line numbers, even when the theme turns them on everywhere. |
| `{2,4-5}` | Highlight lines 2, 4 and 5, counted from the first line of the block. |

```python showLineNumbers=40 {3}
def sync(source):
    files = source.changed_files()
    pages = [render(f) for f in files]
    publish(pages)
```

~~~markdown
```python showLineNumbers=40 {3}
def sync(source):
    files = source.changed_files()
    pages = [render(f) for f in files]
    publish(pages)
```
~~~

> [!TIP] Copying stays clean
> Line numbers are never part of the copied code, and `llms.txt` and the markdown export contain your code exactly as written.

## Quotes and callouts

A plain blockquote stays a quote:

> Documentation is a product. Treat it like one.

Start the quote with a type such as `[!NOTE]` and it becomes a callout:

> [!NOTE]
> Callouts come in six types. See [Callouts](/components/callouts).

```markdown
> Documentation is a product. Treat it like one.

> [!NOTE]
> Callouts come in six types.
```

## Dividers

Three dashes on their own line draw a divider. Leave a blank line above them, otherwise the line above becomes a heading.

---

Use dividers sparingly: a new `##` section usually reads better.
