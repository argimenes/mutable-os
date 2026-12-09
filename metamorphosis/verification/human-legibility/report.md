# Human Legibility Audit

**Chrysalis I · 9 December 2026 · submitted for human review.** This audit began at clean revision `7580ab5596b11b68cda1f41204dbd1b8970dbb38` on `metamorphosis`. The acceptance decision belongs to the human architect. The I5 and outstanding I4 feature work remain suspended.

[Constitution and engineering standard](../../constitution/human-legibility.md) · [File ledger](ledger.md) · [Qualification and limitations](qualification.md) · [Deferred findings](deferred.md) · [Measurements](measurements.json)

## Scope and review method

The baseline contains 406 project files. The inventory covers the Metamorphosis architecture workspace and Chrysalis implementation, the Atlas viewer and launcher, all three Folio experiments, their reports, and the Folio-specific desktop, renderer and server integrations. These integrations matter because the desktop reader loads the third experimental viewer, that viewer uses the second generation's leaf renderer, and desktop PDF admission uses the first generation's reconstruction code.

Of the baseline files, 297 received a source, configuration, test or documentary assessment. The other 109 have individual exclusion rows for generated records, captured measurements, npm lockfiles or binary media. Ignored dependency trees, build and Vite outputs, Folio work directories, local archives and OS metadata are reproducible inputs or machine output outside the maintained inventory. Shared Mutable infrastructure, historical CompactDocument and lightweight-Cell models, and the Flint control belong to their respective projects. Their contract at the Metamorphosis entry points is in scope. The repository-wide Mutable migration remains future work.

The initial inventory preceded the edits. Qualification started with the unchanged checkout. The ledger records initial severity, decisions and supporting checks against the original path, followed by this audit's additions. Historical documents were checked for model, authority, evidence, navigation and decision status. Some cite research that the repository preserves only as an observation or proposal. A document review is bounded by that evidence.

## What was difficult to maintain

**The two directory searches disagree deliberately.** At an internal boundary a Cell is in the page on the right. A text gap can be represented by the end of the leaf on the left. Previously a maintainer had to infer this from `<=` in one binary search and `<` in another. Each search now states its contract. Both installations use one directory replacement operation that bounds variadic arguments on large pastes. The text leaf still has its own independent capacity in UTF-16 units.

**A cheap-looking read can allocate.** Looking up an uncached Cell reads a whole page of scalars and fills its missing slots. An old Cell held by a reader must remain the identical object after an insertion. The old splice expressed this as two calls to `copy`, each taking four unlabeled positions. The revised splice names the surviving prefix and suffix, partitions the replacement, transfers only existing references, and repairs cumulative ends. The inserted region initially has no Cell objects. The diagnostic path alone visits removed slots to count released objects. The code makes the remaining suffix directory cost visible.

**Preparing a replacement and observing a revision are different boundaries.** The old text buffer held cumulative ends in fields named `end` and `units`. They now identify block-local scalar and UTF-16 ends. The common one-leaf path stages text and its coordinate change, while the repacking path computes the inserted scalar count from the old and new span totals. Both return one installation point. The writer now records history in a separate operation before delivering the accepted delta. History tokens can return to a saved state on undo while publication revisions keep increasing. No full-document snapshot is required to decide dirty state.

**Ownership changes can require two passes.** Assembly indices refer to the staged membership after the child has been detached. On replay, all affected parents must release old occurrences before any mounts the new occurrence. The structure owner and HTML consumer now describe both halves of that guarantee. List outdent also documents why trailing children follow the last promoted item. Explicit grid steps expose the horizontal row boundary and the incomplete final row. The transaction, view and navigation oracles still exercise the same authored operations.

**An experimental presentation can be a live dependency.** Folio receives native inclusive Property endpoints, slices a half-open canonical range, then supplies DOM Range with UTF-16 offsets. Range fragments belong to a particular mounted frame and its zoom. Those conversions now have names and a measurement helper. The leaf renderer documents its one-text-child span contract. Scry separately deduplicates selected range tuples and checks existing links. PDF admission distinguishes managed image references and canonical Block text from per-page projection metadata.

## Complexity retained deliberately

- The sparse affinity-anchor directory and AVL interval index share live handles. Translating surviving suffix handles preserves order and subtree maxima. Numeric snapshots of every Property would add work proportional to unrelated ranges. Break at the old-index detach, suffix shift and reattach stages in `Properties.install`.
- First-read Cell allocation remains paged and text rechunking remains local. The measured fixtures use 256-scalar Cell pages and 1,024-unit text leaves. No recorded calibration establishes an optimum for the exact split, merge or JavaScript spread cutoffs. Their units, trade-offs and provenance are now visible.
- A command rechecks authority, registration, captured epoch and revision after extension preparation. An extension can withdraw or invalidate its invocation while preparing. Removing the repeated checks would change the admission guarantee.
- Whole-resource wire capture is intentional at manual save. It merges current membership and text with admitted opaque wire fields. The implementation keeps the full traversal away from ordinary edits and retains the owner until the captured write completes.
- Historical qualification oracles retain their own representations, endpoints and workloads. Their disagreement with a newer representation can be exactly what exposes a regression.

## Independent maintainer review

Three fresh review contexts traced the implementation using repository sources. Their findings prompted revisions to assembly placement and release, navigation decisions, anchor packing, wire capture, dirty-close wording, Folio span ownership and the distinction between invalidated geometry and proven geometric change.

| Walkthrough | Observation |
|---|---|
| Insert before the butterfly in `a🦋b` with a held Cell and an annotation | Inspector breakpoints followed removed-range read, text preparation, install, anchor shift, accepted delta and Cell update. The subscriber saw revision 2, the old Cell at its new position, the updated range and zero full-text or full-mark reads. |
| Expire the invoking occurrence during extension preparation | Actual Node Inspector stops reached prepare and revalidate. The writer install and publish breakpoints stayed quiet. The revision stayed at 1. Closing one of two leases preserved the peer and closing the second disposed the runtime once. |
| Select across two Folio continuations containing emoji and a combining character | A DOM Range trace yielded canonical ranges [10,14) and [14,16), merged into [10,16). A partial emoji was rejected. A cross-sheet selection produced no snapshot. |
| Follow a historical assertion to source | All 65 short SHA-256 citations in the Academic Codex evidence matched 48 distinct local files. I2 and I3 each matched all 54 files in their source manifests at the revisions now identified in the reports. These checks establish provenance. |

## Architectural correspondence and remaining limits

The data-structure passport now links the linked-Cell candidate to its historical role and the qualified paged implementation to source. The capability ledger's status key now covers its cited I4 rows. The specification matrix now leads to the decision register. Historical reports keep their original results and now identify the revisions at which their fingerprints can be checked.

The independent readers reproduced two structural lifecycle failures and an incomplete save-response recovery path. Folio also has a remaining dependency between Thread identity and presentation styling. The register identifies the observed scope and a discriminating check for each. A green increment suite therefore cannot certify every lifecycle path. For future increments, the engineering standard requires a maintainer walkthrough, an independent behavioural oracle and measured work at the affected boundary.

## Glossary

- [Directory](../../ontology/glossary.md#term-directory) — Ordered index that identifies which bounded part contains a requested position.
- [Folio](../../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Text leaf](../../ontology/glossary.md#term-leaf) — One bounded string in the TextBuffer directory, with its own index of supplementary scalar positions.
- [Correctness oracle](../../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Augmented interval tree](../../ontology/glossary.md#term-interval-tree) — An ordered tree of endpoint pairs and their Property IDs. A cached maximum end lets an intersection query skip subtrees outside its scalar range.
