# Supplementary human legibility audit

This review extends HLA II from revision `1346117`. It covers the original 305 substantive files, including the internal Cell module under its new filename. The source checker also covers the five audit narrative files, this supplement and the checker itself. The original audit’s 110 exclusions and six deferred findings retain their recorded scope. Human acceptance of this revision remains pending. [Original ledger](ledger.md) · [Deferred findings](deferred.md) · [Per-file supplementary evidence](supplement-evidence.json)

## What changed for the reader

| At the call site or declaration | Contract now visible there |
|---|---|
| [Cell projection](../../chrysalis-i/core/cells.ts) | An accepted text replacement reconciles a directory of surviving Cells. Reading a scalar index can allocate the missing identities on one page. Retained callers still use the public `at` accessor. |
| [Cell directory](../../chrysalis-i/core/cell-directory.ts) | Each work field specifies its charging event. Moving a surviving reference, dropping a removed reference and creating a new frozen Cell are three different events. Releasing the directory leaves cumulative counts intact. |
| [Text buffer](../../chrysalis-i/core/text-buffer.ts) and [coordinate index](../../chrysalis-i/core/coordinates.ts) | The prepared result states how many incoming Unicode scalars the buffer should install. Its callback belongs to one pre-edit state. The coordinate index distinguishes leaf-local scalar indices from UTF-16 gaps. |
| [Document writer](../../chrysalis-i/core/document.ts) | Initial revision, unsaved state and history limit have independent defaults. The revision increases on publication. Undo can return the content to the token associated with a previous save. |
| [SDK diagnostics](../../chrysalis-i/sdk.ts) | The existing `lookups` key counts comparisons against cumulative text-leaf ends. One search can make several comparisons. Retained history units and live anchor counts can decrease. |
| [Command and resource declarations](../../chrysalis-i/application/index.d.mts) | A captured selection distinguishes its fixed anchor from its moving head. Range inputs name their unit and Block origin. Resource dispatch documents its admission checks and lease lifetime. |
| [Persistence profile](../../chrysalis-i/application/profile.json) | The top-level fields and the eight record definitions carry individual schema descriptions. The extension value field still admits arbitrary JSON. A Block ID is local to an owner. A stored segment names its Block and anchors. |
| [Folio thread geometry](../../../src/features/folio/threads.ts) | Endpoint, coordinate and curve members describe how a source point becomes a position in the overlay. The caller can identify which geometry belongs to each occurrence. |

## Qualification criteria

For executable source, reviewers read the name, declaration and real caller, predicted the effect, then inspected the implementation and its data producers. For markup, configuration and specifications they traced the consuming loader, renderer, test or reader. The per-file record identifies the applicable evidence. The original inventory remains available with the evidence for the earlier audit.

1. The operation name communicates purpose and significant effects.
2. The caller makes the intended operation understandable.
3. The function documentation begins with its purpose.
4. Parameters and results state their units, boundaries and failure conditions where applicable.
5. Local names distinguish relevant domains, roles and coordinate spaces.
6. A complex operation exposes the order of its significant stages.
7. Specialised terms have a short local explanation.
8. Local definitions link to a stable, authoritative central definition.
9. Related modules use consistent vocabulary and distinguish different uses of the same word.
10. Source retains the basis for important architectural choices, including trade-offs and uncalibrated policies.
11. An unfamiliar reader can recover the contract from the material under review.
12. Each significant member explains the information absent from its declared type. Review the producer and consumer for authority, unit, valid states, sentinels, lifetime and changes. For a diagnostic, trace the exact charge and an operation that contributes zero.

The checker reads attached TypeScript documentation, JavaScript class declarations and constructor fields, local glossary targets and the defining wire-schema properties. Reviewers also inspected significant JavaScript object literals, constructor assignments, option records, event payloads, union branches and public hovers. The checker verified 633 TypeScript member declarations, one explicit JavaScript class field, 13 constructor-defined fields, 43 wire fields and 1,705 local references to 356 central identifiers. Static checks establish presence and linkage. The caller traces and execution results supply the evidence for meaning. [Permanent engineering standard](../../constitution/human-legibility.md) · [Source checker](check-source-contracts.mjs)

## Behaviour and work measurements

- The baseline passed 84 Chrysalis tests. The final suite passed 86, including two new counter regressions. TypeScript checking passed. A bidirectional compile check compared 62 exported type declarations and five public entry points against the baseline. Reviewers checked 40 public member hovers from a consumer and 50 JavaScript field hovers. An additional TypeScript symbol check resolved documentation on 267 mapped benchmark and fixture fields across 22 files.
- In a three-scalar Block, replacing the middle scalar transferred two references, dropped one and rewrote one page end. Three Cells existed before the replacement. Reading the replacement brought the total to four. The page-search counter stayed at zero. A separate test demonstrates that a single read in a larger directory can charge several comparisons. The independent identity probe exercised 32 edits over eight initial sizes. [Executable regressions](../../chrysalis-i/test/directory-splice.test.mjs)
- Eight historical comparisons retained their deterministic results. They cover Cell representations, alternative buffers and anchors, scripted edits, projected ranges, paired workloads, semantic operations, native browser work and hybrid instrumentation. The hybrid check retained zero-event fields in their original order as well as their values after activity. Historical JSON keys are preserved for existing benchmark readers. The native one- and two-mount cases observed 100 and 200 deliveries respectively with zero whole-text and whole-mark reads.
- Five Chrysalis browser journeys passed. Atlas and all three Folio edition journeys passed. Seventeen regenerated native documents matched their baseline bytes. The differential checks matched 5,000 thread projections and 30,000 Unicode cut comparisons. The Folio III local edit read one Block and triggered zero snapshots, projection builds or summary builds.
- Three real Chrome Flint typing runs per revision each entered and undid 12 characters. Every run restored the text, with zero full snapshots, file-status reads and service requests. The per-run median synchronous input times were 5.8, 4.7 and 5.1 ms before and 6.1, 4.6 and 4.7 ms after. Frame medians before were 16.6, 16.8 and 15.7 ms. After, they were 46.5, 15.6 and 17.2 ms. The outlier and variable frame tails limit conclusions about visible latency.
- In scratch validation, the baseline tests needed the repository TypeScript dependency. The Folio desktop check needed its generated store and worker bundles. The first isolated Flint baseline omitted application assets. Repeating with the complete inputs produced the passing results above. A negative checker fixture detected a duplicate glossary ID, an unresolved term, a missing Cell counter comment and an undocumented wire field.

Run the checks from the repository root with its existing dependencies installed.

```sh
node metamorphosis/verification/human-legibility-ii/check-source-contracts.mjs
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i test
```

## Glossary

- [Scalar index](../../ontology/glossary.md#term-scalar-index) — zero-based position of an existing Unicode scalar in its Block.
- [Cell page](../../ontology/glossary.md#term-cell-page) — a bounded group of scalar slots in one projection. Reading a missing identity can fill other slots on that page.
- [Qualification](../../ontology/glossary.md#term-qualification) — evidence connecting a stated requirement with a source revision and its observed behaviour.
- [SDK](../../ontology/glossary.md#term-sdk) — contracts that application and extension authors consume through supported entry points.
