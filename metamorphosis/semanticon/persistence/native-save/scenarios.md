# Native Save · Discriminating cases and evidence

Status: authorial discriminators derived from existing approved obligations and prior reconciliations. These explain the module and do not commission new execution. Each example preserves the relevant independent authorities.

## Independent Opens at one binding

[IMP-I-027](../../../verification/document-instantiation-ii/commission.smp#Save) distinguishes a verified file predecessor from the two local content checkpoints.

~~~algorithmica
Open A and B from T0
capture A1 at revision 2, B1 at revision 1
install A1 against T0 → T1
edit A2 before acknowledging A1 → A stays dirty against A1
install B1 against T1 → T2, B clean, A unchanged
Undo A to A1 → A clean, file still B1, fresh C reads B1
replace file externally with unexplained T3 → next conditional Save against T2 refuses
~~~

## Capture A, edit B, then acknowledge A

A live authorised Document captures A on explicit Save. While the file write is pending, the author makes a newer edit B. The provider acknowledges A. The captured checkpoint advances to A; the resident contains B and remains dirty. An eligible undo returning exactly to A may be clean despite a newer publication revision. Native acknowledgement does not install a new authored edit, nor acknowledge the newer bytes. A single other mounted view does not acquire its own competing file checkpoint.

For successive Saves of A and then B on the same binding, confirm the newer B checkpoint. A delayed older completion for A leaves that checkpoint intact. If A was unresolved when B was captured, reconcile A first under the bound file contract; B’s eligible actual replacement uses the predecessor established by reconciliation. A competing file remains a conflict. The order belongs to captures and admitted replacements, so a genuinely later capture restoring earlier content through Undo remains eligible. This illustrates the existing ordering contract and source, not a new execution. [History.checkpoint (S12)](../../../chrysalis-i/core/document.ts) · [boundFile (N07)](../../../chrysalis-i/application/storage.mjs).

Governing [NativeCheckpointAuthority](contract.xml#NativeCheckpointAuthority), [ConditionalReplacementAcknowledgement](../../../semantica/revisions/emergence-ib-final.xml#ConditionalReplacementAcknowledgement), [DocumentNegotiationAndLeaseIndependence](../../../semantica/revisions/emergence-iii-b.xml#DocumentNegotiationAndLeaseIndependence). Actual selected capture/receipt explanation in [IV F3](../../../verification/anamnesis-iv/native-save-reconciliation.md#f3--branch-after-acknowledged-native-file), with N04/S12/S13 source locators. [DesktopInterruptedReceiptQualified](../../../semantica/evidence.xml#DesktopInterruptedReceiptQualified) at executable `e53faf30fcfc2c8c917acf4e3bac66b6cb40c84e` qualifies captured receipt and pinned file behaviour within its existing interrupted and intact controls. The concrete user edit timing is an architectural illustration, not a new witness.

## Refusal, uncertain replacement and verified acknowledgement

Save submits eligible intent and captured bytes. The actual conditional replacement uses the binding’s then-current acknowledged predecessor T (or admitted absence). An actual authoritative refusal or competing predecessor establishes no new checkpoint. If the response is interrupted after installation, the caller may be uncertain. An eligible exact read-back showing captured bytes establishes the verified-content acknowledgement under the file contract. If read-back exposes a competing token, preserve the conflict and competing file; an unavailable read leaves unresolved outcome for the existing explicit retry. The author cannot infer success or failure merely from an ambiguous result or transfer a stale grant into a later operation.

Governing [ConditionalReplacementAcknowledgement](../../../semantica/revisions/emergence-ib-final.xml#ConditionalReplacementAcknowledgement), [CommittedOutcomeIntegrity](../../../semantica/entities.xml#CommittedOutcomeIntegrity), and [actual admission principle](../../../constitution/principles.md#authority-and-coordination). [DesktopInterruptedReceiptBaseline](../../../semantica/evidence.xml#DesktopInterruptedReceiptBaseline) at `a16d8e219d12070d94d8a293ce6c5aa7489e48a5` preserves the historical contradictory interrupted-response witness; the corrected `DesktopInterruptedReceiptQualified` at `e53faf30fcfc2c8c917acf4e3bac66b6cb40c84e` reports 72 checks. Exact byte read-back establishes content at that read boundary, with stronger durability and writer attribution separately evidenced.

## Native success with independent secondary failure

A contains an authored link to a retired or unavailable Entity E. Graph service or derived index intent/publication is unavailable; A is otherwise eligible and the conditional file install succeeds. The actual native receipt establishes A's checkpoint. The mark remains authored and its original qualified Entity identity survives. Complete derived coverage remains unavailable or partial with independent retry where supported. If arrangement publication fails after the acknowledged file, report its separate failure. The approved independent outward Save acknowledgement must remain meaningful to the eligible caller. Today's Flint notice can be suppressed by arrangement failure while the installed checkpoint is clean; DW-050 remains pending. A genuinely inconsistent native writer under DW-064 refuses capture independently.

Governing [Primacy of Local Persistence](../../../constitution/principles.md#primacy-of-local-persistence), [DocumentReferentialIndependence](../../../semantica/revisions/emergence-iib-final.xml#DocumentReferentialIndependence), [VerifiedNativeStandoffSource](../saved-source-index/contract.xml#VerifiedNativeStandoffSource), [NativeIndexPersistenceI.Interruption](../../../semantica/scenarios.xml#NativeIndexPersistenceI.Interruption), [StandoffPersistenceI.Discovery](../../../semantica/scenarios.xml#StandoffPersistenceI.Discovery). [PersistenceICardexJourney](../../../semantica/evidence.xml#PersistenceICardexJourney) at `a001a2a9f13e1784bdb7c15575ae851ce9d804de` exercised independent Graph and native Save authorities and zero Knowledge requests during its typing/Save witness. [PersistenceIIACardex](../../../semantica/evidence.xml#PersistenceIIACardex) at `ecbf3d966838810007364acb2033e958b4a84ccb` exercised authored qualified references across Cabinets. [IV acceptance](../../../verification/anamnesis-iv/native-save-acceptance.md) confirms current notice/arrangement source discrepancy. Existing [DW-050](../../../semantica/deferred.md#dw-050-independent-native-save-acknowledgement) and [DW-064](../../../semantica/deferred.md#dw-064-document-mutation-failure-recovery) preserve decision/qualification boundaries.

## Superseded saved generation and independent Knowledge

A is acknowledged and its derived preparation is delayed. B subsequently replaces the file with a new acknowledged token, removing a mark M. An old A attempt cannot publish A as B's current edition or make an old M posting current. Incomplete coverage is visible even on an empty result. When eligible B preparation completes, exact addressed reads pin the verified current head and appropriate rows. Independently authored Graph association R to M survives under its own authority, subject to its applicable retirement contract. Later intent or cleanup failure can still leave a gap with targeted recovery, while each confirmed native receipt stands.

Governing [VerifiedNativeSavedEdition](../saved-source-index/contract.xml#VerifiedNativeSavedEdition), [ManagedNativeIndexEconomy](../saved-source-index/contract.xml#ManagedNativeIndexEconomy), [IdentityRealignmentII.SavedEditionRecovery](../../../semantica/scenarios.xml#IdentityRealignmentII.SavedEditionRecovery), [StandoffPersistenceI.Reconciliation](../../../semantica/scenarios.xml#StandoffPersistenceI.Reconciliation), [NativeIndexPersistenceI.Sparse](../../../semantica/scenarios.xml#NativeIndexPersistenceI.Sparse) and [NativeIndexPersistenceI.Interruption](../../../semantica/scenarios.xml#NativeIndexPersistenceI.Interruption).

[IdentityRealignmentIINativeWitness](../../../semantica/evidence.xml#IdentityRealignmentIINativeWitness) at `077486c0c412e417ac46dcc45d6593a23589c37a`, [StandoffPersistenceISavedCorpusWitness](../../../semantica/evidence.xml#StandoffPersistenceISavedCorpusWitness) at `e6963bb5ea38c642dc444f20f31c40b6f523f68f` and [StandoffPersistenceIEarlyCoverageRecovery](../../../semantica/evidence.xml#StandoffPersistenceIEarlyCoverageRecovery) at `3ceb2c3e6b2f0e41272a2f1a1de5e7807d972c97` cover their historical identity, saved-generation and coverage scopes. [NativeIndexPersistenceI-StaggeredRetryWitness](../../../semantica/evidence.xml#NativeIndexPersistenceI-StaggeredRetryWitness) at `0951b19be55ee14a484f8ed2b6402c9b40837203` is the scoped two-binding simulated-clock retry witness. Native Index 50/51 and independent baseline Claim-detail failure DW-037 remain as reported. DW-038 fulfilled within the authorised staggered scope; production retry latency and all outage interleavings remain unqualified.

A supported first Save of a newly bound native Document can establish its file despite route membership being absent; subsequent service and arrangement publication obey [FirstSaveAdmission](../../workspace/resource-routes/contract.xml#FirstSaveAdmission). Legacy equal-local-ID owners remain distinct under [CanonicalNativeDocumentIdentity](../../../semantica/revisions/semanticon-i-native-identity.xml#CanonicalNativeDocumentIdentity) and its transitional compatibility witness. Actual migration and legacy retirement remain DW-065.

## Evidence retrieval

Follow the named stable assertion to supporting scenario/evidence entries through the existing [evidence register](../../../semantica/evidence.xml) and implementation annotations in [locations](../../../semantica/locations.xml). The [accepted IV report](../../../verification/anamnesis-iv/native-save-acceptance.md), [Native Index acceptance](../../../verification/native-index-persistence-i/acceptance.md) and [I-006 acceptance](../../../verification/exegesis-i/persistence-recovery/acceptance.md) preserve precise previous result and limits. Source and evidence pins used by the integration are recorded in the [integration assessment](../../../verification/semanticon-integration-i/integration-review.md). No product witness was re-executed here.

## Glossary

- [Witness](../../../ontology/glossary.md#term-witness) — attributed evidence at the actual revision and scope.
- [Checkpoint](../../../ontology/glossary.md#term-checkpoint) — exact captured native content accepted by confirmed file outcome.
- [Revision](../../../ontology/glossary.md#term-revision) — identified authored state, independent of current storage token.
