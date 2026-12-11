---
title: Images and assets
slug: images-and-assets
icon: lucide:image
---

Commit images next to your markdown and reference them with a path relative to the page. On every sync KBKit finds the images your pages use, optimizes them, serves them from its CDN and rewrites the links.

## Where to put images

Keep images in one `images/` folder at the top of `docs/`, with a sub-folder per section once you have more than a handful:

:::tree{title="docs/"}
- 01-getting-started/
  - 01-introduction.md
- 02-writing/
  - **05-images-and-assets.md** # this page
- images/
  - overview.svg
  - dashboard.svg
  - mobile.svg
:::

A folder that holds only images doesn't become a sidebar category.

## Add an image

From this page, `docs/02-writing/05-images-and-assets.md`, the images folder is one level up:

![A dashboard with a sidebar, a chart of weekly page views and a list of recent changes](../images/dashboard.svg)

```markdown
![A dashboard with a sidebar, a chart of weekly page views and a list of recent changes](../images/dashboard.svg)
```

The text in the square brackets is the alt text. Screen readers read it aloud and AI tools use it to understand the image, so describe what the image shows. `kbkit validate` warns about images without alt text and reports images that don't exist.

## Captions and frames

The `::image` component adds a caption and, optionally, browser or phone chrome around a screenshot. The caption is also used as the image's alt text.

::image{src="../images/dashboard.svg" caption="The dashboard after the first sync" frame="browser"}

```markdown
::image{src="../images/dashboard.svg" caption="The dashboard after the first sync" frame="browser"}
```

See [Images and embeds](/components/images-and-embeds) for every option.

## Supported formats

PNG, JPG and JPEG, GIF, WebP, SVG and AVIF. Images may live anywhere in the repository, even outside the synced folder, as long as the relative path from the page is right.

> [!NOTE]
> Absolute URLs such as `https://…` are left as they are and are not optimized. Images that no page uses any more are cleaned up automatically.

## Tips for screenshots

- Crop to the part of the interface you're describing.
- Keep screenshots under about 1600 pixels wide and prefer WebP.
- Use the same browser size and zoom level for every screenshot, so they look consistent.
- Retake screenshots when the interface changes. An outdated screenshot costs more trust than no screenshot.

## Other files

KBKit publishes markdown pages and the images they use, and imports OpenAPI specs (`.yaml`, `.yml` or `.json` files with a top-level `openapi` or `swagger` key) as API references. Other files, such as PDFs or archives, are not published. Link to them where they are hosted instead.
