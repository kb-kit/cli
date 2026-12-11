---
title: Errors
slug: errors
icon: lucide:circle-alert
---

The API uses standard HTTP status codes, and every error response has the same JSON body, so you can handle all of them in one place.

## The error object

```json
{
  "error": {
    "type": "invalid_request",
    "code": "parameter_invalid",
    "message": "to.postal_code is not a valid postal code for GB.",
    "param": "to.postal_code",
    "request_id": "req_4Rt6YuI8"
  }
}
```

:::::response-field{name="error" type="object" required}
Details of what went wrong.

::::expandable{title="Show child attributes"}
:::response-field{name="type" type="string" required}
The broad category: `authentication_error`, `invalid_request`, `rate_limit_error` or `api_error`.
:::

:::response-field{name="code" type="string" required}
A specific, stable code you can branch on, such as `parameter_invalid` or `shipment_not_cancellable`.
:::

:::response-field{name="message" type="string" required}
A human-readable explanation. Show it in logs, but don't parse it: the wording may change.
:::

:::response-field{name="param" type="string | null"}
The request field the error is about, in dot notation, such as `to.postal_code`.
:::

:::response-field{name="request_id" type="string" required}
The request's ID. Include it when you contact support.
:::
::::
:::::

## Status codes

| Status | Meaning | Retry? |
|---|---|---|
| `200`, `201`, `204` | Success. | |
| `400` | The request is malformed, for example invalid JSON. | No, fix the request. |
| `401` | The API key is missing or invalid. See [Authentication](/overview/authentication#authentication-errors). | No |
| `403` | The key can't perform this action. | No |
| `404` | No resource with that ID exists in your account. | No |
| `409` | The request conflicts with the resource's state, such as cancelling a shipment that's already in transit. | No |
| `413` | An uploaded file is too large. | No |
| `422` | A field failed validation. `param` says which one. | No, fix the field. |
| `429` | Too many requests. See [Rate limits](#rate-limits). | Yes, after `Retry-After` seconds. |
| `500`, `502`, `503` | Something went wrong on our side. | Yes, with backoff. |

## Handling errors

:::code-group
```js [JavaScript]
const response = await fetch(url, options);
if (!response.ok) {
  const { error } = await response.json();
  if (error.code === 'parameter_invalid') {
    showFieldError(error.param, error.message);
  } else {
    console.error(`${error.code} (request ${error.request_id})`);
  }
}
```
```python [Python]
response = requests.post(url, json=payload, headers=headers)
if not response.ok:
    error = response.json()["error"]
    if error["code"] == "parameter_invalid":
        show_field_error(error["param"], error["message"])
    else:
        log.error("%s (request %s)", error["code"], error["request_id"])
```
:::

> [!TIP] Branch on code, not message
> `code` values are stable and documented. `message` is written for people and may change without notice.

## Rate limits

Each key can make 100 requests per second. Every response includes `X-RateLimit-Remaining`, the number of requests left in the current second. Over the limit, you get a `429` with a `Retry-After` header:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 1
Content-Type: application/json

{"error": {"type": "rate_limit_error", "code": "rate_limited", "message": "Too many requests. Retry after 1 second.", "param": null, "request_id": "req_1Qa5ZsW3"}}
```

Wait for `Retry-After` seconds, then retry. For `5xx` errors, retry with exponential backoff: wait 1, 2, 4 and then 8 seconds, and give up after that.

> [!WARNING]
> Only retry `POST` requests that carry an `Idempotency-Key`. Otherwise a retry after a timeout could create a second shipment. See [Create a shipment](/guides/create-a-shipment#retry-safely).
