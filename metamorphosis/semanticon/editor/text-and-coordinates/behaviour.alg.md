# Text and coordinates · Algorithmica

Candidate structural expression of [accepted intent](intent.md), [contract](contract.xml) and [scenarios](scenarios.md). Source text retains its authored identity while ordinary character addressing, scalar wire extents and local projections express distinct views of that exact source. The named pseudo-TypeScript expressions below describe responsibilities and existing distinctions. Import paths refer to architectural exports; opaque types, operations and contracts are illustrative, with actual implementation names separately identified.

## Authoritative and working state

A native writer owns a qualified TextBlock B in Document D with exact text at owner revision R. Coordinates derive from the Block's start, qualified by that image.

~~~algorithmica
import { QualifiedBlockIdentity } from "../../shared/identity.alg.md"
import { OwnerRevision, NativePublicationDelta } from "../authoring-and-history/behaviour.alg.md"

export type SourceAtRevision = {
  block: QualifiedBlockIdentity
  revision: OwnerRevision
}

opaque type NativeScalarGap
opaque type Utf16Gap
opaque type CharacterGap
type Affinity = "left" | "right"

export type NativeAnchor = {
  gap: NativeScalarGap
  affinity: Affinity
}

export type DirectedScalarSelection = {
  source: SourceAtRevision
  anchor: NativeScalarGap
  head: NativeScalarGap
}
~~~

Each gap has numerical content in its stated unit, interpreted in a particular source image. Scalar gap zero precedes the first Unicode scalar, and the final gap follows the last. Nonempty extent [start,end) has start < end, whereas an intentional point has one gap and its registered affinity. UTF-16 gaps count code units, and a surrogate interior cannot be a scalar boundary. Character gaps delimit default extended grapheme clusters. Each ordinary gap has an exact scalar and UTF-16 image. Some scalar gaps have no ordinary image. Consecutive ordinary gaps address a character element. The typed distinctions express [CellCoordinateContinuity](contract.xml#CellCoordinateContinuity) and [CharacterBoundaryCoherence](contract.xml#CharacterBoundaryCoherence); integer equality alone supplies no correspondence.

The borrowed ordinary boundary view belongs to an exact source/revision. An optional scalar Cell projection owns its requested working objects and its own lifetime. Each mounted input occurrence owns local directed selection and mapping. Source text and saved native coordinates are enduring authored meaning. Boundary views and local projection objects are recreatable.

## Read, convert and admit

The following named operations describe the read and explicit translation responsibility. The writer still admits actual effects. An abstract operation delegates segmentation and exact conversion to the governed source and policy; its signature does not specify the current SDK.

~~~algorithmica
type OrdinaryDestination =
    { kind: "point"; at: CharacterGap; affinity: Affinity }
  | { kind: "range"; anchor: CharacterGap; head: CharacterGap }

export type NativeDestination =
    { kind: "point"; source: SourceAtRevision; at: NativeAnchor }
  | { kind: "range"; selection: DirectedScalarSelection }

opaque type OrdinaryBoundaryView
opaque type AuthoredAnchorRead    // exact native anchor and applicable mark/extent identity
opaque type ExactOrdinaryImage    // exact gap or explicit absence of ordinary image

abstract operation acquireCharacterBoundary(source: SourceAtRevision): OrdinaryBoundaryView
  qualify actual source and exact current revision
  obtain exact text with genuine neighbour context across storage partitions
  segment by shared documented default extended grapheme policy
  reuse valid previously derived table where actual text/policy permit
  expose current character count, neighbours and exact bidirectional translation
    between applicable CharacterGap, NativeScalarGap and Utf16Gap values

abstract operation readAuthoredAnchor(source: SourceAtRevision,
                                    anchor: AuthoredAnchorRead): ExactOrdinaryImage
  qualify exact native anchors
  derive exact ordinary images where they exist
  disclose an interior endpoint lacking an exact ordinary image
  retain native target, Property/Segment identity, point/range kind and affinity

export abstract operation translateOrdinaryDestination(source: SourceAtRevision,
                                                       intended: OrdinaryDestination):
    NativeDestination | "refused"
  capture actual directed selection or intentional point at current source revision
  reject surrogate interior, invalid ordinary gap or ambiguous/expired source
  convert exact ordinary gaps to native scalar units
  preserve half-open nonempty range and direction, or intentional point and affinity
  supply the translated target to the eligible native writer with expected revision
~~~

[CharacterAnchorEditAdmission](contract.xml#CharacterAnchorEditAdmission) preserves inspection, removal and admitted value edits of existing interior anchors. Deliberate ordinary extent changes need explicit valid new destinations; native scalar duties under independently authorised specialised contracts remain applicable. Reading gives no authoring permission and does not change authored source. An ambiguous or stale request requires refusal or an eligible re-resolution with actual authorial intent.

## Native edit and projection timeline

A native splice retains exact payload and source coordinates for installation and inverse replay. The conceptual record covers the relevant information in the old source image, including exact removed text, rather than prescribing the native transport or storage layout.

~~~algorithmica
export type NativeSplice = {
  before: SourceAtRevision
  start: NativeScalarGap
  end: NativeScalarGap
  removedText: string
  insertedText: string
  insertedScalarCount: number  // number of Unicode scalars, derived from insertedText
}

export abstract operation followNativeTextPublication(splice: NativeSplice,
                                                       after: SourceAtRevision,
                                                       publication: NativePublicationDelta)
  consume coherent source installation and advanced revision from native writer
  derive current text and new scalar/UTF-16 mapping
  invalidate borrowed character view tied to splice.before
  reconcile surviving working projection objects through current Delta when demanded
  retire removed working objects under projection lifetime
  eligible input occurrences follow source Delta and their own directed selection
~~~

The writer stages exact removal, insertion and native coordinate conversion; [Standoff](../standoff/behaviour.alg.md#local-rebasing-current-sparse-materialisation) prepares policy exceptions against old coordinates, and [authoring/history](../authoring-and-history/behaviour.alg.md#authorial-effect-timeline) governs coherent installation, inverse and publication. A changed grapheme partition leaves already admitted scalar anchors intact unless an explicit eligible operation changes their target or applicable native policy changes the anchor. Undo can restore prior wording and authored mark/extent intent at a newer revision. Working Cell instances have their separate lifetime.

**Current materialisation.** Bounded text leaves and cumulative directories support local replacement by staging affected leaves, limited neighbour repacking and suffix-directory maintenance. Exact scalar/UTF-16 conversion counts supplementary-scalar starts and rejects surrogate interiors. Whole-text assembly is lazy. Contextually correct ordinary character demand can segment the complete Block. A weak editor-keyed cached table may reuse equal text across metadata-only revisions; borrowed operations still check current revision. Separate scalar Cell projection materialises requested positions in sparse pages, retains surviving identity within that projection on splice and applies a publishing Delta at most once per revision. An earlier synchronous reader can demand a Cell before its subscriber callback; the later callback does not apply the same splice twice. Actual renderer run mapping belongs to its independent occurrence.

In [exact coordinate interpretation](scenarios.md#exact-coordinate-interpretation), the text containing a supplementary scalar and combining accent demonstrates why numeric offsets and ordinary character boundaries cannot be substituted. The same exact source and native gaps govern Standoff rebasing even when ordinary character images are unavailable.

## Work and residency

| Owner / unit | Work and lifetime |
| --- | --- |
| Native text / changed extent and leaf suffix directory | Validate inserted text, read removed extent, maintain coordinate index and affected directory. Broad replacement, initialization and explicit full read have wider costs. |
| Ordinary boundary / exact B image | Segment contextually on needed demand, possibly whole source, cache with validity. Ordinary typing avoids repeated segmentation merely to maintain unused character views or per-annotation mappings. DW-012 holds the repeated-demand cost question. |
| Scalar working Cell projection / requested positions and actual structural Delta | Allocate only demanded objects, maintain surviving indices and discard removed/retired objects. |
| Input occurrence / current source Delta and local selection | Convert exact native/browser semantics under eligible occurrence; geometry and frame work retain independent demand. |

The accepted [source correspondence table](../../../verification/exegesis-i/editor-architecture/selected-source-references.tsv) pins the buffer, coordinate converter, character SDK, projection, Flint/Drawer consumers and browser input bridge. The [evidence table](../../../verification/exegesis-i/editor-architecture/selected-evidence-references.tsv) retains its scoped read/segmentation observations.

## Glossary

- [Text gap](../../../ontology/glossary.md#term-text-gap) — Boundary from the named Block start in specified scalar, UTF-16 or ordinary character units.
- [Cell](../../../ontology/glossary.md#term-cell) — Logical character, with optional separately scoped scalar working projection.
- [Revision](../../../ontology/glossary.md#term-revision) — Current owner revision required by a borrowed mapping.
- [Affinity](../../../ontology/glossary.md#term-affinity) — Side followed on coincident insertion.
