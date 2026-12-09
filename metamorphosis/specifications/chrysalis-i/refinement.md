---
id: CHR-I-REFINEMENT
model: TRANSITION
status: submitted-for-human-architectural-review
baseline: cffd8e260f81637e80ba53f175b9b6f5ef6727b7
---
# Chrysalis I · Contract refinement and design disposition

**Review outcome.** An author correcting “bc” to “Z” keeps the annotation on “Z”, even when that assertion also describes a passage in another Text Block. Closing the editor leaves the Document's Undo available. This example connects the two most consequential changes: Document ownership of an assertion and Block-local maintenance of its anchored segments. [Worked transaction](transactions.md) · [Saved two-Block example](persistence.md)

## Decisions incorporated

| Approved disposition | Superseded assumption and consequence |
|---|---|
| Headless editing with numeric segments | Start with direct iteration of the edited Block's bucket. Endpoint indexes and compact delta encodings become independent experiments against this oracle. |
| Owner-qualified Block identity | On cross-Document transfer the old qualified address stops resolving. Retain it for explicit repair. Copy, presentation and live reference have different identity effects. |
| Preserve complete nonempty replacements | Discontinue default retirement of a fully replaced formatting or semantic annotation. Pure deletion removes the consumed range segment by default. A separately declared point can survive at the same gap. |
| Distinct versioned Chrysalis profile | Existing Mutable/Codex file compatibility and a legacy writer are outside the slice. The local-folder adapter writes only the admitted Chrysalis profile. |
| Document history independent of clients | Destroy the originating occurrence and perform Undo through the retained owner. Reopening after process restart begins fresh runtime history. |
| Local transaction boundary | One local authority validates and publishes a batch. Backend callers submit to the resident owner or acquire an exclusive local lease for a closed file. Distributed transaction machinery is excluded. |

**Requirement changes.** All previous identifiers remain. CI-F02, F04, F10, F11, F13, F14, F16, F18 and F20 have amended acceptance cases; CI-N05 now reaches one million characters. CI-R03 retains its identifier and becomes mandatory. CI-F21–F29 add multi-segment identity, intentional points, range queries, extension rendering/interaction, ephemeral layers, shared headless batches, virtual viewports, retained geometry/lines and storage. CI-N07–N08 add scale and differential qualification. F15's existing atomicity and F17's rendering oracles also apply to the new contracts. A marks working demonstrations, design-only commitments, trials and deferred capabilities separately. [Requirement ledger](requirements.md)

## Brief-to-contract traceability

| Refinement § | Revised section and observable check |
|---|---|
| 1–2 · mandate and principles | [A](requirements.md), [J](roadmap.md) · preserve IDs and construction gate; show a working Window at I1. |
| 3.1 · headless baseline | [E](transactions.md), [G](algorithms.md) · only t's bucket is inspected during an edit to t. |
| 3.2 · ownership | [B](types.md), [D](sdk.md) · former qualified address is unresolved after simulated transfer. |
| 3.3 · replacement | [E](transactions.md), [H, S05/S17](sequences.md) · distinguish replacement, pure deletion and explicit removal. |
| 3.4 · file profile | [F](persistence.md) · only the new wire profile enters normal reconstruction. |
| 3.5–3.6 · history and authority | [C](services.md), [E](transactions.md), [I, CX04/CX07](experiments.md) · close origin and reverse once at the Document. |
| 4 · Block SDK | [D](sdk.md) · compose text and children; enforce reciprocal relationshipRules. |
| 5 · multi-segment assertions | [B](types.md), [E](transactions.md), [H, S15/S16](sequences.md) · edit one Block; changing a header reaches both. |
| 6 · zero-width anchors | [B](types.md), [E](transactions.md), [F](persistence.md) · point at EOF round-trips with affinity. |
| 7–8 · custom drawing and gateway | [D](sdk.md), [H, S28/S29](sequences.md) · clipped bracket, explicit mode and single consumption under overlap. |
| 9 · ephemeral layers | [D](sdk.md), [H, S18–S20](sequences.md) · bulk replacement, ID following, stale rejection and disposal. |
| 10 · shared engine/backend | [C](services.md), [E](transactions.md), [H, S21/S22](sequences.md) · lexical batch updates the resident owner. Future identity-bound rename protects literal transcriptions. |
| 11 · range queries | [C](services.md) · tested containment, intersection, boundary points, type and both membership directions. |
| 12 · demand and lifecycle | [B](types.md), [G](algorithms.md) · evict a representation while the authority remains editable. |
| 13 · viewport | [G](algorithms.md), [H, S23/S25](sequences.md) · demand-bounded DOM for many Blocks and a single long Block. |
| 14 · geometry retention | [C](services.md), [G](algorithms.md), [H, S24/S26](sequences.md) · keep footprint through eviction and correct estimates on resize. |
| 15 · visual lines | [D](sdk.md), [G](algorithms.md), [H, S27](sequences.md) · tint reads the published line generation without additional measurement. |
| 16 · future projections | [B](types.md) · ambiguous source/display mapping constrains editable projections. |
| 17 · storage port | [C](services.md), [F](persistence.md), [H, S30](sequences.md) · capture generation, conditional replacement and failed-save recovery. |
| 18 · extension audit | [D](sdk.md), [I, CX14](experiments.md) · independent Block behaviour, Property effect, drawing, command, layer and line consumer. |
| 19–20 · algorithms and measurement | [G](algorithms.md), [I](experiments.md) · seeded differential replay; separate sync, paint, scroll, memory, throughput and geometry counters. |
| 21–22 · increments and exclusions | [A](requirements.md), [J](roadmap.md) · contracts arrive with their first caller; full scale qualification follows the visible slice. |
| 23–25 · deliverables and review | [A–J index](README.md), [H, S15–S30](sequences.md) and this report · ten revised artefacts, sixteen further traces, review before construction. |

## Atlas implications, open questions and readiness

- **Authority and locality.** Refine PROP, RANGE and DS03/04 so a Document owns the header, each segment has one canonical anchor, and each target Block exposes a derived bucket. The owner supplies reversible outcomes. An implementation can express this with records, two lookups and small functions. [Type Atlas](types.md)
- **Presentation lifetime.** Refine OCC, DS01/02 and CC02 to allow independent residency, materialisation, mounting and geometry retention. The presentation owns footprint validity after a child unmounts. Range drawing, viewport placement, line effects and navigation share one geometry read phase. [Algorithm catalogue](algorithms.md)
- **Genuine extension.** Keep the three category registries. Let types compose behaviour and provide scoped rendering/input effects. Resist new managers for each layer, query, line or capability. Inspect custom extension withdrawal and release before enlarging any port. [SDK audit](sdk.md)
- **Open policy choices.** Review the proposed default retirement on removal of a final segment, opt-in point conversion and refusal policy. For future transfer, decide whether to mint a local ID and how to split or detach a multi-Block assertion. Preserve old unresolved references either way. Review grouped typing and local keyboard bindings with actual authors. These do not reopen the approved replacement default.
- **Evidence still needed.** Compare linear and indexed segment maintenance separately from explicit versus compact outcomes; full Cells/windowed DOM versus partial Cells; retained extents versus fresh estimates. Verify shaping near chunk boundaries and local filesystem replacement guarantees. Scale the linear reference first. Advance an optimisation only after semantic parity and a measured workload advantage. [CX01–CX14](experiments.md)
- **Readiness.** The contracts define a first construction increment and falsifiable gates. A usable visible editing path can precede advanced indexes, a full interaction framework or any cloud adapter. Correctness, responsiveness and million-character resource bounds remain qualification obligations. Construction awaits human authorisation. [Roadmap](roadmap.md)

**Available experimental evidence.** The Atlas links two executable earlier Mutable prototypes with disposable sample data. One exposes a compact Document across two occurrence-local Cell sequences and retained Undo. The other exposes historical endpoint maintenance and counters. Neither claims conformance to the refined persistence, multi-segment or virtualisation contracts. [Try the prototypes](../../../atlas-viewer/prototypes/chrysalis.html)

## Glossary

- [Viewport](../../ontology/glossary.md#term-viewport) — The visible area of a mounted presentation.
- [Correctness oracle](../../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Transaction](../../ontology/glossary.md#concept-transaction) — A set of validated changes with an atomic publication boundary.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Text coordinates](../../ontology/glossary.md#term-coordinates) — The origin and unit used to interpret an index or gap in text.
- [Ephemeral Property layer](../../ontology/glossary.md#term-property-layer) — A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
