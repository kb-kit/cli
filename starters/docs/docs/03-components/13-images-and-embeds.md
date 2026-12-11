---
title: Images and embeds
slug: images-and-embeds
icon: lucide:image-play
---

Plain markdown images are often all you need. The `::image` and `::video` components add captions, and browser or phone frames that give screenshots and recordings context.

## Plain images

![A dashboard with a sidebar, a chart of weekly page views and a list of recent changes](../images/dashboard.svg)

```markdown
![A dashboard with a sidebar, a chart of weekly page views and a list of recent changes](../images/dashboard.svg)
```

Paths are relative to the page. See [Images and assets](/writing/images-and-assets) for where to keep image files.

## Images with a caption

::image{src="../images/overview.svg" caption="Markdown on the left, the published page on the right"}

```markdown
::image{src="../images/overview.svg" caption="Markdown on the left, the published page on the right"}
```

The caption is shown under the image and is also used as its alt text, so write it as a description.

## Browser frame

::image{src="../images/dashboard.svg" caption="The analytics dashboard in a browser window" frame="browser"}

```markdown
::image{src="../images/dashboard.svg" caption="The analytics dashboard in a browser window" frame="browser"}
```

## Phone frame

::image{src="../images/mobile.svg" caption="A docs page on a phone, with the outline bar under the header" frame="phone"}

```markdown
::image{src="../images/mobile.svg" caption="A docs page on a phone, with the outline bar under the header" frame="phone"}
```

### Image props

| Prop | Values | Default | Description |
|---|---|---|---|
| `src` | A path or URL | Required | The image. Relative paths start from the page. |
| `caption` | Text | none | Shown under the image and used as its alt text. |
| `frame` | `browser`, `phone`, `none` | `none` | The chrome drawn around the image. |

## Videos

Embed a video from YouTube, Vimeo or Loom with `::video`. Use the platform's embed URL and replace `VIDEO_ID` with your video's ID:

```markdown
::video{src="https://www.youtube.com/embed/VIDEO_ID" frame="browser"}
```

This starter doesn't embed a real video, so you won't see one rendered on this page. Paste the line above into a page with your own video's ID to try it.

### Video props

| Prop | Values | Default | Description |
|---|---|---|---|
| `src` | A YouTube, Vimeo or Loom URL | Required | The video to embed. |
| `frame` | `browser`, `phone`, `none` | `none` | The chrome drawn around the video. |

> [!WARNING]
> For security, only YouTube, Vimeo and Loom are embedded. A URL from any other site is shown as a plain link.

## Which to use

- **Diagrams and illustrations:** a plain image or `::image` without a frame.
- **Web app screenshots:** `frame="browser"`.
- **Mobile screenshots:** `frame="phone"`.
- **Anything that needs explaining:** add a `caption`.
