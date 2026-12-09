---
id: CHR-I2-BRIEF
model: TO-BE
status: approved-for-construction
---
# I2 approved implementation brief

**TO-BE · 8 December 2026 · reviewed and authorised for construction. See the [working application and I2 qualification record](../../chrysalis-i/I2.md).** Deliver a usable offline application in which a person can open an annotated Document, edit it in a Window, save it to its opened filename, quit, and recover both its contents and the separately saved Workspace. A headless application can resolve, edit and save that same owner. [Roadmap](roadmap.md) · [Full allocation](allocation.md)

## Starting point and boundary

Use the accepted I1 native surface, scalar coordinates, compact Delta, document writer/history, public registrations and disposable views. The public Editor currently dispatches a finite union and reports revision/changed. Its owner dirty state compares against initial history. Runtime accepts a supplied graph. I2 needs cold reconstruction, saved-state identity and typed command discovery/refusal. The I1 walkthrough and tests define the compatibility control. Keep any major host integration inside the existing default-enabled trial feature boundary or an appropriate default-enabled host flag. [Editor contracts](../../chrysalis-i/sdk.ts) · [Writer](../../chrysalis-i/core/document.ts) · [Qualified entry](../../chrysalis-i/README.md)

Support several owned Blocks and several occurrences, including two references to a target. I2 movement and selection operate within the focused native Text surface. Reaching its edge can leave a navigation request unresolved. Ownership order, Window z-order and DOM order supply no implicit cross-Block destination. Advanced traversal, delegated activation and permissions across Block surfaces are I3 work. I2 resize invalidates local layout and preserves input. General viewport pins and virtualisation belong to I6.

## Delivery slices

| Slice | Working result | Public guarantees to qualify |
|---|---|---|
| 1. Start an Application and resolve an owner | Create/open a versioned local Document headlessly or in a Window. Restore registered foundational Blocks, ordered edges, scalar text and I1 annotations with stable Property/Segment identities. | Resolver coalesces root/child/sibling requests by verified owner/binding. Each caller has an independent lease. Invalid input fails before publication. Cancellation by one waiter leaves surviving waiters eligible. Closing the final lease invalidates late completion where disposal is appropriate. |
| 2. Edit and invoke typed commands | Native directed selection, wrapped-line arrows, Home/End, select-all, Unicode typing/deletion, multiline clipboard and IME. Describe and invoke representative edit, Undo/Redo and Save commands from UI and independent headless clients. | Expose argument/result schemas, applicability and typed refusal. Recheck grants, target epoch and expected revision at execution. Active editing goes directly to the bound owner. Preserve provisional IME, clipboard cancellation, precise Undo/Redo and coalescence boundaries. |
| 3. Save and restart the Document | Command-S/Control-S captures the active Document to its opened filename using the versioned Chrysalis Mutable JSON profile. New Documents get an explicit destination. Reopen via a fresh runtime with empty session history. | The writer owns the capture and a cheap saved history token. The adapter owns opaque file keys, actual replacement, file tokens and durability reporting. Serialize competing saves per binding. Confirm the captured generation only after verified success. Concurrent edits stay dirty. |
| 4. Save and restore a Workspace | Open, focus, drag, resize, cancel a gesture, stack and close Windows. Reopen an Application after its Window closes. Explicit Workspace Save records owned shell entities, ordered placements, bounds, stacking and external locators. | Placement changes dirty the Workspace. Each file stores the content its resource owns. Missing or mismatched external identity leaves a repairable placeholder. Closing a Window releases its resources. Explicit dirty-owner close offers Save/discard/cancel. |

The wire example includes later authorable features. I2 must round-trip its supported semantics and preserve supported-envelope opaque values and IDs, or open safely for recovery when editing cannot preserve them. Open the same file in cold sessions with an independent type registered, absent and restored. This tests the decoder before the I5 live-provider withdrawal exercise. Specify and test the wire mapping of I1’s numeric IDs to profile string IDs, including allocation after reopen, before claiming round-trip identity. Multi-segment editing, points and appearance-authoring UI stay in I5. Structural mutations beyond the basic owner and placement operations go to I3. [Profile and admission](persistence.md) · [Resolver and storage ports](services.md)

## Bilateral qualification and exit tests

Run the same public provider suite with a deterministic fault-injected adapter and a real local-folder adapter. Load either by registration at the same composition root. The provider receives a scoped binding, expected token and bytes or a read request. It reports evidence of success, conflict, cancellation, failure or uncertain replacement. The SDK owns identity admission, history and dirty state, waiter cancellation, version checks and safe retry. Providers cannot call the writer privately. A temporary directory and a separate process supply the real restart/crash evidence. Use the fixture to schedule a failure between capture and acknowledgment. Use the local-folder adapter to prove what survives on disk. [Bilateral policy](../../constitution/architectural-leverage.md) · [Filesystem guarantees and limits](persistence.md)

| Acceptance exercise | Observable pass condition |
|---|---|
| Resolve and recover | Simultaneous root, sibling and child acquisition returns one resident owner from one read. Cancel a waiter, fail the first read, retry, and reject conflicting bindings for the same ID. Old leases cannot edit a reopened owner. |
| Admit the same command twice by different routes | UI and headless callers get equivalent semantic results or typed rejection for malformed, stale, forbidden, inapplicable and unsupported commands. Refusal and discovery change zero revisions, history entries or dirty flags. A second registered provider runs the same suite without a core branch. |
| Native fidelity and history | Exercise backward selection, wrapped text, supplementary scalars and grapheme deletion, success/refusal of cut/paste, IME updates, cancel and commit through real browser input. Undo/Redo works from a peer after origin unmount. Test saved boundary, coalesced typing and divergent redo. Only a still-valid originating mount may recover its selection. |
| Durable Save | Edit during Save, queue another Save, inject failed flush/replace and race a changed destination token. An uncertain replacement is verified by identity and bytes before acknowledgment or retry. After interruption, a fresh reader obtains a complete old or new file on a qualified filesystem. Record the actual platform guarantee and any external-writer race. |
| Independent Workspace and Document | Save only the Workspace, then only the Document, then both in reverse order. Cold-reopen and compare IDs, references, text, annotations, bounds and z-order. Repair a moved file without manufacturing an empty Document. Test corrupt, newer-version and duplicate-ID files, unknown types, and unaffected Windows. |
| Locality and disposal | Instrument normal typed input and drain queued work. Vary unrelated Blocks, files and clients. Require zero repository-wide planning, full snapshots, saves, sidecars, vault scans and unrelated row reads. Measure the real Flint typing control before/after editor changes. Unmount during pending clipboard, resolution and Save. Assert no stale focus, mutation or callbacks and a valid outcome for any already committed write. |

**Exit record.** Record the tested revision, platform, filesystem capabilities and reproduction commands. Include results for both providers, a real cold-restart artifact, bounded-work counts and the native and independent mutation traces. Record any missing SDK guarantee with a failing example and its disposition. I3 can then build navigation domains over durable identities and revocable surfaces. Review I2 on this outcome. Slash handling, graph data, production research applications and new rendering technologies have later or excluded allocations. [Verification experiments CX03/04/06/07/09](experiments.md)

## Glossary

- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Command](../../ontology/glossary.md#term-command) — A request to perform an operation.
- [Surface / Face](../../ontology/glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Placement / occurrence](../../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — A check that measures the work caused by an operation as unrelated data grows.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
