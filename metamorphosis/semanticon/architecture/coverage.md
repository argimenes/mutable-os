# Correspondence and coverage · baseline inventory

Status: source-led architectural inventory, not runtime qualification. Accepted
main `2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85`; candidate Semanticon I design
`9391cd7f23f05443bfd9854261b01bcae7798499`. Do not treat the two revisions as the
same executable architecture.

## Indexed architectural holdings

| Existing source | Observed entries |
|---|---:|
| [Entities](../../semantica/entities.xml) | 150 catalogue IDs (148 top-level, 2 retirement alternatives) |
| [Assertions](../../semantica/assertions.xml) | 210 |
| [Relationships](../../semantica/relationships.xml) | 246 canonical relations (plus coverage metadata) |
| [Locations](../../semantica/locations.xml) | 306 locators in 104 files |
| [Evidence](../../semantica/evidence.xml) | 255 records (253 record elements and 2 legacy evidence elements) |
| [Register source adoption](../../semantica/register-sources.xml) | 41 adopt entries |

These are XML-entry counts, **not** counts of distinct implemented features, passed
tests, or independent guarantees. The generated registers and their adopted source
remain authoritative. [regions.json](regions.json) supplies a complete navigation
assignment for the 150 existing catalogue IDs; it does not replace their definitions.
Assertions can concern several concepts and bearers; use their existing links through
all relevant regions, not the primary browsing assignment as a constraint on them.

## Existing source map and later revisions

The [Atlas representation-flow map](../../atlas/representation-flow/README.md)
records executable baseline `2f1a458cdfa19d577324365b9f96beb16e81399d`. The
GitHub comparison to accepted main finds 50 later commits and 234 changed files
(including documentation). Use its diagrams as pinned historical structural
correspondence, and its current-revision overlays rather than silently relabelling it
as a current executable trace.

| Later accepted waypoint | Source of meaning/evidence to read with the map |
|---|---|
| Native Document loading | [Acceptance](../../verification/native-document-loading-i/acceptance.md): route, checked source, admission, native reconstruction. |
| Document caching and semantic prefetch | [Acceptance](../../verification/document-caching-semantic-prefetch-i/acceptance.md): bounded closed wire, observed Entity fields, demand-only Document association; known supersession fence even after reusable field eviction. |
| Annotation Dial | [Acceptance](../../verification/annotation-dial-i/acceptance.md) and [proportional sizing](../../verification/annotation-dial-i/proportional-sizing/acceptance.md): reversible presentation, anchored word-responsive geometry, Cell Run package. |
| Scry Recovery I | [Acceptance](../../verification/scry-recovery-i/acceptance.md): independent creation and native Mention outcomes, explicit confirmation. |
| Scry Recovery II | [Acceptance](../../verification/scry-recovery-ii/acceptance.md): Workstation, live unsaved references, scoped modes, compound Replace and Link. |

Each acceptance and its standoff locators retains its actual evidence and executable
pin. The [capability ledger](../../atlas/capability-ledger.md), [entity coverage](../../progress/entity-coverage.md)
and [specification matrix](../../progress/specification-matrix.md) are existing
coverage instruments. Historical dispositions are not asserted current without
reconciliation. Scry III's implementation design, Ovid transfer, Pivot construction
and Morphogenesis are **not** accepted by this inventory. Review the roadmap and
existing [deferred register](../../semantica/deferred.md).

## Current source entrances

The following files were examined at accepted main; the pointers indicate where to
begin a trace, not exhaustive realised-source mappings. Follow the authoritative
register locations and actual callers for precise correspondence.

| Concern | Source entrance |
|---|---|
| Native authorial state, Cells and History | [Document](../../chrysalis-i/core/document.ts), [SDK Cell projection](../../chrysalis-i/sdk/cell-projection.ts), [Core Graph](../../chrysalis-i/core/graph.ts) (verify the in-process graph's domain separately from persistent Cabinet Knowledge). |
| Presentation and geometry | [Text projection](../../chrysalis-i/html/text-projection.ts), [Cell Runs](../../chrysalis-i/html/cell-runs.ts), [FrameCoordinator](../../chrysalis-i/html/frame-coordinator.ts), [Dial](../../chrysalis-i/mutable/providers/annotation-dial.mts). |
| Scoped input | [Application input](../../chrysalis-i/application/input.ts), [Scry context](../../chrysalis-i/mutable/providers/scry-context.mts). |
| Composition, Applications and resource host | [Mutable composition](../../chrysalis-i/mutable/app.mjs), [desktop host](../../chrysalis-i/desktop/host.mts), [Flint](../../chrysalis-i/mutable/providers/flint.mts), [public entry points](../../chrysalis-i/package.json). |
| Native acquisition, writer and closed wire | [Document Gateway](../../chrysalis-i/mutable/document-gateway.mts), [lease](../../chrysalis-i/application/lease.mts), [closed wire](../../chrysalis-i/application/closed-document-wire.mts). |
| Durable discovery and publication | [native index scheduler](../../chrysalis-i/host/native-index-scheduler.mjs), [saved Standoff](../../chrysalis-i/host/saved-standoff.mjs). |
| Identity and participation | [Identification Gateway](../../chrysalis-i/mutable/identification-gateway.mjs). |
| Knowledge authority and observations | [Graph Gateway](../../chrysalis-i/mutable/graph-gateway.mjs), [Entity observations](../../chrysalis-i/mutable/entity-observations.mjs), [SQLite query entrance](../../../src/knowledge-sqlite/cardex-query.mjs). |
| Scholarly/media | [Scholarly extension](../../chrysalis-i/media/scholarly.mjs). |
| Agent invocations | [Agents Gateway](../../chrysalis-i/mutable/agents-gateway.mts). |

The current composition registers Flint, Cabinet, LER, Scry search/context,
Relationship Citation, Minimap, Research Agent and CARDex definitions. The
composition root supplies Document, Graph, Identification and Agents Gateways and
the narrow contextual Scry creation role. This corroborates integration boundaries;
it does not demonstrate cheap redeployment outside Flint.

## File inventory, not semantic coverage

The complete accepted Git tree contains 7,860 tracked blobs. Under
`metamorphosis/chrysalis-i/`: **906 blobs**, including source, documentation, tests
and experiments. Under `src/knowledge-sqlite/`: **74 blobs**. Current source
correspondence extends outside those directories; do not interpret either as a
complete codebase boundary. The following breakdown makes the material practical
to traverse rather than asking an agent to re-read all historical files.

| Directory or root grouping | Tracked blobs |
|---|---:|
| `application/` | 28 |
| `core/` | 26 |
| `desktop/` | 10 |
| `experiments/` | 248 |
| `extensions/` | 31 |
| `host/` | 37 |
| `html/` | 27 |
| `media/` | 12 |
| `mutable/` | 83 |
| `qualification/` | 283 |
| `sdk/` | 12 |
| `shared/` | 1 |
| `test/` | 92 |
| Root files | 16 |
| Total | 906 |

The [representation flow ontology](../../ontology/representation-flow.md), [temporal flow](../../ontology/temporal-flow.md) and [runtime relationships](../../ontology/runtime-relationships.md) complement individual feature specifications.

QUESTION(Astra) [SC-II-MAP-2] Check these entry points and the later overlays against the pinned sources, and point to any newer authoritative flow map that supersedes the cited one. Do not expand this into a new exhaustive cross-reference register. Preserve uncertainty where no standoff mapping has yet been established.

ANSWER(Astra) [SC-II-MAP-2] The cited file entrances resolve at accepted main; the Core `graph.ts` header assigns it Document-local typed Block topology and relationships, with transaction authority in each DocumentWriter. Persistent Cabinet Knowledge belongs to the separate [Graph Gateway](../../chrysalis-i/mutable/graph-gateway.mjs). Git confirms 50 commits and 234 changed paths since the Atlas executable pin. The [Atlas map](../../atlas/representation-flow/README.md) still declares that historical pin, with its [loading overlay](../../atlas/representation-flow/examples.md#accepted-native-loading-overlay) and [Temporal Flow walkthroughs](../../verification/semantica-temporal-flow-i/save-to-cardex.md). The subsequent accepted waypoints listed above retain their own scopes and executable revisions. The accepted tree has no newer complete representation-flow map superseding it. The [Scry II acceptance](../../verification/scry-recovery-ii/acceptance.md) supplies the current Scry overlay, including explicit native combined replacement and scoped Workstation input. No comprehensive new locator census is justified. Corrected the evidence count to include the two legacy evidence elements `CachingCrossCohortPinned` and `CachingCrossCohortCorrected`; XML structure accounts for the distinction between 148 root entities and 150 mapped IDs.

## Glossary

- [Revision](../../ontology/glossary.md#term-revision) — Exact Git-pinned source state.
- [Witness](../../ontology/glossary.md#term-witness) — Source or observation at its applicable revision and scope.
