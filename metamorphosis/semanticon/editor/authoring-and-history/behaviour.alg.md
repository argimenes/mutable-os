# Native authoring and history · Algorithmica

Candidate structural expression of [accepted existing intent](intent.md), [shared governing contracts](contract.md) and [scenarios](scenarios.md). One open instance's authoritative authored state, its changes and replay remain coherent through one admitted native writer. Qualified coordinates and local Standoff rebasing support that whole, and current eligible views and explicit Save observe its effects. Pseudo-TypeScript names express responsibilities in this unit. An abstract type or operation indicates an existing semantic contract, with concrete data and APIs governed at their own design boundaries, including pending Q01 and DW-064.

## Authoritative state

~~~algorithmica
import { OwnerGuid, QualifiedBlockIdentity } from "../../shared/identity.alg.md"
import { NativeSplice, DirectedScalarSelection, SourceAtRevision,
         followNativeTextPublication } from "../text-and-coordinates/behaviour.alg.md"
import { AuthoredHeader, AuthoredSegment, RebasePlan,
         prepareRebase, installRebase } from "../standoff/behaviour.alg.md"

export opaque type OwnerRevision
export opaque type NativePublicationDelta
export opaque type NativeOperation
opaque type AuthoredContentIdentity
opaque type RetainedHistory
opaque type AcknowledgementSequence
export opaque type QualifiedEligibleOrigin
opaque type ExactAuthoredImage

// IMP-I-027. Instance scope travels with the admitted client, never in the authored ID.
type WorkingNativeOwner = {
  epoch: actual load lifetime
  owner: OwnerGuid
  revision: OwnerRevision
  content: AuthoredContentIdentity
  history: RetainedHistory
  checkpoint: ConfirmedCheckpoint
  // Existing qualified BlockGraph, text, semantic catalogues and registered
  // operation policy are held under this writer's actual authority.
}

type ConfirmedCheckpoint = {
  captured: AuthoredContentIdentity
  sequence: AcknowledgementSequence
}
~~~

The revision advances for native publications; content identity governs dirty state against the exact last acknowledged capture. Retained undo/redo contains precise inverse payload, semantic exceptions and required structural holds. A native publication Delta conveys applicable qualified changes and currently eligible detail at the owner's scope. The conceptual NativeOperation includes actual target, intended operation and expected source revision with applicable eligible origin; it is no new universal command interface. Fields identify relations of state, without assuming concrete residency or schema.

Each consumer borrows actual scoped authority according to current owner, lease/offer and participation. A binding and mounted occurrence have separate identities and lifetimes. Native editor authority is scoped to actual source; receiving placement or local presentation state grants no arbitrary source permission. [DocumentSessionAuthority](../../../semantica/entities.xml#DocumentSessionAuthority) governs native writer responsibility independently of these consumers.

## The Document Editor owns one instance

[Independent instances](../../../verification/document-instantiation-ii/commission.smp#Independent-Instances) preserve the authored owner. Interpret the owner argument of every operation below within the exact issuing writer. Flint manages tabs. Folio uses admitted capabilities of its designated editor. A host supplies no independent history.

~~~algorithmica
on author, Undo or Redo through client L
  resolve L's actual editor, check active epoch, revision, operation and participants
  dispatch through its writer, keeping input composition and shell history separate
  publish to this instance's eligible views and intentional dependent connections
  compare its content with its own checkpoint, leave independent editors alone
~~~

Current managed use assumes a sole human author. Future concurrent AI authoring needs independent human permission at effect, with separate Save permission. [DW-071](../../../semantica/deferred.md#dw-071-authorial-permission) retains the future decision without widening today's admission.

## Authorial effect timeline

~~~algorithmica
export operation submitNativeOperation(owner: OwnerGuid, expected: OwnerRevision,
                                       origin: QualifiedEligibleOrigin, request: NativeOperation)
  capture actual target, operation, expected revision and eligible origin
  receive under owning writer guard
  refuse before authoritative installation when ordinary source, permission,
    registration, revision or target conditions fail
  prepare actual affected text, relationships, components, headers and Segments
    stage exact native splice (NativeSplice) and relevant RebasePlan via prepareRebase
    preserve affected reversible before-images and structural holds
    distinguish exact no-op from Standoff-only or masked authored contribution
  apply actual final admission under Q01 and applicable policy
    preinstallation refusal preserves eligible native state
  install prepared admitted changes coherently under the writer
    install text, affected components, relationships and local extent membership
    use installRebase for applicable local extents within this same installation
    install affected native catalogue (AuthoredHeader and AuthoredSegment) and structure state
    advance affected revisions, retained history and authored content identity
    on unexpected prepared installation failure:
      report fatal installation-failed; seal affected owner
      withhold incoherent partial publication
  publish NativePublicationDelta, applicable component/relationship changes
    when a native splice is published, eligible consumers followNativeTextPublication
  publish owner revision and dirty change where applicable
  release retained detail and eligible deferred membership holds at owning boundary
  return actual native writer outcome
~~~

These statements compose the local text and Standoff operations around one writer; they do not introduce an additional transaction or mandatory caller preflight. [Q01](../../../verification/exegesis-i/authority-capabilities/acceptance.md#q01-actual-effect-admission) requires actual applicable permission and independently governed source eligibility at effect admission unless an expressly authorised grant has a different lifetime. Ordinary command submission can refuse. Direct callable mechanism and qualification remain pending (P01 held).

**Current materialisation.** The native writer holds its busy/revision guard across preparation, installation and synchronous publication. Input and origin, active target, expected revision, registered type/policy and final participant admission are checked; installation admits no provider/caller callbacks. All touched participant state, revision and history precede publication. Preinstallation refusal can restore the provisional allocator while eligible. An unexpected failed installer may already have written part of canonical state. The sealed owner refuses further ordinary access, with no implied rollback or safe Undo. Independent owners survive. DW-064 retains separate damaged-writer recovery design. Current publication detail is valid through that synchronous publication with actual scope and identity checked. Listeners own their registrations; withdrawn/failed registration is skipped or detached under existing contract.

**Combined-operation discriminator.** Ordinary scalar splice checks ordered gaps, reads affected removal and UTF-16 origin, prepares local buffer and Standoff exceptions. Exact equal replacement alone can be a no-op. In the admitted combined replacement-with-annotation path, equal eligible wording can still install a new semantic Property. Changed wording must validate both new grapheme seams; the operation refuses if it would retire an existing extent or intersect an extent authored outside that Block. These special rules govern the combined operation, with ordinary native rebasing retaining its registered policies. Installed authored header/value changes remain meaningful even when effective presentation is masked. A typed Entity choice needs independent upstream target admission under [FaithfulReferenceAuthorship](../../../semantica/revisions/emergence-iib-final.xml#FaithfulReferenceAuthorship).

## Replay and checkpoint

~~~algorithmica
operation replayNative(owner: OwnerGuid, expected: OwnerRevision, direction: "undo" | "redo")
  borrow next retained inverse or forward entry within same eligible writer
  prepare exact affected edit and applicable authorial identities
  admit and install through same coherent writer
  move retained entry between history branches
  restore entry's before/after authored content identity; advance publication revision
  publish native Delta and owner dirty transition to current eligible consumers

type NativeSaveCapture = {
  exactAuthoredImage: ExactAuthoredImage
  savedRevision: OwnerRevision
  capturedContent: AuthoredContentIdentity
}

operation captureExplicitSave(writer: WorkingNativeOwner): NativeSaveCapture
  end applicable coalescence
  capture actual authored image, exact R_saved and authored content identity
  delegate independent native file outcome to Native Save authority

operation acknowledgeConfirmedCapture(writer: WorkingNativeOwner,
                                      capture: NativeSaveCapture,
                                      order: AcknowledgementSequence)
  compare confirmed capture order under existing native file/checkpoint contract
  acknowledge captured token only when newer than last confirmed capture
  no regression from delayed older confirmation
  dirty(writer) = writer.content differs from writer.checkpoint.captured
~~~

A capture's exact authored image is the existing complete authored state under the admitted wire contract; the conceptual record only names the relevant information. Native file acknowledgement is independently governed by [NativeCheckpointAuthority](../../persistence/native-save/contract.xml#NativeCheckpointAuthority). The writer may already contain subsequent changes when the capture is acknowledged. Replay can reach a captured content identity at a newer revision. Native Save is manual; ordinary authoring has no implicit file write or derived publication.

**Current journal materialisation.** HistoryJournal in stock owners retains at most 512 entries with budgets of 4,000,000 combined UTF-16 text and immutable semantic units and 65,536 exceptional Segment/damage/component records. Direct owners may be unbounded where configured. Adjacent insertions sharing applicable source Block, occurrence and typing group within 750 ms can coalesce without explicit Property changes. Save capture ends that group. Effective new edit discards redo, releases retained structural claims when their scope ends, and evicts whole entries as policy requires. Replay transfers retained payload between branches without recharging it. Retired authored objects held for structural inverse remain appropriately retained until final release. These are current materialisation policies; replay depends on actual retention and owner eligibility.

## Native source and dependent views

~~~algorithmica
opaque type EligibleSourceOffer
opaque type SourceBinding
opaque type OccurrenceIdentity
type DependentOccurrence = {
  occurrence: OccurrenceIdentity
  boundSource: QualifiedBlockIdentity
  capturedSource: SourceAtRevision
}

operation admitSourceOccurrence(binding: SourceBinding, actualOffer: EligibleSourceOffer): DependentOccurrence
  qualify native bound source (D,B), receiving context and mounted occurrence
  admit only currently eligible read/authoring repertoire
  read-only downgrade retains eligible read
  obtain exact current source revision and dependent delivery subscription

operation onEligibleOccurrenceInput(view: DependentOccurrence)
  translate exact local directed selection from actual browser/native space at R
  capture DirectedScalarSelection and intended native operation
  submitNativeOperation to actual D under current source authority
  D installs one effect and retained native history update when admitted
  native Delta follows to each eligible occurrence
  each updates own logical selection, projection, geometry, optional rendering
  active occurrence alone projects its native browser selection

operation retireOccurrence(view: DependentOccurrence)
  release dependent subscriptions, local input/geometry, temporary effects and leases per scope
  preserve independent active source writer, peers and authored receiving binding

operation laterMount(binding: SourceBinding)
  obtain fresh applicable source authority and revision; read current source state
~~~

Actual mounted Text Echo supports scoped replacement and local Standoff creation under source/receiver rechecks and final applicable source policy via issued lease. Retirement/downgrade excludes retired writes; scoped observation follows source revision. It provides no general arbitrary write capability. Native Undo/Redo propagates source Delta. Separate receiving-placement operations remain receiving-authored. Ordinary split pane uses independent view over shared tab resource and retains its own dormant directed selection and disposal. Focus, selection, transient IME and geometry have separate effect lifetimes and do not author native state or dirty changes. Frame eligibility and exact occurrence geometry remain independently governed.

**Whole-to-parts-to-whole.** One [shared edit and independently retiring views](scenarios.md#j2--one-source-edit-and-independently-retiring-views) scenario pins the same QualifiedBlockIdentity/OwnerRevision to native scalar extent, local Standoff and source history. Its second occurrence receives the Delta under its independent eligibility, with its own layout and input. [Editor to Save to CARDex](scenarios.md#j1--editor-to-save-to-cardex) follows actual captured revision through file receipt to verified derived generation, including incomplete publication. A retained view's equivalent wording or geometry supplies no native identity, and an independently enriched or retired Graph record has separate authority.

## Work, transport and persistence

| Owner / affected unit | Required work and residency |
| --- | --- |
| Native writer / operation and affected records | Work follows changed text extent, exact anchor exceptions, touched catalogue, relationship and component state; no unrelated owner/corpus scans, whole-owner snapshot or unrelated persistence during ordinary typing. Wide edit, explicit combined seam context and real structural dependencies can widen affected work. |
| Journal / retained edit, branch and holds | Exact inverse payload and exception records, retained content tokens and only required structural holds; finite policy releases eligible history claims. Native replay touches its admitted retained operations. |
| Coherent native Delta / actual eligible recipients | Preserve required authoritative observation and scoped change; optional before-image detail at current publication only as demanded; no duplicate source command through views. |
| Mounted occurrence / eligible local demand | Local selection, geometry, input and disposable projection, actual reflow/measurement when needed; optional effects may be cancelled after eligibility retires. |
| Native capture / explicit Save | Independent full authored image where actual Save needs it, pinned token and actual file replacement. Derived work separately follows verified saved generation; ordinary editor mutations cause neither file writes nor derived publication. |

The [I-009 source locators](../../../verification/exegesis-i/editor-architecture/selected-source-references.tsv), accepted [source observations](../../../verification/anamnesis-i/core-sdk.md) and [historical evidence](../../../verification/exegesis-i/editor-architecture/selected-evidence-references.tsv) preserve actual pins. Shared authority is retained in [contract](contract.md). This candidate preserves actual work, failure and lifetimes; source admission mechanism and safe damaged writer recovery retain their separate decision boundary.

## Editor Root Independence I · approved scope

[Independent Text presentation](../../../verification/editor-root-independence-i/stage-a.alg.md) borrows an admitted writer. Root choice creates no grant or resource. [Cold entry and retirement](../../../verification/editor-root-independence-i/corrective.alg.md) preserve actual authority, history and explicit Save.

D2 · [Shared writer timeline](../../../verification/editor-root-independence-i/stage-b-composition.alg.md)

~~~algorithmica
one admitted independent graph -> one writer and one native journal
  eligible author at any presented root -> next graph entry including sibling moves
  withdrawn or read-only -> refuse without advancing either history side
  restore retired individual -> same native identity, fresh active borrow
  no Document binding or Save capability follows
~~~

[Stage C authority](../../../verification/editor-root-independence-i/stage-c-decisions.md) · R1 requires explicit source reconfirmation and fresh submission. R3 acknowledges the installed joint edit before delivery, with one inverse.

[Stage C Correction I](../../../verification/editor-root-independence-i/stage-c-correction.smp)

~~~algorithmica
on refused closed-profile annotation
  retain both exact authored images, revisions and Undo and Redo states
  no transaction, publication or receiving capture
on admitted annotation -> ordinary native draft journal only
~~~

[IMP-I-034 · scoped acceptance](../../../verification/editor-root-independence-i/acceptance.md) — One independent journal precedes a joint receiving edit for the fresh Gloss and first use. Source unlink preserves the Gloss.

## Contextual Note · DW-018 construction under review

[Approval II and R1](../../../verification/satellite-block-contextual-note-creation-i/construction.smp#Approved-Core-Delta) · [Capture, journal, refusal and resolution](../../../verification/satellite-block-contextual-note-creation-i/recovery.alg.md)

~~~algorithmica
given a current Flint point nomination in the original Open
  independent native Text and its emphasis → draft journal only
  explicit Commit → prove the chosen Page placement and exact first point together
    recheck actual issuer, source edit, receiver seed edit, receiver structure and nomination
    stale or refused → keep independent work, no receiving journal movement
    installed → one inverse for authored content, new membership and point
    interrupted or acknowledged but unreadable → no automatic retry
  replay the original identities, preserve an existing group and earlier siblings
  later unlink affects only the use
~~~

## Confirm one local conceptual relationship

[IMP-I-035 · scoped acceptance](../../../verification/conceptual-relationship-and-graph-structure-recovery-i/acceptance.md#accepted-scope) · [Approved B and R1](../../../verification/conceptual-relationship-and-graph-structure-recovery-i/recovery.alg.md) · [Authority](../../../verification/conceptual-relationship-and-graph-structure-recovery-i/construction.smp#R1-Confirmation-Isolation)

~~~algorithmica
confirm one reviewed directed edge in the issuing invocation
  require identical live lease, Open epoch, owner, revision and invocation
  recheck endpoints, exact old and proposed images, edited ID and other matching IDs
  exact duplicate → require deliberate override for this proposal alone
  consume once through registered command, bind detached effect to actual lease
  under writer guard verify materialised effect and applicable grants
    create → root structure and root edit
    change → leaf edit retaining descriptor and member IDs
    remove → root structure, exact leaf only
  failed proof → no publication, dirty change or history movement
    even a second Open with identical saved records and revision cannot confirm
  success → one reversible effect, replay actual identities without renewing proof
~~~

## Glossary

- [Commit](../../../ontology/glossary.md#term-commit) — Admitted native authored effect with coherent observation.
- [Revision](../../../ontology/glossary.md#term-revision) — Advancing native owner publication identity, distinct from content equality.
- [Checkpoint](../../../ontology/glossary.md#term-checkpoint) — Captured authored state subject to exact independent acknowledgement.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — Mounted source or dependent presentation with local authority and lifetime.
