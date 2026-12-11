---
title: Authentication
slug: authentication
icon: lucide:key-round
---

Every request needs a secret API key, sent as a bearer token in the `Authorization` header. Requests without a valid key get a `401` response.

## Create a key

:::steps
1. Open the API keys page
   In the dashboard, go to **Settings → API keys**.

2. Create a key
   Click **New key**, name it after where it will be used, such as "Checkout service", and choose **Test** or **Live**.

3. Store it as a secret
   Copy the key into your secret manager or your CI provider's secrets. It's shown only once.
:::

## Send the key

:::param-field{name="Authorization" type="string" location="header" required}
`Bearer` followed by a space and your secret key, such as `Bearer sk_test_…`.
:::

:::code-group
```bash [cURL]
curl https://sandbox.api.example.com/v2/shipments \
  -H "Authorization: Bearer $API_KEY"
```
```js [JavaScript]
await fetch('https://sandbox.api.example.com/v2/shipments', {
  headers: { Authorization: `Bearer ${process.env.API_KEY}` },
});
```
```python [Python]
requests.get(
    "https://sandbox.api.example.com/v2/shipments",
    headers={"Authorization": f"Bearer {os.environ['API_KEY']}"},
)
```
:::

The **Try it out** console in the [API reference](/_api) asks for a key too. It's sent with your request and isn't stored.

## Test and live keys

:::columns{cols=2}
::column
**Test keys** ::badge{text="sk_test_" color="amber"}

- Work against the sandbox at `sandbox.api.example.com`.
- Never buy real labels or contact carriers.
- Safe to use in local development and CI.

::column
**Live keys** ::badge{text="sk_live_" color="green"}

- Work against production at `api.example.com`.
- Buy real labels, which are charged to your account.
- Use them only on your servers.
:::

> [!DANGER] Never expose a secret key
> Don't put keys in front-end code, mobile apps or public repositories. Anyone with a key can create shipments on your account. If a key leaks, revoke it under **Settings → API keys** straight away.

## Rotate a key without downtime

:::steps
1. Create a second key
   Both keys work at the same time.

2. Deploy the new key
   Update the secret everywhere the old key is used, and deploy.

3. Revoke the old key
   Once requests with the old key have stopped, revoke it. The **Last used** column on the API keys page shows when that happened.
:::

## Authentication errors

| Status | `error.code` | What to do |
|---|---|---|
| `401` | `invalid_api_key` | Check that the header is `Authorization: Bearer <key>` and that the key hasn't been revoked. |
| `401` | `test_key_in_production` | Use a live key with `api.example.com`, or switch to the sandbox URL. |
| `403` | `insufficient_permissions` | The key's role can't perform this action. Ask an admin for a key with more access. |

See [Errors](/overview/errors) for the shape of every error response.
