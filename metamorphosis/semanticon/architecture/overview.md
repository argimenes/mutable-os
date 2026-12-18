# Mutable · architectural overview

**Semanticon II — Sophia's proposed navigational source**, based on accepted main
`2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85` (Scry Recovery II).
This is Architectural Code: a living map of meaning and correspondence, not a new
runtime module hierarchy, catalogue, or claim that every historical capability is delivered.

## Entrances to a single architectural system

The [canonical ontology](../../ontology/domain-foundations.md), [constitution](../../constitution/semantica.md),
[Semantica registers](../../semantica/entities.xml), [Atlas](../../atlas/INDEX.md),
[specifications](../../specifications/INDEX.md) and this directory form **one Semanticon**.
Their existing authority, revision pin and adoption status remain intact. The local
[region index](regions.json) assigns all 150 catalogue entries a primary place to
browse. The existing [relationships](../../semantica/relationships.xml) remain the
authority for semantic edges; a region is not a new semantic relation or an owner.

| Region | Architectural concerns | Existing architectural source |
|---|---|---|
| Foundations | Sovereignty, semantic independence, identity conservation, extension, earned generality, opportunity and human authority. | [Constitution](../../constitution/semantica.md), [capability independence](../../constitution/capability-independence.md), [conservation](../../constitution/conservation-and-temporal-opportunity.md) |
| Coherence | Coherent installation, known supersession at outward delivery, event authority, scoped observation lifetime; equality of data is not proof of continuity. | [Assertions](../../semantica/assertions.xml), [temporal flow](../../ontology/temporal-flow.md) |
| Documents | Qualified Document/Block identities, shared native writer, TextBuffer, Cells, Standoff Properties, History, transclusion and authored relationships. Enumerated catalogue entries cover the governing domains; lower-level terminology and contracts remain in ontology and adopted revision sources. | [Domain foundations](../../ontology/domain-foundations.md), [identity/lifecycle](../../ontology/identity-lifecycle.md), [core representation flow](../../atlas/representation-flow/core.md) |
| Presentation | Independent occurrences, Cell projection, geometry, measure/frame cadence, effects, display styles, viewport and edition Ink. A presentation does not acquire authorship by being mounted. | [Presentation flow](../../atlas/representation-flow/presentation.md), [Ephemeral Text Stream](../editor/ephemeral-text-stream/intent.md) (proposed) |
| Interaction | Registered scoped input modes, nested contextual claims, ordinary native input; Context Menu, command/annotation authoring and Dial dispatch. | [Runtime relationships](../../ontology/runtime-relationships.md), [Scry II acceptance](../../verification/scry-recovery-ii/acceptance.md), [Dial acceptance](../../verification/annotation-dial-i/acceptance.md) |
| Applications | Application definitions, host and grants, installation and residency. Flint orchestrates editing Documents; a Document editing session's facilities should not be made Flint's exclusive repertoire. | [Application sovereignty](../../constitution/application-sovereignty.md), [desktop flow](../../atlas/representation-flow/desktop.md), [resource model](../../ontology/resource-model.md) |
| Acquisition | Routes, resources, admission, grants, leases, reservations, ownership, revalidation and release. A mounted view is not proof of eligible authority. | [Runtime passports](../../ontology/runtime-passports.md), [resource model](../../ontology/resource-model.md), [native loading](../../verification/native-document-loading-i/acceptance.md) |
| Persistence | Cabinet binding, native file and Save receipt, independent arrangement/index publication; saved bytes govern authored state, while indexed data enables discovery. | [Persistence flow](../../atlas/representation-flow/persistence.md), [standoff persistence](../../verification/standoff-persistence-i/acceptance.md) |
| Identity | Actors, profiles, participation, attribution, Authentication versus authorisation. | [Identity/lifecycle](../../ontology/identity-lifecycle.md), [identity realignment](../../verification/identity-realignment-ii/acceptance.md) |
| Knowledge | Graph Gateway, Cabinet Knowledge authority, Entity observations, Claims, Traits, Relationships, Inquiry, admission, observed/current evidence, cache. Claims and Traits are semantically distinct even where shapes overlap. | [Semantic knowledge](../../ontology/semantic-knowledge.md), [knowledge flow](../../atlas/representation-flow/knowledge.md), [cache acceptance](../../verification/document-caching-semantic-prefetch-i/acceptance.md) |
| Scholarly/media | Explicit scholarly conventions, historical dates, trait/reference authorship and inspection; meaning must survive representation and extension where appropriate. | [Semantic ontology](../../ontology/codex-semantic-ontology.md), [specification index](../../specifications/INDEX.md) |
| Instruments | CARDex, LER, Scry, contextual tools and shared capabilities. Scry Workstation and proposed Inline Scry use the same qualified search/create/Link capabilities, not each other's mounted controls. Pivot is approved in meaning but shelved for construction. | [Scry I acceptance](../../verification/scry-recovery-i/acceptance.md), [Scry II acceptance](../../verification/scry-recovery-ii/acceptance.md), [Inline Scry](../instruments/inline-scry/intent.md), [Pivot assessment](../../verification/pivot-recovery-assessment-i/acceptance.md) |
| Agents | Registered providers, capability admission, invocation lifetimes, proposals and explicit human adoption; an Agent proposal is not an authorial edit. | [Agent Access I](../../verification/agent-access-i/acceptance.md), [adopted assertions](../../semantica/assertions.xml) |
| Forms | Morphogenesis and the biography of forms; distinct from mere renderer swapping. Remains a separately gated waypoint. Repertoire from historical Mutable is a source for recovery, not proof of present implementation. | [Metamorphic Interface Roadmap](../../specifications/metamorphic-interface/roadmap.md), [capability ledger](../../atlas/capability-ledger.md) |

## Algorithmica — architectural cross-section

This sketch joins the existing authority boundaries; it is not a proposed new API
or a substitute for the exact standoff declarations.

~~~algorithmica
DocumentSessionAuthority
  ├── owns authored Blocks, text, typed Properties and native History
  ├── publishes admitted installed revisions → occurrence projections*
  └── captures exact native edition → Save → durable file receipt
                                      └── independent saved-index publication

OccurrencePresentation
  ├── reads eligible authored projections and demands geometry as needed
  ├── owns local presentation effects and interaction context
  └── dispatches explicitly admitted commands → DocumentSessionAuthority

KnowledgeAuthority
  ├── owns qualified Entity records and Graph relationships
  └── supplies detached observations through GraphGateway

Document Mention → qualified Entity identity
  // reference is not Graph incidence, a Claim or an Entity writer grant
  // independently authored Document membership must not be inferred from display fields

ApplicationHost
  ├── admits Applications and services under explicit grants
  ├── orchestrates resource acquisition and eligible Document sessions
  └── composes Instruments using admitted capabilities, not mounted peer internals

InteractionModeAuthority
  └── arbitrates registered eligible interests within active context
      // input authority can change while components remain alive
~~~

Relevant adopted assertions (IDs in the existing register):
`DocumentReferentialIndependence`, `DocumentContainerRepresentationalIndependence`,
`RealignmentSharedBlockEditAuthority`, `MentionProjectionConsumerIndependence`,
`VerifiedNativeSavedEdition`, `VerifiedNativeStandoffSource`,
`SavedEntityCorpusDiscovery`, `KnownSupersessionAtAdmissionAndDelivery`,
`ModeScopedInputEligibility`, `ScryProviderAndActivationIndependence`,
`FaithfulReferenceAuthorship`, `CellCharacterAbstraction`, `CellCoordinateContinuity`,
`ExplicitProvisionalRealisationAuthority`.

## Work from meaning, navigate to source, return from source

- To change meaning, edit the enduring capability's intent, contracts, Algorithmica,
  Semantex and discriminating scenarios. Consult adopted constraints at their source.
- To trace a concept, use its ID in the catalogue, then follow existing assertions,
  relationships, locators and evidence. Consult [coverage and correspondence](coverage.md)
  for current entry points and historical limitations.
- To explore a particular mechanism, link a [provisional realisation](../workflow/realisation.md)
  to that architectural revision. Its evidence must state what it did and did not realise.
- Add or revise navigation as modules of Architectural Code emerge. Avoid copying the
  current ontology into prose or generating a duplicate version of its relationships.

QUESTION(Astra) [SC-II-MAP-1] Does the partition make sense as navigation at the
accepted baseline? Identify only substantial missing architectural homes or inaccurate
boundary descriptions, especially around Document editing capabilities versus Flint.
Resolve corrections in place; do not perform a new system-wide source audit.


ANSWER(Astra) [SC-II-MAP-1] The fourteen-region partition is adequate as navigation at accepted main. The JSON assigns each of the 150 catalogue IDs once (148 top-level entities plus the two named retirement alternatives). No uncovered catalogue ID or material missing browsing home resulted from that comparison. Documents, Presentation, Interaction and Applications intersect through their existing assertion and owner relations. [Edition capabilities](../../chrysalis-i/extensions/edition-context.mts#L575) publish eligible Document presentation and authoring borrows; [passageSource](../../chrysalis-i/extensions/edition-context.mts#L219) and the [occurrence input gateway](../../chrysalis-i/extensions/occurrence-input.mts#L15) are closer to the editing-session concerns than Flint itself. [Composition](../../chrysalis-i/mutable/app.mjs#L94) supplies a stock Flint installation and authenticates contextual Scry separately. The distinction in the map is justified; actual redeployment into another Document Application is not established merely by the edition facade. The present navigation need is met without inventing a region or new owner.

## Glossary

- [Capability](../../ontology/glossary.md#term-capability) — Meaningful behaviour lent by its eligible owner.
- [Application](../../ontology/glossary.md#concept-application) — A registered participant with its own instance operations and lifetime.
