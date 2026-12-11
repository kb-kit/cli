---
title: Upload customs documents
slug: upload-customs-documents
icon: lucide:file-up
related_endpoints:
  - createShipment
  - uploadShipmentDocument
---

Parcels that cross a customs border need a description of their contents, and some carriers also want documents such as a commercial invoice. This guide adds both to a shipment.

## Add customs details

Include a `customs` object when you create the shipment:

```json
{
  "service": "express",
  "to": { "name": "Grace Hopper", "line1": "200 Example Avenue", "city": "Arlington", "state": "VA", "postal_code": "22201", "country": "US", "phone": "+1 555 0100" },
  "customs": {
    "contents": "merchandise",
    "items": [
      {
        "description": "Cotton T-shirt",
        "quantity": 2,
        "value": { "amount": 2500, "currency": "GBP" },
        "hs_code": "610910",
        "origin_country": "PT"
      }
    ]
  }
}
```

The `from` and `parcel` fields are the same as for any shipment; see [Create a shipment](/guides/create-a-shipment#the-request-body).

:::param-field{name="customs.contents" type="string" location="body" required}
What the parcel contains: `merchandise`, `gift`, `documents`, `sample` or `return`.
:::

::::param-field{name="customs.items" type="object[]" location="body" required}
One entry per kind of item in the parcel.

:::expandable{title="Show item fields"}
| Field | Type | Required | Description |
|---|---|---|---|
| `description` | string | yes | What the item is, in plain words. "Cotton T-shirt", not "Apparel". |
| `quantity` | integer | yes | How many of this item. |
| `value` | object | yes | The value of one item, as `amount` and `currency`. |
| `hs_code` | string | no | The Harmonized System code, which speeds up clearance. |
| `origin_country` | string | yes | Where the item was made, as a two-letter code. |
:::
::::

> [!TIP]
> International deliveries often need the recipient's phone number. Add `phone` to the `to` address to avoid delays at customs.

## Upload a document

Send the file as `multipart/form-data` to `POST /shipments/{shipment_id}/documents`:

:::code-group
```bash [cURL]
curl https://sandbox.api.example.com/v2/shipments/ship_8f2k4d/documents \
  -H "Authorization: Bearer $API_KEY" \
  -F file=@invoice-10482.pdf \
  -F type=commercial_invoice \
  -F "description=Commercial invoice for order 10482"
```
```js [JavaScript]
import { readFile } from 'node:fs/promises';

const form = new FormData();
form.append('file', new Blob([await readFile('invoice-10482.pdf')], { type: 'application/pdf' }), 'invoice-10482.pdf');
form.append('type', 'commercial_invoice');
form.append('description', 'Commercial invoice for order 10482');

const response = await fetch('https://sandbox.api.example.com/v2/shipments/ship_8f2k4d/documents', {
  method: 'POST',
  headers: { Authorization: `Bearer ${process.env.API_KEY}` },
  body: form,
});
```
```python [Python]
with open("invoice-10482.pdf", "rb") as file:
    response = requests.post(
        "https://sandbox.api.example.com/v2/shipments/ship_8f2k4d/documents",
        headers={"Authorization": f"Bearer {os.environ['API_KEY']}"},
        files={"file": ("invoice-10482.pdf", file, "application/pdf")},
        data={"type": "commercial_invoice", "description": "Commercial invoice for order 10482"},
    )
```
:::

### Form fields

:::param-field{name="shipment_id" type="string" location="path" required}
The shipment to attach the document to.
:::

:::param-field{name="file" type="file" location="body" required}
The document: a PDF, PNG or JPEG of up to 10 MB.
:::

:::param-field{name="type" type="string" location="body" required}
`commercial_invoice`, `certificate_of_origin`, `export_declaration` or `other`.
:::

:::param-field{name="description" type="string" location="body"}
A note shown next to the document in the dashboard, up to 200 characters.
:::

### The response

```json
{
  "id": "doc_6Hn2Vb",
  "type": "commercial_invoice",
  "filename": "invoice-10482.pdf",
  "size_bytes": 48213,
  "description": "Commercial invoice for order 10482",
  "created_at": "2026-12-10T09:20:41Z"
}
```

> [!NOTE]
> A file over 10 MB returns `413` with the code `file_too_large`. A file of another type returns `422` with `param` set to `file`.

Try the upload from the browser in the [API reference](/_api): its **Try it out** console has a file picker for multipart endpoints.
