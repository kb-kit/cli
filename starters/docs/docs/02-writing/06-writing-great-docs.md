---
title: Writing great docs
slug: writing-great-docs
icon: lucide:sparkles
---

Good documentation answers the reader's question quickly and correctly, then gets out of the way. These habits help, whatever your product is.

## Know who is reading

Before you write a page, finish this sentence: *"A reader opens this page because they want to…"*. If you can't, the page probably isn't needed yet. If you finish it with two different goals, write two pages.

Most pages fall into one of four kinds. Keep them apart, because readers arrive with different needs:

| Kind | The reader wants to… | Example |
|---|---|---|
| Tutorial | learn by doing, start to finish | "Build your first integration" |
| How-to guide | get a specific task done | "Rotate an API key" |
| Reference | look up a fact | "Webhook event types" |
| Explanation | understand why something works the way it does | "How sync handles conflicts" |

## Lead with the answer

Put the most important sentence first. Readers decide within a few seconds whether a page is the right one.

:::columns{cols=2}
::column
**Do**

> To rotate an API key, create a new key, deploy it, then revoke the old one. Both keys work during the switch, so there is no downtime.

::column
**Avoid**

> API keys are an important part of security. In this article, we will discuss the various considerations involved in rotating them.
:::

## Write for scanning

- **Use descriptive headings.** "Rotate a key without downtime" beats "Overview".
- **Keep paragraphs short:** three or four sentences at most.
- **Use lists for sequences and options**, and [steps](/components/steps) for instructions that must be followed in order.
- **Use tables for comparisons.** If you're writing "X does this, while Y does that", try a table.
- **Bold the interface words** readers have to find on screen: click **Save**.

## Be precise and plain

- Use the words your product uses on screen, exactly.
- Prefer short, common words: "use", not "utilize"; "about", not "approximately".
- Write in the second person and the active voice: "You can export the report", not "The report can be exported".
- Avoid "simply", "just" and "easy". They don't help, and they discourage readers who are stuck.
- Spell out what happens next: "The page reloads and shows the new key."

## Show, then explain

A good example is worth a paragraph of description. Give readers code they can copy and run unchanged:

- Use realistic values, like `ship_8f2k4d` rather than `foo`.
- Show the command **and** the output, so readers know what success looks like.
- Use a [code group](/components/code-groups) when the same example exists in several languages.
- Keep examples complete: include the imports and the setup.

## Use components with intent

Components make pages easier to read when they carry meaning, and harder when they are decoration.

| Reach for | When |
|---|---|
| A [callout](/components/callouts) | Something the reader would regret missing. Use one or two per page, not one per paragraph. |
| [Tabs](/components/tabs) | The same content for different platforms or setups. |
| [Steps](/components/steps) | Instructions that must be followed in order. |
| [Accordions](/components/accordions-and-expandables) | FAQs and optional detail. Never hide anything the reader needs. |
| A [diagram](/components/diagrams) | Flows, sequences and relationships that are hard to follow in prose. |

## Make pages findable

- **Titles say what the page does:** "Export data to CSV", not "Exports".
- **Link generously** to related pages, with [descriptive link text](/writing/links-and-anchors#write-descriptive-link-text).
- **Answer the question in the words readers search for.** KBKit's search and AI assistant both work better when the page uses the reader's vocabulary.
- **Check the analytics.** Searches with no results show exactly which pages are missing.

## Keep it accurate

Wrong documentation is worse than missing documentation. Make accuracy part of the workflow:

:::steps
1. Review docs with the change
   Update the docs in the same pull request as the product change, so the reviewer sees both.

2. Validate on every pull request
   The workflow in `.github/workflows/kbkit.yml` runs `kbkit validate`, which catches broken links, missing images and invalid components.

3. Re-read the busiest pages
   Every quarter, re-read your ten most visited pages and fix anything that has drifted.
:::

## A checklist before you publish

- [ ] The first sentence answers the reader's question.
- [ ] Headings describe their sections and don't skip levels.
- [ ] Every code example has been run as written.
- [ ] Every image has alt text that describes it.
- [ ] Links use descriptive text and `kbkit validate` passes.
- [ ] The page has a `slug`, so its URL won't change if you reword the title.
