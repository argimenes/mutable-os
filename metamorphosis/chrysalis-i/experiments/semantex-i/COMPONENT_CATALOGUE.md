# Semantic Realignment I — Semantex component catalogue

These four instrument declarations use the existing Semantex prototype grammar. They specify the proposed user-facing activities, not a production promotion. The package includes the typed catalogue fragment, ordinary Solid presentation implementations, detached controller/port interfaces and five scoped read adapters. No unnamed component or undeclared controller binding is required by the STX. The actual production controllers and admitted domain providers remain implementation work; the supplied source does not simulate them.

## Installation / translation

1. Place the four `.stx` files, `realignment-contracts.ts`, `realignment-components.tsx` and `realignment-adapters.ts` alongside the existing experiment `metamorphosis/chrysalis-i/experiments/semantex-i/` when implementing the experimental witness. Read the existing source first and reconcile any newer contracts. Use normal production extension registration for shipping activities, without coupling stock builds to the experiment.
2. Merge `catalogue.fragment.json` additively: merge `components`, `controllers`, `primitiveAdapters` by unique name and append `extendChildren.InstrumentPanel` to the existing `components.InstrumentPanel.children`. Retain existing `roots`, `rows`, all other entries and policies. `extendChildren` is an instruction for merging, not a new compiler field. `InstrumentPanel` and `KnowledgeCommitObservation` already exist. The existing typed compiler requires each named property, compatible child and binding; no implicit components, inline expressions or new grammar.
3. Adopt/reconcile the accompanying Semantica revision after the human mandate; regenerate canonical assertion/site registers. The five adapter source sites in `realignment-adapters.ts` are proposed real implementation sites, not claims about existing locations. Register actual locators and inspect their real code. The compiler rejects unresolved assertion and anchor IDs. Do not fake registration to achieve green output.
4. The controller types in `realignment-contracts.ts` are the complete required structural signatures for the four declarations. Implement concrete controllers in ordinary TypeScript using admitted native capabilities, live scopes and existing writers. The catalogue signature tokens resolve to the named TypeScript DTOs and callback types in this file. Existing `KnowledgeTarget`, `KnowledgeInspection`, `KnowledgeRecord`, `Ref`, `ReadState`, `ScopedReader` and `KnowledgeCommit` are reused; the other types are view/port DTOs, not a new persistence model. If actual SDK types differ, translate at the real authority boundary and keep declared meaning/identity. Actual typechecking and normal-entry qualification are required.
5. For instruments with declarations, call the generated `create…State`/`bind…Reads` factory pair once under the actual instrument Solid root and admitted scope; pass the merged local results and controller to the generated view. The `ClaimAuthoring` view needs no declaration factory. Attach only to an independently registered occurrence. `KnowledgeCommitObservation` already scopes observation; use its exact qualified reader, not global bus subscription. New resource adapters reuse `bindScopedRead`, which handles supersession and retirement. Do not fetch the same page or detail separately in the controller. For BlockBinding, source/placement invalidation comes from the existing admitted Document observation or command response, not a Graph observer or global polling. A new intent is immutable; replace it only on explicit action or relevant invalidation. Clear selected result on scope retirement. Cancel/clear does not mutate source.
6. Pass generated local read accessors to the controller via ordinary occurrence-owned construction, if needed to determine command availability or page boundaries (without adding a second fetch). Build order: create the controller's intent/callback endpoints, bind the generated reads, connect read projections for command gates, mount view. The controller owns actual acquisition, target capture, revision checks and disposal; presentation's `enabled` flags are usability hints, not permissions. All callbacks revalidate current canonical scope and exact selected identity. Reuse source-owned native history and receipts; no custom undo stack or authoring from `createEffect`.

## Instrument responsibilities

| Instrument | Real activity | Required admitted authority |
|---|---|---|
| `ClaimInquiry.stx` | Separate lexical discovery and role/qualifier query; explicit run, page, refresh, exact inspection, endpoint navigation, New/Edit handoff | Graph read; independent writer capability only to offer authoring. Navigation uses registered application routes. |
| `ClaimAuthoring.stx` | Draft creation or revision, role and target selection, optional evidence, explicit commit/cancel and receipt recovery | Graph writer; current Actor, qualified Cabinet, target revision and operation identity. Optional evidence controls only when an existing admitted contract supports them. |
| `RelationshipCitation.stx` | Find/select a specific directional association, inspect exact identity and witnesses, capture text/mark and explicitly link/reassign | Graph reader and exact association namespace adapter; separate Edition/Document capture and native writer. Selecting a graph record never grants Document authoring. |
| `BlockBinding.stx` | Explicit source/destination capture, inspect source and placement, transclude/unlink/detach/duplicate | Existing Document Gateway, admitted receiving writer and source reader; source writer independently required for editing through an occurrence. Actual rendering, persistence and commands belong to Block/Document extensions. |

## Component implementation contracts

All named implementations are supplied in `realignment-components.tsx`. This table describes the responsibilities that must survive integration. Components are pure presentation receiving accessors and explicit callbacks. They neither acquire a provider nor choose a canonical target. Render using the existing theme and accessibility conventions. Maintain stable row handles for unaffected members; results are demand-bounded and not a perpetual reactive mirror of the entire graph. Do not reconstruct unrelated rows on ordinary editing.

| Component | Input and event responsibility |
|---|---|
| `InstrumentPanel` | Existing registered panel root/status; no new implementation. |
| `QueryCriteria` | Present query kind, expression/statement kind or separate participant/qualifier rows. Target lookup is a controller-owned bounded Entity/Concept picker; select actual qualified target, not the name. Run and clear are explicit. |
| `ClaimQueryResults` | Display `ReadState<ClaimPage>` with scope, current window, empty/error/retired/incomplete distinction; explicit select by `KnowledgeTarget`, page and refresh. No label-to-ID inference. |
| `ClaimInspection` | Exact record, participants and qualifiers separately, Time expression, identity, evidence count/completeness and recording attribution. Endpoint navigation is qualified. Enable Edit only with admitted authority and exact current selection. |
| `CommandButton` | Accessible single explicit button, typed eligibility and callback. |
| `ClaimDraftFields` | Create/edit state, current Actor label (not historical speaker), type, nullable expression, validation. Preserve unknown/null authored meaning until explicit change. |
| `IncidenceEditor` | Stable draft row keys; separate participant and qualifier instances. Role choices and target candidate retrieval come from the controller/domain. Retain existing incidence IDs and distinguish fresh draft keys. |
| `EvidenceFields` | Display existing optional evidence links/choices; explicit add/remove only if admitted. No automatic witness or provenance fabrication. |
| `CommitControls` | Explicit commit, cancel and receipt recovery; render committed, stale, refusal, pending, uncertainty, validation and retirement distinctly. Do not label uncertainty committed or permit auto retry with changed payload. |
| `AssociationSearch` | Explicit search under the current acquired scope, term or exact ID. Controller distinguishes admitted legacy and canonical representations. |
| `AssociationResults` | Bounded directional summaries, exact distinct association identity, page controls; no same-endpoints coalescing. |
| `AssociationInspection` | Show association representation, ID, direction/roles, context and actual current witnesses when admitted. No invented graph-to-text path; missing and unsupported routes distinct. |
| `CaptureStatus` | Display capture/selection status and passage, with explicit capture/clear. The native capture handle remains private to the controller; displayed quotation conveys no write authority. |
| `CitationControls` | Explicit Link/Reassign/Cancel, bound to exact selected association and eligible captured native extent. Never create a relationship or silently rewrite text. |
| `BindingSource` | Explicitly select a progenitor through an admitted source selection contract; clear only local selection. No global active-app lookup. |
| `BindingContext` | Explicit receiving composition/placement selection; context independent from source identity. |
| `BindingInspection` | Display source/receiver identity and resolved/missing/unavailable/retired/refused status, read-only eligibility and explicit source navigation/refresh. |
| `BindingCommands` | Transclude, unlink receiving placement, detach independent copy, duplicate, cancel. Each command separately gated and revalidated. Never conflate close/unlink or detach/duplicate. Native history handles Undo/Redo. |

### Proposed adapter endpoints

| Catalogue adapter | Real source anchor | Actual owner / payload |
|---|---|---|
| `RoleAwareClaimRead` | `realignment.claim-inquiry-read` | Scoped Graph query port → `ClaimPage` |
| `ExactClaimRead` | `realignment.claim-inspection-read` | Scoped Graph exact-read port → `KnowledgeInspection` |
| `AssociationDiscoveryRead` | `realignment.association-discovery-read` | Scoped association search port → `AssociationPage` |
| `ExactAssociationRead` | `realignment.association-inspection-read` | Scoped identity/namespace resolver → `AssociationInspectionValue` |
| `ExactBindingRead` | `realignment.binding-inspection-read` | Scoped Document binding reader → `BindingInspectionValue` |

These are generic primitive specialisations implemented as ordinary typed adapters, not new Semantica architectural generic patterns. All `ReadState` variants retain their existing meaning. On retirement, a current display must clear or lose current status; the supplied read primitive clears it. Controller `can*` flags must use current projections and actual grants, not only the existence of a row. The authoring controller should keep the exact admitted mutation request private during an indeterminate outcome and recover through the existing receipt mechanism. Do not invent another durable ledger.

## Qualification

Use the real compiler and TypeScript build. Generate twice and compare bytes; run the existing compiler tests and new wrong-type/unknown component/invalid child/incorrect adapter/expired read controls. The supplied structural checks are not a substitute for that build. Qualify the actual production route and the experimental composition separately on the same real native contracts. Preserve stock isolation. No new Semantex status follows from these sources.
