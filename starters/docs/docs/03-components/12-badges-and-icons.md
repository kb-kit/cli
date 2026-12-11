---
title: Badges, tooltips and icons
slug: badges-and-icons
icon: lucide:tag
---

Badges label things inline, tooltips explain a term without sending the reader away, and icons appear in cards, tiles, bento boxes, banners and the sidebar.

## Badges

The `/shipments` endpoint is ::badge{text="Stable" color="blue"}, the `/returns` endpoint is ::badge{text="Beta" color="amber"} and the `/v1/labels` endpoint is ::badge{text="Deprecated" color="red" variant="bold"}.

```markdown
The `/shipments` endpoint is ::badge{text="Stable" color="blue"}, the `/returns` endpoint is ::badge{text="Beta" color="amber"} and the `/v1/labels` endpoint is ::badge{text="Deprecated" color="red" variant="bold"}.
```

Badges work in tables too:

| Feature | Plan |
|---|---|
| Custom domains | ::badge{text="Team" color="green"} |
| Single sign-on | ::badge{text="Business" color="purple"} |
| Audit log | ::badge{text="Business" color="purple"} |
| Public API | ::badge{text="All plans" color="gray"} |

```markdown
| Feature | Plan |
|---|---|
| Custom domains | ::badge{text="Team" color="green"} |
| Single sign-on | ::badge{text="Business" color="purple"} |
```

| Prop | Values | Default |
|---|---|---|
| `text` | Any short text | Required |
| `color` | `green`, `blue`, `amber`, `red`, `gray`, `purple` | `gray` |
| `variant` | `normal`, `bold` | `normal` |

> [!NOTE]
> These inline badges are separate from the `badge` key in [frontmatter](/writing/frontmatter#badge), which puts a pill next to a page in the sidebar.

## Tooltips

Every shipment gets an ::tooltip{text="idempotency key" content="A unique value you send with a request so that retrying it never creates a duplicate."} so that retries are safe. Rates are quoted per ::tooltip{text="DIM weight" content="Dimensional weight: length × width × height divided by the carrier's divisor." trigger="click"}, which you can click to see.

```markdown
Every shipment gets an ::tooltip{text="idempotency key" content="A unique value you send with a request so that retrying it never creates a duplicate."} so that retries are safe.

Rates are quoted per ::tooltip{text="DIM weight" content="Dimensional weight: length × width × height divided by the carrier's divisor." trigger="click"}.
```

| Prop | Values | Default |
|---|---|---|
| `text` | The underlined text | Required |
| `content` | The explanation in the popover | Required |
| `trigger` | `hover`, `click` | `hover` |

> [!TIP]
> Keep tooltips to one sentence. A term that needs a paragraph deserves a glossary page you can link to.

## Icons

KBKit includes three icon sets, with thousands of icons between them. Write the set, a colon and the icon's name. Without a set, Heroicons is used.

:::tiles{cols=3}
::tile{icon="heroicons:bolt" label="heroicons:bolt" description="Heroicons, the default set" href="https://heroicons.com"}
::tile{icon="lucide:terminal" label="lucide:terminal" description="Lucide" href="https://lucide.dev/icons"}
::tile{icon="feather:feather" label="feather:feather" description="Feather" href="https://feathericons.com"}
:::

```markdown
:::tiles{cols=3}
::tile{icon="heroicons:bolt" label="heroicons:bolt" description="Heroicons, the default set" href="https://heroicons.com"}
::tile{icon="lucide:terminal" label="lucide:terminal" description="Lucide" href="https://lucide.dev/icons"}
::tile{icon="feather:feather" label="feather:feather" description="Feather" href="https://feathericons.com"}
:::
```

Find an icon on the set's website and use its name as it appears there. The same names work everywhere an icon is accepted:

| Where | Example |
|---|---|
| Page frontmatter | `icon: lucide:rocket` |
| Cards | `::card{title="Quickstart" icon="rocket-launch" href="/getting-started/quickstart"}` |
| Tiles and bento boxes | `icon="heroicons:server-stack"` |
| Banners | `icon="lucide:party-popper"` |
| Header tabs | Set in **Settings → Tabs** in the dashboard |
