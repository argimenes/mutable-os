# Application lifecycle · Identity, meaningful state and authority

Status: approved existing architectural meaning through EXEGESIS-I-008; maintained formal placement accepted under [SEMANTICON-INTEGRATION-I-006](../../../verification/semanticon-integration-i-005/acceptance.md). [Formal contract](contract.xml), [behaviour](behaviour.alg.md), [scenarios](scenarios.md). Prior accepted main `c9b83358f76d5aaf6d849d889b4917152b9bd0e4`.

## Enduring scope

[Application Sovereignty](../../../constitution/application-sovereignty.md) and [Block Universality](../../../constitution/principles.md#block-universality) govern Application identity, ownership and independent scope. The already approved [domain foundation](../../../ontology/domain-foundations.md#1-document-block-and-composition) states:

> An ApplicationBlock owns its meaningful Application state and determines which aspects of that state warrant persistence. Its persistent representation must remain independent of incidental runtime machinery and presentation context.

This principle remains at its governing domain origin. An Application can choose meaningful contextual preferences (for example identified Document-scroll or active-tab state) and reusable representations of such values. W-Q2 also preserves the possibility of meaningful attached Probes under their own authorised scope; no Probe runtime/persistence mechanism follows. Chosen contextual state belongs to the Application and preserves intended context identity. Scroll, caret, selection and activation of an occurrence are presentation/contextual effects and confer no authored Document mutation or dirty checkpoint. Incidental DOM, callbacks, mounted selections, live grant, borrow, process memory and service machinery have independently governed lifetimes. Zero resource participation and absence of a Window are legitimate. General authored/embedded ApplicationBlock, ApplicationPresentation and related runtime materialisation remain conceptual.

The module's maintained formal obligations are [DirtyLastOwnerClose](contract.xml#DirtyLastOwnerClose) and [UnavailableMembershipNotice](contract.xml#UnavailableMembershipNotice). Their scopes are explicit Application group close with shared dirty Flint participation, and explicit operator closure of Flint with unavailable memberships respectively. The wider conceptual identity/state principle and independently governed presentation, native lease, generic permission and service contracts retain their own origins.

## Owners, operations and state

| Owner / participant | Relevant operation / input | Result and distinct scope |
| --- | --- | --- |
| Definition catalogue and authorised host | Register and admit actual definition, choose/restore enduring instance identity, launch with applicable current context. | New live generation and opaque grant; provider may refuse/absent/unsupported. Enduring identity is independent of a live return, current authorization or Window. |
| Application/Block and provider | Own meaningful Application state and configuration, select what to persist, optionally consume admitted roles/resources or create presentations. | Provider-defined state under its own interpretation and versioning. Durable identity/context values survive appropriate restoration; live machinery does not revive from encoded values. |
| Workspace authority | Canonical participant/route membership and validation; actual admitted route owner and qualified native target. | Separate [resource-route](../../workspace/resource-routes/intent.md) and [arrangement](../../workspace/arrangement/intent.md) responsibilities. |
| Native Document session authority and current clients | Independently acquire eligible lease, edit/save through writer; participate in dirty/final-owner close decision. | Authored revision, history, captured checkpoint and dirty state remain with one owning native Document; eligible clients and occurrences may survive peer retirement. |
| Host closure coordinator and Application | Explicit operator close, eligible membership/dirty consent and scoped group check, unavailable-membership explanation. | Actual approved retirement and admitted membership disposition, or refusal preserving valid live state. Independent presentation-only release, provider withdrawal and Cabinet suspension have separate lifetimes/dispositions. |
| Occurrence/host presentation | Optional mount, local focus/selection, geometry and context source publication. | Contextual effectiveness and current eligibility remain distinct from definition, Application identity and authoritative authored writer. Results and observations remain scoped. |

The current representative implementation uses separate route-owner ApplicationBlock GUID in the Workspace, enduring host instance ID, and opaque provider-defined state in the Desktop arrangement. I-008's [approved host arrangement authority](../../../constitution/application-sovereignty.md) explicitly preserves canonical Workspace membership independently of host references. The above distinguishes the identities and authority; existing file partition, state codec, GUID format and composition are present materialisation, with no mandatory universal serializer, file partition, all-Application state persistence or identity merger.

## Retirement and persistence boundaries

Explicit Application closure ends the participant and relinquishes its admitted memberships after valid consent, under [Application Sovereignty closure policy](../../../constitution/application-sovereignty.md). Show consequence before relinquishing unavailable reading-set membership, with ability to keep instance. Ordinary clean closure needs no extra dialogue. If a dirty shared Document had another participant when consent was evaluated, revalidate that basis before final close. Actual provider refusal, pending file work and separately eligible independent peers preserve their applicable scopes. An admitted host closure can remove its explicitly owned memberships through the [route module](../../workspace/resource-routes/contract.xml#WorkspaceRemovalOrder). Release its own live scopes under the current authority. Closing alone writes neither authored files nor arrangement; until explicit publication the last acknowledged arrangement can be restored on cold reopen. Cabinet suspension/withdrawal has its independent retention and any explicitly selected outgoing publication path.

Presentation-only release preserves the Application and independently eligible native client/peer. A mounted occurrence's lifetime and input/geometry state differ from native writer and route membership. Service/provider withdrawal follows the applicable role/consumer contract and can preserve canonical membership. Restoration of a retained/dormant state establishes new actual eligibility, rather than retrieving old grants. Unexpected damaged writer and recovery of unsaved work remain DW-064; associated DW-050 notice/busy/close design remains pending.

## Shared authorities

| Dependency | Governing distinction |
| --- | --- |
| [ApplicationSovereignty](../../../semantica/entities.xml#ApplicationSovereignty), [Application](../../../ontology/glossary.md#concept-application), [Block Universality](../../../constitution/principles.md#block-universality) | Composition, independent identity/lifetime and applicable authority; optional presentation and state responsibility. |
| [ApplicationGrant](../../../semantica/entities.xml#ApplicationGrant), [GrantScopedMembership](../../../semantica/entities.xml#GrantScopedMembership), [GatewayParticipationAuthority](../../../semantica/revisions/resident-gateways-symbiosis-i.xml#GatewayParticipationAuthority) | Fresh live generation and admitted roles distinct from enduring identity and mere placement. |
| [ResidentServiceRegistration](../../../semantica/revisions/resident-gateways-symbiosis-i.xml#ResidentServiceRegistration), [ResidentServiceConsumerIndependence](../../../semantica/revisions/resident-gateways-symbiosis-i.xml#ResidentServiceConsumerIndependence) | Optional headless participation, provider and consumer acquisition lifetime independent. |
| [DocumentNegotiationAndLeaseIndependence](../../../semantica/revisions/emergence-iii-b.xml#DocumentNegotiationAndLeaseIndependence), [DocumentGatewaySharedAcquisition](../../../semantica/revisions/resident-gateways-symbiosis-i.xml#DocumentGatewaySharedAcquisition) | Negotiation differs from admitted client lifetime, native writer retained by independent eligible leases. |
| [resource routes](../../workspace/resource-routes/intent.md), [arrangement](../../workspace/arrangement/intent.md), [Native Save](../../persistence/native-save/intent.md) | Canonical route, retirement, independent acknowledged arrangement and native Save/checkpoint. |
| [SplitViewSharedAuthorship](../../../semantica/revisions/split-view-i.xml#SplitViewSharedAuthorship), [OccurrencePresentation](../../../semantica/entities.xml#OccurrencePresentation) | Shared authored state under one writer and independent mounted occurrence-local state. |
| [CommittedOutcomeIntegrity](../../../semantica/entities.xml#CommittedOutcomeIntegrity), [ContinuousActivationIsolation](../../../semantica/revisions/resource-service-cohesion.xml#ContinuousActivationIsolation) | Existing authoritative effects and independent observation eligibility. |

[Final Workspace acceptance](../../../verification/anamnesis-ii/workspace-authority-final-consolidation-acceptance.md), [III presentation acceptance](../../../verification/anamnesis-iii/presentation-architecture-acceptance.md), [Exegesis I-008 acceptance](../../../verification/exegesis-i/application-workspace-presentation/acceptance.md) govern the existing distinctions. The [integration review](../../../verification/semanticon-integration-i-005/integration-review.md) records single-source transfer and selected correspondence.

## Glossary

- [Application](../../../ontology/glossary.md#concept-application) — independent participant and compositional concept.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — live mounted presentation with independently governed interaction.
- [Lease](../../../ontology/glossary.md#term-lease) — revocable authority over a live resource.
- [Witness](../../../ontology/glossary.md#term-witness) — attributable scoped observation.
