# Experimental change impact

Selection `ConjunctiveEligibility.PhaseEligibility`

## Direct candidate obligations

- `KnowledgeConjunctiveEligibility.PhaseEligibility` from `ConjunctiveEligibility.PhaseEligibility`
- `ServiceConjunctiveEligibility.PhaseEligibility` from `ConjunctiveEligibility.PhaseEligibility`

## Explicit composition relationships

- `RequiredServiceRetirementAcrossCommit` requires `concept:CommittedOutcomeIntegrity`
- `RequiredServiceRetirementAcrossCommit` requires `assertion:ServiceRequiredAcquisitionReadiness`
- `RequiredServiceRetirementAcrossCommit` declares `eligibility.Subject` and `independence.Acquisition` as the same selected acquisition
- `RequiredServiceRetirementAcrossCommit` declares `eligibility.Subject` and `generation.Acquisition` as the same selected acquisition
- `RequiredServiceRetirementAcrossCommit.CommitAndDeliverySeparation` · architect-authored from `obligation:ServiceConjunctiveEligibility.PhaseEligibility`, `obligation:ServiceIndependentConsumers.LateDeliveryExclusion`, `concept:CommittedOutcomeIntegrity`

## Canonical assertions linked by a realisation

- `assertion:GatewayKnowledgeReadCoalescence`
- `assertion:ServiceComposedEligibilityOutcomeIntegrity`
- `assertion:ServiceUniversalLifetimeEnforcement`

## Potentially affected canonical scenarios

- `scenario:Graph.CacheScopeIsolation`
- `scenario:Graph.CancelOneWaiter`
- `scenario:Graph.SharedEligibleRead`
- `scenario:Service.AcquisitionGrantWithdrawal`
- `scenario:Service.AuthorityManagedAdapterIdentity`
- `scenario:Service.ComposedRetirementAndOutcome`
- `scenario:Service.RawFactoryBoundary`
- `scenario:Service.ReadinessAdmissionRace`
- `scenario:Service.RequiredAcquisitionLifetimeLoss`
- `scenario:Service.RequiredNonGrantPortFailure`

## Declared witness limits

- `scenario:Graph.CacheScopeIsolation` for `KnowledgeConjunctiveEligibility.RetireOneCondition` · partial; revalidate against actual domain phases
- `scenario:Service.AcquisitionGrantWithdrawal` for `ServiceConjunctiveEligibility.RetireOneCondition` · partial; separate provider and narrower acquisition controls required
- `scenario:Service.ComposedRetirementAndOutcome` for `RequiredServiceRetirementAcrossCommit` · composed candidate; actual receipt recovery remains domain-qualified
- `scenario:Service.RequiredAcquisitionLifetimeLoss` for `ServiceConjunctiveEligibility.RetireOneCondition` · required dependency specialisation

## Direct implementation anchors

- `anchor:service.admit-factory-boundary` at `chrysalis-i/desktop/service-admission.mts:32`
- `anchor:service.guard-scoped-capability-invocation` at `chrysalis-i/desktop/capabilities.mts:448`
- `anchor:service.negotiate-document-lease` at `chrysalis-i/mutable/document-gateway.mts:17`
- `anchor:service.publish-ready-generation` at `chrysalis-i/desktop/service-admission.mts:100`
- `anchor:service.share-eligible-knowledge-read` at `chrysalis-i/mutable/graph-gateway.mjs:102`
- `anchor:service.share-overlapping-entity-identities` at `chrysalis-i/mutable/shared-knowledge-reads.mjs:116`
- `anchor:transport.send-cancellable-knowledge-read` at `chrysalis-i/mutable/transport.mjs:58`

## Evidence for examination

- `ResidentFocusedContracts` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:Graph.CacheScopeIsolation`, `scenario:Graph.CancelOneWaiter`, `scenario:Graph.SharedEligibleRead`
- `ResidentFoundationIIIA1BoundaryControl` at `800854d488b91a2ea7b684f603fc5a6f68d0aeec` · contradicts `scenario:Service.RawFactoryBoundary`
- `ResidentFoundationIIIA1CheckedPort` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · supports `scenario:Service.RawFactoryBoundary`, `scenario:Service.ReadinessAdmissionRace`, `scenario:Service.RequiredAcquisitionLifetimeLoss`, `scenario:Service.RequiredNonGrantPortFailure`
- `ResidentFoundationIIIA1ComposedRetirement` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · supports `scenario:Service.ComposedRetirementAndOutcome`
- `ResidentFoundationIIIA1Control` at `8334ad30951eb8deb445b196c305975684c8b806` · contradicts `scenario:Service.ComposedRetirementAndOutcome`, `scenario:Service.RawFactoryBoundary`, `scenario:Service.ReadinessAdmissionRace`, `scenario:Service.RequiredAcquisitionLifetimeLoss`, `scenario:Service.RequiredNonGrantPortFailure`
- `ResidentFoundationIIIA1DocumentAuthority` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · supports `scenario:Service.AuthorityManagedAdapterIdentity`
- `ResidentFoundationIIIA1LifecycleRegression` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · supports `scenario:Service.AcquisitionGrantWithdrawal`
- `ResidentFoundationIIIA1MutationControls` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · addresses `assertion:ServiceComposedEligibilityOutcomeIntegrity`, `assertion:ServiceRequiredAcquisitionReadiness`, `assertion:ServiceUniversalLifetimeEnforcement`
- `ResidentFoundationIIIA1NativeNegotiationControl` at `800854d488b91a2ea7b684f603fc5a6f68d0aeec` · contradicts `scenario:Service.AuthorityManagedAdapterIdentity`
- `ResidentFoundationIIIAControl` at `a9180a02e02bb5fbaf53cfd9488336f86f8506fa` · contradicts `scenario:Service.AcquisitionGrantWithdrawal`
- `ResidentFoundationIIIAMutationProbes` at `d0518eea6d37b51e8255d198972ec4ec135a25bf` · supports `scenario:Service.AcquisitionGrantWithdrawal`
- `ResidentFoundationIIIAQualified` at `d0518eea6d37b51e8255d198972ec4ec135a25bf` · supports `scenario:Service.AcquisitionGrantWithdrawal`

## Unverified consequences

Every affected item is a candidate for examination or requalification. The projection follows declared links.
Generated scenarios remain unqualified. Existing evidence keeps its tested revision and does not transfer.
The report does not infer runtime behaviour, concept equality or additional composition clauses.
