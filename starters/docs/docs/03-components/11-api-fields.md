---
title: API fields
slug: api-fields
icon: lucide:brackets
---

`param-field` and `response-field` describe one API field each: its name, type, where it goes, whether it's required, and what it does. They match the look of KBKit's generated API reference, so hand-written guides and reference pages feel like one site.

## Request parameters

:::param-field{name="shipment_id" type="string" location="path" required}
The ID of the shipment, such as `ship_8f2k4d`.
:::

:::param-field{name="limit" type="integer" location="query" default=20}
How many results to return, from `1` to `100`.
:::

:::param-field{name="Idempotency-Key" type="string" location="header"}
A unique value, such as a UUID, that makes retrying a `POST` safe. A repeated key returns the original response instead of creating a second shipment.
:::

:::param-field{name="include_archived" type="boolean" location="query" default=false deprecated}
Use `status=archived` instead.
:::

```markdown
:::param-field{name="shipment_id" type="string" location="path" required}
The ID of the shipment, such as `ship_8f2k4d`.
:::

:::param-field{name="limit" type="integer" location="query" default=20}
How many results to return, from `1` to `100`.
:::

:::param-field{name="Idempotency-Key" type="string" location="header"}
A unique value, such as a UUID, that makes retrying a `POST` safe.
:::

:::param-field{name="include_archived" type="boolean" location="query" default=false deprecated}
Use `status=archived` instead.
:::
```

### Param field props

| Prop | Description |
|---|---|
| `name` | The field's name. It also becomes a link anchor, such as `#param-query-limit`. |
| `type` | The type, for example `string`, `integer`, `string[]` or `object`. |
| `location` | Where it goes: `path`, `query`, `body`, `header` or `cookie`. |
| `required` | Marks the field as required. |
| `default` | The default value. |
| `deprecated` | Marks the field as deprecated and strikes through its name. |

The text inside the block is the description, and can hold any markdown.

## Response fields

Document child attributes by nesting response fields inside an [expandable](/components/accordions-and-expandables#expandable). Give each outer block more colons than the blocks inside it:

:::::response-field{name="data" type="object[]" required}
The shipments on this page, newest first.

::::expandable{title="Show child attributes"}
:::response-field{name="id" type="string" required}
The shipment ID.
:::

:::response-field{name="status" type="string" required}
One of `pending`, `in_transit`, `delivered`, `returned` or `cancelled`.
:::

:::response-field{name="delivered_at" type="string | null"}
When the parcel was delivered, in ISO 8601, or `null` until then.
:::
::::
:::::

:::response-field{name="next_cursor" type="string | null"}
Pass this as `cursor` to get the next page. It is `null` on the last page.
:::

```markdown
:::::response-field{name="data" type="object[]" required}
The shipments on this page, newest first.

::::expandable{title="Show child attributes"}
:::response-field{name="id" type="string" required}
The shipment ID.
:::

:::response-field{name="status" type="string" required}
One of `pending`, `in_transit`, `delivered`, `returned` or `cancelled`.
:::
::::
:::::

:::response-field{name="next_cursor" type="string | null"}
Pass this as `cursor` to get the next page. It is `null` on the last page.
:::
```

### Response field props

| Prop | Description |
|---|---|
| `name` | The field's name. It also becomes a link anchor, such as `#response-next-cursor`. |
| `type` | The type. |
| `required` | Marks the field as always present. |
| `deprecated` | Marks the field as deprecated. |

## Hand-written fields or an OpenAPI spec?

- **Commit an OpenAPI spec** for the complete reference. KBKit generates a page per endpoint, a **Try it out** console and code samples. The `api` starter (`kbkit init --starter api`) shows how.
- **Use API fields** in guides that explain a few fields in context, such as a pagination or webhooks guide, or for an API that has no spec yet.
