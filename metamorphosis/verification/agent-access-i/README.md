# Agent Access I · Headless read-side discovery

The Human Architect's “All approved” accepted the reviewed Split View I scope and approved the Agent Access I requirements and three-witness budget. Accepted `main` and annotated `split-view-i` identify `7b41ac5708ed56407a5c21c6c74c165873354457`. This submission was tested at `9345344e55c5cddfdcdf388961655d226ea02772` and is on `review/agent-access-i-read-side` for independent review. [Commission](commission.smp) · [Split View I acceptance](../split-view-i/acceptance.md) · [Semanticate response](review.smp)

## Consumer contract

Trusted local composition can lend an independent consumer the Desktop `discover` reader, the registry's `describeBlockTypes`, and `Resource.describe` bound to a target on a separately admitted native read lease. These existing readers own their metadata and do not interpret one another's results. The command read describes registered native actions and reports availability for the captured target under that lease. The Desktop `serviceStatus` separately observes provider readiness. [Source and semantic delta](assessment.md)

The one missing read was the consumer's eligible native Workspace routes. `ParticipantResources.describeDocumentRoutes` projects the exact admitted routes through the existing Document Gateway borrow. The composing host lends the resource owner a detached list of its assigned route IDs. The owner adds IDs already admitted to the same grant and applies the same canonical membership check used for acquisition. The read returns a route ID, exact Application definition, Cabinet-relative binding, owner-qualified Document root and `live` or `unknown` availability. It never acquires a native client. Current providers may implement the read. A replacement that omits it leaves this discovery unavailable. [Participant contract](../../chrysalis-i/mutable/resource-contracts.mts) · [Document Gateway](../../chrysalis-i/mutable/document-gateway.mts) · [Route owner](../../chrysalis-i/mutable/route-ownership.mts)

A live observation means a matching delivered client remains in the current Cabinet activation. A restored route can be discoverable with unknown readiness before acquisition. The same registered command may remain unavailable on a read lease. Copying descriptors cannot extend an existing grant or lease. The resource read touches only assigned or remembered canonical route records and samples delivered clients on explicit demand. There is no per-input work or new index. The intentional reuse is that Workspace membership filters the disclosure and the existing native lease owns target availability. Neither a new authorizer nor a combined catalogue was needed. [Availability decision](../../chrysalis-i/mutable/resources.mts) · [Existing command availability checks](../../chrysalis-i/application/commands.mts#L234)

## Three authorised witnesses

The Node 22.12.0 fixture uses the real Desktop host, Document Gateway, Cabinet service, Workspace, resolver and native lease with disposable in-memory storage. It uses two one-Text-Block Documents and two instances of one headless Application definition. Trusted fixture setup separately admits the native resources and the read lease. Discovery itself invokes only the supplied readers. [Fixture](../../chrysalis-i/qualification/agent-access-i/discovery.test.mjs)

| Witness | Observation at the exact executable |
| --- | --- |
| AA-I-1 · Machine-readable discovery | Passed. Exact stock Application, Block and command identities and the eligible native route survived JSON serialization. Returned route and command data could be modified without affecting fresh reads. The Document provider reported ready, the route reported live, and the registered Save command was unavailable on the read lease. The presentation and occurrence sentinels stayed idle. |
| AA-I-2 · Extension discovery | Passed. A separately registered Application, Block typology and command appeared through the same readers with their declared identities and fields. The extension's service stayed at `registered`. Its starter, Block validator and command callbacks stayed idle. Earlier descriptions were preserved. |
| AA-I-3 · Access boundary | Passed. Each same-definition sibling saw only its own route. The Gateway refused the peer grant and the resource owner refused a forged bearer. Retaining and restoring a route without a client reported unknown. Closing the original borrower expired its read. Discovery kept native revision 1, oldest undoable revision 1, dirty state, Text and Standoff unchanged. Runtime work counters and Workspace revision and dirty state were unchanged. There were zero observed storage reads and writes during the discovery interval. Setup performed authorised file reads. |

On accepted main the extension witness passed. The other two stopped when the native route discovery method was missing. The overlaid baseline fixture and passing candidate preserve that distinction. Eighteen selected regressions passed, covering public registration reads, route/grant admission, reader refusal and lease lifetime. TypeScript, stock Mutable build, Semantica register generation and validation, and the Git whitespace check passed. [Baseline TAP](baseline.tap) · [Candidate TAP](candidate.tap) · [Regression TAP](regressions.tap)

## Review boundary

This evidence covers a trusted in-process consumer, two small native Documents and a root-bound native command reader. The registered Application action routing and other owner-specific read scopes remain outside this qualification. The resource observations are point-in-time metadata. This work supplies no external transport, general command bridge or agent authorship. The witnessed path exposed no blocking authority or architectural conflict. No claim is made about general security or performance. The prior CARDex and Node route-admission failures retain their recorded dispositions, as do DW-023 through DW-029. Mixed Probe and pane composition remains future work. [Deferred Work Register](../../semantica/deferred.md) · [Loom roadmap](../../specifications/chrysalis-i/roadmap.md#loom-presentation-waypoints)

## Reproduction

```sh
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  metamorphosis/chrysalis-i/qualification/agent-access-i/discovery.test.mjs
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='^(headless acquisition persists|another definition, a sibling|a restored owner reserves|canonical ownership repairs|replaying the owner ID|the delegated participant object|removing a canonical route|aborting a pending claim|public release retains|an independent consumer can abandon|a participant consumes trusted vocabulary|a fresh generation cannot abandon|an in-flight opening|independent extension typologies|source checks, origin accessors|non-presented read lease|a final writer discard|native Document leases share authored work)' \
  metamorphosis/chrysalis-i/test/{resource-route-authority,authority-completion-resources,external,application-authority,semantic-realignment-completion}.test.mjs \
  metamorphosis/chrysalis-i/qualification/resident-services/gateways.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i run build:mutable
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Glossary

- [Capability](../../ontology/glossary.md#term-capability) — A declared behaviour or a separately acquired operation.
- [Registration](../../ontology/glossary.md#term-registration) — Admission of a definition to its owning catalogue.
- [Lease](../../ontology/glossary.md#term-lease) — Revocable resource access with native lifetime and authority.
- [Workspace](../../ontology/glossary.md#term-workspace-layout) — The owner of the canonical resource routes used here.
