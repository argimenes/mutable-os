# Folio Spatial Fidelity I · construction record

**IMP-I-025 · [Accepted within Q1](acceptance.md) · [Corrected import and both pages](corrected-import.md) · [Construction and Q1 result](review.md) · [Decisions and workspace manifest](construction.md) · [Initial return](construction-return.smp) · [Supplementary return](corrected-import-return.smp).** Human Approval II granted P1–P4 and refined P5. The design below records the earlier request. The current caller map and qualification record supersede proposed choices.

 [Commission](commission.smp) · [Historical Semantica](history.xml) · [Reconstruction algorithm](history.alg.md) · [Viewports and publication](viewports.alg.md) · [Fidelity gaps](comparison.md) · [Approved assertions](../../semanticon/applications/folio/spatial-fidelity.proposal.xml) · [Current Algorithmica](../../semanticon/applications/folio/spatial-fidelity.alg.md) · [Canonical Semantex](../../semanticon/applications/folio/presentation.stx) · [Witness plan](qualification.md)

**The original algorithm is recoverable.** Folio I assigned each observed item to a reconstructed interval and retained separate source evidence. II deliberately rebuilt the publication so a logical paragraph could occupy several frames. III reused reviewed frames on known material and also had a generic path that discarded the temporary source runs. Those are three different capabilities. The submitted A/B reader preserves one native narrative and the original PDF, but its import can lose paragraph boundaries before display. The reader then stretches text to the remaining width of one vertical flow.

![Measured historical placement, A/B spacing loss and proposed consequence](comparison.svg)

The left diagram plots selected [historical BERT placements](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/generated/bert.ink) at common scale with furniture omitted. Compare the [original BERT page](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/evidence/bert-source.png) and [historical reconstruction](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/evidence/bert-folio.png). The middle diagram abstracts the [mounted Workshop result](https://github.com/argimenes/mutable-os/blob/d75ca93380ee3caa4918a85818f52a0fc8744ab3/metamorphosis/verification/folio-recovery-i/evidence/spread.png). Different publications cannot establish a comparative accuracy score. The right and lower examples are invented design illustrations. No new importer or runtime produced them.

## Source map

The eight observations in [history.xml](history.xml) use current concern names to describe historical responsibilities. They confer no current authority. Each scope identifies its algorithm section, where source links pin the decisions and their consumers.

| Historical observation | Operational account | Modern decision |
| --- | --- | --- |
| H1 membership, H2 chunks, H3 scalar origins | [Parser membership through the JOSS trace](history.alg.md) | P1, P3 · distinguish authored text, emphasis and transient observations |
| H4 initial frame, H6 bands | [Geometry](history.alg.md#h4--turn-each-chunk-into-an-initial-frame) and [projection](viewports.alg.md#h6--project-bands-without-changing-authorship) | P2, P3 · preserve position, measure, spacing and supported typography |
| H5 reviewed continuation, H7 capture | [BERT boundaries and III interaction](viewports.alg.md) | P4, P5 · one owner, many placements, current exact selection |
| H8 publication | [Historical branches](viewports.alg.md#h8--which-iii-path-produced-the-file) and [current admission](comparison.md) | Maintain A/B publication and independent original, defer durable correspondence |

## What is settled

[SF1–SF4](commission.smp#Approved-Authorial-Direction) require logical continuity independent of pagination, approximate original placement and size, separation of typed native meaning from observations and layout, and maintained correspondence. The whole-Block restriction is provisional. Preserve [FR1–FR9 and D1–D9](https://github.com/argimenes/mutable-os/blob/d75ca93380ee3caa4918a85818f52a0fc8744ab3/metamorphosis/verification/folio-recovery-i/design.md), including automatic evidence-based reconstruction, conservative splits without prompts and tolerant local flow. A/B remains independently submitted under IMP-I-024. **No acceptance or consolidation is recorded.**

The independent premises are the BERT publication's two occurrences over one child and A/B's exact repeated-name selection on two whole children. Together they show why identity and placement need independent checks. Two adjacent lines can instead be unrelated column entries. Their physical resemblance cannot establish one paragraph. An edit can change a break without changing the identity of the text or the source file.

## Decisions for the architect

The following are proposals. Approving a presentation goal alone supplies no authority to persist additional data.

| Choice | Recommendation and cost | Alternative and consequence |
| --- | --- | --- |
| **P1 · Structure and wording** | Start with supported horizontal text, preserve parser membership, recover physical lines and distinct paragraphs within confirmed regions. Trial the specifically enumerated historical line and chunk heuristics in [F1](../../semanticon/applications/folio/spatial-fidelity.alg.md). Retain printed hyphens and delivered Unicode. Account for transformations in transient import memory. | Trusting parser paragraphs alone repeats the Workshop loss. Restoring I's deletion rule risks changing lexical hyphens. An uncertain continuation always splits. |
| **P2 · Placement** | Use common point scaling, observed measure and minimum occupied height, paragraph gaps, independent supported lanes and spanning bands. Preserve natural wrapping and readable growth. Distinguish significant lost grouping or address failure from ordinary drift. | Absolute boxes can collide after edits. Fixed half tracks misplace asymmetric columns. Uncertain local geometry keeps a readable ordered fallback. No numeric error threshold. |
| **P3 · Typography and persistence** | Seek explicit approval for compact optional size, leading, generic family and alignment per frame and admitted native emphasis ranges per supported run. No item archive. Preserve all A/B inputs unchanged. | Boxes alone improve location but cannot recover discarded metrics on reopen. Inferring new style Properties from an ambiguous visual cue would create unsupported authored meaning. |
| **P4 · Known range viewports** | After F1, allow distinct ordered frame occurrences of one Block with one shared preferred scalar cut per internal boundary. Require explicit compatibility and persisted representation approval before any such file is written. | A prepared in-memory placement can demonstrate presentation only. Duplicating paragraphs to remain inside whole-frame admission is unacceptable. No implicit profile migration. |
| **P5 · Edits at cuts** | Prefer a deterministic display gap, preserving a valid exact cut and moving an invalid one to a complete grapheme as [specified](../../semanticon/applications/folio/spatial-fidelity.alg.md). The break may fall within a word. Validate current coverage again after an edit and on Open. | If a particular word must follow the break, pause for a writer-owned anchor decision. A Window-local delta cannot maintain that promise while closed. III's nearby-word heuristic does not prove editorial intent. |

**Recommended sequence.** F1 restores approximation on actual imports. F2 adds exact known viewports without presuming automatic continuation discovery. Review both together and qualify once only when separately authorised. Reversible choices include temporary indexes, illustration colours, sample dimensions and local layout implementation. No historical numeric constant, typography classifier, storage field, word break or tolerance has been adopted by this review.

**Boundary decisions.** Existing native styles, lease reads, subscriptions and folder-backed publication cover the proposed first path, subject to P3 and P4. No new Core, public SDK, host grant, package, SQLite schema or file format transition requested. If old-reader rejection, typed provider compatibility or durable anchor semantics cannot be achieved inside those limits, return that specific gap before writing. The [existing private host limits](https://github.com/argimenes/mutable-os/blob/d75ca93380ee3caa4918a85818f52a0fc8744ab3/metamorphosis/verification/folio-recovery-i/host.smp) continue to apply. Durable source correspondence, OCR and re-extraction stay under S and Q43–44.

**Review lineage.** This documentary branch starts at the pending [A/B submission](https://github.com/argimenes/mutable-os/blob/d75ca93380ee3caa4918a85818f52a0fc8744ab3/metamorphosis/verification/folio-recovery-i/construction-return.smp), `d75ca93380ee3caa4918a85818f52a0fc8744ab3`, whose accepted integration ancestor is `3826dfc1e935c47c8b9bb0caf135391a9b95795c`. This makes the comparison reviewable without changing the A/B branch, tested executable or evidence. Existing checkout and live build retained. No historical checkout, build, installation, product test, migration or additional specimen. After an appropriately qualified fidelity foundation, C is next for Native Spatial Semantics. M, B2, R and S remain independent. [DW-067–070](../../semantica/deferred.md#dw-067-folio-pagination) remain open.

## Glossary

A [frame](../../ontology/glossary.md#term-layout-frame) is a placed view. A [source run](../../ontology/glossary.md#term-source-run) records an item relation. A [scalar gap](../../ontology/glossary.md#term-text-gap) is measured from one Block's start. A [viewport](../../ontology/glossary.md#term-viewport) here shows only the assigned interval of its Block.
