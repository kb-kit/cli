---
title: Banners, timelines and changelogs
slug: banners-and-updates
icon: lucide:flag
---

These components share news: banners for announcements, timelines for milestones and roadmaps, and changelogs for release notes.

## Banners

:::banner{type="info"}
Version 2 of the SDK is out. Read the [upgrade notes](/components/accordions-and-expandables#expandable) before you update.
:::

:::banner{type="success" icon="lucide:party-popper"}
Your knowledge base is live. Share the link with your team.
:::

:::banner{type="warning" closable="false"}
The `/v1/labels` endpoint stops working on 30 June. Move to `/v2/labels` before then.
:::

:::banner{type="error"}
Git sync failed: the repository can no longer be reached. Reconnect it under **Settings → Source Control**.
:::

```markdown
:::banner{type="info"}
Version 2 of the SDK is out. Read the [upgrade notes](/components/accordions-and-expandables#expandable) before you update.
:::

:::banner{type="success" icon="lucide:party-popper"}
Your knowledge base is live. Share the link with your team.
:::

:::banner{type="warning" closable="false"}
The `/v1/labels` endpoint stops working on 30 June. Move to `/v2/labels` before then.
:::

:::banner{type="error"}
Git sync failed: the repository can no longer be reached. Reconnect it under **Settings → Source Control**.
:::
```

| Prop | Values | Default | Description |
|---|---|---|---|
| `type` | `info`, `success`, `warning`, `error` | `info` | The colour and default icon. |
| `icon` | An [icon](/components/badges-and-icons#icons) name | Depends on `type` | Replaces the default icon. |
| `closable` | `"true"`, `"false"` | `"true"` | Whether readers can dismiss the banner. |

## Timelines

:::timeline
::entry{date="January" title="Private beta"}
Twenty teams moved their docs over and told us what was missing.
::entry{date="March" title="Public launch"}
Git sync, search and the AI assistant became available to everyone.
::entry{date="June" title="API reference"}
OpenAPI specs became interactive references with a **Try it out** console.
::entry{date="Coming soon" title="Translations"}
Publish every page in several languages from one repository.
:::

```markdown
:::timeline
::entry{date="January" title="Private beta"}
Twenty teams moved their docs over and told us what was missing.
::entry{date="March" title="Public launch"}
Git sync, search and the AI assistant became available to everyone.
::entry{date="June" title="API reference"}
OpenAPI specs became interactive references with a **Try it out** console.
::entry{date="Coming soon" title="Translations"}
Publish every page in several languages from one repository.
:::
```

| Element | Prop | Description |
|---|---|---|
| `::entry` | `date` | The label on the marker. Any text works: a date, a quarter or "Coming soon". |
| `::entry` | `title` | The entry's heading. |

## Changelogs

:::changelog{date="2026-11-20" version="2.4.0"}
### Added
- Return labels: create a prepaid return label for any delivered shipment.
- `status` filter on `GET /shipments`.

### Fixed
- Webhook retries no longer send the same event twice after a timeout.

### Deprecated
- `GET /v1/labels`. Use `GET /v2/labels` instead.
:::

```markdown
:::changelog{date="2026-11-20" version="2.4.0"}
### Added
- Return labels: create a prepaid return label for any delivered shipment.
- `status` filter on `GET /shipments`.

### Fixed
- Webhook retries no longer send the same event twice after a timeout.

### Deprecated
- `GET /v1/labels`. Use `GET /v2/labels` instead.
:::
```

| Prop | Description |
|---|---|
| `version` | The version number, shown as a badge. |
| `date` | The release date. |

> [!TIP]
> Group changes under the headings readers expect: Added, Changed, Deprecated, Removed, Fixed and Security. Put the newest release at the top of the page.
