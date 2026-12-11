---
title: Charts
slug: charts
icon: lucide:chart-column
---

Charts draw bar, line, pie and donut charts from data you write in the page. Use the simple `label: value` form for one series, and JSON for several.

## Bar chart

:::chart{type="bar" title="Median delivery time by region (days)"}
Europe: 2.1
North America: 2.8
Asia Pacific: 3.4
South America: 4.6
:::

```markdown
:::chart{type="bar" title="Median delivery time by region (days)"}
Europe: 2.1
North America: 2.8
Asia Pacific: 3.4
South America: 4.6
:::
```

## Line chart with several series

:::chart{type="line" title="Shipments per month"}
{
  "labels": ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "datasets": [
    {"label": "Domestic", "data": [1200, 1350, 1500, 1720, 2100, 2650]},
    {"label": "International", "data": [300, 340, 410, 460, 590, 720]}
  ]
}
:::

```markdown
:::chart{type="line" title="Shipments per month"}
{
  "labels": ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "datasets": [
    {"label": "Domestic", "data": [1200, 1350, 1500, 1720, 2100, 2650]},
    {"label": "International", "data": [300, 340, 410, 460, 590, 720]}
  ]
}
:::
```

## Pie and donut charts

::::columns{cols=2}
::column
:::chart{type="pie" title="Where readers come from"}
Search: 46
Direct: 31
In-app help: 15
Other: 8
:::

::column
:::chart{type="donut" title="Pages by section"}
Getting started: 3
Writing: 7
Components: 16
:::
::::

```markdown
:::chart{type="pie" title="Where readers come from"}
Search: 46
Direct: 31
In-app help: 15
Other: 8
:::

:::chart{type="donut" title="Pages by section"}
Getting started: 3
Writing: 7
Components: 16
:::
```

## Props

| Prop | Values | Default |
|---|---|---|
| `type` | `bar`, `line`, `pie`, `donut` | `bar` |
| `title` | Any text | none |

In the JSON form, each dataset can also set `backgroundColor` and `borderColor`. Other keys are removed.

> [!TIP]
> A chart should make one point. Say that point in the sentence before it, so readers know what to look for.
