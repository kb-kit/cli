---
title: Diagrams
slug: diagrams
icon: lucide:git-fork
---

Write a diagram as a `mermaid` code block and KBKit draws it, in your theme's colours and fonts, in light and dark mode. The source stays in your markdown, so changes show up clearly in pull requests.

## Flowcharts

```mermaid
flowchart TD
    Order[Order placed] --> Paid{Payment captured?}
    Paid -- yes --> Label[Create shipping label]
    Paid -- no --> Retry[Retry payment]
    Retry --> Paid
    Label --> Ship[Hand over to carrier]
    Ship --> Track[Send tracking email]
```

~~~markdown
```mermaid
flowchart TD
    Order[Order placed] --> Paid{Payment captured?}
    Paid -- yes --> Label[Create shipping label]
    Paid -- no --> Retry[Retry payment]
    Retry --> Paid
    Label --> Ship[Hand over to carrier]
    Ship --> Track[Send tracking email]
```
~~~

## Sequence diagrams

```mermaid
sequenceDiagram
    participant App as Your app
    participant API as Acme API
    participant Hook as Your webhook endpoint
    App->>API: POST /shipments
    API-->>App: 201 Created (status: pending)
    API->>Hook: shipment.in_transit
    Hook-->>API: 200 OK
    API->>Hook: shipment.delivered
    Hook-->>API: 200 OK
```

~~~markdown
```mermaid
sequenceDiagram
    participant App as Your app
    participant API as Acme API
    participant Hook as Your webhook endpoint
    App->>API: POST /shipments
    API-->>App: 201 Created (status: pending)
    API->>Hook: shipment.in_transit
    Hook-->>API: 200 OK
    API->>Hook: shipment.delivered
    Hook-->>API: 200 OK
```
~~~

## State diagrams

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> in_transit
    pending --> cancelled
    in_transit --> delivered
    in_transit --> returned
    delivered --> [*]
    returned --> [*]
    cancelled --> [*]
```

~~~markdown
```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> in_transit
    pending --> cancelled
    in_transit --> delivered
    in_transit --> returned
    delivered --> [*]
    returned --> [*]
    cancelled --> [*]
```
~~~

## Other diagram types

Every diagram type Mermaid supports works, including class, entity-relationship, Gantt, pie, mindmap and timeline diagrams. See the [Mermaid documentation](https://mermaid.js.org/intro/) for their syntax.

## For readers

- Hovering over a diagram, or tapping it on a phone, shows **Source** to switch to the diagram's text and **Copy** to copy it.
- A diagram with a syntax error shows the error above its source instead of a broken image.
- The diagram library only loads on pages that contain a diagram.
- In `llms-full.txt`, the markdown export and **Copy page**, diagrams stay `mermaid` code blocks that AI tools can read.

> [!TIP]
> Keep a diagram to about a dozen boxes. If it needs more, split it into two diagrams with a sentence between them.
