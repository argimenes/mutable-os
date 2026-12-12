# Experimental change impact

Selection `RegisteredProposalToNativeApproval`

## Direct candidate obligations

No declared links in this projection.

## Explicit composition relationships

- `RegisteredProposalToNativeApproval` requires `concept:AgentCapabilityAdmission`
- `RegisteredProposalToNativeApproval` requires `concept:CommittedOutcomeIntegrity`
- `RegisteredProposalToNativeApproval` requires `assertion:AgentSchemaAdmissionIntegrity`
- `RegisteredProposalToNativeApproval` requires `assertion:AgentProposalFaithfulAdmission`
- `RegisteredProposalToNativeApproval` declares `eligibility.Subject` and `generation.Acquisition` as the same selected acquisition
- `RegisteredProposalToNativeApproval.RegistrationIsNotAuthority` · architect-authored from `obligation:RegisteredAgentApprovalEligibility.PhaseEligibility`, `concept:AgentCapabilityAdmission`
- `RegisteredProposalToNativeApproval.ExactReviewedIntentAtNativeBoundary` · architect-authored from `obligation:RegisteredAgentApprovalEligibility.PhaseEligibility`, `obligation:RegisteredAgentApprovalGeneration.ExactGenerationAdmission`
- `RegisteredProposalToNativeApproval.RetirementAndOutcomeSeparation` · architect-authored from `obligation:RegisteredAgentApprovalEligibility.RetiredEligibility`, `obligation:RegisteredAgentApprovalGeneration.NoGenerationResurrection`, `concept:CommittedOutcomeIntegrity`

## Canonical assertions linked by a realisation

- `assertion:AgentExtensionRegistrationContinuity`
- `assertion:AgentRegisteredApprovalAuthority`

## Potentially affected canonical scenarios

- `scenario:Agent.AcceptAndPersist`
- `scenario:Agent.ApprovalAtNativeBoundary`
- `scenario:Agent.ContributionAttribution`
- `scenario:Agent.ExtensionThirdEffect`
- `scenario:Agent.NoImplicitAcquisition`
- `scenario:Agent.RegisteredSchemaAndApproval`
- `scenario:Agent.RegistrationSubstitutionAndRetirement`
- `scenario:Agent.StaleOrSubstitutedProposal`

## Declared witness limits

- `scenario:Agent.ApprovalAtNativeBoundary` for `RegisteredProposalToNativeApproval` · actual native approval and preservation
- `scenario:Agent.ExtensionThirdEffect` for `RegisteredProposalToNativeApproval` · actual extension addition and native round trip
- `scenario:Agent.NoImplicitAcquisition` for `RegisteredProposalToNativeApproval` · explicit policy and direct refusal
- `scenario:Agent.RegistrationSubstitutionAndRetirement` for `RegisteredProposalToNativeApproval` · exact registration and intent boundaries

## Direct implementation anchors

- `anchor:agents.accept-captured-entity-proposal` at `chrysalis-i/mutable/providers/research-agent.mts:117`
- `anchor:edition.author-italic-proposal` at `chrysalis-i/extensions/edition-context.mts:257`

## Evidence for examination

- `EmergenceIIID1InkApproval` at `380554c5b16ec117dfad8a8c6399b6aed2a9742a` · supports `scenario:Agent.AcceptAndPersist`, `scenario:Agent.RegisteredSchemaAndApproval`
- `EmergenceIIID1StyleTaskBaseline` at `9301d6c7c7f581b825beb100c953eacad16c0222` · contradicts `scenario:Agent.RegisteredSchemaAndApproval`
- `ResidentResearchProduction` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:Agent.AcceptAndPersist`, `scenario:Agent.ContributionAttribution`, `scenario:Agent.StaleOrSubstitutedProposal`

## Unverified consequences

Every affected item is a candidate for examination or requalification. The projection follows declared links.
Generated scenarios remain unqualified. Existing evidence keeps its tested revision and does not transfer.
The report does not infer runtime behaviour, concept equality or additional composition clauses.
