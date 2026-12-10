# Desktop, application and host

**Phase IV refinement.** [Window and application lifecycles](../../specifications/desktop-runtime.md) · [Formal relationship ends](../../ontology/runtime-relationships.md) · [Desktop anatomy](../desktop-anatomy.md#desktop).

### Map 3 · Open one Document in two applications

**AS-IS · structural and temporal · L1–L3.** Scope is desktop discovery, Window registration and shared Document presentation. Two VIEW boxes here denote instances of the same entity type. [Launcher](../../archaeology/reference-anchors/INDEX.md#a01) · [Window registry](../../archaeology/reference-anchors/INDEX.md#a02) · [Host transfers](../../archaeology/reference-anchors/INDEX.md#a05) · [Flint/Scroll desktop qualification](../../../MUTABLE_APPLICATION_INDEPENDENCE_AND_LIFECYCLE_REPORT.md). Multiple windows per application have app-specific launch policies.

```mermaid
flowchart TD
    SHELL["SHELL · desktop"] -->|dispatch launch| APP["APP · registered application"]
    SHELL -->|rank, reveal, close| WIN["WIN · managed window"]
    APP -->|offers presentation| Hosts["HOST · application host slots"]
    WIN -->|provides slots| Hosts
    Hosts -->|Flint tab slot| V1["VIEW · Flint occurrence"]
    Hosts -->|Scroll paper slot| V2["VIEW · Scroll occurrence"]
    DOC["DOC · one canonical resource"] --> V1
    DOC --> V2
    MAT["MAT · Space arrangement"] -->|places paper| V2
```

**AS-IS.** Desktop metadata maps an icon to a command, a callback or a placeholder. A Window has an owner application instance and source view. Normal and pinned bands determine stacking. Activation, actual native focus, visibility and mounting are separate observations. Minimisation may retain a body. Close guards can cancel a request. Stale leases cannot release replacement windows. A workspace descriptor rejects transient focus, modal and pending-operation fields. Restoration bounds concurrent work and supports cancellation. [Lifecycle](../../archaeology/reference-anchors/INDEX.md#a03) · [Persistence descriptor](../../archaeology/reference-anchors/INDEX.md#a04) · [Restore queue](../../archaeology/reference-anchors/INDEX.md#a35)

**AS-IS.** Open can reveal a second presentation while keeping the origin. Switch checks the destination and the original session before releasing the source. Scroll can launch on an empty desktop, resolve the vault and open a Document without Flint mounted. Its arrangement remains independently dirty and undoable. Detaching a retained session has stronger requirements than opening another occurrence, including reservation and rollback. [Host transfer contract](../../archaeology/reference-anchors/INDEX.md#a05) · [Observed application lifecycle](../../../MUTABLE_APPLICATION_INDEPENDENCE_AND_LIFECYCLE_REPORT.md)

| TO-BE boundary | Owns | Failure contract to review |
|---|---|---|
| SHELL / WIN | Discover, launch, activate, rank, minimise, restore and close windows. Route desktop-wide commands subject to modal scope. | A closed owner releases surfaces. A cancelled close keeps the selected resource reachable. |
| HOST | Acquire a slot and view, present activity and capabilities, mediate guards, release or transfer. | A failed transfer preserves the origin until the destination accepts the same resource. |
| APP | Name supported objects and presentations, implement semantic commands, report local drafts or vetoes. | An unavailable capability has a visible result. Each app must declare reuse/new-window behaviour. |
| DOC / STORE | Own content, validation, authoring history and manual file binding. | Losing the last presentation must respect dirty-work policy. |

**TRANSITION.** Preserve independent launch and the difference between Open and Switch. Test two windows of one application, one object in two applications, and an application-modal dialog inside a background window separately. Decide which arrangement, focus bookmark and application-local draft can be restored after restart. [Application inventory](../../archaeology/feature-inventory.md) · [Question Q2](../../progress/open-questions.md#q2)

**Passports** · [SHELL](../../ontology/entity-catalogue.md#shell) · [WIN](../../ontology/entity-catalogue.md#win) · [HOST](../../ontology/entity-catalogue.md#host) · [APP](../../ontology/entity-catalogue.md#app)

## Emergence I-B implementation

**AS-IS in the authority-completion candidate.** The private definition catalogue supplies the starter to host admission and descriptive metadata to launchers. A live host generation owns grants, command address and presentation identity. Components acquire native input through the browser adapter. A presentation can retire and remount while the generation and its resources remain live. The Workspace owns membership across suspension, with explicit abandonment admitted at the host and Cabinet boundary. The installed vocabulary has a separate lookup surface for presentation consumers. [Desktop authority](../../specifications/desktop-authority.md) · [Resource authority](../../specifications/resource-route-ownership.md)

**AS-IS in I-B Final.** At group close, the host owns the immutable cohort and decides when a provider's approval is current. The resource service knows which live clients would retain a dirty Document. Flint uses that answer only at closure to detect when the other writer disappears between approval and retirement. A refusal leaves the dirty writer and its route intact. [Decision and counterexample](../../verification/emergence-ib-final/application-closure.md)

## Glossary

- [Flint](../../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Command](../../ontology/glossary.md#term-command) — A request to perform an operation.
- [Vault / Cavern / Space](../../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Relationship](../../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — One appearance of a Block or passage in a particular presentation.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
