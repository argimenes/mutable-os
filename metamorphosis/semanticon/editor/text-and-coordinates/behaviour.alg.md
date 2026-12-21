# Text and coordinates · Algorithmica

Candidate structural expression of [accepted intent](intent.md), [contract](contract.xml) and [scenarios](scenarios.md). The operation names describe responsibilities; the actual SDK and data structures need their own approved design.

## Authoritative and working state

A native writer owns a qualified TextBlock B in Document D with exact text at owner revision R. Native scalar gap zero is before B's first Unicode scalar; the final gap follows its last scalar. A nonempty native extent is [start,end), with start < end, and a point has one gap and its registered affinity. UTF-16 gap zero is before the first code unit in the same text; a surrogate interior is invalid as a scalar gap. An ordinary character gap is between default extended grapheme clusters in that exact B image. Its exact scalar and UTF-16 images exist; some scalar gaps have no ordinary image. Addressing one character element uses consecutive character gaps. Never infer one coordinate unit from the spelling of an integer.

A borrowed ordinary boundary view is valid for its named source and exact owner revision. An optional scalar Cell projection owns requested working objects and its own lifetime. A mounted input occurrence has its own directed selection and mapping. Source text and saved native coordinates are durable authored meanings; boundary views and local projection objects are recreatable.

## Read, convert and admit

~~~algorithmica
Acquire character boundary for B at R
  qualify the source and exact current revision
  obtain exact source text, accounting for neighbour context across storage partitions
  determine clusters using shared documented default segmentation
  reuse valid previously derived table where source text and policy permit
  expose current-revision character count, neighbours and exact bidirectional gap translation

Read an authored anchor
  qualify B and the scalar anchor at R
  derive exact ordinary character equivalents for each endpoint
  when any endpoint is interior, disclose lack of an exact ordinary image
  retain original native target, Property/Segment identity, kind and affinity

Translate deliberate ordinary placement
  capture intended directed selection or point against the current source
  reject a surrogate interior or invalid ordinary destination
  translate exact gaps to native scalar units
  for a nonempty range preserve half-open extent; for an intentional point preserve affinity
  submit through current eligible native authority with expected revision
  stale or ambiguous source requires refusal or eligible re-resolution; never silently retarget
~~~

Reading ordinary boundaries neither changes source nor obtains native authoring permission. A preserved interior scalar anchor remains inspectable, removable and value-editable where admitted; extent changes use explicit valid new targets under the character-facing contract. Existing independently authorised specialised scalar operations retain their own duties.

## Native edit and projection timeline

~~~algorithmica
Given admitted native splice at scalar gaps [s,e) in B at R
  stage exact removed text, inserted text and native coordinate conversion
  prepare local text and Standoff policy exceptions against old state
  install coherent native authorial effect under the writer; advance revision
  derive current text and new scalar/UTF-16 mapping
  invalidate borrowed character view tied to R
  reconcile surviving working projection objects through the native Delta if demanded
  retire removed working objects according to projection lifetime
  each eligible mounted input occurrence follows exact source Delta and own directed selection
~~~

The native writer and Standoff authority own admission, affinity rebase, history and coherent publication. Text may gain a different grapheme partition without any automatic rewriting of already admitted scalar anchors. Undo can restore prior wording and exact authored mark/extent intent at a newer revision without resurrecting old Cell instances.

Current materialisation uses bounded text leaves and cumulative directories; local replacement stages the affected leaves and limited neighbour repacking, with suffix directory maintenance. Exact scalar/UTF-16 conversion counts supplementary-scalar starts and refuses surrogate interiors. Whole-text assembly is lazy, and ordinary character demand can segment the complete Block for contextual accuracy. The weak editor-keyed table may reuse equal text across metadata-only revisions, while borrowed operations still check current revision. Current separate scalar Cell projection materialises requested positions in sparse pages, retains surviving identity within the projection on splice and applies publishing Delta at most once per revision, even if an earlier synchronous reader requests a Cell before its subscriber callback. Actual renderer run mapping is separately owned.

## Work and residency

| Owner / unit | Work and lifetime |
| --- | --- |
| Native text / changed extent and leaf suffix directory | Validate inserted text, read removed extent, maintain coordinate index and affected directory. Broad replacement, initialization and explicit full read have wider costs. |
| Ordinary boundary / exact B image | Segment contextually on needed demand, possibly whole source, cache with validity. Existing ordinary typing avoids repeated segmentation merely to maintain unused character views or per-annotation mappings. DW-012 holds the repeated-demand cost question. |
| Scalar working Cell projection / requested positions and actual structural delta | Allocate only demanded objects, maintain surviving indices and discard removed/retired objects. |
| Input occurrence / current source delta and local selection | Convert exact native/browser semantics under eligible occurrence; geometry and frame work remain independently demanded. |

The accepted [source correspondence table](../../../verification/exegesis-i/editor-architecture/selected-source-references.tsv) identifies the buffer, coordinate converter, character SDK, projection, Flint and Drawer consumers and browser input bridge at their real source pins. The [evidence table](../../../verification/exegesis-i/editor-architecture/selected-evidence-references.tsv) records historical observations, including the scoped read/segmentation witnesses. No new timing guarantee follows from preserving the algorithm's natural work units.

## Glossary

- [Text gap](../../../ontology/glossary.md#term-text-gap) — Boundary from the named Block start in the specified coordinate space.
- [Cell](../../../ontology/glossary.md#term-cell) — Logical character, with optional separately scoped scalar working projection.
- [Revision](../../../ontology/glossary.md#term-revision) — Current owner revision required by a borrowed mapping.
