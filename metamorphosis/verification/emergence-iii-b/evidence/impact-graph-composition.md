# Experimental change impact

Selection `GraphReadAcrossActivationAndMutation`

## Direct candidate obligations

No declared links in this projection.

## Explicit composition relationships

- `GraphReadAcrossActivationAndMutation` requires `concept:KnowledgeReadCache`
- `GraphReadAcrossActivationAndMutation` requires `concept:CommittedOutcomeIntegrity`
- `GraphReadAcrossActivationAndMutation` requires `assertion:GatewayKnowledgeCacheCoherence`
- `GraphReadAcrossActivationAndMutation` declares `eligibility.Subject` and `independence.Acquisition` as the same selected acquisition
- `GraphReadAcrossActivationAndMutation` declares `eligibility.Subject` and `generation.Acquisition` as the same selected acquisition
- `GraphReadAcrossActivationAndMutation.EligiblePeerDelivery` · architect-authored from `obligation:KnowledgeConjunctiveEligibility.PhaseEligibility`, `obligation:GraphIndependentReadInterest.RetirementIsolation`, `obligation:GraphIndependentReadInterest.LateDeliveryExclusion`
- `GraphReadAcrossActivationAndMutation.SuccessorCacheIsolation` · architect-authored from `obligation:KnowledgeActivationAuthority.NoGenerationResurrection`, `obligation:KnowledgeConjunctiveEligibility.RetiredEligibility`, `concept:KnowledgeReadCache`
- `GraphReadAcrossActivationAndMutation.SupersededReadIsNotCurrent` · architect-authored from `obligation:KnowledgeConjunctiveEligibility.PhaseEligibility`, `obligation:GraphIndependentReadInterest.LateDeliveryExclusion`, `concept:KnowledgeReadCache`, `concept:CommittedOutcomeIntegrity`

## Canonical assertions linked by a realisation

- `assertion:GraphGenerationScopedReadCoherence`

## Potentially affected canonical scenarios

- `scenario:Graph.CacheFillAfterMutation`
- `scenario:Graph.CacheScopeIsolation`
- `scenario:Graph.InterestRetirementAcrossObservedCommit`
- `scenario:Graph.SameCabinetReactivationLateRead`
- `scenario:Graph.UnavailableNotMissing`

## Declared witness limits

- `scenario:Graph.InterestRetirementAcrossObservedCommit` for `GraphReadAcrossActivationAndMutation` · production read, commit and notice ordering controls
- `scenario:Graph.SameCabinetReactivationLateRead` for `GraphReadAcrossActivationAndMutation` · production shared interest, activation and cache isolation controls

## Direct implementation anchors

- `anchor:service.finish-shared-read-delivery` at `chrysalis-i/mutable/shared-knowledge-reads.mjs:50`
- `anchor:service.guard-compound-reference-result` at `chrysalis-i/mutable/shared-knowledge-reads.mjs:121`
- `anchor:service.invalidate-knowledge-reads` at `chrysalis-i/mutable/graph-gateway.mjs:69`
- `anchor:service.share-eligible-knowledge-read` at `chrysalis-i/mutable/graph-gateway.mjs:102`

## Evidence for examination

- `EmergenceIIIBGraphAndOutcomes` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:Graph.CacheFillAfterMutation`, `scenario:Graph.CacheScopeIsolation`, `scenario:Graph.InterestRetirementAcrossObservedCommit`, `scenario:Graph.SameCabinetReactivationLateRead`, `scenario:Graph.UnavailableNotMissing`
- `EmergenceIIIBGraphDeliveryBaseline` at `7549c0724d44edbe3bb6df33ca68906ef54e3d67` · contradicts `scenario:Graph.CacheFillAfterMutation`
- `EmergenceIIIBGraphSearchBaseline` at `f8d57894c41b3e8438da51a6852c29c182c90236` · contradicts `scenario:Graph.CacheFillAfterMutation`, `scenario:Graph.InterestRetirementAcrossObservedCommit`
- `EmergenceIIIBMutationControls` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · addresses `assertion:GraphGenerationScopedReadCoherence`
- `EmergenceIIIBProductionPreservation` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · addresses `assertion:GraphGenerationScopedReadCoherence`
- `ResidentFocusedContracts` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:Graph.CacheScopeIsolation`
- `ResidentResearchProduction` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:Graph.CacheFillAfterMutation`, `scenario:Graph.UnavailableNotMissing`

## Unverified consequences

Every affected item is a candidate for examination or requalification. The projection follows declared links.
Generated scenarios remain unqualified. Existing evidence keeps its tested revision and does not transfer.
The report does not infer runtime behaviour, concept equality or additional composition clauses.
