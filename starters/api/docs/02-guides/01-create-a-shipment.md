---
title: Create a shipment
slug: create-a-shipment
icon: lucide:package
related_endpoints:
  - getRates
  - createShipment
  - getShipment
  - cancelShipment
---

This guide quotes rates for a parcel, creates a shipment with the cheapest one and downloads the label. Use a test key (`sk_test_…`) and the sandbox URL while you follow along.

## Before you start

- A test API key. See [Authentication](/overview/authentication).
- The parcel's weight in grams and its dimensions in centimetres.

## Steps

:::steps
1. Quote rates
   Send the addresses and the parcel to `POST /rates`. Every carrier that can take the parcel returns a price and an estimate, cheapest first.

   ```bash
   curl https://sandbox.api.example.com/v2/rates \
     -H "Authorization: Bearer $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "from": {"name": "Acme Warehouse", "line1": "Unit 4, Harbour Trading Estate", "city": "Bristol", "postal_code": "BS1 6AA", "country": "GB"},
       "to": {"name": "Ada Lovelace", "line1": "12 Example Street", "city": "London", "postal_code": "N1 7AB", "country": "GB"},
       "parcel": {"weight_grams": 1200, "length_cm": 30, "width_cm": 20, "height_cm": 10}
     }'
   ```

2. Create the shipment
   Send the same details to `POST /shipments` with the `service` you picked. This buys the label.

   ```bash
   curl https://sandbox.api.example.com/v2/shipments \
     -H "Authorization: Bearer $API_KEY" \
     -H "Content-Type: application/json" \
     -H "Idempotency-Key: 5f0c7d3e-2b1a-4c8e-9d6f-1a2b3c4d5e6f" \
     -d '{
       "service": "standard",
       "from": {"name": "Acme Warehouse", "line1": "Unit 4, Harbour Trading Estate", "city": "Bristol", "postal_code": "BS1 6AA", "country": "GB"},
       "to": {"name": "Ada Lovelace", "line1": "12 Example Street", "city": "London", "postal_code": "N1 7AB", "country": "GB", "email": "ada@example.com"},
       "parcel": {"weight_grams": 1200, "length_cm": 30, "width_cm": 20, "height_cm": 10},
       "reference": "order-10482"
     }'
   ```

3. Download the label
   The response's `label_url` points to a PDF. Download it and print it, or send it to your warehouse system. The link expires after 24 hours; retrieve the shipment with `GET /shipments/{shipment_id}` for a fresh one.
:::

## The request body

:::param-field{name="service" type="string" location="body" required}
The delivery speed: `economy`, `standard` or `express`.
:::

::::param-field{name="from" type="object" location="body" required}
The sender's address.

:::expandable{title="Show address fields"}
`name`, `line1`, `city`, `postal_code` and `country` are required. `company`, `line2`, `state`, `phone` and `email` are optional. `country` is a two-letter code such as `GB`.
:::
::::

:::param-field{name="to" type="object" location="body" required}
The recipient's address, with the same fields as `from`. Add `email` to send the recipient delivery notifications.
:::

::::param-field{name="parcel" type="object" location="body" required}
The parcel's size and weight.

:::expandable{title="Show parcel fields"}
`weight_grams` (1 to 30000), `length_cm`, `width_cm` and `height_cm`, all required.
:::
::::

:::param-field{name="customs" type="object" location="body"}
Required when the parcel crosses a customs border. See [Upload customs documents](/guides/upload-customs-documents).
:::

:::param-field{name="reference" type="string" location="body"}
Your own reference, such as an order number. Printed on the label, up to 50 characters.
:::

:::param-field{name="metadata" type="object" location="body"}
Up to 20 string key-value pairs for your own use. They're sent back in [webhooks](/guides/track-with-webhooks).
:::

## The response

```json
{
  "id": "ship_8f2k4d",
  "object": "shipment",
  "status": "pending",
  "service": "standard",
  "carrier": "Example Post",
  "tracking_number": "EP123456785GB",
  "tracking_url": "https://track.example.com/EP123456785GB",
  "rate": { "amount": 695, "currency": "GBP" },
  "label_url": "https://files.example.com/labels/ship_8f2k4d.pdf",
  "latest_event": null,
  "reference": "order-10482",
  "created_at": "2026-12-10T09:14:03Z",
  "delivered_at": null
}
```

:::response-field{name="status" type="string" required}
`pending` until the carrier collects the parcel. See [Track with webhooks](/guides/track-with-webhooks) for the other statuses.
:::

:::response-field{name="label_url" type="string" required}
A link to the label PDF, valid for 24 hours.
:::

:::response-field{name="rate" type="object" required}
What the label cost, as `amount` in the smallest currency unit and `currency`.
:::

## Retry safely

A network error can leave you unsure whether a shipment was created. Send an `Idempotency-Key` header with a value that's unique to the order, such as a UUID you store with it. If you retry with the same key, the API returns the original shipment instead of buying a second label.

:::param-field{name="Idempotency-Key" type="string" location="header"}
A unique value of up to 255 characters. Keys are remembered for 24 hours.
:::

## Cancel a shipment

Until the carrier collects the parcel, you can cancel the shipment and get the label refunded:

```bash
curl -X POST https://sandbox.api.example.com/v2/shipments/ship_8f2k4d/cancel \
  -H "Authorization: Bearer $API_KEY"
```

Once a shipment is `in_transit`, cancelling returns a `409` with the code `shipment_not_cancellable`.

## Next steps

- [Track the shipment with webhooks](/guides/track-with-webhooks) instead of polling.
- Try every endpoint from the [API reference](/_api).
