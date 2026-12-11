# Semantica change review

Baseline `a9180a02e02bb5fbaf53cfd9488336f86f8506fa`

Candidate `ecc38b067df61aa0b7030c5e0de3f9ddddaa1a84`

## Changed implementation sites

- `anchor:host.close-revision` · `metamorphosis/chrysalis-i/desktop/host.mts:505` `e8389c22d686` → `metamorphosis/chrysalis-i/desktop/host.mts:582` `88b4cc91de2b`
- `anchor:sdk.borrow-resident-capability` · `metamorphosis/chrysalis-i/desktop/contracts.mts:131` `c5e5d63103a9` → `metamorphosis/chrysalis-i/desktop/contracts.mts:141` `9e266f089859`
- `anchor:service.borrow-from-live-provider` · `metamorphosis/chrysalis-i/desktop/host.mts:394` `e8389c22d686` → `metamorphosis/chrysalis-i/desktop/host.mts:442` `88b4cc91de2b`
- `anchor:service.guard-scoped-capability-invocation` · absent → `metamorphosis/chrysalis-i/desktop/capabilities.mts:408` `601831e0c6c6`
- `anchor:service.pin-required-generations` · absent → `metamorphosis/chrysalis-i/desktop/host.mts:302` `88b4cc91de2b`
- `anchor:service.publish-ready-generation` · absent → `metamorphosis/chrysalis-i/desktop/host.mts:505` `88b4cc91de2b`
- `anchor:service.start-runtime-providers` · `metamorphosis/chrysalis-i/desktop/host.mts:198` `e8389c22d686` → `metamorphosis/chrysalis-i/desktop/host.mts:234` `88b4cc91de2b`

## Affected assertions and declared relationships

- `DirtyLastOwnerClose`
- `GatewayParticipationAuthority`
- `ResidentServiceConsumerIndependence`
- `ResidentServiceRegistration`
- `concept:AgentCapabilityAdmission` uses `concept:ApplicationGrant`
- `concept:AgentsGateway` uses `concept:ServiceCapabilityAcquisition`
- `concept:ApplicationHost` owns `concept:ApplicationGrant`
- `concept:ApplicationHost` owns `concept:ServiceResidency`
- `concept:ApplicationHost` provides `concept:GrantVerifier`
- `concept:ApplicationSovereignty` governs `concept:AcquireClient`
- `concept:ApplicationSovereignty` governs `concept:PresentationIndependentAcquisition`
- `concept:ApplicationSovereignty` governs `concept:RouteOwnership`
- `concept:ApplicationSovereignty` governs `concept:ServiceCapabilityAcquisition`
- `concept:CabinetKnowledgeAuthority` uses `concept:ParticipationSession`
- `concept:ContributionProvenance` uses `concept:ActorIdentity`
- `concept:DocumentGateway` uses `concept:ServiceCapabilityAcquisition`
- `concept:EarnedGenerality` governs `concept:FoundationalCapabilityAdmission`
- `concept:EarnedGenerality` governs `concept:ServiceCapabilityAcquisition`
- `concept:EarnedGenerality` partOf `concept:ExtensionFirstConstruction`
- `concept:ExtensionFirstConstruction` governs `concept:AgentCapabilityAdmission`
- `concept:ExtensionFirstConstruction` governs `concept:ExtensionConstruction`
- `concept:ExtensionFirstConstruction` governs `concept:ResidentService`
- `concept:ExtensionFirstConstruction` governs `concept:ScholarlyMediaExtension`
- `concept:GrantScopedMembership` uses `concept:ApplicationGrant`
- `concept:GraphGateway` uses `concept:ServiceCapabilityAcquisition`
- `concept:IdentificationGateway` consumes `concept:SemanticEventExchange`
- `concept:IdentificationGateway` provides `concept:ParticipationAccess`
- `concept:IdentificationGateway` uses `concept:LocalIdentityAuthority`
- `concept:IdentificationGateway` uses `concept:ServiceCapabilityAcquisition`
- `concept:IdentificationGateway` uses `concept:ServiceResidency`
- `concept:LocalIdentityAuthority` owns `concept:ActorIdentity`
- `concept:LocalIdentityAuthority` owns `concept:ParticipationSession`
- `concept:LocalIdentityAuthority` owns `concept:UserProfile`
- `concept:MinimumNecessaryKnowledge` governs `concept:ResidentService`
- `concept:ParticipationAccess` uses `concept:ActorIdentity`
- `concept:ParticipationAccess` uses `concept:ApplicationGrant`
- `concept:ParticipationAccess` uses `concept:ParticipationSession`
- `concept:ResidentService` uses `concept:ServiceResidency`
- `concept:SemanticEventExchange` distinctFrom `concept:ServiceCapabilityAcquisition`
- `concept:ServiceCapabilityAcquisition` uses `concept:ApplicationGrant`
- `concept:ServiceCapabilityAcquisition` uses `concept:ServiceResidency`

## Scenario witnesses

- `Agent.IndependentProvider` (authority) · missing currently applicable passing evidence
- `DocumentGateway.DirtyEviction` (persistence) · missing currently applicable passing evidence
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support
- `DocumentGateway.ReleaseOneLease` (lifetime) · missing currently applicable passing evidence
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support
- `Graph.CancelOneWaiter` (lifetime) · missing currently applicable passing evidence
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support
- `IdentificationGateway.AdmittedOrigin` (persistence) · missing currently applicable passing evidence
  - `ResidentProfilesProduction` at `fd0b36d40a50` · potentially stale or inconclusive support
- `IdentificationGateway.NoEscalation` (authority) · missing currently applicable passing evidence
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support
- `Service.AcquisitionGrantWithdrawal` (authority) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentFoundationIIIAControl` at `a9180a02e02b` · contradictory evidence from a different or unbound revision
- `Service.BootHeadless` (lifetime) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentBootBaseline` at `c7dad5a17228` · contradictory evidence from a different or unbound revision
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support
- `Service.DependencyFailure` (lifetime) · missing currently applicable passing evidence
  - `ResidentBootBaseline` at `c7dad5a17228` · contradictory evidence from a different or unbound revision
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support
- `Service.IndependentConsumerRetirement` (lifetime) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support
- `Service.IndependentLifecycleAxes` (lifetime) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentFoundationIIIAControl` at `a9180a02e02b` · contradictory evidence from a different or unbound revision
- `Service.OptionalDependencyAbsence` (lifetime) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentFoundationIIIAControl` at `a9180a02e02b` · contradictory evidence from a different or unbound revision
- `Service.ReadinessBeforeAcquisition` (coherence) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentFoundationIIIAControl` at `a9180a02e02b` · contradictory evidence from a different or unbound revision
  - `ResidentFoundationIIIAMissingGrant` at `57c920242d42` · contradictory evidence from a different or unbound revision
  - `ResidentFoundationIIIAFailedPort` at `69c6cac462e5` · contradictory evidence from a different or unbound revision
- `Service.ReplaceProvider` (authority) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support
- `Service.ReplacedActivationLateDelivery` (lifetime) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentFoundationIIIAControl` at `a9180a02e02b` · contradictory evidence from a different or unbound revision
- `Service.RequiredDependencyRetirement` (lifetime) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentFoundationIIIAControl` at `a9180a02e02b` · contradictory evidence from a different or unbound revision
- `Service.RetirementIsolation` (lifetime) · missing currently applicable passing evidence
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support
- `Service.WorkspaceAndRuntimeShutdown` (lifetime) · `ResidentFoundationIIIAQualified` at `d0518eea6d37`
  - `ResidentFocusedContracts` at `fd0b36d40a50` · potentially stale or inconclusive support

## Discovery and verification limits

The report uses declared sites, SQL statement or host file fingerprints and adjacent registered relationships. Review indirect dependencies, unannotated code and environmental changes separately. Structural comparison cannot establish behaviour. Assertion-level evidence is excluded from scenario coverage.
