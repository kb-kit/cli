---
title: Track with webhooks
slug: track-with-webhooks
icon: lucide:bell-ring
badge: New
related_endpoints:
  - createWebhookEndpoint
  - listWebhookEndpoints
  - deleteWebhookEndpoint
  - listShipmentEvents
---

Instead of polling `GET /shipments/{shipment_id}`, register a webhook endpoint and the API sends you an event every time a shipment's status changes.

## How it works

```mermaid
sequenceDiagram
    participant App as Your server
    participant API as {{name}} API
    participant Carrier
    App->>API: POST /shipments
    API-->>App: 201 Created (pending)
    Carrier->>API: Parcel collected
    API->>App: shipment.in_transit
    App-->>API: 200 OK
    Carrier->>API: Parcel delivered
    API->>App: shipment.delivered
    App-->>API: 200 OK
```

## Shipment statuses

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> in_transit: collected
    pending --> cancelled: cancelled
    in_transit --> delivered: delivered
    in_transit --> returned: refused or undeliverable
```

| Status | Event | Meaning |
|---|---|---|
| `pending` | `shipment.created` | The label is bought and the parcel is waiting for collection. |
| `in_transit` | `shipment.in_transit` | The carrier has the parcel. |
| `delivered` | `shipment.delivered` | The parcel was delivered. |
| `returned` | `shipment.returned` | The parcel is on its way back to the sender. |
| `cancelled` | `shipment.cancelled` | The shipment was cancelled before collection. |

## Register an endpoint

:::steps
1. Add a route to your server
   Create an HTTPS route that accepts `POST` requests with a JSON body, such as `https://shop.example.com/webhooks/shipping`.

2. Register it
   Call `POST /webhook-endpoints` with the URL and the events you want.

   ```bash
   curl https://sandbox.api.example.com/v2/webhook-endpoints \
     -H "Authorization: Bearer $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"url": "https://shop.example.com/webhooks/shipping", "events": ["shipment.in_transit", "shipment.delivered"]}'
   ```

3. Store the signing secret
   The response includes a `secret` that starts with `whsec_`. It's shown only once. Store it with your other secrets.
:::

## The event payload

```json
{
  "id": "whevt_9Ks3Lm",
  "type": "shipment.delivered",
  "created_at": "2026-12-11T14:05:22Z",
  "data": {
    "id": "ship_8f2k4d",
    "status": "delivered",
    "tracking_number": "EP123456785GB",
    "metadata": { "order_id": "10482" },
    "delivered_at": "2026-12-11T14:03:10Z"
  }
}
```

:::response-field{name="id" type="string" required}
The event's ID. Use it to ignore an event you've already processed.
:::

:::response-field{name="type" type="string" required}
What happened, such as `shipment.delivered`.
:::

:::response-field{name="created_at" type="string" required}
When the event was created, in ISO 8601.
:::

::::response-field{name="data" type="object" required}
The shipment as it is after the change.

:::expandable{title="Show the fields you'll use most"}
`id`, `status`, `tracking_number`, `metadata` (the key-value pairs you sent when creating the shipment) and `delivered_at`. The object has every field of a shipment.
:::
::::

## Verify the signature

Every request carries an `Acme-Signature` header such as `t=1765540800,v1=3f6c0d…`. `v1` is an HMAC-SHA256 of the timestamp, a dot and the raw request body, keyed with your endpoint's secret. Reject requests whose signature doesn't match, or whose timestamp is more than five minutes old.

:::code-group
```js [Node.js]
import crypto from 'node:crypto';

export function verifySignature(rawBody, header, secret) {
  const parts = Object.fromEntries(header.split(',').map((part) => part.split('=')));
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${parts.t}.${rawBody}`)
    .digest('hex');
  const fresh = Math.abs(Date.now() / 1000 - Number(parts.t)) < 300;
  return fresh && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
}
```
```python [Python]
import hashlib
import hmac
import time

def verify_signature(raw_body: bytes, header: str, secret: str) -> bool:
    parts = dict(part.split("=", 1) for part in header.split(","))
    signed = f"{parts['t']}.".encode() + raw_body
    expected = hmac.new(secret.encode(), signed, hashlib.sha256).hexdigest()
    fresh = abs(time.time() - int(parts["t"])) < 300
    return fresh and hmac.compare_digest(expected, parts["v1"])
```
:::

> [!WARNING] Use the raw body
> Compute the signature over the request body exactly as received. Parsing the JSON and serializing it again changes the bytes, and the signature won't match.

## Respond quickly

Return any `2xx` status within 10 seconds. Do slow work, such as emailing the customer, in a background job. If your endpoint fails or times out, the event is retried with increasing delays for up to three days.

:::toggle{title="Testing webhooks locally"}
Your laptop isn't reachable from the internet, so use a tunnelling tool to get a temporary public HTTPS URL that forwards to your local server, and register that URL with a test key. Delete the endpoint with `DELETE /webhook-endpoints/{endpoint_id}` when you're done.
:::

## Fetch the full history

Webhooks tell you about changes as they happen. To see every scan for a shipment, including the carrier's descriptions and locations, call `GET /shipments/{shipment_id}/events`. It's paginated like every list; see [Pagination](/overview/pagination).
