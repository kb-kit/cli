---
title: Authentication
---

# Authentication

Send your API key as a bearer token:

```bash
curl https://api.example.com/v1/widgets \
  -H "Authorization: Bearer $API_KEY"
```

:::warning
Keep API keys out of source control.
:::
