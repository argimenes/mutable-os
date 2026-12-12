# Experimental change impact

Selection `AttributedMutationGeneration`

## Direct candidate obligations

- `AttributedMutationGeneration.ExactGenerationAdmission` from `GenerationScopedAuthority.ExactGenerationAdmission`
- `AttributedMutationGeneration.NoGenerationResurrection` from `GenerationScopedAuthority.NoGenerationResurrection`

## Explicit composition relationships

- `AttributedCommitmentAcrossParticipation` requires `concept:CommittedOutcomeIntegrity`
- `AttributedCommitmentAcrossParticipation` requires `assertion:AttributedKnowledgeCommit`
- `AttributedCommitmentAcrossParticipation` requires `assertion:AttributedReferenceReconciliation`
- `AttributedCommitmentAcrossParticipation` requires `assertion:IdentificationIsNotAuthorisation`
- `AttributedCommitmentAcrossParticipation` requires `assertion:VerticalArchitecturalRealisationTrace`
- `AttributedCommitmentAcrossParticipation` declares `eligibility.Subject` and `generation.Acquisition` as the same selected acquisition
- `AttributedCommitmentAcrossParticipation.OriginalIntentAtCommit` · architect-authored from `obligation:AttributedMutationEligibility.PhaseEligibility`, `obligation:AttributedMutationGeneration.ExactGenerationAdmission`
- `AttributedCommitmentAcrossParticipation.RetirementDoesNotRewriteOutcome` · architect-authored from `obligation:AttributedMutationEligibility.RetiredEligibility`, `obligation:AttributedMutationGeneration.NoGenerationResurrection`, `concept:CommittedOutcomeIntegrity`

## Canonical assertions linked by a realisation

- `assertion:AttributedKnowledgeCommit`
- `assertion:ParticipationLifetimeContinuity`
- `assertion:VerticalArchitecturalRealisationTrace`
- `assertion:VerticalAttributedCommitmentContinuity`

## Potentially affected canonical scenarios

- `scenario:Attribution.SwitchAfterCommit`
- `scenario:Attribution.SwitchBeforeCommit`
- `scenario:IdentificationGateway.AdmittedOrigin`
- `scenario:IdentificationGateway.NoEscalation`
- `scenario:Participation.Reselection`
- `scenario:Profile.NoGrantEscalation`
- `scenario:ProfileSelection.LostAcknowledgement`
- `scenario:Reconciliation.CandidateWithoutCommit`
- `scenario:Reconciliation.EquivalentRetry`
- `scenario:Reconciliation.StaleConfirmation`
- `scenario:VerticalAttribution.RecoverAcrossParticipation`
- `scenario:VerticalAttribution.RelationalRealisation`
- `scenario:VerticalAttribution.RetireBeforeCommit`
- `scenario:VerticalAttribution.SubstitutedIntent`

## Declared witness limits

- `scenario:VerticalAttribution.RecoverAcrossParticipation` for `AttributedCommitmentAcrossParticipation` · actual receipt, original attribution, audit and subsequent observation
- `scenario:VerticalAttribution.RelationalRealisation` for `AttributedCommitmentAcrossParticipation` · actual SQL schema, statements, rollback, and bounded access-path evidence
- `scenario:VerticalAttribution.RetireBeforeCommit` for `AttributedCommitmentAcrossParticipation` · actual UI-to-SQL paths and independent authority refusal
- `scenario:VerticalAttribution.RetireBeforeCommit` for `AttributedMutationGeneration.ReplaceDuringPendingWork` · Profile switch and same-Actor reselection; preserve independent writer admission
- `scenario:VerticalAttribution.SubstitutedIntent` for `AttributedCommitmentAcrossParticipation` · exact intent equivalence and foreign authority isolation

## Direct implementation anchors

- `anchor:cardex.inspect-current-record` at `chrysalis-i/mutable/cardex.mjs:122`
- `anchor:cardex.retain-uncertain-operation` at `chrysalis-i/mutable/cardex.mjs:77`
- `anchor:desktop.check-current-session` at `chrysalis-i/mutable/server.mjs:129`
- `anchor:graph.admit-mutation-role` at `chrysalis-i/mutable/graph-gateway.mjs:82`
- `anchor:identity.bind-cabinet-actor` at `../src/knowledge-sqlite/canonical-ledger.mjs:32`
- `anchor:identity.capture-origin` at `chrysalis-i/host/local-identity.mjs:143`
- `anchor:identity.delegate-writer-origin` at `chrysalis-i/mutable/identification-gateway.mjs:57`
- `anchor:identity.reconcile-selection-acknowledgement` at `chrysalis-i/mutable/profile-controls.mjs:82`
- `anchor:identity.select-participation` at `chrysalis-i/host/local-identity.mjs:88`
- `anchor:knowledge.dispatch-pinned-mutation` at `chrysalis-i/mutable/persistent-knowledge.mjs:68`
- `anchor:ledger.install-operation-with-receipt` at `../src/knowledge-sqlite/canonical-ledger.mjs:89`
- `anchor:ledger.read-delivered-operation-receipt` at `../src/knowledge-sqlite/canonical-ledger.mjs:59`
- `anchor:ledger.read-pending-operation-receipt` at `../src/knowledge-sqlite/canonical-ledger.mjs:52`
- `anchor:ler.propose-reference-interpretation` at `chrysalis-i/mutable/reference-interpretation-ui.mjs:88`
- `anchor:persistence.commit-entity` at `chrysalis-i/host/cabinet-knowledge.mjs:147`
- `anchor:reconciliation.association-integrity` at `../src/knowledge-sqlite/migrations/mutable/0014-reference-reconciliation.sql:5`
- `anchor:reconciliation.confirm-property` at `chrysalis-i/host/cabinet-knowledge.mjs:206`
- `anchor:reconciliation.find-exact-source` at `../src/knowledge-sqlite/reference-reconciliation.mjs:18`
- `anchor:reconciliation.inspect-recorded-interpretations` at `chrysalis-i/host/cabinet-knowledge.mjs:186`
- `anchor:reconciliation.install-attributed-association` at `../src/knowledge-sqlite/reference-reconciliation.mjs:55`
- `anchor:reconciliation.read-target-revision` at `../src/knowledge-sqlite/reference-reconciliation.mjs:45`
- `anchor:service.authorize-knowledge-write` at `chrysalis-i/mutable/cabinet-service.mjs:181`
- `anchor:service.authorize-reference-interpretation` at `chrysalis-i/mutable/cabinet-service.mjs:143`
- `anchor:service.borrow-local-participation` at `chrysalis-i/mutable/identification-gateway.mjs:26`

## Evidence for examination

- `EmergenceIIAIndependent` at `df912edd5bf979d3ce26a31c387a56b7760deb43` · supports `scenario:ProfileSelection.LostAcknowledgement`
- `EmergenceIIAProfileReadback` at `df912edd5bf979d3ce26a31c387a56b7760deb43` · supports `scenario:Attribution.SwitchAfterCommit`, `scenario:Attribution.SwitchBeforeCommit`, `scenario:Participation.Reselection`, `scenario:ProfileSelection.LostAcknowledgement`
- `EmergenceIIARetainedAuthority` at `df912edd5bf979d3ce26a31c387a56b7760deb43` · supports `scenario:Attribution.SwitchAfterCommit`, `scenario:Attribution.SwitchBeforeCommit`, `scenario:Participation.Reselection`, `scenario:Profile.NoGrantEscalation`
- `EmergenceIIBAuthorityAndLocality` at `51516de3cae25afc8177679dbc6dabdd563e83cb` · supports `scenario:Reconciliation.EquivalentRetry`, `scenario:Reconciliation.StaleConfirmation`
- `EmergenceIIBBaseline` at `c74761dc32243c6b83a7ee78e3305cc3c3b821df` · contradicts `scenario:Reconciliation.StaleConfirmation`
- `EmergenceIIBFinalExplicitEvidence` at `c845221ee7787e7859a73cf6d8d347f6e116da4b` · supports `scenario:Reconciliation.CandidateWithoutCommit`, `scenario:Reconciliation.EquivalentRetry`, `scenario:Reconciliation.StaleConfirmation`
- `EmergenceIIBReconciliationBrowser` at `51516de3cae25afc8177679dbc6dabdd563e83cb` · supports `scenario:Reconciliation.CandidateWithoutCommit`, `scenario:Reconciliation.EquivalentRetry`, `scenario:Reconciliation.StaleConfirmation`
- `EmergenceIIBRetainedAuthority` at `51516de3cae25afc8177679dbc6dabdd563e83cb` · supports `scenario:Attribution.SwitchAfterCommit`, `scenario:Attribution.SwitchBeforeCommit`, `scenario:Participation.Reselection`, `scenario:Profile.NoGrantEscalation`, `scenario:ProfileSelection.LostAcknowledgement`
- `EmergenceIIBRetainedProfiles` at `51516de3cae25afc8177679dbc6dabdd563e83cb` · supports `scenario:Attribution.SwitchAfterCommit`, `scenario:Attribution.SwitchBeforeCommit`, `scenario:Participation.Reselection`, `scenario:ProfileSelection.LostAcknowledgement`
- `EmergenceIIIBProfileOriginRegression` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:IdentificationGateway.AdmittedOrigin`
- `IdentificationAuthority` at `3e39d6675e31be1b99b9fc7c851aaa7743028f79` · supports `scenario:Attribution.SwitchAfterCommit`, `scenario:Attribution.SwitchBeforeCommit`, `scenario:Participation.Reselection`, `scenario:Profile.NoGrantEscalation`
- `IdentificationProfilesChrome` at `3e39d6675e31be1b99b9fc7c851aaa7743028f79` · supports `scenario:Attribution.SwitchAfterCommit`, `scenario:Attribution.SwitchBeforeCommit`, `scenario:Participation.Reselection`
- `ResidentFocusedContracts` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:IdentificationGateway.NoEscalation`, `scenario:Participation.Reselection`, `scenario:Profile.NoGrantEscalation`
- `ResidentInterpretationRegression` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:Reconciliation.CandidateWithoutCommit`, `scenario:Reconciliation.EquivalentRetry`, `scenario:Reconciliation.StaleConfirmation`
- `ResidentProfilesProduction` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:Attribution.SwitchAfterCommit`, `scenario:Attribution.SwitchBeforeCommit`, `scenario:IdentificationGateway.AdmittedOrigin`, `scenario:ProfileSelection.LostAcknowledgement`

## Unverified consequences

Every affected item is a candidate for examination or requalification. The projection follows declared links.
Generated scenarios remain unqualified. Existing evidence keeps its tested revision and does not transfer.
The report does not infer runtime behaviour, concept equality or additional composition clauses.
