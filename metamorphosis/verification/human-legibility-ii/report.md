# Human Legibility Audit II

The original audit below records its findings at revision `1346117`. The subsequent member, naming and call-site review has its own source evidence and measurements. [Supplementary audit](supplement.md)

The developer returned HLA I for inconsistent implementation quality. HLA II reopened the inventory at `edde6314fb0ef4d44145ea8949408f2150805fd9`. This submission concerns implementation reform. The next increment requires explicit developer acceptance.

## Changes visible in source

| Layer | Earlier implementation and failure of explanation | What a maintainer can now trace |
|---|---|---|
| Unicode and text | The coordinate object exposed unit, scalar and prepare. A reader had to infer the origin of the supplied number and when an index became visible. | LeafTextCoordinates names both coordinate spaces, illustrates “A😀B”, and spells out the discarded-plan and installation cases. TextBuffer first finds the leaf in Block coordinates, translates its local gap, and updates text and index before publication. [Coordinate reference](../../chrysalis-i/core/coordinates.ts) · [Buffer](../../chrysalis-i/core/text-buffer.ts) |
| Cell identity | The names at and splice made one operation look like an array accessor and the other like an edit to the text. | getOrMaterialiseCell may allocate identities in the requested page. remapCellsAfterTextReplacement transfers surviving identities without reading text. Only the public projection keeps its established at(index) accessor. [Cell projection](../../chrysalis-i/core/cell-directory.ts) |
| Standoff ranges | A short variable could stand for either a scalar gap or an affinity-encoded anchor key. Computing changed IDs and mutating handles looked similar. | planPropertyChangesForReplacement identifies exceptions against the old coordinates. installPropertyChanges unlinks old interval membership, translates survivors, then binds changed endpoints in the new coordinates. The interval tree borrows those handles and retains the furthest end by reference. [Property store](../../chrysalis-i/core/properties.ts) · [Overlap queries](../../chrysalis-i/core/intervals.ts) |
| Ownership and history | Revision, dirty state, reversible edits and delivery shared terse names inside the same writer. The graph move’s internal installer was easy to mistake for the public result. | The writer distinguishes content tokens from monotonically increasing revision, and the graph explains why a destination index is interpreted after detachment. A structural edit returns a receipt while the writer retains the installer for replay. [Writer](../../chrysalis-i/core/document.ts) · [Graph](../../chrysalis-i/core/graph.ts) |
| Host and SDK | Reading a provider call or native input handler in isolation left its coordinate units, authority checks and release obligations unclear. | The gateway explains directed DOM selections and provisional composition. Contracts at the invocation and command boundaries identify when scope, revision and provider availability must be checked again. The occurrence tree explains detaching a disappearing child before remount. [Input](../../chrysalis-i/html/gateway.ts) · [Invocation](../../chrysalis-i/application/invocation.mjs) · [Views](../../chrysalis-i/html/views.ts) |
| Folio and Atlas | Projected thread endpoints, page-image geometry and source inspection had several different notions of identity. Local helpers and callbacks often made the reader infer them. | The Thread projection describes how to pair source mentions. PDF actions distinguish viewport geometry from page coordinates. Atlas separates a cited repository path from the displayed document or its pane. [Threads](../../../src/features/folio/threads.ts) · [PDF actions](../../../experiments/folio/iii/pdf-actions.jsx) · [Catalogue](../../../atlas-viewer/catalogue.mjs) |
| Qualification infrastructure | Compact counter setup, replay code and fixture adapters concealed which results were independent or which work contributed to a measurement. | The comparative harnesses explain the alternative representations, sampling units and oracle outputs. The suites retain their original assertions. The reviewer tested whether the names and contracts predict the work before reading the algorithm. [Anchor alternatives](../../chrysalis-i/qualification/i1c/anchors.mjs) · [Delta oracle](../../chrysalis-i/test/delta.test.mjs) |

## Reading and acceptance

Start with the coordinate reference for unit conversion, the Property store for staged mutation, and the occurrence gateway for resource lifetime at a browser boundary. Use the per-file ledger to locate the corresponding verification or a remaining limitation. The glossary distinguishes domain-specific meanings, including source anchors versus standoff anchors, and authored publications versus observer notification.

The permanent instructions require subsequent agents to preserve explanations when behaviour changes, document significant private and public contracts, supply local terminology and conduct independent source-level qualification. Cumulative Engineering Intelligence is now an explicit requirement. [Standard](../../constitution/human-legibility.md) · [Root instructions](../../../AGENTS.md) · [Metamorphosis instructions](../../AGENTS.md)

[Qualification ledger](ledger.md) · [Independent review](review.md) · [Regression results](regression.md) · [Deferred findings](deferred.md)

## Remaining limitations

The relative cost of dense edits varied between the standalone and warmed paired workloads. The independent calibration of the packing thresholds remains open. The structural truncation path can still expose its most recent delta after the writer returns. The regression and deferred records retain those observations for review.

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Text coordinates](../../ontology/glossary.md#term-coordinates) — The origin and unit used to interpret an index or gap in text.
- [Standoff](../../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Publication](../../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.

HLA means Human Legibility Audit. SDK means the software development kit exposed to extension and application authors.

- [Correctness oracle](../../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Document owner](../../ontology/glossary.md#term-owner) — The scope used to resolve local Block IDs and share a writer, revision and history among that Document’s text editors.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — One appearance of a Block or passage in a particular presentation.
- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
