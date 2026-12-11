---
title: About the API reference
slug: api-reference
icon: lucide:book-open
---

The [API reference](/_api) is generated from `docs/api/openapi.yaml`. Every push that changes the spec updates it, so the reference never drifts from the file your team reviews.

## What readers get

:::tiles{cols=2}
::tile{icon="heroicons:document-text" label="A page per endpoint" description="Parameters, request bodies, responses and their schemas"}
::tile{icon="heroicons:play" label="Try it out" description="Send real requests from the browser with your own key"}
::tile{icon="heroicons:code-bracket" label="Code samples" description="Ready-to-run requests in 11 languages"}
::tile{icon="heroicons:cube" label="Schemas" description="Every data model in the spec, with examples"}
:::

The reference also gets its own **API Reference** tab in the header, its endpoints are searchable by the AI assistant and the MCP server, and they're listed in `llms.txt`.

## Turn it on

:::steps
1. Push the spec
   Keep `docs/api/openapi.yaml` inside the folder your git source syncs. KBKit finds any `.yaml`, `.yml` or `.json` file with a top-level `openapi` or `swagger` key.

2. Add the API Documentation add-on
   Buy **API Documentation** for the knowledge base on the **Billing** page. Without it, KBKit only tells you how many specs it found.

3. Import
   On the knowledge base's **Overview** page, click **Import Now**. After that, every push that changes the spec updates the reference.
:::

## Write a spec that reads well

The reference is only as good as the spec. This starter's spec shows the habits that matter:

| Habit | In this spec |
|---|---|
| A `summary` and a `description` on every operation | `Create a shipment`, with a paragraph on idempotency |
| An `operationId` on every operation | `createShipment`, used by `related_endpoints` in guides |
| `tags` with descriptions | Shipments, Tracking, Documents, Rates and Webhooks |
| An `example` on every property | `ship_8f2k4d`, `EP123456785GB`, `GBP` |
| Named request `examples` | A domestic and an international shipment |
| Enums with an explanation of each value | `ShipmentStatus` describes all five statuses |
| Shared error responses | `Unauthorized`, `NotFound`, `ValidationFailed`, `TooManyRequests` |
| Servers for every environment | Production and sandbox |

Before you push, run `kbkit validate`. It reports a spec that won't parse, is missing `info.title` or `info.version`, or has operations without a summary.

## Link guides to endpoints

Add `related_endpoints` with `operationId`s to a guide's frontmatter. Each endpoint page then lists the guide under **Related Guides**:

```yaml
---
title: Create a shipment
slug: create-a-shipment
related_endpoints:
  - getRates
  - createShipment
---
```

Every guide in this starter does this. Open the `createShipment` endpoint in the [API reference](/_api) to see the guides listed.

## Hand-written or generated?

Use both. The generated reference answers "what does this endpoint accept and return?". Guides answer "how do I get this done?", and use [API fields](/overview/pagination#request-parameters) to describe the few fields that matter in context.
