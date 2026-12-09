---
id: DECLARATIVE-RELATIONALITY
model: TRANSITION
status: proposed-for-human-review
source_revision: 7fee796fbea135a344a16210d3086fbe6d6121db
entities: [BLOCK, PLACE, REF, OCC, TX]
structures: [DS03, DS04, DS09, DS13]
nexus: [NP11]
cadences: [CC08]
---
# Declarative relationality and compositional grammar

A Leaf can accept readable occupants and still require exactly one Spread as its own structural owner. A manuscript can participate in several Figures as a cited source without changing owner at all. To construct either composition, Astra needs to describe what a structure accepts, which roles a participant offers, and what must be true of the resulting relationship. The choice of a window, renderer or insertion gesture comes later. [Block Sovereignty](block-sovereignty.md) · [Resource and placement identity](../ontology/resource-model.md)

## Witnesses and limits

| Observed at the source revision above | What the proposed contract must account for |
|---|---|
| The existing InsertionPlanner selects a host slot using its accepts predicate. Its default ordinary container accepts any source descriptor. A relation slot can return an accepted suggestion directing the caller to another command. | A suggestion can identify a plausible slot without establishing participant restrictions, current capacity, write authority or a committed edge. Preserve existing ordinary containers through an explicit compatibility policy. [Planner](../../src/block-tree/insertion-planner.ts) · [SlotSpec](../../src/block-tree/types.ts#L225) |
| Spread wire migration can wrap legacy occupants in Leaves. The wire and resident checks require an owned pair with distinct sides. The resident check also examines a touched Leaf’s owner. The repository directly imports the Spread checks. | Separate the pair invariant, the Leaf’s owner restriction and the trusted legacy migration. The historical exception in the repository identifies a construction seam. Proposed order by named side is semantic; the present pair checker tests membership and multiplicity. [Spread checks and migration](../../src/block-tree/spread.ts) · [Repository call site](../../src/block-tree/repository.ts#L752) |
| Table operations stage structured changes and can refuse removal of nonempty content without extraction. Liminal notes can move while retaining identity, and their passage associations have independent lifetimes. | Cardinality alone cannot decide a destructive edit. Retain domain commands for extraction and source-range handling. Their eligibility checks can supply the same outcomes to different input routes. [Table operations](../../src/runtime/tables.ts) · [Marginalia cases](../../src/features/liminal/liminal.test.tsx) |
| The existing interchange materialiser preserves some unsupported data in bounded opaque carriers. Dialectic stores scoped reply targets on identified contributions. | Native retention, untrusted import, presentation-time expansion and admission of a fresh relationship are separate operations. A reply target can identify a passage in another resource. [Interchange](../../src/interchange/materialize.ts) · [ReplyTarget and Contribution](../../src/features/dialectic/model.ts) |

<a id="contracts"></a>
## Two declarations and one relationship

**Accepts** is the structure’s declaration of incoming participants: the relation kind and version, named slot or role, permitted participant capabilities or types, multiplicity, order, and any contextual restrictions. **Participates as** is the Block’s outgoing declaration of the roles it can fill, the kinds or capabilities of counterpart structures, ownership or reference forms it permits, and restrictions peculiar to that participant. Incoming and outgoing here describe the two *declarations*. The authored direction of “derived from” or “comments on” is a property of the relationship itself. A symmetric adjacency still has two participating ends. A named slot is one way to express a structural role; a cross-resource commentary link requires no child slot.

| Where the rule belongs | What to declare | Example |
|---|---|---|
| Relationship kind | Stable name/version, named ends or roles, direction or symmetry, required participants, per-role bounds and when those bounds apply, order, uniqueness key, ownership of the fact, and effects of move, removal and copying. | Figure has one subject per complete Figure. Two Figures may independently reference the same subject. If order matters, express what is ordered: members, named sides, layers or stops. |
| Acceptor | Which roles the structure exposes, required capabilities with compatible versions, exact type only where essential, allowed ownership form, constraints across roles and supported operations. | A Spread requires authored Leaf identity at both sides. A Figure can accept any participant providing the required visual-evidence contract. |
| Participant | Which relation, role and counterpart it supports, its representation guarantees, reference/ownership restrictions and conditions for this operation. | A captured plate can offer its addressable image region as a Figure subject by reference only. A read-only plate can still participate. Display capability alone does not imply permission to transfer the plate. |
| Proposed instance change | Operation, scoped owner and base revision; participant IDs, placement or occurrence IDs where significant, named roles, order and other authored attributes. Include source proof for provenance-bearing relations. | A second placement of the same resource in a Stack can be intentional. Deduplication by resource ID would lose an authored visit. |
| Owner admission | Check both declarations, the relation-wide invariant on the prospective result, applicable participant restrictions, trusted version/policy and actual caller authority. | Removing the only subject alone fails. Replacing it as one compatible edit can succeed. A read-only user can discover compatibility and still be refused the edit. |

**Composition and refinement.** Prefer a qualified capability when another implementation can genuinely satisfy the role. Keep a concrete type when identity is part of the invariant, as it is for a Spread Leaf. A subtype can inherit a role unchanged, add a distinct role, or declare a narrower variant with explicit applicability. It may claim interchangeable support for an established contract only if all obligations promised to its consumers still hold. If a variant rejects an input guaranteed by the parent contract, give it a narrower role or new version. Combine restrictions by intersection. Conflicting required cardinalities or incompatible versions yield an unusable binding with a reason. Registering later, presenting a suggested adapter, or declaring both ends in imported data cannot override an invariant. Historical resources lacking outgoing declarations use a documented, qualified legacy rule or remain unresolved for new structural edits. [Capability contracts](../atlas/capability-independence.md) · [Native family qualification](block-sovereignty.md)

**Context and authority.** A descriptor can establish eligible role families before a resource is opened. Only an instance can establish whether the slot is already full, the anchor is current, a move would form an ownership cycle, or a reference is permitted across this resource boundary. Acquire just the required scoped facts. A request may be compatible, incompatible or unresolved pending evidence. Separately determine authorisation and the outcome of the action. Disclose a generic unavailable result when a precise reason would reveal a protected target. Provider withdrawal can disable an editor or prevent new admissions while leaving an existing relationship legible.

<a id="examples"></a>
## From material grammar to participant contracts

The following rows are proposed reconstruction contracts. Spread, Table and marginalia have the implementation witnesses above. Figure and Envelope illustrate design choices; their cardinalities require review for the intended workflow.

| Structure or relation | Structure accepts / participant offers | Invariant, ownership and observable consequence |
|---|---|---|
| Spread and Leaf | Spread accepts exactly one named verso and one recto of Leaf type as owned children. Leaf participates as one side of exactly one owning Spread; separately it may accept readable occupants. | Check both sides and non-aliasing on the completed change. A move between Spreads must leave both complete. A Leaf’s admissibility as an owner says nothing about whether someone may detach it. |
| Figure | In the cited-Figure profile below, accept one addressable visual subject by reference and zero or one caption by ownership. A subject offers visual evidence to a Figure; a caption offers caption text to a caption-bearing structure. | The Figure owns the caption placement and the fact of citation. Replacing the displayed reader preserves the subject and region selector. Multiple Figures may cite one source. |
| Table | Table accepts ordered rows; a row accepts ordered cells; a cell accepts ordered content that may itself be composite. A row or cell must offer the corresponding structural role. | Column count and shape are invariants across rows for rectangular operations. Two locally valid slot checks cannot admit one short row. A column operation stages all affected rows and refuses or delegates unsupported spans. |
| Envelope | An Envelope accepts ordered enclosures under a declared linked, captured or owned form. A participant may allow citation while forbidding ownership transfer. | Opening or removing a link leaves the target intact. A proposed sealed edition binds the manifest and provenance to a version. Adding an enclosure after sealing needs an explicit new edition or a refusal. |
| Stack and adjacency | Stack accepts ordered placement entries; an eligible Block offers a stack member role. Consecutive neighbours can be derived from that owner’s order. | Dragging changes placement order. An independently authored “read beside” association has endpoints and an owner of its own; it can survive the reorder. A Stack may contain repeated references if its profile allows them. |
| Marginalia, attachment and commentary | A margin can own a note via a named edge slot. A passage and a commentary Block can also participate in an anchored association with distinct source and comment roles. | Moving a note changes placement while its qualified passage reference survives. Removing one association does not delete the independently owned note. Deleting its passage requires the declared range policy or unresolved historical proof. |
| Overlay | An anchor offers a scoped surface or passage. The overlay offers a compatible coordinate space, precision and lifetime. | A temporary occurrence overlay releases on unmount. An authored layer retains a logical anchor, order and intent; coordinates measured in a vanished mount cannot become its durable evidence. |
| Dossier instrument and transclusion | Bind a question, corpus and compatible evidence viewer to named roles. A referenced Block may offer a read-only live transclusion into a Dossier or another compatible host. | Check result grain and disclosure. The Dossier owns its binding; the cited source keeps its authority. If transclusions form a reference loop, retain the authored references and stop recursive presentation at the repeated target. |
| Dialectic contribution | A contribution accepts eligible body Blocks and may point to a contribution, passage or workspace resource in a reply/commentary role. A citable resource offers an address or proof the receiver can resolve. | A reply does not transfer ownership. Retain author, contribution identity, intended target and source version. An unavailable target remains identifiable within its disclosure boundary. Chronological adjacency alone provides no reply relation. |
| Derivation and continuation | An edition may declare one or more source predecessors; a continuing text Block offers the role appropriate to a split or sequence. The new resource records its own derivation or continuation under a named policy. | Derivation preserves provenance and revision of the source. Continuation is an authored claim of continuity only when the profile declares it, and may differ from current reading order. Prevent circular lineage where the kind promises ancestry. Independent commentary can form cycles. |

<a id="exercise"></a>
## First-party construction exercise: a cited Figure and a new manuscript plate

Illustrative declarations below use existing native container, text placement and scoped reference forms. Names and field spellings are architectural pseudocode. The relation definition owns role cardinalities. Participant types refer to the established role contract.

```yaml
relation: cited-figure@1
roles:
  subject: {count: [1, 1], form: reference, requires: visual-evidence@1}
  caption: {count: [0, 1], form: owned-child, requires: caption-text@1}
  # The profile defines named roles; child position alone cannot identify the subject.
```

```yaml
block: cited-figure-block
representation: native-composite
accepts: [cited-figure@1.subject, cited-figure@1.caption]
provides: [caption-bearing@1, citable@1]
participates_as:
  - {role: dossier-entry@1.target, via: reference}

---
block: manuscript-plate-block
representation: native-composite
provides: [visual-evidence@1, citable@1]
participates_as:
  - {role: cited-figure@1.subject, via: reference, counterpart_requires: citable@1, instance_requires: stable-source-selector}
```

1. Astra registers the Figure profile, its Block binding, and a construction command that accepts an initial subject. Existing explicitly qualified visual providers can already fill that role. Create the Figure and attach its subject in one owner change, then add a caption later. A temporary creation form may be incomplete; a published complete Figure may not.
2. Later, Astra registers the plate under the existing visual-evidence contract. It supplies stable source/version and region selectors and permits a reference. The Figure lists no plate type. The same declaration permits a menu, drop or DCP proposal to offer the new plate to the existing slot.
3. With a current selector, discover the match, check authority to reference the plate and write the Figure, and admit the binding. A second subject fails the maximum. A plate lacking its selector yields an unresolved or inapplicable proposal. A plate requiring ownership cannot fill the reference slot. Two stale concurrent proposals cannot both fill it.
4. Replace the subject and retain the Figure ID, caption and provenance of the change. Moving an owned caption also checks its former owner. Remove the plate viewer, save and reopen: retain its typed reference and selector and offer a compatible fallback where possible. No provider is activated merely to decode authored material.
5. This exercise assumes the admitted representation already preserves named roles, placement/reference identity, source proof and any required order. Under that condition the extension changes its declarations, binding and domain command; existing containment, input routing and persistence paths suffice. If the current codec cannot round-trip one of those facts, qualify that representation first or decline the operation. Preserve the original input. A new lossless wire capability would require separate architectural review. [Known native and interchange limits](../../src/block-tree/minimal-type-compatibility.test.ts) · [First-party construction review](../atlas/extension-first-audit.md#ef05)

<a id="admission"></a>
## One compatibility decision across consumers

Discovery should answer “could this kind of participant fill this role here?” cheaply. A prepared proposal names the exact participants, operation, owner, affected roles, revisions and declaration versions it relied on. The **target owner** uses the common relation definition to evaluate the staged result and the source owner participates where the operation changes its own material. A host may hide an action it cannot present or perform. All supported routes ultimately submit the same semantic operation and receive a reasoned outcome. Persist an authored relation only through successful admission. The common contract permits direct calls and specialised validators scoped to a relation kind.

| Consumer | Work specific to this consumer | Shared admission case |
|---|---|---|
| Drag/drop | Map pointer or keyboard target to an explicit role, index and move/copy/reference intention. During motion reuse a still-valid compatibility preview. | At drop recheck old and new owner, ordering and occupied slots. A stale green highlight cannot commit. |
| Contextual insertion menu | Offer compatible constructors and explain missing prerequisites. Ask the user to choose between equally valid roles with different consequences. | Construct required participants and their links in one proposed change. |
| Slash command | Preserve the invocation range and selected target while choosing arguments. | Reuse the same insertion or replacement proposal; consume invocation text only in the accepted edit. |
| Paste and structured import | Decode only supported forms, map source-local IDs consistently, preserve order, origin and independent references, and retain opaque material where safe. | Stage the closure before checking minima or ownership uniqueness. A final invalid pair is rejected or retained for explicit repair. |
| Block transformation | Map each incoming and outgoing affected role, including references to the old participant. Decide whether the old identity survives or a new ID and derivation are needed. | Validate removals and additions in their final state. Preserve affected authored attributes, history and source proof, or require an explicit, attributable lossy conversion. |
| Dossier composition | Distinguish editing a binding, moving an owned page and transcluding a source. | Validate selected exports, dependencies and permissions; creating a reader never grants write access to its source. |
| SDK extension | Register headless descriptors and optional owned bindings. Use a relation-specific bounded validator for requirements such as a rectangular Table. | Supply fixtures for both declaration directions, conflicts, release and old data. Extension code uses the same owner operation as first-party editing. |
| AI collaboration protocol | Disclose eligible roles, constraints, missing inputs and usable handles within the exchange. A proposal includes the intended relation and provenance. | Recheck version, target, grant and dependencies at human acceptance. A negotiated descriptor cannot grant access, broaden import admission or install code. |
| Workspace exchange | Carry type/version, relationship identity where significant, role, participants, ordering, ownership form and source provenance. Retain unresolved external links with their provenance and disclosure limits. | Map identities within the imported closure; recheck policy locally. A retry must identify accepted effects. Cross-owner atomicity requires the existing recovery decision. |

**Transformations and unknowns.** Distinguish reorder, rerole, retarget, transfer, copy and derive. A reorder can retain an authored placement ID. A copy may need fresh local relation and participant IDs while preserving external source identity. Converting an owned Figure caption into a reference requires a real surviving owner for its content. If the old role cannot be mapped unambiguously, present the effects before acceptance or refuse. Undo restores the accepted local relation change through its owner; a subsequent remote edit may require review. An unknown kind or incompatible major version can retain its name, version, endpoints, order and opaque attributes if the native or exchange envelope safely permits it. No interpretation runs on load. A missing target, an unsupported relation and a structurally invalid known ownership edge have different diagnoses. Migration explicitly maps the old meaning and preserves provenance; installing a provider cannot silently turn an inert clipboard carrier into an active relationship.

<a id="verification"></a>
## Verification and readiness

At revision `7fee796`, the existing Spread, Table rendering, Liminal and minimal-type compatibility suites passed all 85 tests under Vitest 2.1.9. These cover current owner checks, scoped editing and existing representation limits. The Table suite includes a locality check with contextual controls mounted. [Spread](../../src/block-tree/spread.test.ts) · [Table](../../src/rendering/tables.test.tsx) · [Liminal](../../src/features/liminal/liminal.test.tsx) · [Native types](../../src/block-tree/minimal-type-compatibility.test.ts)

Use one Figure fixture with an empty draft, a compatible plate, an already occupied subject, an incompatible participant and a caller lacking permission. Drive identical intentions through pointer, keyboard, paste, protocol and exchange. Compare the owner’s result, affected IDs, ordering, authored bytes and Undo effects; presentation messages may differ. Replace a provider or change a slot after preview, then repeat. Include a valid role on only one end, opaque future data, two references to one participant, cyclic transclusion and a forbidden ownership cycle. Submit a staged move whose intermediate state violates a minimum but whose final state meets both owners’ invariants.

Instrument candidate discovery separately from structural admission. Count descriptor resolutions, inspected placements and dependencies, callbacks, whole-document scans and cost after release. Hold the affected structure fixed while increasing unrelated types, resources and relationships. For ordinary Flint typing with no relevant structural effect expect zero relation discovery, slot enumeration and new graph scans. An edit that actually invalidates an anchored passage still maintains that anchor under the existing text contract. These are proposed acceptance checks. The new two-sided declaration and end-to-end parity across consumers remain unimplemented. [Structural passport](../atlas/data-structure-passports.md#ds13) · [Resolution cadence](../atlas/coherence-cadence-passports.md#cc08) · [Requirements example](../verification/requirements-readiness.md#rt08)

## Glossary

- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Admission](../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Container](../ontology/glossary.md#concept-container) — A Block or arrangement that holds members under stated ownership rules.
- [Relationship](../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
