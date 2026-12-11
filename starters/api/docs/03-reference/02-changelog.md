---
title: Changelog
slug: changelog
icon: lucide:history
---

Every change to the {{name}} API, newest first. Breaking changes are announced at least 90 days ahead and only ship in a new major version.

:::banner{type="warning" closable="false"}
`GET /v1/labels` stops working on 30 June 2027. Use `label_url` on the shipment instead.
:::

:::changelog{date="2026-11-20" version="2.4.0"}
### Added
- `POST /shipments/{shipment_id}/documents` to attach customs documents. See [Upload customs documents](/guides/upload-customs-documents).
- `created_after` filter on `GET /shipments`.

### Fixed
- Webhook retries no longer deliver the same event twice after a timeout.
:::

:::changelog{date="2026-09-02" version="2.3.0"}
### Added
- Webhook endpoints can subscribe to `shipment.returned`.
- `X-RateLimit-Remaining` header on every response.

### Changed
- `POST /rates` returns rates cheapest first.
:::

:::changelog{date="2026-06-15" version="2.2.0"}
### Added
- `Idempotency-Key` header on `POST /shipments`. See [Retry safely](/guides/create-a-shipment#retry-safely).

### Deprecated
- `GET /v1/labels`. The shipment's `label_url` replaces it.
:::
