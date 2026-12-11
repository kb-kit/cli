---
title: Steps
slug: steps
icon: lucide:list-ordered
---

Steps turn an ordered list into numbered instructions joined by a line. Use them whenever the reader has to do things in a particular order.

## Basic steps

Each list item is one step. Its first line is the step's title, and the indented lines below it are the description.

:::steps
1. Create an API key
   In the dashboard, open **Settings → API keys** and click **New key**.

2. Store it as a secret
   Add the key to your CI provider as a secret called `API_KEY`. Never commit it.

3. Make your first request
   Call any endpoint with the key in the `Authorization` header.
:::

```markdown
:::steps
1. Create an API key
   In the dashboard, open **Settings → API keys** and click **New key**.

2. Store it as a secret
   Add the key to your CI provider as a secret called `API_KEY`. Never commit it.

3. Make your first request
   Call any endpoint with the key in the `Authorization` header.
:::
```

## Horizontal steps

For a short overview of a process, lay the steps out side by side. On small screens they stack vertically.

:::steps{layout="horizontal"}
1. Write
   Pages in markdown.

2. Push
   To GitHub or GitLab.

3. Publish
   Live in seconds.
:::

```markdown
:::steps{layout="horizontal"}
1. Write
   Pages in markdown.

2. Push
   To GitHub or GitLab.

3. Publish
   Live in seconds.
:::
```

## Code and callouts inside steps

Indent everything that belongs to a step by three spaces, so it lines up with the step's title:

:::steps
1. Install the SDK
   Add the package to your project:

   ```bash
   npm install @acme/sdk
   ```

2. Configure the client
   Read the key from the environment:

   ```ts
   const client = new Client({ apiKey: process.env.API_KEY });
   ```

   > [!WARNING]
   > Don't hard-code the key in source files.

3. Verify the setup
   Run `npx acme doctor`. It prints **All checks passed** when everything is ready.
:::

~~~markdown
:::steps
1. Install the SDK
   Add the package to your project:

   ```bash
   npm install @acme/sdk
   ```

2. Configure the client
   Read the key from the environment:

   ```ts
   const client = new Client({ apiKey: process.env.API_KEY });
   ```

   > [!WARNING]
   > Don't hard-code the key in source files.

3. Verify the setup
   Run `npx acme doctor`. It prints **All checks passed** when everything is ready.
:::
~~~

## Props

| Prop | Values | Default | Description |
|---|---|---|---|
| `layout` | `vertical`, `horizontal` | `vertical` | The direction of the steps. |

> [!NOTE]
> Steps need an ordered list (`1.`, `2.`, `3.`). Use a plain ordered list instead when each item is a single short line.
