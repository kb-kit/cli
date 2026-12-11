---
title: Tabs
slug: tabs
icon: lucide:panels-top-left
---

Tabs show alternatives in the same place, such as the same instructions for different operating systems. Readers pick a tab once: tab groups with the same titles switch together, and the choice is remembered on the next visit.

## Basic tabs

:::tabs
::tab{title="macOS"}
Install with Homebrew:

```bash
brew install node
```

::tab{title="Windows"}
Install with winget:

```powershell
winget install OpenJS.NodeJS.LTS
```

::tab{title="Linux"}
Install with your distribution's package manager, for example on Debian or Ubuntu:

```bash
sudo apt install nodejs npm
```
:::

~~~markdown
:::tabs
::tab{title="macOS"}
Install with Homebrew:

```bash
brew install node
```

::tab{title="Windows"}
Install with winget:

```powershell
winget install OpenJS.NodeJS.LTS
```

::tab{title="Linux"}
Install with your distribution's package manager, for example on Debian or Ubuntu:

```bash
sudo apt install nodejs npm
```
:::
~~~

## Tabs that stay in sync

These tabs use the same titles as the ones above. Pick **Windows** in either group and both switch:

:::tabs
::tab{title="macOS"}
Your configuration file lives in `~/Library/Application Support/Acme/config.json`.
::tab{title="Windows"}
Your configuration file lives in `%APPDATA%\Acme\config.json`.
::tab{title="Linux"}
Your configuration file lives in `~/.config/acme/config.json`.
:::

```markdown
:::tabs
::tab{title="macOS"}
Your configuration file lives in `~/Library/Application Support/Acme/config.json`.
::tab{title="Windows"}
Your configuration file lives in `%APPDATA%\Acme\config.json`.
::tab{title="Linux"}
Your configuration file lives in `~/.config/acme/config.json`.
:::
```

## Components inside tabs

A tab can hold any markdown, including other components:

:::tabs
::tab{title="Cloud"}
> [!TIP]
> Nothing to install. Sign in and create a project.

::tab{title="Self-hosted"}
- A server with 2 CPU cores and 4 GB of memory
- PostgreSQL 15 or newer
- A domain name with HTTPS
:::

```markdown
:::tabs
::tab{title="Cloud"}
> [!TIP]
> Nothing to install. Sign in and create a project.

::tab{title="Self-hosted"}
- A server with 2 CPU cores and 4 GB of memory
- PostgreSQL 15 or newer
- A domain name with HTTPS
:::
```

## Props

| Element | Prop | Description |
|---|---|---|
| `::tab` | `title` | The label on the tab. Required. |

> [!NOTE]
> Don't put a `:::` block's own source inside a tab: lines like `::tab{…}` or `:::` in a code block inside tabs are read as part of the tabs. Show such examples outside the tabs, as this page does.
