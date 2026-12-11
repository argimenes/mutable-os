# Semantica change review

Baseline `3f8b91e0a895cd1355635e00a143807eb02b6aa4`

Candidate `e5dc37638087a44ab800b42c765b2564f07e3aed`

## Changed implementation sites

- `anchor:cardex.observe-record` · `metamorphosis/chrysalis-i/mutable/cardex.mjs:299` `22ed62d1a3d1` → `metamorphosis/chrysalis-i/mutable/cardex.mjs:304` `9b7e41b9e9b9`
- `anchor:cardex.receive-entity-inspection` · absent → `metamorphosis/chrysalis-i/mutable/providers/instruments.mts:136` `44e2ab77bac4`
- `anchor:cardex.retain-uncertain-operation` · `metamorphosis/chrysalis-i/mutable/cardex.mjs:76` `22ed62d1a3d1` → `metamorphosis/chrysalis-i/mutable/cardex.mjs:76` `9b7e41b9e9b9`
- `anchor:edition.author-qualified-entity` · `metamorphosis/chrysalis-i/extensions/edition-context.mts:259` `a4d9af21f4c4` → `metamorphosis/chrysalis-i/extensions/edition-context.mts:291` `41833dfe4d0c`
- `anchor:edition.borrow-occurrence-input` · absent → `metamorphosis/chrysalis-i/extensions/occurrence-input.mts:40` `8d0ad998ffd9`
- `anchor:edition.ink-lifetime` · `metamorphosis/chrysalis-i/extensions/edition.mts:109` `5c90e0a57e6b` → `metamorphosis/chrysalis-i/extensions/edition.mts:110` `75cb3e0eac7d`
- `anchor:identity.reconcile-selection-acknowledgement` · absent → `metamorphosis/chrysalis-i/mutable/profile-controls.mjs:78` `bfd990722b17`
- `anchor:instruments.commit-confirmed-selection` · absent → `metamorphosis/chrysalis-i/mutable/semantic-authoring.mjs:38` `37879001b9b8`
- `anchor:ler.observe-entity` · `metamorphosis/chrysalis-i/mutable/instruments.mjs:142` `9ca9cce6855e` → `metamorphosis/chrysalis-i/mutable/ler.mjs:220` `d8fbc54f94ff`
- `anchor:ler.resolve-local-membership` · absent → `metamorphosis/chrysalis-i/mutable/ler.mjs:68` `d8fbc54f94ff`
- `anchor:scry.observe-record` · `metamorphosis/chrysalis-i/mutable/instruments.mjs:305` `9ca9cce6855e` → `metamorphosis/chrysalis-i/mutable/instruments.mjs:161` `44705f405e52`
- `anchor:scry.retain-literal-term` · absent → `metamorphosis/chrysalis-i/mutable/instruments.mjs:60` `44705f405e52`
- `anchor:transport.verify-replacement-receipt` · `metamorphosis/chrysalis-i/mutable/transport.mjs:99` `2f87d3b4bc5b` → `metamorphosis/chrysalis-i/mutable/transport.mjs:101` `f9e63d6f95de`

## Affected assertions and declared relationships

- `ConditionalReplacementAcknowledgement`
- `IndependentKnowledgeNavigation`
- `InkRegistrationContinuity`
- `KnowledgeObserverEligibility`
- `LERSelectionAuthoring`
- `MentionMembershipIndependence`
- `ModeScopedInputEligibility`
- `ParticipationLifetimeContinuity`
- `QualifiedKnowledgeObservation`
- `QualifiedKnowledgeReferenceContinuity`
- `ScryQuerySelectionIndependence`
- `SemanticBrushLifetime`
- `SemanticSelectionCommitment`
- `UncertainMutationContinuity`
- `anchor:instruments.commit-confirmed-selection` calls `anchor:edition.author-qualified-entity`
- `anchor:route.commit-restored` uses `concept:DocumentIdentity`
- `anchor:route.document-identity` uses `concept:DocumentIdentity`
- `concept:ApplicationSovereignty` governs `concept:AcquireClient`
- `concept:ApplicationSovereignty` governs `concept:PresentationIndependentAcquisition`
- `concept:ApplicationSovereignty` governs `concept:RouteOwnership`
- `concept:CabinetKnowledgeAuthority` uses `concept:CabinetActivation`
- `concept:CabinetKnowledgeAuthority` uses `concept:ContinuousCabinetActivation`
- `concept:CabinetKnowledgeAuthority` uses `concept:KnowledgeRecordWrite`
- `concept:CabinetKnowledgeAuthority` uses `concept:ObserveKnowledgeCommit`
- `concept:CabinetKnowledgeAuthority` uses `concept:ParticipationSession`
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
- `concept:EarnedGenerality` partOf `concept:ExtensionFirstConstruction`
- `concept:EditionInkDrawing` consumes `concept:ObserveEditionInkEmphasis`
- `concept:EditionInkEmphasis` provides `concept:ObserveEditionInkEmphasis`
- `concept:ExtensionFirstConstruction` governs `concept:ExtensionConstruction`
- `concept:ExtensionFirstConstruction` governs `concept:ScholarlyMediaExtension`
- `concept:LocalEntityReferences` consumes `concept:InteractionModeAuthority`
- `concept:LocalEntityReferences` consumes `concept:ObserveKnowledgeCommit`
- `concept:LocalIdentityAuthority` owns `concept:ActorIdentity`
- `concept:LocalIdentityAuthority` owns `concept:ParticipationSession`
- `concept:LocalIdentityAuthority` owns `concept:UserProfile`
- `concept:ObserveEditionInkEmphasis` boundedBy `concept:EditionInkDrawingLifetime`
- `concept:ObserveEditionInkEmphasis` conforms `concept:LifetimeScopedObservation`
- `concept:ObserveEditionInkEmphasis` observes `concept:PropertyEmphasisRefresh`
- `concept:ObserveKnowledgeCommit` boundedBy `concept:KnowledgeReaderLifetime`
- `concept:ObserveKnowledgeCommit` conforms `concept:LifetimeScopedObservation`
- `concept:ObserveKnowledgeCommit` observes `concept:KnowledgeRecordCommitted`
- `concept:ObserveRouteAdmission` conforms `concept:LifetimeScopedObservation`
- `concept:OccurrencePresentation` uses `concept:InteractionModeAuthority`
- `concept:ScholarlyMediaExtension` provides `concept:HistoricalTraitReference`
- `concept:ScholarlyMediaExtension` provides `concept:ScholarlyDateAnnotation`
- `concept:ScholarlyMediaExtension` provides `concept:ScholarlyInspection`
- `concept:Scry` consumes `concept:ObserveKnowledgeCommit`
- `concept:SessionKnowledgeService` provides `concept:KnowledgeRecordWrite`
- `concept:SessionKnowledgeService` provides `concept:ObserveKnowledgeCommit`

## Scenario witnesses

- `InputMode.CompetingContext` (authority) · `EmergenceIIAIndependent` at `df912edd5bf9`
- `InputMode.IMEConfirmation` (coherence) · `EmergenceIIAProduction` at `df912edd5bf9`
- `InputMode.OrdinaryBindingRecovery` (lifetime) · `EmergenceIIAProduction` at `df912edd5bf9`
- `InputMode.RepeatedEnter` (coherence) · `EmergenceIIAProduction` at `df912edd5bf9`
- `KnowledgeLookup.HistoricalUuid` (identity) · `EmergenceIIARetainedAuthority` at `df912edd5bf9`
  - `IdentificationBaseline` at `0af60b7c009e` · contradictory evidence from a different or unbound revision
  - `IdentificationAuthority` at `3e39d6675e31` · potentially stale or inconclusive support
- `KnowledgeMutation.RemountRetry` (persistence) · `EmergenceIIARetainedApplications` at `df912edd5bf9`
  - `PersistenceIIAIndependentApplications` at `ecbf3d966838` · potentially stale or inconclusive support
  - `IdentificationIndependentApplications` at `3e39d6675e31` · potentially stale or inconclusive support
- `KnowledgeObservation.ForeignIdentity` (identity) · `EmergenceIIARetainedAuthority` at `df912edd5bf9`
  - `IdentificationBaseline` at `0af60b7c009e` · contradictory evidence from a different or unbound revision
  - `IdentificationAuthority` at `3e39d6675e31` · potentially stale or inconclusive support
- `KnowledgeReference.EqualGuid` (identity) · `EmergenceIIARetainedReference` at `df912edd5bf9`
  - `PersistenceIIACardex` at `ecbf3d966838` · potentially stale or inconclusive support
  - `IdentificationReferenceRegression` at `3e39d6675e31` · potentially stale or inconclusive support
- `LER.ForeignEntity` (identity) · `EmergenceIIAIndependent` at `df912edd5bf9`
- `LER.KnowledgeUnavailable` (authority) · `EmergenceIIAIndependent` at `df912edd5bf9`
- `LER.LinkAfterFocusTransfer` (authority) · `EmergenceIIAProduction` at `df912edd5bf9`
- `LER.QualifiedCardexNavigation` (identity) · `EmergenceIIAProduction` at `df912edd5bf9`
- `LER.WrongOccurrence` (authority) · `EmergenceIIAProduction` at `df912edd5bf9`
- `Participation.Reselection` (lifetime) · `EmergenceIIARetainedAuthority` at `df912edd5bf9`
  - `IdentificationAuthority` at `3e39d6675e31` · potentially stale or inconclusive support
  - `IdentificationProfilesChrome` at `3e39d6675e31` · potentially stale or inconclusive support
- `ProfileSelection.LostAcknowledgement` (lifetime) · `EmergenceIIAProfileReadback` at `df912edd5bf9`
- `Scry.ChangedTermExpansion` (coherence) · `EmergenceIIAProduction` at `df912edd5bf9`
  - `EmergenceIIAScryBaseline` at `3f8b91e0a895` · contradictory evidence from a different or unbound revision
- `SemanticBrush.CancelDuringValidation` (lifetime) · `EmergenceIIAProduction` at `df912edd5bf9`
- `SemanticBrush.ChangedSelectionWhilePending` (coherence) · `EmergenceIIAProduction` at `df912edd5bf9`
- `SemanticBrush.RepeatedConfirmations` (coherence) · `EmergenceIIAProduction` at `df912edd5bf9`
- `SemanticBrush.RetiredSource` (lifetime) · `EmergenceIIAProduction` at `df912edd5bf9`
- `SemanticBrush.SelectionBeforeCommit` (authority) · `EmergenceIIAProduction` at `df912edd5bf9`
- `SemanticInstruments.UnrelatedTyping` (coherence) · `EmergenceIIATyping` at `df912edd5bf9`

## Discovery and verification limits

The report uses declared sites, file-level fingerprints and adjacent registered relationships. Review indirect dependencies, unannotated code and environmental changes separately. Structural comparison cannot establish behaviour. Assertion-level evidence is excluded from scenario coverage.
