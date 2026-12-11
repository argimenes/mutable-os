# Emergence III-B — Development Through Architectural Generics

Executable candidate `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` is submitted for architectural review. The adopted III-B revision adds two assertions and five scenarios. The extended Semantica V proposal validates three patterns, ten specialisations and three authored compositions. [Adopted requirements](../../semantica/revisions/emergence-iii-b.xml) · [Experimental proposal](../../semantica/proposals/semantica-v-architectural-generics.experimental.xml)

## Findings and implementation

**Blocking authority defects at the baseline.** A narrower Document negotiation could expire while the native resolver was waiting. The resolver then constructed a lease that ResourceService had to dispose. An Adoption already sent to the host could install its destination after the Gateway withdrew. Both occurred at the native authority after Application-level eligibility had expired. The counterexamples distinguish native construction or installation from a final promise rejection. [Baseline controls](evidence/exact-baseline.tap)

| Owner | Change and preservation |
|---|---|
| Document Gateway and native resolver | ResourceService passes the pending negotiation to the existing resolver at open and create. The resolver releases an expired pin before constructing the lease. Route ownership checks the original grant. Delivered clients retain exact identity, shared writer state, conditional Save and dirty-last-owner protection. Explicit Flint duplication uses a live client as a source and separately admits the new client's grant. |
| Adoption and local folder | Adoption relays its lifetime through the existing transport and pins the source lease and Cabinet selection interval. The host checks the live request, exact root and source grant immediately before exclusive installation. A pre-install refusal uses the existing journal to release staged assets. After installation the journal verifies and preserves the outcome even when ordinary delivery retires. The browser has no replayable Adoption receipt. Fresh acquisition can verify the existing binding and a repeat destination is refused. |
| Graph Gateway and SQLite | A settled physical result stays in the in-flight index until the final reader takes delivery or withdraws. Search pages now use that boundary. A mutation can affect page membership or order, so pending searches invalidate by family. Exact Entity work invalidates by affected identity. Joined semantic inspection also invalidates when an Entity endpoint can affect its result. SQLite keeps ownership of mutation, receipt and ordered notice. |
| Mention projection | Edition demand is checked after Cabinet identity establishment can notify an existing observer. An arriving demand that retires during that notification cannot keep the projection alive. After the final consumer releases it, a cold acquisition reads current authored membership. Ordinary typing retains the delta-based path. |

The Graph contract has no additional per-Application read filter within one admitted role on the same transport and Cabinet activation. The host's ticket pins the exact root and role, the Gateway keeps distinct activation and role cohorts, and qualified reference reads retain their own Cabinet and Entity identities. The tests distinguish another Cabinet with an equal Entity GUID, reactivation of the original Cabinet, separate roles, last-interest withdrawal and work unaffected by a commit. [Graph implementation](../../chrysalis-i/mutable/graph-gateway.mjs) · [Shared delivery](../../chrysalis-i/mutable/shared-knowledge-reads.mjs)

## Qualification and preservation

| Scope | Passing witnesses |
|---|---|
| Graph read and observation | `Graph.SharedEligibleRead`, `Graph.CancelOneWaiter`, `Graph.CacheScopeIsolation`, `Graph.CacheFillAfterMutation`, `Graph.UnavailableNotMissing`, `Graph.SameCabinetReactivationLateRead` and `Graph.InterestRetirementAcrossObservedCommit`. Tests hold actual SQLite snapshots in the transport, separately sweep the in-process delivery boundary and check current results after replacement. Delete and restore use the canonical maintenance authority between Graph activations. |
| Established outcomes | `Gateway.EventsAcknowledgedOutcome` and `Gateway.EventSubscriberIsolation`. A refused write makes no notice. Losing a reply after a real install and retrying the same operation preserves the original Actor and audit receipt. Duplicate and older notices leave the healthy observer's view current. |
| Native Documents | `DocumentGateway.SharedSession`, `DocumentGateway.ReleaseOneLease`, `DocumentGateway.DirtyEviction`, `DocumentGateway.IndependentPresentation`, `DocumentGateway.OfflineKnowledge`, `Document.KnowledgeOffline`, `DocumentGateway.NarrowNegotiationRetirement` and `DocumentGateway.AdoptionRetirementAcrossCommit`. The real HTTP witness observes request close while prepared storage is held. Native tests exercise both sides of installation, an independent dirty peer and preserved source bytes. |
| Mention demand | `MentionProjection.CardexLERAgreement`, `MentionProjection.ResonanceWithoutLER` and `MentionProjection.RetireAndReacquireDemand`. Chrome LER and CARDex agree on scalar and qualified local membership. Native tests preserve independent Ink demand and show zero subscriptions after final release. A fresh demand includes intervening authored changes and isolates equal foreign GUIDs. |

Production Chrome exercised shared Flint presentations with independent typography and browser focus while Cabinet Knowledge was unavailable. Edit, Undo, Redo, manual Save and reopen succeeded with original authored reference values intact. Derived diagnostics created no dirty state or persistence, and editing made no Knowledge requests. [Offline Document browser witness](evidence/document.json) · [Focused cases](evidence/focused.tap)

TypeScript, 78 focused cases, 404 Chrysalis tests and 147 SQLite tests passed. The original Research Cabinet supplied read-only clones. Chrome exercised reference rendering, LER and CARDex agreement, Ink resonance after closing LER, explicit interpretation, Profile receipt recovery, route retirement and an independent installed Application. An interim run had the earlier Chrome teardown stall after emitting results. The unchanged witness on the final candidate returned identical results and exited cleanly. Four sampled original files retained their SHA-256 fingerprints and file presence. [Regression evidence](evidence/regressions.txt) · [Research Cabinet](evidence/research.json)

The 64- and 512-group Flint/LER results matched III-A.1 byte for byte. In both workloads, twelve ordinary edits caused zero file requests and zero LER row changes. Each of four authoring lookups requested one Entity. No unrelated row was recreated or modified. [64 groups](evidence/ler-64.json) · [512 groups](evidence/ler-512.json)

## Review and remaining scope

The controlled failures include native lease construction, pre-install Adoption, obsolete coalesced and direct search delivery, and synchronous mention retirement. Seven clean controls passed and all seven deliberately mutated witnesses failed in disposable source archives. The independent reader confirmed the Document fixes and reproduced the direct search gap before its repair. [Independent source review](evidence/independent-review.md) · [Mutation controls](evidence/mutation-probes.json) · [Scenario-level change review](evidence/change-review.md)

The native installation decision uses the last eligibility check observable by the executing host. Once it issues the exclusive link, request retirement affects delivery while storage verification continues. Knowledge changes made outside the observed authority have no inferred commit notice. The test observes external canonical maintenance through fresh activation. A changed-page response can be retried while the acquisition is eligible. The change review still marks adjacent instrument lifecycle and Identification escalation scenarios for complete scenario-level evidence. III-C and III-D retain their own programme. [Architectural Generics assessment](generics.md)

## Glossary

- [Adoption](../../ontology/glossary.md#concept-adoption) — verified publication of an external working image into a Cabinet.
- [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — exact selection interval owning current access.
- [Lease](../../ontology/glossary.md#term-lease) — one client's independently governed native resource access.
- [Projection](../../ontology/glossary.md#concept-projection) — derived state rebuildable from authoritative records.
