# Experimental change impact

Selection `AgentTaskToIndependentReview`

## Direct candidate obligations

No declared links in this projection.

## Explicit composition relationships

- `AgentTaskToIndependentReview` requires `concept:AgentAnnotationProposal`
- `AgentTaskToIndependentReview` requires `concept:CommittedOutcomeIntegrity`
- `AgentTaskToIndependentReview` requires `assertion:AgentProposalFaithfulAdmission`
- `AgentTaskToIndependentReview` declares `eligibility.Subject` and `independence.Acquisition` as the same selected acquisition
- `AgentTaskToIndependentReview` declares `eligibility.Subject` and `generation.Acquisition` as the same selected acquisition
- `AgentTaskToIndependentReview.ExactTaskDelivery` · architect-authored from `obligation:AgentTaskEligibility.PhaseEligibility`, `obligation:AgentTaskGeneration.NoGenerationResurrection`, `obligation:AgentTaskIndependentConsumers.RetirementIsolation`
- `AgentTaskToIndependentReview.DetachedReviewNotAuthority` · architect-authored from `obligation:AgentTaskEligibility.RetiredEligibility`, `concept:AgentAnnotationProposal`, `concept:CommittedOutcomeIntegrity`

## Canonical assertions linked by a realisation

- `assertion:AgentExecutionAndReviewSeparation`

## Potentially affected canonical scenarios

- `scenario:Agent.AcceptAndPersist`
- `scenario:Agent.ContributionAttribution`
- `scenario:Agent.ExecutionVersusReviewLifetime`
- `scenario:Agent.RegisteredSchemaAndApproval`
- `scenario:Agent.StaleOrSubstitutedProposal`

## Declared witness limits

- `scenario:Agent.ExecutionVersusReviewLifetime` for `AgentTaskToIndependentReview` · actual task delivery and review lifetime distinctions
- `scenario:Agent.RegisteredSchemaAndApproval` for `AgentTaskToIndependentReview` · independent approval; no inherited authority

## Direct implementation anchors

- `anchor:agents.accept-captured-entity-proposal` at `chrysalis-i/mutable/providers/research-agent.mts:160`
- `anchor:agents.preview-detached-proposal` at `chrysalis-i/mutable/providers/research-agent.mts:136`
- `anchor:edition.author-italic-proposal` at `chrysalis-i/extensions/edition-context.mts:243`

## Evidence for examination

- `ResidentResearchProduction` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:Agent.AcceptAndPersist`, `scenario:Agent.ContributionAttribution`, `scenario:Agent.StaleOrSubstitutedProposal`

## Unverified consequences

Every affected item is a candidate for examination or requalification. The projection follows declared links.
Generated scenarios remain unqualified. Existing evidence keeps its tested revision and does not transfer.
The report does not infer runtime behaviour, concept equality or additional composition clauses.
