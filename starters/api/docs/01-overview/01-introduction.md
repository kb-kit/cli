---
title: Introduction
slug: introduction
icon: lucide:rocket
related_endpoints:
  - listShipments
  - createShipment
---

The **{{name}} API** lets you create shipments, buy labels, track parcels and get notified when they move. It's a REST API that speaks JSON over HTTPS.

> [!NOTE] This is an example API
> `kbkit init --starter api` created these pages and `docs/api/openapi.yaml` so you can see how KBKit documents an API. Replace the spec and these pages with your own.

## Where to start

:::card-group{cols=2}
::card{title="Authentication" icon="key" href="/overview/authentication"}
Create a key and make your first request.
::card{title="Create a shipment" icon="truck" href="/guides/create-a-shipment"}
Quote rates, buy a label and download it.
::card{title="Track with webhooks" icon="bell-alert" href="/guides/track-with-webhooks"}
Get told the moment a parcel moves.
::card{title="API reference" icon="code-bracket" href="/_api"}
Every endpoint, with a console to try it out.
:::

## Base URLs

| Environment | Base URL | Keys |
|---|---|---|
| Production | `https://api.example.com/v2` | `sk_live_…` |
| Sandbox | `https://sandbox.api.example.com/v2` | `sk_test_…` |

The sandbox behaves like production but never buys real labels or contacts carriers. Use it while you build.

## Your first request

:::code-group
```bash [cURL]
curl https://sandbox.api.example.com/v2/shipments?limit=3 \
  -H "Authorization: Bearer $API_KEY"
```
```js [JavaScript]
const response = await fetch('https://sandbox.api.example.com/v2/shipments?limit=3', {
  headers: { Authorization: `Bearer ${process.env.API_KEY}` },
});
console.log(await response.json());
```
```python [Python]
import os
import requests

response = requests.get(
    "https://sandbox.api.example.com/v2/shipments",
    params={"limit": 3},
    headers={"Authorization": f"Bearer {os.environ['API_KEY']}"},
)
print(response.json())
```
:::

A new sandbox account has no shipments yet, so the response is an empty page:

```json
{
  "data": [],
  "next_cursor": null
}
```

## Conventions

- **IDs** have a prefix that tells you the type: `ship_` for shipments, `doc_` for documents, `we_` for webhook endpoints.
- **Times** are ISO 8601 strings in UTC, such as `2026-12-10T09:14:03Z`.
- **Money** is an object with an `amount` in the smallest currency unit and a `currency`: `{"amount": 695, "currency": "GBP"}` is £6.95.
- **Lists** are paginated with cursors. See [Pagination](/overview/pagination).
- **Errors** share one shape. See [Errors](/overview/errors).

## How this site is built

The pages in the sidebar are markdown files in `docs/`. The [API reference](/_api) is generated from `docs/api/openapi.yaml` when the API Documentation add-on is on. Each endpoint page lists the guides that mention it in their `related_endpoints` frontmatter, like this page does.
