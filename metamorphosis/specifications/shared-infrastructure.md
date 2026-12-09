# Shared authority and local policy

**TO-BE responsibility hypotheses, grounded in AS-IS seams.** The smallest useful contract is the one that preserves the invariant for both callers. A common name alone supplies no reason to merge implementations.

| Concern | Shared obligation and evidence | Keep with the caller |
|---|---|---|
| Commands and events | Scoped dispatch, availability, clear success/failure and one invocation. [Bindings](../../src/input/bindings.ts) | Key gestures, palette ordering and an app-specific command vocabulary. |
| Object identity and access | Resolve resource, block and placement in a verified context, then choose a view. [Types](../archaeology/reference-anchors/INDEX.md#a06) | Preferred occurrence, scroll and selection at reveal time. |
| Transactions and Undo | Validate authored changes atomically with the corresponding history. [Canonical repository](../archaeology/reference-anchors/INDEX.md#a07) | A Space arrangement has its own history. Undo scope when both Space and Document are active needs a user-level rule. |
| History and provenance | Immutable commit capture, replay/read contracts and restoration as a new edit. [History guide](../../docs/architecture/PERSISTENCE_AND_HISTORY.md) | Ghost retirement and a copied Thesis passage carry explicit domain provenance. |
| Persistence | Active Document binding, verified target and generation, dirty state and manual save. STORE reports collision, cancellation or failure. [Save host](../archaeology/reference-anchors/INDEX.md#a24) | Presentation of prompts and separately owned resources such as Space layout. An explicit submission workflow has its own save call sites to inventory. |
| Graph access and discovery | Resolve live evidence, verified saved state, verified file fallback and incomplete coverage in a declared scope. A stored byte hash identifies bytes. [Authority guide](../../docs/architecture/PERSISTENCE_AND_HISTORY.md) | Ranking, query language, drawer state and local semantic commands. A desktop search action can request discovery. Typing in unrelated prose cannot. |
| Clipboard and interchange | Typed ranges and transferable identities, unknown-field preservation, validation, provenance or explicit loss. [Materialisation](../../src/interchange/materialize.ts) | Native SDK selection, local copy UI and format-specific import policy. |
| Registration, capabilities and permissions | Feature-owned lifetime, scoped grants, availability checks and teardown. [FeatureHost](../../src/runtime/features.ts) · [application presentations](../../src/feature-api/application-presentation.ts) | Renderer choice, command semantics and feature-specific protected editing rules. A declared capability does not grant access to every vault. |
| Rendering and projection | One content authority per resource, multiple eligible occurrences, observable layout validity. [Projection](../archaeology/reference-anchors/INDEX.md#a08) | View-specific layout, selection, activity and level of detail. |
| Background work and diagnostics | Return the source identity, generation, cancellation and actionable failure for delayed work. [Restoration queue](../archaeology/reference-anchors/INDEX.md#a35) · [knowledge scheduler](../../src/knowledge/scheduler.ts) | Recovery policy for opening a Document, reconnecting a Cavern and resolving a stale mention differ. |

**Versioning and substitution.** A first-party declaration identifies category, authored type, representation or operation version, required dependencies and optional bindings. Check grammar at acquisition, binding compatibility at activation and authorisation at mutation. Resolve aliases inside the responsible category, honour authored viewer choice when compatible, and refuse ambiguous exclusive providers. Upgrade by accepting the prior contract, adapting explicitly with provenance, or preserving data and reporting unavailable behaviour. Conformance includes a missing dependency, collision, partial activation rollback, stale disposer, disabled provider on reload, version mismatch and a measured dormant path. The Block registry and two partial Property indexes remain independent. A specialised type can inherit the general-purpose editor implementation without making every specialist behaviour intrinsic to the base class. [Type history](../atlas/capability-independence.md#lineage) · [Core revision](../decisions/register.md#ext-rev-01)

**TRANSITION.** A shared service is justified when clients need the same authority, identity and failure semantics. The native Document session used by two hosts is one example. A universal Undo manager for native Resources, desktop arrangement and semantic database writes would require an unestablished cross-owner transaction model. Preserve their existing boundaries until a specific user operation and its rollback requirements demonstrate otherwise.

### Choosing whether to change a foundation

| Decision | Evidence sufficient to investigate it | Example and exit condition |
|---|---|---|
| Direct reuse, specialisation or composition | An existing implementation meets the required invariants under the new consumer’s inputs and lifetime. | A verse group uses ordinary text children. A compatible table consumes Dossier evidence rows. Qualify their persistence and withdrawal without changing common state. |
| Independent implementation | Two consumers need the same observable operation with legitimately different representations. | SVG maps a glyph run to a passage in its own coordinate space. Demonstrate selection fidelity or declare which inputs require a native editor. |
| New specialist capability contract | An identified user operation needs information the existing contracts cannot express. | A transcription collation needs ordered witnesses and many-to-many source selectors. Prove the need with two readings; limit the new contract to interested callers. |
| Legitimate foundational evolution | Required invariants cross construction, operation and persistence boundaries; every local workaround would fork authority or lose meaning. | If a genuine verse Text Block needs inherited inline editing and headless reopening, qualify a representation family at those boundaries and run existing base-type compatibility tests. |
| Temporary accommodation | The existing route is narrower, preserves meaning and is explicitly described as such. | Use a semantic container with editable children while text-family policy is open. Retire the accommodation if direct semantic line identity becomes essential. |
| Special-case accretion to decline | An app-specific branch in a shared edit, Save or dispatch path confers no general guarantee. | Adding one model-specific callback to Cell insertion would run on every writer. Bind the retrieval provider after a confirmed source change instead. |

[Audit](../atlas/extension-first-audit.md) · [Proposed revision records](../decisions/register.md#extension-review)

## Glossary

- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Transaction](../ontology/glossary.md#concept-transaction) — A set of validated changes with an atomic publication boundary.
- [Command / Event](../ontology/glossary.md#concept-command) — A command requests an operation that an owner can refuse. An event reports input or something that occurred.
- [Capability / permission](../ontology/glossary.md#concept-capability) — A capability makes an operation available for a target. Permission determines whether the current caller may invoke it.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Document](../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
