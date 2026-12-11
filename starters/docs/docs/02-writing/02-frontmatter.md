---
title: Frontmatter
slug: frontmatter
order: 2
icon: lucide:braces
badge: Updated
---

Frontmatter is the YAML block between two `---` lines at the very top of a markdown file. KBKit reads it when it syncs your repository. This page's own frontmatter is:

```yaml
---
title: Frontmatter
slug: frontmatter
order: 2
icon: lucide:braces
badge: Updated
---
```

Look at the sidebar: the **Updated** pill and the braces icon next to this page come from those two lines.

## Page keys

| Key | Type | Default | What it does |
|---|---|---|---|
| `title` | string | The first `#` heading, then the file name | The page heading and its sidebar label. |
| `slug` | string | Generated from the title | The last part of the URL: `/<category>/<slug>`. |
| `order` | integer | The file name's number prefix, then `0` | Position inside the category. Lower numbers come first. |
| `icon` | string | none | Icon in the sidebar and before the title. |
| `badge` | string | none | Sidebar pill: `New`, `Beta`, `Updated`, `Coming Soon` or `Deprecated`. |
| `related_endpoints` | list | none | `operationId`s of API endpoints that should list this page under **Related Guides**. |

### title and slug

Set `slug` explicitly on every page. Then you can reword a title without changing the page's URL and breaking links to it.

```yaml
---
title: Rotating API keys safely
slug: rotating-api-keys
---
```

Slugs are lowercase words joined by dashes. `kbkit validate` warns when a slug would be changed on sync, for example `My Page` becoming `my-page`.

### order

`order` beats the number prefix in the file name. Most of the time the prefix is enough; see [Folders and ordering](/writing/folders-and-ordering).

### icon

Icons come from three sets. Without a prefix, Heroicons is used:

| Value | Set |
|---|---|
| `folder` or `heroicons:folder` | [Heroicons](https://heroicons.com) |
| `lucide:terminal` | [Lucide](https://lucide.dev/icons) |
| `feather:code` | [Feather](https://feathericons.com) |

Unknown names are ignored. See [Badges, tooltips and icons](/components/badges-and-icons).

### badge

| Value | Use it for |
|---|---|
| `New` | A page or feature added recently. |
| `Beta` | Something that may still change. |
| `Updated` | A page with significant recent changes. |
| `Coming Soon` | A placeholder for an upcoming feature. |
| `Deprecated` | Something readers should stop using. |

Any other value is an error in `kbkit validate`.

### related_endpoints

If the knowledge base has an API reference, link a guide to the endpoints it explains. Each endpoint page then lists the guide under **Related Guides**.

```yaml
---
title: Paginating results
slug: paginating-results
related_endpoints:
  - listShipments
  - listEvents
---
```

## Category keys

A folder's `index.md` holds only frontmatter and configures the category:

```yaml
---
title: Writing content
position: 2
---
```

| Key | What it does |
|---|---|
| `title` | The category label in the sidebar. |
| `position` | The category's place among its siblings. |

> [!WARNING] Keep index.md to frontmatter
> If an `index.md` has body content, KBKit also publishes it as a page inside the category.

## Keys KBKit does not use

Other keys, such as `description`, `hidden`, `redirects` or `position` on a page, are kept with the page but have no effect.

- **To hide a page**, keep the file outside the synced folder or on another branch.
- **To redirect an old URL**, do nothing: when a page's slug or category changes, KBKit adds a redirect from the old URL automatically. You can add your own under **Settings → Redirects** in the dashboard.
- **To order pages**, use `order`, not `position`.

> [!NOTE]
> Values are YAML, so quote a title that contains a colon: `title: "Webhooks: retries and timeouts"`. `kbkit validate` reports invalid YAML with its line number.
