# Resident Gateways and Symbiosis I

The prose brief and Semantica addendum use baseline c7dad5a172283ec3497aa808ec4a18c55703cfb9. Implementation and qualification are on semantica-prototypes. [Adopted revision](../../semantica/revisions/resident-gateways-symbiosis-i.xml)

## Reconciliation

The addendum supplied 25 concept entries, 85 proposed relationships, 14 assertions and 28 scenarios. CHECKS.txt recorded preliminary checks performed outside this repository. The integration retained all 14 assertions and 28 scenarios and added a separate Workspace retirement and orderly shutdown scenario from the working requirements. The generated registers derive from one adopted revision. Historical identifiers remain in Git.

| Working assertion | Adopted obligation |
|---|---|
| ResidentServiceAcquisition | ResidentServiceRegistration and ResidentServiceConsumerIndependence |
| GatewayAuthoritySeparation | GatewayResponsibilityEconomy, SemanticEventOutcomeCoherence, DocumentGatewaySharedAcquisition, GatewayDocumentReferentialAutonomy and GatewayParticipationAuthority |
| EligibleSharedKnowledgeWork | GatewayKnowledgeReadCoalescence and GatewayKnowledgeCacheCoherence |
| DemandScopedMentionProjection | MentionProjectionConsumerIndependence |
| ScopedAgentProposal | AgentCapabilityConfinement, AgentTaskLifetimeIndependence, AgentProposalCanonicalIndependence and AgentProposalFaithfulAdmission |

ResidentService and ServiceCapabilityAcquisition retain their IDs with the broader addendum definitions and the previously stated Workspace and borrow lifetimes. AgentAnnotationProposal supersedes the draft AgentProposal participant. A proposal is review state, while its originating provider and approving person are participants.

DocumentSessionAuthority names the existing native Document writer. The provider edge for DocumentMentionProjection names OccurrencePresentation because it owns projection demand and cleanup. The projection reads DocumentSessionAuthority. ParticipationAccess can accommodate verified identities in the broader model. The local Gateway delegates to declared Actors and server-issued participation intervals. Agent capability edges record the intended extension boundary. The trial supplies detached evidence and search, and the human reviewer invokes the existing authoring contract.

## Service lifecycle

```mermaid
flowchart TD
  Host["Application Host"] --> Document["Document Gateway"]
  Host --> Graph["Graph Gateway"]
  Host --> Identity["Identification Gateway"]
  Host --> Agents["Agents Gateway"]
  Flint["Flint and Cabinet picker"] --> Document
  Readers["LER, Scry, CARDex and Ink inspection"] --> Graph
  Flint --> Identity
  Document --> Resources["Native resources, resolver, Workspace and bindings"]
  Graph --> KN["Cabinet Knowledge authority and SQLite"]
  Graph -->|Writer participation| Identity
  Identity --> Local["Local identity authority"]
  Agents -->|Bounded read| Graph
  Review["Research Agent review"] --> Agents
  Review -->|Accepted proposal| Edition["Ink edition and Document writer"]
  Readers -->|Membership or summary| Edition
```

Definitions declare capability keys and optional startup dependencies. The host starts ready providers before their dependants, diagnoses unresolved dependencies and shares concurrent boot passes. A Service survives Workspace retirement and is absent from saved arrangements. Discovery exposes a declaration. Acquisition calls a ready factory with the original caller grant and a signal bounded by both generations and any narrower scope. Accepted runtime shutdown releases dependants first and cancels an outstanding boot pass. The current registration profile is a boot-started headless singleton. The broader independent activation, multiplicity and presentation characteristics remain normative.

## Responsibility ledger and public contracts

| Capability | Responsibility moved or removed from consumers | Authority and failure boundary |
|---|---|---|
| ApplicationContext.service | Versioned capability lookup and lifecycle replace per-Application wiring of a provider instance. | The generic Application Host authenticates the caller, selects a ready definition and retires its borrows. A consumer can reacquire the same key after substitution. |
| mutable/document-access@1 | Flint and Cabinet acquire a ParticipantResources port through composition. | The existing resource coordinator authenticates acquisition, shares eligible sessions and owns route admission. The Document owns revisions, history and dirty state. A delivered client retains its conditional binding and ordinary Save after provider withdrawal. New Adoption and acquisitions require a live port. |
| mutable/knowledge-reader@1, mutable/reference-reconciler@1, mutable/entity-writer@1 | LER, Scry, CARDex and Ink borrow role-specific operations. The composition root drops repeated grant fusion and ticket assembly. | The Cabinet server admits tickets and mutations. The Graph Gateway shares work and coordinates read eligibility. The composition delegates mutation roles to their intended callers. SQLite installs records and receipts. |
| mutable/local-identification@1 and mutable/write-participation@1 | Flint borrows reading defaults and LER consults the declaration and participation lifetime. Graph obtains an opaque interval at write entry. | The local identity authority admits Profile selection. The executing Knowledge authority checks writer eligibility and original-operation attribution. |
| Edition mention and summary ports | An edition supplies shared membership for Ink and LER. CARDex groups by established Cabinet identity on explicit inspection. | The edition retains Property and Segment handles. The native Document owns authored values and extents. Navigation resolves current positions under the active lease. |
| mutable/agent-execution@1 | Research Agent review invokes a provider through one detached passage, its annotation count and a bounded Entity search. | The Gateway owns execution and evidence choices. Human review owns acceptance and preview. The Document owns successful installation, Undo/Redo and manual Save. Agent origin and approval are shown in the review session. |

SDK contracts are described by the Application and domain entry points. Production composition supplies concrete provider definitions. The Flint, Cabinet, instrument and review definitions accept the relevant ports through ordinary Application composition. [Application SDK](../../chrysalis-i/desktop/contracts.mts) · [Package entry points](../../chrysalis-i/package.json)

## Data structure passports

| Structure | Identity and maintenance | Breakpoint and cost boundary |
|---|---|---|
| Service catalogue and boot pass | The host owns declarations by stable key, a unique provider per key and an exact running generation. One cancellable boot pass admits dependencies. | Inspect dependency admission and factory installation. Lifecycle scans occur on boot and shutdown. |
| Graph work and ticket cohorts | A worker key contains root, activation generation, role, operation, record family and exact identity or query. Entity-reference calls share work by qualified local identity in bounded batches. Separate cohorts share lazy tickets while eligible borrowers exist. Each interest can withdraw. | Inspect scope revalidation, committed notice admission and worker settlement. Claims and Relationships embed Entity endpoints, so Entity commits invalidate outstanding composite inspections. Shared work remains in flight only. |
| Edition membership | An edition indexes semantic keys to Property and Segment handles. A Text Block delta subscription serves its live surface peers. First demand installs the projection and last demand releases it. | Inspect one-time Cabinet rekey and changed headers or Segments. Hover queries the local text position and the applicable groups. An explicit summary can scan once when the projection is inactive. Text rebases do no inventory reads. |
| Agent evidence | Choice indexes are local to an execution and refer to detached candidate records. Provider code gets labels and indexes with at most three searches of eight records each. | Inspect execution admission and proposal validation, then the captured source recheck and semantic mutation. The accepted extent is a half-open interval in Block-local Unicode scalar gaps. |

## Qualification

The architectural baseline failed both independent startup cases because the host had no resident admission entry point. The baseline Document summary returned two rows for one scalar and one qualified reference to the same local Entity. The candidate returned one row. [Startup baseline](evidence/baseline.tap) · [Summary comparison](evidence/summary-comparison.json)

TypeScript, 37 focused architectural cases, 404 Chrysalis regression cases and 147 SQLite regression cases passed at fd0b36d4. Browser qualification used Chrome against disposable Research Cabinet copies or restores and transient settings. SHA-256 fingerprints and presence matched for the four original Document, database, audit and WAL files present in the preservation sample. [Focused evidence](evidence/focused.tap) · [Suite and preservation results](evidence/regressions.txt)

| Witness | Observations |
|---|---|
| Production Research Cabinet copy and restore | CARDex and LER both counted five Florence mentions across legacy and qualified representations. Resonance after LER closure remained active. The unavailable Knowledge case preserved ordinary open, typing, Undo/Redo, Save and reopen. The focused native authority case separately persisted a qualified reference without a reader. [Chrome results](evidence/research.json) |
| Named approval in ordinary Ink | The deterministic local provider suggested an exact label in the returned search results. Rejection left no ordinary Undo entry. Stale intent was refused. A repeated approval produced one Property with the selected text and canonical Entity after Undo, Redo, manual Save and reopen. The review displayed the local provider and the named human approval. [Chrome results](evidence/research.json) |
| Profile and interpretation regressions | Profile switching preserved two independent readings and the original Actor of a recovered receipt. A retired pending origin was refused. The existing historical interpretation path rejected stale saved evidence and recovered an equivalent retry. [Profiles](evidence/profiles.json) · [Explicit interpretation](evidence/explicit.json) |
| Bounded work | With 64 and 512 additional qualified groups, four authoring lookups requested one Entity each. At both sizes twelve ordinary Flint edits incurred zero file requests and zero LER row changes. Those counts match II-B Final. With 8 and 4,096 unrelated local Properties, a pure rebase read no headers or Properties and a committed removal after LER closed read one Property and no headers. [64 groups](evidence/ler-64.json) · [512 groups](evidence/ler-512.json) · [Prior production counters](../emergence-iib-final/evidence/ler-512.json) · [Focused evidence](evidence/focused.tap) |

For overlapping Graph requests the controlled transport observed three physical batches of 100, 1 and 1 references, with each of 102 distinct local identities queried once. It also exercised an Entity commit after one member's physical batch resolved but before the compound result was deliverable. The operation refused that result. The first 512-group Chrome attempt timed out waiting for the initial Florence row at the witness’s eight-second limit. The isolated retry at the same revision passed. The counters describe requested work and changed presentation rows. Native IME candidate interfaces and user-perceived latency were outside this qualification. [Focused evidence](evidence/focused.tap)

Scenario evidence includes exact tested revisions. The change review retains historical and contradictory observations and identifies coverage gaps. [Evidence register](../../semantica/evidence.xml) · [Change review](evidence/change-review.md)

## Independent design review

The fresh reader examined the host and Gateway contracts and sampled edition.mts and desktop/contracts.mts from sorted changed runtime files. The latter contract led the reader to predict that a borrow resolves a ready provider and expires with either generation. The host checks both at its acquisition breakpoint.

The initial reading identified four issues. Delivered Document clients needed to retain conditional Save when the provider withdrew. Claim and Relationship results depended on Entity commits. First demand needed to see every mounted surface peer. Graph mutation needed to check the initiating Application grant. The corrected boundaries and adverse witnesses are in the Document Gateway, Graph Gateway, edition projection and focused suite. The fresh reader also reproduced two overlapping-read failures using controlled transport. The final read snapshots identities before ticket admission and guards compound results through delivery. The independent rerun confirmed both corrections at fd0b36d4. [Document Gateway](../../chrysalis-i/mutable/document-gateway.mts) · [Graph Gateway](../../chrysalis-i/mutable/graph-gateway.mjs) · [Mention projection](../../chrysalis-i/extensions/edition-mentions.mjs) · [Focused evidence](evidence/focused.tap)

The largest new boundaries pass cohesive descriptors for a provider scope, physical query or agent run. The independent reader followed the actual Flint Save and Research Agent approval callers through cancellation and failure. Generic schema supply, isolation of untrusted providers and durable approval history remain architecture work rather than implications of the existing trial.

## Scope remaining

Operational variability beyond the current resident registration profile, completed-result retention and unobserved external changes require separate design and evidence if introduced. The mention projection qualifies mounted Ink surfaces and their peers.

The local agent proposes a single Entity reference from a deterministic exact-label match in the selected unannotated passage. Generic annotation schemas, out-of-process confinement and externally authorised transmission remain planned. The trial keeps origin and approval information in the review session. Durable contribution provenance belongs to Identification II. Claim, Trait and Relationship authorship belongs to Persistence II-B.

The next increment should exercise a second registered annotation schema and a durable approval receipt through these same read and authoring boundaries. That will inform admission of a generic schema contract.

## Glossary

- [Resident Service](../../ontology/glossary.md#concept-resident-service) — host-managed provider independent of consumer Windows and Workspace selection.
- [Service Gateway](../../ontology/glossary.md#concept-service-gateway) — domain capability provider that delegates canonical admission.
- [Agent execution](../../ontology/glossary.md#concept-agent-execution) — scoped provider invocation with independent access and delivery lifetime.
- [Agent proposal](../../ontology/glossary.md#concept-agent-proposal) — reviewed suggestion that retains its own origin.
- [Architectural scenario](../../ontology/glossary.md#term-architectural-scenario) — conditions, trigger and guaranteed outcomes requiring behavioural evidence.
