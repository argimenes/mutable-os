# Semantica change review

Baseline `0af60b7c009edbb4a7df8d32b613d72ee20afd57`

Candidate `412e61a317da1a24775b2d3471a84d1c2652586b`

## Changed implementation sites

- `anchor:cardex.observe-record` · `metamorphosis/chrysalis-i/mutable/cardex.mjs:298` `afc89f6a7b27` → `metamorphosis/chrysalis-i/mutable/cardex.mjs:299` `22ed62d1a3d1`
- `anchor:cardex.retain-uncertain-operation` · `metamorphosis/chrysalis-i/mutable/cardex.mjs:76` `afc89f6a7b27` → `metamorphosis/chrysalis-i/mutable/cardex.mjs:76` `22ed62d1a3d1`
- `anchor:edition.refresh-profile-typography` · absent → `metamorphosis/chrysalis-i/extensions/reading-typography.mts:102` `c572b7dc2fc6`
- `anchor:edition.resolve-typography` · `metamorphosis/chrysalis-i/extensions/reading-typography.mts:40` `9cfad7573067` → `metamorphosis/chrysalis-i/extensions/reading-typography.mts:42` `c572b7dc2fc6`
- `anchor:identity.bind-cabinet-actor` · absent → `src/knowledge-sqlite/canonical-ledger.mjs:29` `9dd7ececf0f8`
- `anchor:identity.capture-origin` · absent → `metamorphosis/chrysalis-i/host/local-identity.mjs:142` `013834dede61`
- `anchor:identity.select-participation` · absent → `metamorphosis/chrysalis-i/host/local-identity.mjs:87` `013834dede61`
- `anchor:knowledge.discover-capabilities` · `metamorphosis/chrysalis-i/mutable/persistent-knowledge.mjs:61` `98b2ccd8c087` → `metamorphosis/chrysalis-i/mutable/persistent-knowledge.mjs:63` `f827281e6956`
- `anchor:knowledge.lookup-historical-id` · absent → `src/knowledge-sqlite/canonical-ledger.mjs:8` `9dd7ececf0f8`
- `anchor:knowledge.reader-observe` · `metamorphosis/chrysalis-i/mutable/knowledge-contracts.mts:98` `1b115ae235b4` → `metamorphosis/chrysalis-i/mutable/knowledge-contracts.mts:98` `3fb0277e6c4e`
- `anchor:knowledge.writer-contract` · `metamorphosis/chrysalis-i/mutable/knowledge-contracts.mts:116` `1b115ae235b4` → `metamorphosis/chrysalis-i/mutable/knowledge-contracts.mts:116` `3fb0277e6c4e`
- `anchor:persistence.acquire-knowledge` · `metamorphosis/chrysalis-i/mutable/persistent-knowledge.mjs:22` `98b2ccd8c087` → `metamorphosis/chrysalis-i/mutable/persistent-knowledge.mjs:24` `f827281e6956`
- `anchor:persistence.admit-knowledge-recovery` · `src/knowledge-sqlite/foundation.mjs:222` `39f9d5c46fd2` → `src/knowledge-sqlite/foundation.mjs:231` `c2965b2835e1`
- `anchor:persistence.commit-entity` · `metamorphosis/chrysalis-i/host/cabinet-knowledge.mjs:133` `158c02e46274` → `metamorphosis/chrysalis-i/host/cabinet-knowledge.mjs:137` `5204c79c36bc`
- `anchor:persistence.knowledge-grants` · `metamorphosis/chrysalis-i/mutable/cabinet-service.mjs:70` `d4d09542ab6d` → `metamorphosis/chrysalis-i/mutable/cabinet-service.mjs:70` `6d0b0ff16781`
- `anchor:persistence.open-cabinet-knowledge` · `metamorphosis/chrysalis-i/host/cabinet-knowledge.mjs:39` `158c02e46274` → `metamorphosis/chrysalis-i/host/cabinet-knowledge.mjs:43` `5204c79c36bc`
- `anchor:persistence.pin-knowledge-interval` · `metamorphosis/chrysalis-i/mutable/persistent-knowledge.mjs:24` `98b2ccd8c087` → `metamorphosis/chrysalis-i/mutable/persistent-knowledge.mjs:26` `f827281e6956`
- `anchor:persistence.snapshot-knowledge-pair` · `src/knowledge-sqlite/foundation.mjs:148` `39f9d5c46fd2` → `src/knowledge-sqlite/foundation.mjs:157` `c2965b2835e1`

## Affected assertions and declared relationships

- `AttributedKnowledgeCommit`
- `CabinetKnowledgeActivation`
- `CabinetStorageAdmission`
- `CoherentKnowledgeRecoveryPoint`
- `ContinuousKnowledgeCapabilityEligibility`
- `DiscoverableKnowledgeCapabilities`
- `DurableKnowledgeIdentity`
- `IdentificationIsNotAuthorisation`
- `KnowledgeObserverEligibility`
- `KnowledgeWriteOutcome`
- `ParticipantIdentityIndependence`
- `ParticipationLifetimeContinuity`
- `PersistentKnowledgeAuthority`
- `PersistentKnowledgeCommit`
- `PersistentKnowledgeExtensionEconomy`
- `PersistentKnowledgeObservation`
- `ProfilePresentationIsolation`
- `QualifiedKnowledgeObservation`
- `QualifiedKnowledgeReferenceContinuity`
- `ScopedPresentationAssets`
- `UncertainMutationContinuity`
- `anchor:route.commit-restored` uses `concept:DocumentIdentity`
- `anchor:route.document-identity` uses `concept:DocumentIdentity`
- `concept:AdmissionObservationMechanics` uses `concept:ContinuousCabinetActivation`
- `concept:ApplicationHost` owns `concept:ApplicationGrant`
- `concept:ApplicationHost` provides `concept:GrantVerifier`
- `concept:ApplicationSovereignty` governs `concept:AcquireClient`
- `concept:ApplicationSovereignty` governs `concept:PresentationIndependentAcquisition`
- `concept:ApplicationSovereignty` governs `concept:RouteOwnership`
- `concept:CabinetKnowledgeAuthority` uses `concept:CabinetActivation`
- `concept:CabinetKnowledgeAuthority` uses `concept:ContinuousCabinetActivation`
- `concept:CabinetKnowledgeAuthority` uses `concept:KnowledgeRecordWrite`
- `concept:CabinetKnowledgeAuthority` uses `concept:ObserveKnowledgeCommit`
- `concept:CabinetKnowledgeAuthority` uses `concept:ParticipationSession`
- `concept:CabinetPersistence` owns `concept:ContinuousCabinetActivation`
- `concept:CabinetPersistence` uses `concept:ConditionalFileBinding`
- `concept:Cardex` consumes `concept:KnowledgeRecordWrite`
- `concept:Cardex` consumes `concept:ObserveKnowledgeCommit`
- `concept:CommittedOutcomeIntegrity` governs `concept:ConditionalFileBinding`
- `concept:CommittedOutcomeIntegrity` governs `concept:KnowledgeRecordWrite`
- `concept:ComputationalCoherence` governs `concept:AnimationFrameCadence`
- `concept:ComputationalCoherence` governs `concept:FoundationalCapabilityAdmission`
- `concept:ComputationalCoherence` governs `concept:FrameCoordinator`
- `concept:ComputationalCoherence` governs `concept:OccurrencePresentation`
- `concept:ComputationalCoherence` governs `concept:ScholarlyInspection`
- `concept:ContinuousCabinetActivation` distinctFrom `concept:CabinetActivation`
- `concept:ContributionProvenance` uses `concept:ActorIdentity`
- `concept:CurrentReservationAssignment` uses `concept:CabinetActivation`
- `concept:EarnedGenerality` governs `concept:FoundationalCapabilityAdmission`
- `concept:EarnedGenerality` partOf `concept:ExtensionFirstConstruction`
- `concept:ExtensionFirstConstruction` governs `concept:ExtensionConstruction`
- `concept:ExtensionFirstConstruction` governs `concept:ScholarlyMediaExtension`
- `concept:GrantScopedMembership` uses `concept:ApplicationGrant`
- `concept:LocalEntityReferences` consumes `concept:ObserveKnowledgeCommit`
- `concept:LocalIdentityAuthority` owns `concept:ActorIdentity`
- `concept:LocalIdentityAuthority` owns `concept:ParticipationSession`
- `concept:LocalIdentityAuthority` owns `concept:UserProfile`
- `concept:ObserveEditionInkEmphasis` conforms `concept:LifetimeScopedObservation`
- `concept:ObserveKnowledgeCommit` boundedBy `concept:KnowledgeReaderLifetime`
- `concept:ObserveKnowledgeCommit` conforms `concept:LifetimeScopedObservation`
- `concept:ObserveKnowledgeCommit` observes `concept:KnowledgeRecordCommitted`
- `concept:ObserveRouteAdmission` conforms `concept:LifetimeScopedObservation`
- `concept:OccurrencePresentation` uses `concept:FrameScopeContract`
- `concept:OccurrencePresentation` uses `concept:GeometryDependency`
- `concept:OccurrencePresentation` uses `concept:PresentationEffect`
- `concept:OccurrencePresentation` uses `concept:StylesheetEnvironment`
- `concept:ScholarlyMediaExtension` provides `concept:HistoricalTraitReference`
- `concept:ScholarlyMediaExtension` provides `concept:ScholarlyDateAnnotation`
- `concept:ScholarlyMediaExtension` provides `concept:ScholarlyInspection`
- `concept:Scry` consumes `concept:ObserveKnowledgeCommit`
- `concept:SessionKnowledgeService` provides `concept:KnowledgeRecordWrite`
- `concept:SessionKnowledgeService` provides `concept:ObserveKnowledgeCommit`

## Scenario witnesses

- `Actor.ProfileRename` (identity) · `IdentificationProfilesChrome` at `3e39d6675e31`
- `Attribution.SwitchAfterCommit` (persistence) · `IdentificationProfilesChrome` at `3e39d6675e31`
- `Attribution.SwitchBeforeCommit` (lifetime) · `IdentificationProfilesChrome` at `3e39d6675e31`
- `KnowledgeCapability.Reselection` (lifetime) · `IdentificationAuthority` at `3e39d6675e31`
  - `PersistenceIIABaseline` at `fd827e83d5b8` · contradictory evidence from a different or unbound revision
  - `PersistenceIIARecovery` at `ecbf3d966838` · potentially stale or inconclusive support
- `KnowledgeLookup.HistoricalUuid` (identity) · `IdentificationAuthority` at `3e39d6675e31`
  - `IdentificationBaseline` at `0af60b7c009e` · contradictory evidence from a different or unbound revision
- `KnowledgeMutation.RemountRetry` (persistence) · `IdentificationIndependentApplications` at `3e39d6675e31`
  - `PersistenceIIAIndependentApplications` at `ecbf3d966838` · potentially stale or inconclusive support
- `KnowledgeObservation.ForeignIdentity` (identity) · `IdentificationAuthority` at `3e39d6675e31`
  - `IdentificationBaseline` at `0af60b7c009e` · contradictory evidence from a different or unbound revision
- `KnowledgeRecovery.SnapshotInterference` (coherence) · `IdentificationAuthority` at `3e39d6675e31`
  - `PersistenceIIABaseline` at `fd827e83d5b8` · contradictory evidence from a different or unbound revision
  - `PersistenceIIARecovery` at `ecbf3d966838` · potentially stale or inconclusive support
- `KnowledgeReference.EqualGuid` (identity) · `IdentificationReferenceRegression` at `3e39d6675e31`
  - `PersistenceIIACardex` at `ecbf3d966838` · potentially stale or inconclusive support
- `KnowledgeWriter.MixedCabinet` (authority) · `IdentificationIndependentApplications` at `3e39d6675e31`
  - `PersistenceIIAIndependentApplications` at `ecbf3d966838` · potentially stale or inconclusive support
- `Participation.Reselection` (lifetime) · `IdentificationProfilesChrome` at `3e39d6675e31`
- `Profile.IndependentReading` (authority) · `IdentificationProfilesChrome` at `3e39d6675e31`
- `Profile.NoGrantEscalation` (authority) · `IdentificationAuthority` at `3e39d6675e31`

## Discovery and verification limits

The report uses declared sites, file-level fingerprints and adjacent registered relationships. Review indirect dependencies, unannotated code and environmental changes separately. Structural comparison cannot establish behaviour. Assertion-level evidence is excluded from scenario coverage.
