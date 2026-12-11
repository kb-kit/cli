---
title: Code groups
slug: code-groups
icon: lucide:code
---

A code group shows the same example in several languages, with a tab per language. Readers pick their language once and every code group on the page follows.

## Basic code group

:::code-group
```bash [cURL]
curl https://api.example.com/v1/shipments \
  -H "Authorization: Bearer $API_KEY"
```
```js [JavaScript]
const response = await fetch('https://api.example.com/v1/shipments', {
  headers: { Authorization: `Bearer ${process.env.API_KEY}` },
});
const shipments = await response.json();
```
```python [Python]
import os
import requests

response = requests.get(
    "https://api.example.com/v1/shipments",
    headers={"Authorization": f"Bearer {os.environ['API_KEY']}"},
)
shipments = response.json()
```
:::

~~~markdown
:::code-group
```bash [cURL]
curl https://api.example.com/v1/shipments \
  -H "Authorization: Bearer $API_KEY"
```
```js [JavaScript]
const response = await fetch('https://api.example.com/v1/shipments', {
  headers: { Authorization: `Bearer ${process.env.API_KEY}` },
});
const shipments = await response.json();
```
```python [Python]
import os
import requests

response = requests.get(
    "https://api.example.com/v1/shipments",
    headers={"Authorization": f"Bearer {os.environ['API_KEY']}"},
)
shipments = response.json()
```
:::
~~~

The label in square brackets after the language becomes the tab's name. Without one, the tab is named after the language.

## Files instead of languages

Labels can be anything, so a code group also works for related files:

:::code-group
```json [package.json]
{
  "scripts": {
    "docs:dev": "kbkit dev",
    "docs:check": "kbkit validate --strict"
  }
}
```
```yaml [.github/workflows/docs.yml]
name: Docs
on: pull_request
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: kb-kit/cli@v0
        with:
          command: validate
```
:::

~~~markdown
:::code-group
```json [package.json]
{
  "scripts": {
    "docs:dev": "kbkit dev",
    "docs:check": "kbkit validate --strict"
  }
}
```
```yaml [.github/workflows/docs.yml]
name: Docs
on: pull_request
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: kb-kit/cli@v0
        with:
          command: validate
```
:::
~~~

## Line numbers and highlights

The [code block options](/writing/markdown-basics#line-numbers-and-highlighted-lines) work in code groups too. Write them after the label:

:::code-group
```ts [TypeScript] showLineNumbers {3}
import { Client } from '@acme/sdk';

const client = new Client({ apiKey: process.env.API_KEY });
```
```go [Go] showLineNumbers {3}
import "example.com/acme"

client := acme.NewClient(os.Getenv("API_KEY"))
```
:::

~~~markdown
:::code-group
```ts [TypeScript] showLineNumbers {3}
import { Client } from '@acme/sdk';

const client = new Client({ apiKey: process.env.API_KEY });
```
```go [Go] showLineNumbers {3}
import "example.com/acme"

client := acme.NewClient(os.Getenv("API_KEY"))
```
:::
~~~

## Code group or tabs?

- Use a **code group** when every tab is a single code block.
- Use [tabs](/components/tabs) when a tab also needs text, lists or other components.

> [!NOTE]
> Wrap the source of a code group in `~~~` rather than three backticks when you show it on a page, as this page does. Otherwise the first inner fence ends the outer code block.
