# Mermaid syntax highlighting examples

Open this note in Obsidian with Advanced Mermaid enabled. In **Live Preview**, move the cursor outside a diagram block and select **Live editor** above the rendered diagram. Open the **Mermaid** tab to see the highlighted source. To compare the light and dark palettes or change token weights, see [Syntax highlighting settings](settings-menu.md#editor-appearance).

The examples use a fictional library reservation service. Dates, counts, and ratings are illustrative.

## Agentflow

**Token types used** — Diagram declaration, Keyword, Operator, String, Comment.

```mermaid
agentflow-beta LR
    %% The agent prepares a draft for a librarian.
    Input@{ shape: input, label: "Reservation request" }
    Input --> Draft["Draft a reply"]
    Draft --> Review{"Librarian approval?"}
    Review -->|Approved| Send["Send reply"]
    Review -->|Revise| Draft
```

## Event Modeling

**Token types used** — Diagram declaration, Operator, Comment, Number and color literal.

```mermaid
eventmodeling
    %% Follow a reservation from the screen to the read model.
    tf 01 ui ReservationForm
    tf 02 cmd PlaceHold { pickupDays: 3 }
    tf 03 evt HoldPlaced ->> 02
    tf 04 rmo PickupQueue
```

## Flowchart

**Token types used** — Diagram declaration, Keyword, Operator, String, Comment, Directive.

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 35}}}%%
flowchart TD
    %% A failed availability check routes the request to the waitlist.
    Request(["Request received"]) --> Check{"Copy available?"}
    Check -->|Yes| Reserve["Reserve copy"]
    Check -->|No| Waitlist["Join waitlist"]

    class Check primary
    class Request secondary
    class Reserve,Waitlist tertiary
```

## Gantt

**Token types used** — Diagram declaration, Keyword, Operator, Number and color literal.

```mermaid
gantt
    title Reservation pilot
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    todayMarker off
    section Preparation
        Draft pickup policy :done, policy, 2026-06-01, 2d
        Train desk staff    :training, after policy, 2d
    section Pilot
        Open pilot          :milestone, launch, after training, 0d
        Collect feedback    :pilot, after launch, 5d
```

## GitGraph

**Token types used** — Diagram declaration, Keyword, Operator, String.

```mermaid
gitGraph LR:
    commit id: "baseline"
    branch pickup-reminders
    commit id: "add reminders"
    checkout main
    merge pickup-reminders tag: "v1.1"
```

## Ishikawa

**Token types used** — Diagram declaration, Comment, Frontmatter keys, Frontmatter values.

```mermaid
---
title: "Why pickups are missed"
---
ishikawa-beta
    %% Candidate causes are grouped by category.
    Missed pickups
        Notifications
            Outdated email address
            Reminder sent late
        Access
            Short pickup window
            Limited desk hours
```

## Kanban

**Token types used** — Diagram declaration, Operator.

```mermaid
kanban
    todo[To do]
        draft[Draft pickup FAQ]
    active[In progress]
        test[Test reminder emails]
    done[Done]
        audit[Review pickup logs]
```

## Mindmap

**Token types used** — Diagram declaration, Keyword, Operator, String.

```mermaid
mindmap
    root((Pickup service))
        reminder["Reminders"]
            email[Email]
            sms[Text message]
        collection["Collection"]
            desk[Service desk]
            locker[Self-service locker]
```

## Radar

**Token types used** — Diagram declaration, Keyword, Operator, String, Number and color literal.

```mermaid
radar-beta
    title Pickup channel comparison
    axis access["Access"], speed["Speed"], support["Support"], hours["Hours"]
    curve desk["Service desk"]{3, 4, 5, 2}
    curve locker["Locker"]{5, 5, 2, 5}
    min 0
    max 5
    showLegend true
```

## Sequence

**Token types used** — Diagram declaration, Keyword, Operator.

```mermaid
sequenceDiagram
    autonumber
    actor Reader
    participant Desk as Reservation service
    Reader->>Desk: Request a copy
    alt Copy available
        Desk-->>Reader: Confirm reservation
    else All copies reserved
        Desk-->>Reader: Offer waitlist
    end
    Note over Reader,Desk: Pickup window begins at confirmation
```

## State

**Token types used** — Diagram declaration, Keyword, Operator, String.

```mermaid
stateDiagram-v2
    direction LR
    state "Ready for pickup" as Ready
    [*] --> Ready
    Ready --> Collected: Copy checked out
    Ready --> Expired: Pickup window ended
    Collected --> [*]
    Expired --> [*]
```

## Swimlanes

**Token types used** — Diagram declaration, Keyword, Operator, String.

```mermaid
swimlane-beta TB
    subgraph desk [Library desk]
        Pull["Pull reserved copy"] --> Notify["Notify reader"]
    end
    subgraph reader [Reader]
        Collect["Collect copy"]
    end
    Notify -->|Pickup notice| Collect
```

## Timeline

**Token types used** — Diagram declaration, Keyword, Operator, Number and color literal.

```mermaid
timeline
    title Reservation pilot milestones
    section Pilot
        2026-06 : Open desk pickup
                : Enable email reminders
    section Expansion
        2026-09 : Add locker pickup
```

## Treemap

**Token types used** — Diagram declaration, Keyword, Operator, String, Number and color literal.

```mermaid
treemap-beta
    title Reserved copies by collection
    "Print"
        "Fiction": 48
        "Nonfiction": 32
    "Media"
        "Audiobooks": 12
        "Films": 8
```

## TreeView

**Token types used** — Diagram declaration, Operator, String, Comment, Frontmatter keys, Frontmatter values.

```mermaid
---
title: "Pickup service files"
config:
  treeView:
    rowIndent: 30
    paddingX: 4
    paddingY: 2
    lineThickness: 1
  themeVariables:
    treeView:
      labelFontSize: "10px"
      lineColor: "#588C7E"
---
%%elk%%
treeView-beta
    library-pickup/
        README.md
        policies/
            "Pickup window.md" :::highlight
        templates/
            "Reminder email.md"
```

## User Journey

**Token types used** — Diagram declaration, Keyword, Operator, Number and color literal.

```mermaid
journey
    title Reserve and collect a book
    section Reserve
        Find a copy: 4: Reader
        Place a hold: 5: Reader
    section Collect
        Wait at the desk: 2: Reader
        Check out the copy: 5: Reader, Librarian
```

## Class

**Token types used** — Diagram declaration, Keyword, Operator, String.

```mermaid
classDiagram
    direction LR
    class Reservation {
        +String holdId
        +Date expiresAt
        +cancel()
    }
    class Copy {
        +String barcode
        +isAvailable() bool
    }
    Reservation "0..*" --> "1" Copy : reserves
```

## Entity Relationship

**Token types used** — Diagram declaration, Operator.

```mermaid
erDiagram
    MEMBER ||--o{ RESERVATION : places
    COPY ||--o{ RESERVATION : appears_in
    MEMBER {
        int member_id PK
    }
    COPY {
        int copy_id PK
    }
    RESERVATION {
        int reservation_id PK
        int member_id FK
        int copy_id FK
        date expires_on
    }
```

## Pie Chart

**Token types used** — Diagram declaration, Keyword, Operator, String, Number and color literal.

```mermaid
pie showData
    title Reservation outcomes
    "Collected": 72
    "Expired": 18
    "Canceled": 10
```

## Quadrant Chart

**Token types used** — Diagram declaration, Keyword, Operator, Number and color literal.

```mermaid
quadrantChart
    title Pickup improvements
    x-axis Low effort --> High effort
    y-axis Low impact --> High impact
    quadrant-1 Plan investment
    quadrant-2 Do first
    quadrant-3 Revisit
    quadrant-4 Defer
    Email reminders: [0.25, 0.80]
    Pickup lockers: [0.80, 0.75]
    New desk signage: [0.25, 0.25]
    Custom kiosk: [0.80, 0.25]
```

## Requirement

**Token types used** — Diagram declaration, Keyword, Operator, String, Number and color literal.

```mermaid
requirementDiagram
    requirement PickupNotice {
        id: 101
        text: "Notify the reader when a copy is ready"
        risk: medium
        verifymethod: test
    }
    element NotificationService {
        type: "Software service"
    }
    NotificationService - satisfies -> PickupNotice
```

## Use Case

**Token types used** — Diagram declaration, Keyword, Operator, String.

```mermaid
usecase-beta
    direction LR
    actor Reader
    systemBoundary Portal["Library portal"]
        Reserve("Reserve a copy")
        Cancel("Cancel a hold")
    end
    Reader --> Reserve
    Reader --> Cancel
```

## Sankey

**Token types used** — Diagram declaration, Operator, String, Number and color literal.

```mermaid
sankey-beta
    "Online holds","Pickup queue",60
    "Desk holds","Pickup queue",40
    "Pickup queue","Collected",85
    "Pickup queue","Expired",15
```

## XY Chart

**Token types used** — Diagram declaration, Keyword, Operator, String, Number and color literal.

```mermaid
xychart-beta
    title "Weekly pickups and target"
    x-axis ["Week 1", "Week 2", "Week 3", "Week 4"]
    y-axis "Copies" 0 --> 40
    bar [22, 28, 26, 34]
    line [30, 30, 30, 30]
```

## Block

**Token types used** — Diagram declaration, Keyword, Operator, String, Number and color literal.

```mermaid
block-beta
    columns 3
    Portal["Reader portal"] space Queue["Pickup queue"]
    Portal --> Queue
    Store[("Reservation store")]:3
    Queue --> Store
```

## Packet

**Token types used** — Diagram declaration, Operator, String, Number and color literal.

```mermaid
packet-beta
    0-3: "Version"
    4-7: "Event type"
    8-15: "Branch ID"
    16-31: "Reservation ID"
```

## Venn

**Token types used** — Diagram declaration, Keyword, Operator, String, Number and color literal.

```mermaid
venn-beta
    title Notification preferences
    set Email["Email"]: 70
    set SMS["Text message"]: 45
    union Email,SMS["Both"]: 20
```
