# Experimental change impact

Selection `DocumentNegotiationVersusNativeAuthority`

## Direct candidate obligations

No declared links in this projection.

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

## Potentially affected canonical scenarios

- `scenario:DocumentGateway.AdoptionRetirementAcrossCommit`
- `scenario:DocumentGateway.DirtyEviction`
- `scenario:DocumentGateway.IndependentPresentation`
- `scenario:DocumentGateway.NarrowNegotiationRetirement`
- `scenario:DocumentGateway.OfflineKnowledge`
- `scenario:DocumentGateway.ReleaseOneLease`
- `scenario:DocumentGateway.SharedSession`
- `scenario:Service.RetirementIsolation`

## Declared witness limits

- `scenario:DocumentGateway.AdoptionRetirementAcrossCommit` for `DocumentNegotiationVersusNativeAuthority` · production Adoption commitment boundary; report any unsupported recovery separately
- `scenario:DocumentGateway.NarrowNegotiationRetirement` for `DocumentNegotiationVersusNativeAuthority` · production native authority and generation controls

## Direct implementation anchors

- `anchor:resources.relay-adoption-negotiation` at `chrysalis-i/mutable/resources.mts:268`
- `anchor:service.admit-adoption-installation` at `chrysalis-i/mutable/cabinet-service.mjs:341`
- `anchor:service.negotiate-document-lease` at `chrysalis-i/mutable/document-gateway.mts:17`

## Evidence for examination

- `EmergenceIIIBDirtyRetirement` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:DocumentGateway.DirtyEviction`
- `EmergenceIIIBDocumentBrowser` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:DocumentGateway.IndependentPresentation`, `scenario:DocumentGateway.OfflineKnowledge`
- `EmergenceIIIBMutationControls` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · addresses `assertion:DocumentNegotiationAndLeaseIndependence`
- `EmergenceIIIBNativeAndDemandBaseline` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · contradicts `scenario:DocumentGateway.AdoptionRetirementAcrossCommit`, `scenario:DocumentGateway.NarrowNegotiationRetirement`
- `EmergenceIIIBNativeDocument` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:DocumentGateway.AdoptionRetirementAcrossCommit`, `scenario:DocumentGateway.NarrowNegotiationRetirement`, `scenario:DocumentGateway.ReleaseOneLease`, `scenario:DocumentGateway.SharedSession`, `scenario:Service.RetirementIsolation`
- `EmergenceIIIBProductionPreservation` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · addresses `assertion:DocumentNegotiationAndLeaseIndependence`
- `ResidentFocusedContracts` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:DocumentGateway.DirtyEviction`, `scenario:DocumentGateway.ReleaseOneLease`, `scenario:DocumentGateway.SharedSession`, `scenario:Service.RetirementIsolation`
- `ResidentFoundationIIIA1LifecycleRegression` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · supports `scenario:Service.RetirementIsolation`
- `ResidentFoundationIIIA1Preservation` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · addresses `assertion:GatewayDocumentReferentialAutonomy`
- `ResidentFoundationIIIAPreservation` at `d0518eea6d37b51e8255d198972ec4ec135a25bf` · addresses `assertion:GatewayDocumentReferentialAutonomy`
- `ResidentProfilesProduction` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:DocumentGateway.IndependentPresentation`
- `ResidentResearchProduction` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:DocumentGateway.OfflineKnowledge`

## Unverified consequences

Every affected item is a candidate for examination or requalification. The projection follows declared links.
Generated scenarios remain unqualified. Existing evidence keeps its tested revision and does not transfer.
The report does not infer runtime behaviour, concept equality or additional composition clauses.
