# Independent source review

The original audit below records its findings at revision `1346117`. The subsequent member, naming and call-site review has its own source evidence and measurements. [Supplementary audit](supplement.md)

Reviewers first saw signatures, contracts and immediate module context. They then opened the body, checked callers and compared their prediction with the actual data flow. The qualification records identify the inspected symbols and source lines. File hashes identify the version read. The [per-file evidence](per-file-evidence.json) covers the 305 reviewed human-maintained paths, including the root agent instructions. The [ledger](ledger.md) also records the archived, generated and binary exclusions and the audit deliverables.

| Review population | Independent reader and result |
|---|---|
| Coordinate reference | A separate reader rejected the first draft. It did not make the validation traversal, both scanner outputs, constructor counter effects, worst-case rebuild or single-use installer sufficiently clear. The revised reference passed a second read before the wider implementation proceeded. |
| Fourteen core modules | A host implementer read the core. Seeded random inspections included registry, structure, document and subscriptions. The reviewer returned misleading graph receipt, Property query and history-accounting contracts. Following developer feedback, a second reader assessed names and signatures across all 14 modules. They returned the misleading encoded-key verb and an ambiguous scalar-index parameter before accepting the final names. |
| Forty-four host and SDK files | A Folio/Atlas implementer read the host tree. The reviewer requested clearer child-occurrence detachment, structural admission callbacks, modal key dispositions and late invocation checks. Each affected file was reread. Nine small declarative or facade exceptions received explicit file-specific decisions. |
| Thirty qualification and test files | A reviewer outside the harness implementation checked the oracles, browser fixtures, adapters and workload boundaries. A misplaced sampling contract and unnamed Cell adapters went back for revision. The six callers affected by the final core renames were reread and rerun. |
| Sixty-nine Folio and Atlas files | A separate reader made predictions for source correspondence, presentation, import and inspection code, with eight seeded random inspections. Eleven findings went back to the author. Reinspection included frame/viewport conversion, callback ownership and derived-work boundaries. Eight narrow declarative exceptions have independent decisions. |
| Architecture and terminology | The 148-document review covered term use in the text and the linked definitions. A second reader checked contextual amendments, including proposed versus implemented models and the distinction between temporary Property layers and authored Text Layers. The static nine-capture gallery received a separate source and browser check. The Atlas README appears in both the architecture and Atlas reviews. |

## Contract predictions checked against the body

- **Coordinate conversion.** A scalar gap before a supplementary scalar excludes the extra UTF-16 unit. In “A😀B”, converting unit gap 2 back to a scalar must fail. The reader traced this decision and independently checked a discarded staged change and its counters. [Leaf coordinates](../../chrysalis-i/core/coordinates.ts)
- **Cell lookup and replacement.** getOrMaterialiseCell names the possible allocation, and its scalarIndex parameter identifies the addressed element. remapCellsAfterTextReplacement operates on projection pages after the editor has installed the text. The two survivor transfers retain object identity and the inserted region stays unmaterialised. [Cell runs](../../chrysalis-i/core/cell-directory.ts)
- **Structural mutation.** A public move returns a receipt. The writer retains the reversible relationship operation. The source now names installation, restoration and notification separately, and explains which parties can observe each phase. [Graph](../../chrysalis-i/core/graph.ts) · [Writer](../../chrysalis-i/core/document.ts)
- **Temporary meaning.** A Property layer can lease analysis results. A managed Text Layer groups authored ranges. The first drafts used “layer” broadly enough to conflate these responsibilities. Readers checked the final glossary against the SDK specifications. [Project glossary](../../ontology/glossary.md)

Source review established comprehensibility for the recorded responsibilities. Empirical verification and inherited defects have separate records. Developer acceptance remains outstanding. [Regression results](regression.md) · [Deferred findings](deferred.md)

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Correctness oracle](../../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — One appearance of a Block or passage in a particular presentation.
- [Text coordinates](../../ontology/glossary.md#term-coordinates) — The origin and unit used to interpret an index or gap in text.
