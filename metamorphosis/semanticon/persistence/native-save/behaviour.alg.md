# Native Save · Algorithmica

Status: maintained architectural expression of approved meaning. Materialisation notes describe the selected current implementation. Accepted structural placement and ordering clarification under [Integration I-002](../../../verification/semanticon-integration-i/acceptance.md). See [intent and applicable contracts](intent.md), [NativeCheckpointAuthority](contract.xml#NativeCheckpointAuthority) and [scenarios](scenarios.md).

## Authoritative and derived state

Let `D` be the admitted native Document owner and `K` its pinned Cabinet storage binding (namespace and filename). The Document's content identity changes on meaningful authored content change; an undo may return to an earlier content identity at a later publication revision. A capture holds authored bytes, the exact captured content identity, and a checkpoint acknowledgement appropriate to it. Current working state may advance while the capture is in flight. The condition for dirty is a comparison of current content identity with the acknowledged content checkpoint. Incremental dirty state keeps ordinary typing independent of serialization.

The binding holds last confirmed provider token T (or admitted absence). T identifies a stored generation in its provider contract, distinct from the Document's logical identity and publication revision. An unresolved replacement retains exact capture and relevant binding/recovery identity under the existing contract. It must be compared against that binding before a later replacement can establish a different acknowledgement.

The derived index owns complete saved-edition heads and affected-owner projections. Verified source image, qualified owner, pinned binding and exact saved token establish the projection input. Pending work and known gaps fence exact current coverage. Arrangement and presentation have separate owners, state, acknowledged storage and lifetime.

## Intended flow and meaningful ordering

The operation and data names here describe contracts. The notation expresses causal relationships, without selecting a new public API or prescribing scheduling beyond those relationships.

~~~algorithmica
Submit explicit Save(D, eligible native lease, K)
  receiving authority admits applicable command/source/target conditions
  obtain immutable authored image A and exact checkpoint for A from coherent D
  retain applicable in-flight native operation pin

Conditional replacement(K, A)
  coordinate successive attempts for the same binding K
  reconcile any earlier unresolved replacement for K through its existing contract before admitting the next replacement
  obtain the then-current acknowledged predecessor T (or admitted absence)
  prepare native image, conditionally verify actual predecessor and owner/binding
  retain economical secondary publication intent where possible
    failure of secondary bookkeeping leaves independent coverage incomplete
  at actual file effect admission apply file safety, root, binding and authority
    definitive refusal => preserve previous confirmed checkpoint; return refusal
    otherwise install A under owning file authority

Receipt for A
  complete admitted provider receipt => acknowledge exact token and checkpoint A
  unconfirmed result =>
    if eligible exact read-back at K matches A:
      acknowledge A at verified-content strength
    else if actual token conflicts with predecessor:
      preserve competing file and report conflict
    else:
      retain/resolve unconfirmed state using existing explicit retry contract
      no advancement without eligible evidence

On confirmed outcome A
  update the authoritative binding token consistently with the admitted replacement order
  acknowledge A’s exact captured checkpoint only if it is newer than the last confirmed capture
  ignore an older or already confirmed completion for checkpoint advancement
  dirty(D) = currentContentIdentity(D) differs from acknowledgedContentIdentity(D)
  independently convey native Save acknowledgement to eligible caller
  release operation pin according to its owning contract

  independently offer verified saved A for managed derived publication:
    prepare affected-owner projection from admitted image or eligible verified source
    at commitment verify exact current binding, generation and applicable authority
    if eligible commit complete edition; handle matching pending bookkeeping
    if failure or known supersession preserve truthful incomplete/current coverage
    exact read uses one coherent saved-head and addressed-row read boundary

  independently applicable arrangement operations:
    admit eligible stored pending first routes where contract calls for it
    publish Workspace then Desktop under their own owning storage contract
    report their separate acknowledgement/failure and applicable retry
~~~

A definitive refusal installs no new acknowledged checkpoint. A successful write can precede an ineligible or lost acknowledgement. Exact read-back establishes the captured bytes at the read boundary and is distinct from a stronger complete durability receipt. The binding's then-current acknowledged predecessor and conflicting token rules determine retry eligibility. Successive replacements of one bound file follow the owning authority’s admitted replacement order; confirmation identifies the exact capture. A delayed older completion cannot regress a newer confirmed checkpoint. This order follows admitted replacement and capture identities, independently of numerical storage tokens, publication revisions or array positions. A genuinely later capture can restore earlier content through Undo and be acknowledged. No duplicate or unconditional overwrite follows from uncertainty. The Document's actual checkpoint refers to the successful capture even when a newer edit is pending. A later independent domain effect can legitimately change stored or derived state.

Receipt and derived work share the actual acknowledged file outcome as a premise, with separate output eligibility. Index preparation and caller receipt delivery have no prescribed total order after the authoritative file acknowledgement. An older derived attempt must never be represented as the newer current generation; known incomplete coverage is disclosed even if a query yields no rows. Arrangement can fail while Save succeeds. Authorial native references survive independent Graph changes. Current Knowledge reads and future outcome recovery remain independently admitted.

## Unit, residency and economic obligations

| Unit / owner | Required work and residency |
| --- | --- |
| Captured authored image / native writer and Save pin | One coherent explicit Save capture, including authored members and wire values. The cost follows captured authored content; retain exact bytes and checkpoint only for applicable in-flight or existing unresolved recovery. Ordinary keystrokes use local dirty tracking, with no full Save capture or vault scan. |
| File replacement / actual folder and binding | Operate on one named target and its predecessor under applicable conditional checks. Transfer/stage captured bytes and make the required durable write. Exact recovery read when uncertainty warrants it; ordinary acknowledgement needs no gratuitous second read. |
| Derived generation / Cabinet | Reuse admitted image where eligible. Compare affected owner's persisted inputs, compute changed Blocks, marks, pages and other affected records, install only required differences plus coherent head. CPU, store access and temporary memory follow affected owner and demanded read extent; known-work retry and established-store discovery remain scoped. |
| Arrangement / owning shell | Independently capture and publish actual arrangement where its contract calls for it. Admission, storage outcomes and presentation state follow their own owners. |

These are the existing economic obligations of [Representation Reuse](../../../constitution/principles.md#representation-reuse), [Primacy of Local Persistence](../../../constitution/principles.md#primacy-of-local-persistence) and [ManagedNativeIndexEconomy](../../../semantica/revisions/exegesis-i-index-economy.xml#ManagedNativeIndexEconomy). Full native image capture and affected-owner comparison at Save cadence are different work units than typing and unrelated corpus discovery. No blanket extra scan, history capture, cross-store transaction, revalidation of every external file or new journal is implied.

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
