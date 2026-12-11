---
title: Pagination
slug: pagination
icon: lucide:list
related_endpoints:
  - listShipments
  - listShipmentEvents
  - listWebhookEndpoints
---

Endpoints that return lists, such as `GET /shipments`, return one page at a time. Pages are linked by a cursor, so results stay consistent even when new shipments are created while you page through.

## Request parameters

:::param-field{name="limit" type="integer" location="query" default=20}
How many results to return, from `1` to `100`.
:::

:::param-field{name="cursor" type="string" location="query"}
The `next_cursor` from the previous page. Leave it out to get the first page.
:::

## Response fields

:::response-field{name="data" type="array" required}
The results on this page, newest first.
:::

:::response-field{name="next_cursor" type="string | null" required}
The cursor for the next page, or `null` on the last page.
:::

```json
{
  "data": [
    { "id": "ship_8f2k4d", "status": "in_transit" },
    { "id": "ship_7c1j3b", "status": "delivered" }
  ],
  "next_cursor": "eyJpZCI6InNoaXBfN2MxajNiIn0"
}
```

## Fetch every page

Keep requesting with the last `next_cursor` until it's `null`:

:::code-group
```js [JavaScript]
async function* allShipments() {
  let cursor = null;
  do {
    const url = new URL('https://sandbox.api.example.com/v2/shipments');
    url.searchParams.set('limit', '100');
    if (cursor) url.searchParams.set('cursor', cursor);

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${process.env.API_KEY}` },
    });
    const page = await response.json();
    yield* page.data;
    cursor = page.next_cursor;
  } while (cursor);
}

for await (const shipment of allShipments()) {
  console.log(shipment.id, shipment.status);
}
```
```python [Python]
def all_shipments():
    cursor = None
    while True:
        params = {"limit": 100}
        if cursor:
            params["cursor"] = cursor
        page = requests.get(
            "https://sandbox.api.example.com/v2/shipments",
            params=params,
            headers={"Authorization": f"Bearer {os.environ['API_KEY']}"},
        ).json()
        yield from page["data"]
        cursor = page["next_cursor"]
        if cursor is None:
            break

for shipment in all_shipments():
    print(shipment["id"], shipment["status"])
```
:::

> [!TIP]
> Treat cursors as opaque strings. Don't build or change them yourself; their format may change.

## Filters

Filters such as `status` and `created_after` on `GET /shipments` apply to every page. Send the same filters with each request; a cursor is only valid with the filters it was created with.
