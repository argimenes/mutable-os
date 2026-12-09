# Desktop and interaction surfaces

**L2–L5 · schematic UX anatomy.** Each numbered region maps visible behaviour to a state owner, input responsibility, capability, command or operation, and release boundary. Diagrams describe architectural roles and approximate placement. They make no styling or pixel-layout decisions. C01–C10 are defined in the [command contracts](../specifications/interaction-runtime.md#commands). [Entity passports](../ontology/runtime-passports.md) · [Workflow traces](interaction-workflows.md)

<a id="desktop"></a>
### Desktop and managed Window · AS-IS responsibilities

```text
 Desktop surface                         Managed Window
 ┌───────────────────────────────┐       ┌───────────────────────────────┐
 │ D1 Applications   D2 workspace│       │ W1 title / move   −  □  close │
 │ ┌──────────────────────┐      │       ├───────────────────────────────┤
 │ │ D3 active Window     │      │       │ W2 hosted body                │
 │ │    D4 owner dialog   │      │       │       ┌──────────────────┐    │
 │ └──────────────────────┘      │       │       │ W3 modal / tool  │    │
 │ D5 minimised entry            │       │       └──────────────────┘ W4↘│
 └───────────────────────────────┘       └───────────────────────────────┘
```

| Region | State, action and lifecycle |
|---|---|
| D1 / D2 | SHELL discovery invokes an app's launch policy. Workspace selection or arrangement restore C08 owns its generation and guards; discard late results from an old scope. [W07](../archaeology/witnesses.md#w07) · [W05](../archaeology/witnesses.md#w05) |
| D3 / D5 | WIN owns registration, rank and visibility. Clicking an eligible Window may raise it and request focus. Minimise C01 and restore act on presentation. A retained dirty Document survives. [W01](../archaeology/witnesses.md#w01) |
| D4 / W3 | SURFACE owns local input and optional modality. A workspace overlay and owner-modal have different permitted targets. Dismissal releases children and returns focus only to an eligible target. [W02](../archaeology/witnesses.md#w02) · [W03](../archaeology/witnesses.md#w03) |
| W1 / W4 | Geometry controller owns pointer/keyboard preview, capture and cancellation. Commit valid bounds at gesture end. Close consults guards. Minimise and maximise remember different return state. [W04](../archaeology/witnesses.md#w04) |
| W2 | HOST admits occurrence and its input capability. Active resource handles content, dirty state and Save C10. Unmounting may retain the session. [W08](../archaeology/witnesses.md#w08) |

<a id="host"></a>
### Application host and contextual command surface · TRANSITION

```text
 Host in a Window                         Menu or contextual command surface
 ┌─────────────────────────────────┐     ┌───────────────────────────────┐
 │ H1 app / tabs / dirty indicator │     │ K1 originating selection      │
 ├─────────────────────────────────┤     ├───────────────────────────────┤
 │ H2 slot: Document occurrence    │     │ K2 eligible action / shortcut│
 │    ┌───────────────────────┐    │     │ K3 unavailable action / reason│
 │    │ H3 intrinsic Block    │    │     └───────────────────────────────┘
 │    └───────────────────────┘    │       K4 dismiss / return to owner
 │ H4 specialised tools            │
 └─────────────────────────────────┘
```

| Region | State, action and lifecycle |
|---|---|
| H1 / H2 | APPSESSION retains local navigation. HOST owns admission, not the content. Open creates an occurrence; transfer C07 validates the current lease. Dirty state observes only the affected resource. [W08](../archaeology/witnesses.md#w08) |
| H3 / H4 | BLOCK provides intrinsic behaviour to compatible hosts. App tools consume scoped capabilities for additional actions. Revoke tools and release occurrence geometry separately. [W09](../archaeology/witnesses.md#w09) |
| K1 / K4 | Surface captures logical target before keyboard/pointer focus moves. On dismiss invalidate outstanding offers and restore eligible context. [W15](../archaeology/witnesses.md#w15) |
| K2 / K3 | CMD supplies ID, context and current eligibility to menu, toolbar or palette. Revalidate at execution, show failure and prevent double dispatch. Shortcut is one invocation path. [W12](../archaeology/witnesses.md#w12) |

<a id="scry"></a>
### Scry and Pivot · observed regions and proposed handoffs

```text
 Scry above a selected source             Pivot unfolded from a Mention
 ┌─────────────────────────────────┐                   P2 Claims / Traits
 │ S2 query [___________________]  │                         │
 │ S3 candidates: name / alias     │     P3 Mentions ── P1 Entity ── P4 Relations
 │ S4 reviewed occurrences / bind │                         │
 │ S5 cancel / return              │                P5 bind / edit / inspect
 └───────────┬─────────────────────┘                         │
         S1 source wording                         P0 source Mention
             ╰─ captured logical range                 P6 close → reading
```

| Region | State, action and lifecycle |
|---|---|
| S1 / S2 | SEL belongs to source occurrence. Query belongs to Scry and may diverge from wording. Mode controls can adjust the source range while keyboard input in query remains native. C02/C04. [W14](../archaeology/witnesses.md#w14) |
| S3 | Query service returns identified candidates. Generation and owner checks discard stale responses. Choosing a result leaves authority with the source/knowledge service. [W14](../archaeology/witnesses.md#w14) |
| S4 / S5 | Researcher reviews affected ranges and selects wording policy. C05 binds only verified targets with one Document Undo. Dismiss releases overlays, subscriptions and temporary ranges. [Sixteen-stage trace](interaction-workflows.md#scry) |
| P0 / P1 | A Mention identifies originating occurrence and Entity. Invocation from caret/pointer checks current binding. Anchor geometry belongs to the visible occurrence only. [W20](../archaeology/witnesses.md#w20) |
| P2 / P3 / P4 | The selected disclosure owns its local query/filter. Inspect claims and participants, reveal related Mentions, or follow directed relationships. Ask the appropriate service for current data; stop work after dismissal. [Pivot panels](../../src/features/pivot/panels.tsx) |
| P5 / P6 | Local rebind changes the Document. C06 writes an independently identified Claim with canonical revision. Closing restores context if still eligible. A conflict or unavailable source appears as panel status. [W20](../archaeology/witnesses.md#w20) |

<a id="embedded"></a>
### Embedded editor and source navigation · TRANSITION

```text
 CodeMirror inside an editable Document        CARDex → source
 ┌──────────────────────────────┐              ┌────────────────────────────┐
 │ E1 outer Block boundary      │              │ N1 Claim and evidence row  │
 │ ┌──────────────────────────┐ │              │ N2 excerpt / source proof  │
 │ │ E2 SDK caret / selection │ │              └──────────────┬─────────────┘
 │ │ E3 local completion      │ │                  N3 resolution + host choice
 │ └──────────────────────────┘ │                             ↓
 │ E4 eligible boundary exit   │              ┌────────────────────────────┐
 └──────────────────────────────┘              │ N4 verified passage / status│
                                               └────────────────────────────┘
```

| Region | State, action and lifecycle |
|---|---|
| E1 / E4 | Outer host grants a live input lease. Explicit navigation is permitted only at a qualifying boundary; modal policy and adjacent target can refuse it. [W10](../archaeology/witnesses.md#w10) |
| E2 / E3 | SDK owns local focus, popup, composition and selection. Accepted source edits use canonical authority. Release popup affiliation and SDK view at unmount. [W17](../archaeology/witnesses.md#w17) |
| N1 / N2 | Current Claim inspector displays evidence; source reference owns recorded hash, coordinate and extent. Read-only inspection leaves both resources intact. [W19](../archaeology/witnesses.md#w19) |
| N3 / N4 | Proposed C03 resolves source proof independent of host; a verified current occurrence owns temporary highlight. CARDex Mentions navigation exists. Direct navigation from an evidence row is an open handoff. Stale proof remains inspectable. [Navigation contract](../specifications/resource-addressability.md) |

## Glossary

- [Surface / Face](../ontology/glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Command](../ontology/glossary.md#term-command) — A request to perform an operation.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
