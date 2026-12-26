# Runtime entities and behavioural contracts

**Application host and resource presentation.** A definition has a registration lifetime. Each running instance has its own cancellation scope and optional primary Window. A lease and mounted Occurrence have independent release boundaries. The host owns focus, publication and arrangement identity. The provider owns the internal state of its instances. [Responsibility map and failure boundaries](../verification/application-sovereignty/architecture.md)

**L1–L5 · TRANSITION.** These definitions refine the existing architectural IDs. APPSESSION, SURFACE, INPUTCTX, CMD, NOTICE and REF name roles newly formalised here. A role need not acquire an independently allocated service, persistent identity or class. Cardinalities and assumptions belong to the [relationship catalogue](runtime-relationships.md). The [trace index](../verification/runtime-traces.md) ties contracts to witnesses and falsifying cases.

| Entity, level, category and parent | Identity, state, ownership and lifetime | Contract, constraints and failure |
|---|---|---|
| <a id="shell"></a>SHELL · L1 environment, OS | One operating context for this desktop. Owns discovery, window coordination, top-level affordances and workspace transitions. Resource contents belong to their authorities. | Launch(application, context) → ready, blocked or unavailable. Resolve registered policy; a failed launch preserves current work. Desktop commands honour modality. No per-key inventory. [W07](../archaeology/witnesses.md#w07) |
| <a id="win"></a>WIN · L2 runtime container, SHELL | A live registration has an ID and generation. Placement, owner app, view, pin/rank, activity and bounds have distinct state owners. Durable restore key has a separate lifetime. | RequestClose(id, generation) → closed, vetoed or stale. Recheck after a guard. Raise within band, observe focus separately. A stale release has no effect. [W01](../archaeology/witnesses.md#w01) |
| <a id="surface"></a>SURFACE · L3 presentation component, WIN or workspace | Identity is an owner-scoped lease. Kind, optional parent, modality and mount generation govern eligibility. Resources referenced by the surface retain their own identity. | Present(owner, kind) → lease or rejection. Parent must exist in same ownership scope. Closing releases owned listeners, pending results and children. Rehost only compatible groups. [W02](../archaeology/witnesses.md#w02) |
| <a id="app"></a>APP · L2 definition, OS | Registered application key, supported presentations and capabilities. Discovery can occur before an instance exists. Registration/disposal belongs to the contributing feature. | Resolve(app, instance, requestedMode) → ready, unavailable or blocked. Check availability, admission and duplicate/default conflicts. A static catalogue should impose no ongoing work for an unused tool. [W06](../archaeology/witnesses.md#w06) |
| <a id="appsession"></a>APPSESSION · L3 session role, APP | Per-instance working context, possibly retained across mounts. The app owns local drafts, selections or navigation history subject to its declared policy. Underlying Document has independent authority. | Suspend/resume or release after guarding unsaved state. A hidden session may need resource change notification; geometry subscribers require a visible use. Separate session ID only where independent lifecycle warrants it. [W05](../archaeology/witnesses.md#w05) · [W21](../archaeology/witnesses.md#w21) |
| <a id="host"></a>HOST · L3 scoped slot, presentation | Owned by a current application or standalone presentation. A host supplies space, activity and supported interaction modes. A window may contain multiple slots and auxiliary surfaces. | Admit(resource, mode) → occurrence/lease or reason. Transfer checks origin, reservation and destination. Mounting an occurrence gives no authority to overwrite a source. [W08](../archaeology/witnesses.md#w08) |
| <a id="occ"></a>OCC · L3 particular representation, VIEW | One resolved target and context, scoped selection, scroll and materialisation. Durable placement may identify what to reopen. Runtime mount keys expire. | Reconcile(target revision) → refreshed presentation or reacquire. Release mappings/listeners, preserve source. Never depend on permanent DOM/Cell identity for navigation. [W16](../archaeology/witnesses.md#w16) · [W17](../archaeology/witnesses.md#w17) |
| <a id="cap"></a>CAP · L3 provided behaviour, EXT | Provider, supported target/mode and any lease lifetime define availability. Local policy and configuration can change admission. | Request only capabilities the action needs. Reject missing or conflicting providers; offer a less powerful representation only when faithful and disclosed. [W09](../archaeology/witnesses.md#w09) |
| <a id="inputctx"></a>INPUTCTX · L3 interaction context, INPUT | Event path, workspace, active window, owner mount, current interaction, modal/gesture and composition leases. Per-event or bounded interaction lifetime. DOM focus, logical origin and mutation target can differ. | Resolve(event, context) → preserve native, consume or offer an explicitly allowed action. Recheck live owner. Keep ordinary text on its local path. [W10](../archaeology/witnesses.md#w10) · [I4 scope and disposition contract](../chrysalis-i/application/input.ts) |
| <a id="cmd"></a>CMD · L4 named intent, INPUT or programmatic caller | Registered command ID and owner, parameters and scoped target. Execution lifetime can extend beyond the triggering event. Command context captures eligibility, never permanent authorisation. | Execute(id, target, args) → scoped outcome/failure. Revalidate permissions and version at the authority. A read or focus command causes no authored mutation. [W12](../archaeology/witnesses.md#w12) · [I4 invocation lifetime](../chrysalis-i/application/invocation.mts) |
| <a id="notice"></a>NOTICE · L4 notification role, producer | Change kind, affected key and available revision identify relevance. Listener belongs to its subscribing session or occurrence. No durable event stream is assumed. | Observe(scope, kind) → release handle. Dispose on owner exit. Already-accepted changes survive subscriber errors. Do not rebuild unrelated projections. [W13](../archaeology/witnesses.md#w13) |
| <a id="ref"></a>REF · L3 resource reference, RESOURCE | Resource kind, scoped identity, optional version, placement or passage proof. Storage path and chosen host are resolution context. A locator can go stale. | Resolve(reference, scope) → current, historical, missing, ambiguous or forbidden. Present verified target through a compatible host. Keep evidence intact on failure. [W19](../archaeology/witnesses.md#w19) |

**Contract status.** The independence of resources and Block sovereignty have human approval. Session policies, exact return types, cross-host cardinality, universal input precedence and addressing syntax remain under review. Preconditions and verification for the representative operations are in the [runtime](../specifications/desktop-runtime.md), [input and commands](../specifications/interaction-runtime.md) and [navigation contracts](../specifications/resource-addressability.md).

### Two formal views of runtime state

**AS-IS class projection, WIN and APP · L2–L4.** Attributes shown are a selection of observed types. The optional window association applies to a surface. Workspace-scoped surfaces may have no Window owner. The definition supplies instance keys and optional launch/transition behaviour. [Registry](../archaeology/witnesses.md#w01) · [Application presentation contract](../archaeology/witnesses.md#w06)

```mermaid
classDiagram
 class WIN {
   String id
   Integer generation
   Boolean mounted
   Boolean visible
   Boolean active
   Integer rank
   Boolean pinned
 }
 class SURFACE {
   String id
   String modality
   Integer generation
 }
 class APP {
   instances()
   key(instance)
   open()
 }
 class AppPresentation {
   String workspace
   String interaction
   admit(instance)
 }
 WIN "0..1" -- "0..*" SURFACE : accommodates RX02
 APP ..> AppPresentation : resolves supported presentation
```

**TO-BE class projection, input and command admission · L3–L5.** The selection and authorization context are optional and operation-specific. The drawing does not require allocating these objects on each keystroke.

```mermaid
classDiagram
 class INPUTCTX {
   ownerScope
   composing
   pointerLease
 }
 class SEL {
   originOccurrence
   anchor
   head
   revisionProof
 }
 class CommandContext {
   target
   requestedOperation
   authorityScope
 }
 class CMD {
   eligible(context)
   execute(context)
 }
 INPUTCTX --> SEL : may preserve origin
 INPUTCTX ..> CommandContext : supplies target when required
 CMD ..> CommandContext : validates at execution
```

### Chrysalis I · proposed runtime profile

The Workspace owns authored WIN and Application configuration Blocks. APP remains the registered application definition. APPSESSION may acquire a Document headlessly. A durable OCC key restores a presentation while its runtime generation expires on unmount. Historical I2 admitted one resident Document per verified binding. [Document Instantiation II](../verification/document-instantiation-ii/approval-and-handback.smp#Approve-Instantiation-II) retains one conditional file writer per binding in the prepared Cabinet resolver. Each independent working instance has its own native editor, history, checkpoint and revocable clients. Application sessions run headlessly or mount disposable surfaces. The desktop restores Window placements from its own file. [I2 evidence](../chrysalis-i/I2.md) [Type and lifetime table](../specifications/chrysalis-i/types.md) · [Service contracts](../specifications/chrysalis-i/services.md).

**Refinement.** Distinguish authoritative residency, materialisation of a working representation and attachment to a surface. An enclosing presentation can retain compatible geometry after releasing a subordinate mount. Durable Standoff records live at DOC; one or more independently anchored segments target its Text Blocks. Session/client layers have separate leases and expiry. [Types and lifetimes](../specifications/chrysalis-i/types.md)

**CI-F33 · transient host.** DOC can own TEXT and its Standoff records for the lifetime of a form. The form binds OCC and INPUT directly and grants each service a scoped lease. Releasing the host retires its private DOC independently of desktop or storage lifetimes. [SemanticInput](../specifications/chrysalis-i/semantic-input.md)

## I-B Desktop, persistence and knowledge

| Boundary | State and invariant | Review breakpoint |
|---|---|---|
| Cabinet binding | Host activation pins the root and marker. Browser resolver owns the native writer, revision and history. Each occurrence owns one revocable lease. A root change retires its routes. | Inspect the browser Save capture and the host folder reservation before comparing expected generation. |
| Application session and presentation | A tab has one SDK application and Workspace route. Several routes may share physical bounds. The SDK route depth remains unique. The Desktop owns pane grouping and front-to-back order. | Compare both restored owners before mounting a returned file and release source-bound instruments before changing tabs. |
| Ink and Minimap | Each mount projects its own local CSS pixels through the shared host frame environment. Ink requests identify Properties. Animation and diagram paint reuse measured fragments. | Inspect drawing retirement, current slices and subscription closure when one of two differently wrapped panes closes. |
| Semantic query and local inventory | A source capture identifies a lease epoch, revision, direction and lifetime. LER caches header membership and resolves present coordinates on demand. Session knowledge mutations publish stable IDs. | Check cancellation before installing an async result and the exact expected revision before committing a multi-segment Property. |

[Source and design decisions](../verification/emergence-ib/report.md) · [Measured work and independent findings](../verification/emergence-ib/qualification.md)

## Glossary

- [Surface / Face](glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Command / Event](glossary.md#concept-command) — A command requests an operation that an owner can refuse. An event reports input or something that occurred.
- [Placement / occurrence](glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Admission](glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
- [Registration](glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [Projection](glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Model status](glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
