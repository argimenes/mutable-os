# Native Save · Algorithmica

Status: maintained architectural expression of approved meaning. Materialisation notes describe the selected current implementation. Accepted structural placement and ordering clarification under [Integration I-002](../../../verification/semanticon-integration-i/acceptance.md). See [intent and applicable contracts](intent.md), [NativeCheckpointAuthority](contract.xml#NativeCheckpointAuthority) and [scenarios](scenarios.md).

## Authoritative and derived state

The author preserves the exact eligible Document, even when editing advances, Knowledge is unavailable or arrangement fails. These conceptual imports and operations express existing owner contracts; no concrete API or scheduling follows from the notation.

~~~algorithmica
import { OwnerGuid } from "../../shared/identity.alg.md"
import { OwnerRevision } from "../../editor/authoring-and-history/behaviour.alg.md"
import { CabinetBinding } from "../cabinet-storage/behaviour.alg.md"

opaque type ProviderToken
opaque type WriterSaveCapture
opaque type CaptureSequence
opaque type NativeSavePin

export type NativeFileBinding = {
  cabinet: CabinetBinding
  owner: OwnerGuid
  namespace: StorageNamespace
  filename: BoundFilename
}

type BoundCheckpoint = {
  binding: NativeFileBinding
  predecessor: ProviderToken | AdmittedAbsence
  // Installation order belongs to this binding. Capture sequences belong to individual writers.
}

type AdmittedSave = {
  binding: NativeFileBinding
  capture: WriterSaveCapture   // exact instance, local content and checkpoint callback
  capturedRevision: OwnerRevision
  sequence: CaptureSequence
  pin: NativeSavePin
}

export type VerifiedSavedGeneration = {
  binding: NativeFileBinding
  token: ProviderToken
}

export type AcknowledgedNativeCapture = {
  generation: VerifiedSavedGeneration
  admitted: AdmittedSave
  evidence: "complete-receipt" | "verified-content"
}
~~~

WriterSaveCapture borrows the existing coherent authoring-and-history capture (its immutable authored wire image, captured content identity and exact writer checkpoint). It is the same capture across the file boundary. Its sequence qualifies acknowledgement of that capture within the owning binding; absence of a prior confirmed capture is independent of file absence. Publication revision, content identity and provider generation are independent. StorageNamespace, BoundFilename and AdmittedAbsence are the existing qualified target and eligible first-write condition. Neither absence of a derived row nor an unresolved result establishes admitted absence of a file. The actual native owner may be at a newer revision with different content or may Undo to acknowledged content. Dirty is current authored content identity compared to the confirmed captured identity, using incremental writer state. AcknowledgedNativeCapture conveys file evidence, without extending capture or pin lifetime beyond applicable Save and recovery. The smaller VerifiedSavedGeneration identifies the exact acknowledged edition even after the capture's bytes are released. Cabinet derived publication and arrangement own separate state.

## Intended flow and meaningful ordering

~~~algorithmica
operation submitExplicitSave(D: OwnerGuid, K: NativeFileBinding, eligible native lease)
  admit applicable command, native owner and target conditions
  obtain existing coherent WriterSaveCapture, exact revision and content checkpoint
  assign the actual capture sequence and retain applicable native operation pin
  submit admitted capture A to conditionalReplacement under actual binding state

operation conditionalReplacement(A: AdmittedSave, state: BoundCheckpoint)
  coordinate successive replacements of A.binding
  resolve an earlier unresolved replacement under its existing binding contract
    before admitting the next replacement
  use the binding’s current verified managed predecessor or admitted absence
  // II assumes a sole human author. A sibling's managed Save advances the predecessor.
  // At actual admission future policy may check precedence and independent Save permission.
  // No current proof of common authorship. Never infer permission from the token.
  prepare exact immutable image A
  secondary intent may be retained under its independent contract
    no required pre-install dependency; failure leaves incomplete independent coverage
  at actual file effect admission verify root, target, safety, owner/binding,
    current authority and conditional predecessor
  definitive refusal => preserve prior confirmed checkpoint; return refusal
  otherwise conditionally install exact captured wire image under file authority
  assess actual result:
    complete provider receipt => confirm A with exact token and complete-receipt
    unconfirmed result =>
      eligible exact matching read-back => confirm A with token and verified-content
      conflicting actual predecessor/token => preserve competing file; report conflict
      unresolved => retain exact capture and binding/recovery scope for eligible retry
                    without checkpoint advancement

operation acknowledgeNativeCapture(A: AcknowledgedNativeCapture, state: BoundCheckpoint)
  qualify exact matching binding and capture/evidence
  advance the managed predecessor only in confirmed installation order
  if A is newer in its originating editor’s local checkpoint sequence
    acknowledge only that captured content in that editor
  preserve later local edits, independent histories and other editor checkpoints
  dirty(origin) = origin’s current content differs from its own confirmed content
  after authoritative acknowledgement, independently eligible effects include:
    convey actual file acknowledgement to eligible caller
    offer verified A for managed saved-source publication:
      prepare affected-owner projection from admitted image or verified source
      require exact current binding, generation, attempt and preparation baseline
      publish coherent edition or retain truthful incomplete coverage; handle matching pending work
      exact read pins head and addressed rows coherently
    admit applicable stored first routes and captured arrangement:
      publish Workspace then Desktop under their own storage contract
      return independent acknowledgement/failure and applicable retry
  release applicable operation pin under its existing contract
~~~

A definitive refusal installs no new acknowledged checkpoint. A successful write can precede an ineligible or lost acknowledgement. Exact read-back establishes the captured bytes at the read boundary and is distinct from a stronger complete durability receipt. The binding's then-current acknowledged predecessor and conflicting token rules determine retry eligibility. Successive replacements of one bound file follow the owning authority’s admitted replacement order; confirmation identifies the exact capture. A delayed older completion cannot regress a newer confirmed checkpoint. The [last successful installation](../../../verification/document-instantiation-ii/commission.smp#Single-Author) governs even at a lower Document revision. A delayed delivery cannot reorder installations. Capture sequences compare only within their writer. A genuinely later capture can restore earlier content through Undo and be acknowledged. No duplicate or unconditional overwrite follows from uncertainty. The originating editor’s checkpoint refers to the successful capture even when a newer edit is pending. A later independent domain effect can legitimately change stored or derived state.

Receipt and derived work share the actual acknowledged file outcome as a premise, with separate output eligibility. Index preparation and caller receipt delivery have no prescribed total order after the authoritative file acknowledgement. An older derived attempt must never be represented as the newer current generation; known incomplete coverage is disclosed even if a query yields no rows. No ordering of independent branches or extra capture lifetime follows from the listed branches. Arrangement can fail while Save succeeds. Authorial native references survive independent Graph changes. Current Knowledge reads and future outcome recovery remain independently admitted.

## Unit, residency and economic obligations

| Unit / owner | Required work and residency |
| --- | --- |
| Captured authored image / native writer and Save pin | One coherent explicit Save capture, including authored members and wire values. The cost follows captured authored content; retain exact bytes and checkpoint only for applicable in-flight or existing unresolved recovery. Ordinary keystrokes use local dirty tracking, with no full Save capture or vault scan. |
| File replacement / actual folder and binding | Operate on one named target and its predecessor under applicable conditional checks. Transfer/stage captured bytes and make the required durable write. Exact recovery read when uncertainty warrants it; ordinary acknowledgement needs no gratuitous second read. |
| Derived generation / Cabinet | Reuse admitted image where eligible. Compare affected owner's persisted inputs, compute changed Blocks, marks, pages and other affected records, install only required differences plus coherent head. CPU, store access and temporary memory follow affected owner and demanded read extent; known-work retry and established-store discovery remain scoped. |
| Arrangement / owning shell | Independently capture and publish actual arrangement where its contract calls for it. Admission, storage outcomes and presentation state follow their own owners. |

These are the existing economic obligations of [Representation Reuse](../../../constitution/principles.md#representation-reuse), [Primacy of Local Persistence](../../../constitution/principles.md#primacy-of-local-persistence) and [ManagedNativeIndexEconomy](../saved-source-index/contract.xml#ManagedNativeIndexEconomy). Full native image capture and affected-owner comparison at Save cadence are different work units than typing and unrelated corpus discovery. No blanket extra scan, history capture, cross-store transaction, revalidation of every external file or new journal is implied.

## Selected current materialisation (AS-IS)

The accepted [IV Native Save flow](../../../verification/anamnesis-iv/native-save-reconciliation.md#native-save-journey-and-temporal-algorithmica) and its [Atlas view](../../../atlas/semantic-flow-views/native-save.html) document actual execution at their pins. The relevant current executable source bytes are equal at the post-I-005 main. The [I-005 source locators](../../../verification/exegesis-i/persistence-recovery/selected-source-references.tsv) and IV/II tables retain exact spans and digests.

| Actual decision and source locator | Implementation-specific realisation |
| --- | --- |
| N04/N06/S12, `resolver.acknowledge-queued-save`, `history.capture-checkpoint` | TypeScript native wire capture, content history token and monotonically issued checkpoint sequence; resolver retains an independent save pin. Normal Save queues immutable bytes with binding. Undo can restore acknowledged content although publication revision increases. |
| N07/N12, `storage.reconcile-captured-bytes`, `folder.replace-conditional-file` | Conditional file storage compares token; Node host stages UTF-8 private file, syncs and installs with exclusive link or rename under scope and predecessor checks. Directory sync provides the stronger ordinary receipt; exact verified-content recovery follows its actual weaker evidence. |
| N12/N13/N18, `native-index.install-and-account`, `native-index.commit-owner-delta`, `native-index.wake-deferred-publication` | Optional private intent attempt can be awaited before file install (MI-007). After file acknowledgement managed host remembers pending attempt, offers parsed image in finally before provider promise return, with separate worker and browser continuations. SQLite current head/rows committed only after exact-generation checks. Existing bounded scheduler and retry policy are actual tooling choices. |
| S02/S16 and IV N34 | ResourceService returns, admits eligible stored route as applicable; shell saves Workspace before Desktop. Ordinary Flint Saved notice and associated busy/pending path currently await arrangement, despite the already advanced checkpoint. DW-050 requires distinct future outcomes; design awaits separately authorised review. |
| N23/R08 and `native-index.read-entity-coverage` | Scoped CARDex reader obtains canonical Entity independently of saved-source page. Availability and coverage follow actual store and generation checks; no implied native editing authority or Graph mutation. |

The materialisation-specific bindings are described for a future current-stack design, with no selection of another language, provider or storage scheme. Actual product qualification remains only at its historical executable revisions. The module's intended guarantees support designing a current-stack realisation without an assumption that class/file decomposition is the architecture.

## Glossary

- [Checkpoint](../../../ontology/glossary.md#term-checkpoint) — content state identity confirmed by the captured file receipt.
- [Binding](../../../ontology/glossary.md#term-binding) — pinned conditional filename/token pair.
- [Revision](../../../ontology/glossary.md#term-revision) — identified authored state, distinct from storage token.
- [Commit](../../../ontology/glossary.md#term-commit) — actual installation by owning authority.
- [Bounded work](../../../ontology/glossary.md#term-bounded-work) — cost assessed against the affected unit as unrelated data grows.
