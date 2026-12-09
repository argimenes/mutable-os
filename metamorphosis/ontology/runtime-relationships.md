# Runtime relationship catalogue

**L2–L5 · TRANSITION.** Relationship IDs name architectural edges, distinct from the scholarly REL resource. These ends and multiplicities apply only within the stated scope. Observed restrictions are evidence. Proposed guarantees require review. [Entity definitions](runtime-passports.md) · [Source witnesses](../archaeology/witnesses.md)

| ID and named ends | Kind, multiplicity and scope | Lifecycle constraint or counterexample | Evidence |
|---|---|---|---|
| <a id="rx01"></a>**RX01** · SHELL registers WIN | Association with registration ownership. One live Window registration has one shell registry in this workspace. A registry has 0..* Windows. | Registration generation ends on release. Rank changes leave resource state intact. | [W01](../archaeology/witnesses.md#w01) · [W02](../archaeology/witnesses.md#w02) · [W04](../archaeology/witnesses.md#w04) |
| <a id="rx02"></a>**RX02** · WIN accommodates SURFACE | Ownership and containment for a window-owned surface. Each has one owner Window. Workspace overlays can have no Window. Each surface has 0..1 same-owner parent. | A parent surface owns the nested lease lifetime. Release children before parent. A qualified nonmodal group may rehost. No general Window-parent tree follows. | [W02](../archaeology/witnesses.md#w02) · [W03](../archaeology/witnesses.md#w03) |
| <a id="rx03"></a>**RX03** · APP defines possible APPSESSIONs | Association. One session belongs to one application role. A registered definition may enumerate 0..* instances. Instance/session identity can coincide for a given app. | Removing a registration makes admission unavailable. Disposal of persistent work is a separate decision. Singleton versus multiple instances is app-specific. | [W05](../archaeology/witnesses.md#w05) · [W06](../archaeology/witnesses.md#w06) · [W07](../archaeology/witnesses.md#w07) |
| <a id="rx04"></a>**RX04** · HOST accommodates OCC | Hosting/placement. An active occurrence occupies one current host context for this trace. A multi-slot host can admit several. A particular retained session lease has at most one current host. | Open adds a distinct occurrence; transfer reassigns the qualified lease. Failure keeps or restores the original attachment. A detached resource may survive all mounts. | [W08](../archaeology/witnesses.md#w08) · [W21](../archaeology/witnesses.md#w21) |
| <a id="rx05"></a>**RX05** · REF addresses RESOURCE | Typed reference. A reference has one intended referent within its scope. Resolution may return zero, one or ambiguous candidates. A resource accepts many inbound references. | Resolution neither moves nor opens the resource. Historical and placement-qualified targets require extra proof. | [W19](../archaeology/witnesses.md#w19) |
| <a id="rx06"></a>**RX06** · CAP provides intrinsic presentation to HOST | Capability provision and interface realisation by a Block renderer or adapter. A host depends on the supported contract, with 0..* compatible providers across types. | Resolve requested mode and prerequisites. Refuse ambiguity or unavailable edit support; release acquired provider on unmount. | [W09](../archaeology/witnesses.md#w09) |
| <a id="rx07"></a>**RX07** · INPUTCTX delegates eligible input to INPUT owner | Scoped delegation. One accepted owner per physical action in a context; many candidate scopes may decline. Composition has one local target for its duration. | A declined SDK key may remain native. Stale or disposed lease cannot transfer input to a replacement. | [W10](../archaeology/witnesses.md#w10) · [W18](../archaeology/witnesses.md#w18) |
| <a id="rx08"></a>**RX08** · CMD requests an operation at TX or another authority | Dependency. Multiple commands can request one operation. Navigation/query/presentation commands need no TX. An admitted mutation has a named authority. | Eligibility at display time can expire. Failure after acceptance cannot redispatch underlying input. | [W11](../archaeology/witnesses.md#w11) · [W12](../archaeology/witnesses.md#w12) · [W22](../archaeology/witnesses.md#w22) |
| <a id="rx09"></a>**RX09** · NOTICE reports a committed or local change to subscribers | Notification association. A source can have 0..* interested listeners. A subscription has one release owner. A local invalidation can concern one occurrence. | Disposal ends delivery rights. A notification conveys no permission to mutate. Delivery guarantees differ across mechanisms. | [W13](../archaeology/witnesses.md#w13) |
| <a id="rx10"></a>**RX10** · SURFACE retains logical SEL context | Reference and lifecycle dependency. An anchored interaction holds an origin bookmark while it is valid. More than one interaction may cite the same resource. | Returning keyboard focus requires current admission. Closing a panel releases bookmarks and requests. Durable resource state survives. | [W14](../archaeology/witnesses.md#w14) · [W15](../archaeology/witnesses.md#w15) · [W20](../archaeology/witnesses.md#w20) |
| <a id="rx11"></a>**RX11** · MATERIAL materialises CELL | Composition within an editing materialisation. Each resident Cell belongs to its sequence/materialisation version. Read-only representations can have zero Cells. | Different occurrences may share a sequence or have independent ones. Ending one occurrence ends its mount mapping. No durable Cell identity. | [W16](../archaeology/witnesses.md#w16) |
| <a id="rx12"></a>**RX12** · OCC synchronises with BLOCK through resource revision | Projection/synchronisation. A Block occurrence presents one Block, and zero or more occurrences may represent a given Block. The Block can exist without any occurrence. | Accept one logical edit, reconcile dependent views; caret and selection can remain local. Multiple independent resources do not result from multiple views. | [W17](../archaeology/witnesses.md#w17) |

[Reverse index to contracts, UX and verification](../verification/runtime-traces.md) · [Entity definitions and their lifetimes](runtime-passports.md)

**Other edge kinds.** An authored placement refers to its target and can outlive a mount. A presentational container need not own the referenced resource. A cached rectangle or ranked excerpt derives from inputs and becomes invalid when its dependencies change. A Trail aggregates independently addressable Waypoints. Generalisation is appropriate only for substitutable roles with a shared contract. Similar-looking windows or panels alone supply no such proof. [Material and placement examples](identity-lifecycle.md) · [Claim evidence versus derived search](../specifications/text-graph-authority.md)

**TO-BE class view, L2–L3.** The host cardinality below counts current mounts. The composition diamond covers a nested surface lease. The Block survives the release of its last occurrence.

```mermaid
classDiagram
 class APP
 class APPSESSION
 class HOST
 class OCC
 class BLOCK
 class SURFACE
 APP "1" -- "0..*" APPSESSION : defines role RX03
 HOST "1" -- "0..*" OCC : accommodates RX04
 OCC "0..*" --> "1" BLOCK : presents RX12
 SURFACE "0..1" *-- "0..*" SURFACE : owns nested lease RX02
```

**Concrete object configuration, proposed witness.** In workspace W, Flint tab F and Scroll paper S are two hosts. Occurrences OF and OS both present Block B of Document D. OF's selection is forward at one word; OS has no caret. Removing S releases OS and its visual state. The remaining occurrence still resolves B, and D retains its dirty state. This witnesses RX04/RX12 without asserting that every host can edit every type. [Host transfer and additional occurrence](../specifications/desktop-runtime.md#hosts)

## Glossary

- [Relationship](glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Surface / Face](glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Waypoint / Trail](glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Registration](glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [Placement / occurrence](glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Block](glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Model status](glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
