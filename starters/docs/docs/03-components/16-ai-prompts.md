---
title: AI prompts
slug: ai-prompts
icon: lucide:bot
---

The AI prompt component shows a prompt, and optionally the answer to it. Readers get buttons to copy the prompt or open it in an AI assistant, with the current page attached as context.

## Prompt and response

:::ai-prompt{title="Write a webhook handler"}
Write an Express route that receives `shipment.delivered` webhooks, checks the `Acme-Signature` header and marks the order as delivered.

::ai-response
Here's a handler that verifies the signature before trusting the payload:

```js
app.post('/webhooks/acme', express.raw({ type: 'application/json' }), (req, res) => {
  if (!verifySignature(req.body, req.get('Acme-Signature'), process.env.ACME_WEBHOOK_SECRET)) {
    return res.sendStatus(401);
  }
  const event = JSON.parse(req.body);
  if (event.type === 'shipment.delivered') {
    markDelivered(event.data.metadata.order_id);
  }
  res.sendStatus(200);
});
```

Respond with `200` quickly and do slow work in a background job, so the webhook isn't retried.
:::

~~~markdown
:::ai-prompt{title="Write a webhook handler"}
Write an Express route that receives `shipment.delivered` webhooks, checks the `Acme-Signature` header and marks the order as delivered.

::ai-response
Here's a handler that verifies the signature before trusting the payload:

```js
app.post('/webhooks/acme', express.raw({ type: 'application/json' }), (req, res) => {
  if (!verifySignature(req.body, req.get('Acme-Signature'), process.env.ACME_WEBHOOK_SECRET)) {
    return res.sendStatus(401);
  }
  const event = JSON.parse(req.body);
  if (event.type === 'shipment.delivered') {
    markDelivered(event.data.metadata.order_id);
  }
  res.sendStatus(200);
});
```

Respond with `200` quickly and do slow work in a background job, so the webhook isn't retried.
:::
~~~

## Prompt only

Leave out `::ai-response` to offer a prompt for readers to try themselves:

:::ai-prompt{title="Try it with your own data"}
Using the docs on this site, write a script that lists every shipment created this week and prints its ID, status and destination country.
:::

```markdown
:::ai-prompt{title="Try it with your own data"}
Using the docs on this site, write a script that lists every shipment created this week and prints its ID, status and destination country.
:::
```

## Props

| Element | Prop | Default | Description |
|---|---|---|---|
| `ai-prompt` | `title` | "Prompt" | The heading above the prompt. |
| `::ai-response` | none | | Separates the prompt from the response. |

> [!TIP]
> Use prompts that work against your real docs. Readers who see an assistant answer a realistic question correctly learn what to ask it.
