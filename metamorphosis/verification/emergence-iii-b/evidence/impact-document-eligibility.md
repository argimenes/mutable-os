# Experimental change impact

Selection `DocumentNegotiationEligibility`

## Direct candidate obligations

- `DocumentNegotiationEligibility.PhaseEligibility` from `ConjunctiveEligibility.PhaseEligibility`
- `DocumentNegotiationEligibility.RetiredEligibility` from `ConjunctiveEligibility.RetiredEligibility`

## Explicit composition relationships

- `DocumentNegotiationVersusNativeAuthority` requires `assertion:DocumentGatewaySharedAcquisition`
- `DocumentNegotiationVersusNativeAuthority` requires `assertion:GatewayDocumentReferentialAutonomy`
- `DocumentNegotiationVersusNativeAuthority` requires `concept:DocumentSessionAuthority`
- `DocumentNegotiationVersusNativeAuthority` requires `concept:CommittedOutcomeIntegrity`
- `DocumentNegotiationVersusNativeAuthority` declares `eligibility.Subject` and `generation.Acquisition` as the same selected acquisition
- `DocumentNegotiationVersusNativeAuthority.NegotiationAdmissionAndDelivery` · architect-authored from `obligation:DocumentNegotiationEligibility.PhaseEligibility`, `obligation:DocumentNegotiationGenerationAuthority.ExactGenerationAdmission`, `obligation:DocumentNegotiationGenerationAuthority.NoGenerationResurrection`
- `DocumentNegotiationVersusNativeAuthority.NativeLeaseSurvival` · architect-authored from `obligation:DocumentNegotiationEligibility.RetiredEligibility`, `concept:DocumentSessionAuthority`
- `DocumentNegotiationVersusNativeAuthority.AdoptionOutcomeIntegrity` · architect-authored from `obligation:DocumentNegotiationEligibility.PhaseEligibility`, `obligation:DocumentNegotiationEligibility.RetiredEligibility`, `concept:CommittedOutcomeIntegrity`

## Canonical assertions linked by a realisation

- `assertion:DocumentNegotiationAndLeaseIndependence`
- `assertion:ServiceUniversalLifetimeEnforcement`

## Potentially affected canonical scenarios

- `scenario:DocumentGateway.AdoptionRetirementAcrossCommit`
- `scenario:DocumentGateway.DirtyEviction`
- `scenario:DocumentGateway.IndependentPresentation`
- `scenario:DocumentGateway.NarrowNegotiationRetirement`
- `scenario:DocumentGateway.OfflineKnowledge`
- `scenario:DocumentGateway.ReleaseOneLease`
- `scenario:DocumentGateway.SharedSession`
- `scenario:Service.AuthorityManagedAdapterIdentity`
- `scenario:Service.ComposedRetirementAndOutcome`
- `scenario:Service.RawFactoryBoundary`
- `scenario:Service.RetirementIsolation`

## Declared witness limits

- `scenario:DocumentGateway.AdoptionRetirementAcrossCommit` for `DocumentNegotiationEligibility.RetireOneCondition` · production Adoption before and after authoritative binding; independent recovery contract where supported
- `scenario:DocumentGateway.AdoptionRetirementAcrossCommit` for `DocumentNegotiationVersusNativeAuthority` · production Adoption commitment boundary; report any unsupported recovery separately
- `scenario:DocumentGateway.NarrowNegotiationRetirement` for `DocumentNegotiationEligibility.RetireOneCondition` · production acquisition and narrower lifetime controls; verify each applicable condition separately
- `scenario:DocumentGateway.NarrowNegotiationRetirement` for `DocumentNegotiationVersusNativeAuthority` · production native authority and generation controls

## Direct implementation anchors

- `anchor:resources.relay-adoption-negotiation` at `chrysalis-i/mutable/resources.mts:268`
- `anchor:service.admit-adoption-installation` at `chrysalis-i/mutable/cabinet-service.mjs:341`
- `anchor:service.admit-factory-boundary` at `chrysalis-i/desktop/service-admission.mts:32`
- `anchor:service.guard-scoped-capability-invocation` at `chrysalis-i/desktop/capabilities.mts:448`
- `anchor:service.negotiate-document-lease` at `chrysalis-i/mutable/document-gateway.mts:17`

## Evidence for examination

- `EmergenceIIIBDirtyRetirement` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:DocumentGateway.DirtyEviction`
- `EmergenceIIIBDocumentBrowser` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:DocumentGateway.IndependentPresentation`, `scenario:DocumentGateway.OfflineKnowledge`
- `EmergenceIIIBFoundationRegression` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:Service.AuthorityManagedAdapterIdentity`, `scenario:Service.ComposedRetirementAndOutcome`, `scenario:Service.RawFactoryBoundary`
- `EmergenceIIIBMutationControls` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · addresses `assertion:DocumentNegotiationAndLeaseIndependence`
- `EmergenceIIIBNativeAndDemandBaseline` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · contradicts `scenario:DocumentGateway.AdoptionRetirementAcrossCommit`, `scenario:DocumentGateway.NarrowNegotiationRetirement`
- `EmergenceIIIBNativeDocument` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:DocumentGateway.AdoptionRetirementAcrossCommit`, `scenario:DocumentGateway.NarrowNegotiationRetirement`, `scenario:DocumentGateway.ReleaseOneLease`, `scenario:DocumentGateway.SharedSession`, `scenario:Service.RetirementIsolation`
- `EmergenceIIIBProductionPreservation` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · addresses `assertion:DocumentNegotiationAndLeaseIndependence`
- `ResidentFocusedContracts` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:DocumentGateway.DirtyEviction`, `scenario:DocumentGateway.ReleaseOneLease`, `scenario:DocumentGateway.SharedSession`, `scenario:Service.RetirementIsolation`
- `ResidentFoundationIIIA1BoundaryControl` at `800854d488b91a2ea7b684f603fc5a6f68d0aeec` · contradicts `scenario:Service.RawFactoryBoundary`
- `ResidentFoundationIIIA1CheckedPort` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · supports `scenario:Service.RawFactoryBoundary`
- `ResidentFoundationIIIA1ComposedRetirement` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · supports `scenario:Service.ComposedRetirementAndOutcome`
- `ResidentFoundationIIIA1Control` at `8334ad30951eb8deb445b196c305975684c8b806` · contradicts `scenario:Service.ComposedRetirementAndOutcome`, `scenario:Service.RawFactoryBoundary`
- `ResidentFoundationIIIA1DocumentAuthority` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · supports `scenario:Service.AuthorityManagedAdapterIdentity`
- `ResidentFoundationIIIA1LifecycleRegression` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · supports `scenario:Service.RetirementIsolation`
- `ResidentFoundationIIIA1MutationControls` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · addresses `assertion:ServiceUniversalLifetimeEnforcement`
- `ResidentFoundationIIIA1NativeNegotiationControl` at `800854d488b91a2ea7b684f603fc5a6f68d0aeec` · contradicts `scenario:Service.AuthorityManagedAdapterIdentity`
- `ResidentFoundationIIIA1Preservation` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · addresses `assertion:GatewayDocumentReferentialAutonomy`
- `ResidentFoundationIIIAPreservation` at `d0518eea6d37b51e8255d198972ec4ec135a25bf` · addresses `assertion:GatewayDocumentReferentialAutonomy`
- `ResidentProfilesProduction` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:DocumentGateway.IndependentPresentation`
- `ResidentResearchProduction` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:DocumentGateway.OfflineKnowledge`

## Unverified consequences

Every affected item is a candidate for examination or requalification. The projection follows declared links.
Generated scenarios remain unqualified. Existing evidence keeps its tested revision and does not transfer.
The report does not infer runtime behaviour, concept equality or additional composition clauses.
